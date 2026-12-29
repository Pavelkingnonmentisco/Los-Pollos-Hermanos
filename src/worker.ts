import { defaultSettings, seedCategories, seedProducts } from './data/seed';
import type { AdminData, AdminStats, Category, Product, Settings } from './types';

interface D1Result {
  success: boolean;
  meta: { changes?: number; last_row_id?: number };
  results?: unknown[];
}
interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<D1Result>;
}
interface D1Database {
  prepare(query: string): D1Statement;
  batch(statements: D1Statement[]): Promise<D1Result[]>;
}
interface Env {
  DB: D1Database;
  ASSETS?: { fetch(request: Request): Promise<Response> };
}

const COOKIE_NAME = 'lm_session';
const SESSION_DAYS = 7;
const ITERATIONS = 120_000;
const encoder = new TextEncoder();

// ─────────────────────────────────────────────────────────────
// Risposte e utilità
// ─────────────────────────────────────────────────────────────

function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function fail(message: string, status = 400, extra: Record<string, unknown> = {}): Response {
  return json({ error: message, ...extra }, status);
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const data: unknown = await request.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    return data as Record<string, unknown>;
  } catch {
    return null;
  }
}

const str = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback;
const clean = (value: unknown, max: number): string => str(value).trim().slice(0, max);
const int = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback;
const flag = (value: unknown, fallback = false): boolean =>
  typeof value === 'boolean' ? value : fallback;

function toHex(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(Math.ceil(hex.length / 2)));
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

async function sha256(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
}

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromHex(saltHex), iterations: ITERATIONS, hash: 'SHA-256' },
    key,
    256,
  );
  return toHex(bits);
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function randomToken(bytes = 32): string {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return Array.from(buffer, (b) => b.toString(16).padStart(2, '0')).join('');
}

function slugify(value: string): string {
  const base = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
  return base || `cat-${randomToken(3)}`;
}

function euro(cents: number): string {
  return `€ ${(cents / 100).toLocaleString('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// ─────────────────────────────────────────────────────────────
// Database: schema, seed e mappature
// ─────────────────────────────────────────────────────────────

let schemaReady = false;

async function ensureDb(env: Env): Promise<void> {
  if (schemaReady) return;
  const schema = [
    `CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, subtitle TEXT NOT NULL DEFAULT '', sort_order INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY, category_id TEXT NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
      ingredients TEXT NOT NULL DEFAULT '', price_cents INTEGER NOT NULL DEFAULT 0, image TEXT NOT NULL DEFAULT '',
      badge TEXT NOT NULL DEFAULT '', group_label TEXT NOT NULL DEFAULT '', featured INTEGER NOT NULL DEFAULT 0,
      available INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value_json TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY CHECK (id = 1), email TEXT NOT NULL, password_hash TEXT NOT NULL, salt TEXT NOT NULL, created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, expires_at TEXT NOT NULL, created_at TEXT NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id)`,
  ];
  await env.DB.batch(schema.map((sql) => env.DB.prepare(sql)));

  const seeded = await env.DB.prepare(`SELECT value_json FROM settings WHERE key = 'seeded'`).first<{
    value_json: string;
  }>();
  if (!seeded) {
    const statements: D1Statement[] = [];
    for (const category of seedCategories) {
      statements.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO categories (id, name, subtitle, sort_order) VALUES (?, ?, ?, ?)`,
        ).bind(category.id, category.name, category.subtitle, category.sortOrder),
      );
    }
    for (const product of seedProducts) {
      statements.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO products
           (id, category_id, name, description, ingredients, price_cents, image, badge, group_label, featured, available, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).bind(
          product.id,
          product.categoryId,
          product.name,
          product.description,
          product.ingredients,
          product.priceCents,
          product.image,
          product.badge,
          product.groupLabel,
          product.featured ? 1 : 0,
          product.available ? 1 : 0,
          product.sortOrder,
        ),
      );
    }
    statements.push(
      env.DB.prepare(`INSERT OR IGNORE INTO settings (key, value_json) VALUES ('site', ?)`).bind(
        JSON.stringify(defaultSettings),
      ),
      env.DB.prepare(`INSERT OR REPLACE INTO settings (key, value_json) VALUES ('seeded', '1')`),
    );
    await env.DB.batch(statements);
  }

  // Migrazione una tantum: il locale è un'esperienza ER:LC e non gestisce più ordini online.
  const contactSeed = await env.DB.prepare(`SELECT value_json FROM settings WHERE key = 'erlc_contacts_v1'`).first<{
    value_json: string;
  }>();
  if (!contactSeed) {
    await env.DB.prepare(`INSERT OR REPLACE INTO settings (key, value_json) VALUES ('site', ?)`)
      .bind(JSON.stringify(defaultSettings))
      .run();
    await env.DB.prepare(`INSERT OR REPLACE INTO settings (key, value_json) VALUES ('erlc_contacts_v1', '1')`).run();
  }
  schemaReady = true;
}

type CategoryRow = { id: string; name: string; subtitle: string; sort_order: number };
type ProductRow = {
  id: string;
  category_id: string;
  name: string;
  description: string;
  ingredients: string;
  price_cents: number;
  image: string;
  badge: string;
  group_label: string;
  featured: number;
  available: number;
  sort_order: number;
};
const mapCategory = (row: CategoryRow): Category => ({
  id: row.id,
  name: row.name,
  subtitle: row.subtitle,
  sortOrder: row.sort_order,
});

const mapProduct = (row: ProductRow): Product => ({
  id: row.id,
  categoryId: row.category_id,
  name: row.name,
  description: row.description,
  ingredients: row.ingredients,
  priceCents: row.price_cents,
  image: row.image,
  badge: row.badge,
  groupLabel: row.group_label,
  featured: Boolean(row.featured),
  available: Boolean(row.available),
  sortOrder: row.sort_order,
});

async function getCategories(env: Env): Promise<Category[]> {
  const { results } = await env.DB.prepare(
    `SELECT id, name, subtitle, sort_order FROM categories ORDER BY sort_order ASC, name ASC`,
  ).all<CategoryRow>();
  return results.map(mapCategory);
}

async function getProducts(env: Env): Promise<Product[]> {
  const { results } = await env.DB.prepare(
    `SELECT p.* FROM products p LEFT JOIN categories c ON c.id = p.category_id
     ORDER BY COALESCE(c.sort_order, 999) ASC, p.sort_order ASC, p.name ASC`,
  ).all<ProductRow>();
  return results.map(mapProduct);
}

async function getSettings(env: Env): Promise<Settings> {
  const row = await env.DB.prepare(`SELECT value_json FROM settings WHERE key = 'site'`).first<{
    value_json: string;
  }>();
  if (!row) return defaultSettings;
  try {
    const saved = JSON.parse(row.value_json) as Partial<Settings>;
    return {
      ...defaultSettings,
      ...saved,
      hours: Array.isArray(saved.hours) && saved.hours.length ? saved.hours : defaultSettings.hours,
    };
  } catch {
    return defaultSettings;
  }
}

// ─────────────────────────────────────────────────────────────
// Autenticazione admin
// ─────────────────────────────────────────────────────────────

function parseCookies(request: Request): Record<string, string> {
  const result: Record<string, string> = {};
  const header = request.headers.get('Cookie') ?? '';
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index > 0) result[part.slice(0, index).trim()] = part.slice(index + 1).trim();
  }
  return result;
}

function sessionCookie(request: Request, token: string, maxAge: number): string {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

async function currentAdmin(request: Request, env: Env): Promise<{ email: string; tokenHash: string } | null> {
  const token = parseCookies(request)[COOKIE_NAME];
  if (!token || token.length < 32) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    `SELECT s.token_hash, a.email FROM sessions s JOIN admins a ON a.id = 1 WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
    .bind(tokenHash, new Date().toISOString())
    .first<{ token_hash: string; email: string }>();
  return row ? { email: row.email, tokenHash: row.token_hash } : null;
}

async function createSession(request: Request, env: Env): Promise<string> {
  const token = randomToken();
  const now = Date.now();
  const expires = new Date(now + SESSION_DAYS * 86_400_000).toISOString();
  await env.DB.prepare(`DELETE FROM sessions WHERE expires_at <= ?`).bind(new Date(now).toISOString()).run();
  await env.DB.prepare(`INSERT INTO sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)`)
    .bind(await sha256(token), expires, new Date(now).toISOString())
    .run();
  return sessionCookie(request, token, SESSION_DAYS * 86_400);
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) && value.length <= 160;
}

// ─────────────────────────────────────────────────────────────
// API admin
// ─────────────────────────────────────────────────────────────

function validImage(value: string): boolean {
  if (!value) return true;
  if (value.startsWith('/food/') || value.startsWith('/menu/')) {
    return /^\/[a-z0-9/_-]+\.(webp|jpg|jpeg|png|avif)$/i.test(value) && !value.includes('..');
  }
  return /^https:\/\/[^\s]+$/i.test(value) && value.length <= 500;
}

function validateProduct(body: Record<string, unknown>, categoryIds: Set<string>) {
  const name = clean(body.name, 100);
  const categoryId = clean(body.categoryId, 60);
  const description = clean(body.description, 600);
  const ingredients = clean(body.ingredients, 600);
  const priceCents = int(body.priceCents, -1);
  const image = clean(body.image, 500);
  const badge = clean(body.badge, 40);
  const groupLabel = clean(body.groupLabel, 60);
  const featured = flag(body.featured);
  const available = flag(body.available, true);
  const sortOrder = Math.max(0, Math.min(100_000, int(body.sortOrder, 0)));

  if (name.length < 2) return { error: 'Il nome deve avere almeno 2 caratteri.' };
  if (!categoryIds.has(categoryId)) return { error: 'Seleziona una categoria valida.' };
  if (priceCents < 0 || priceCents > 10_000_000) return { error: 'Prezzo non valido (massimo € 100.000).' };
  if (!validImage(image)) return { error: 'Immagine non valida: usa un percorso /food/... oppure un URL https.' };
  return {
    value: { name, categoryId, description, ingredients, priceCents, image, badge, groupLabel, featured, available, sortOrder },
  };
}

async function buildAdminData(env: Env, email: string): Promise<AdminData> {
  const [products, categories, settings] = await Promise.all([
    getProducts(env),
    getCategories(env),
    getSettings(env),
  ]);
  const stats: AdminStats = {
    productsCount: products.length,
    availableProducts: products.filter((product) => product.available).length,
    categoriesCount: categories.length,
    featuredCount: products.filter((product) => product.featured).length,
  };
  return { admin: { email }, products, categories, settings, stats };
}

async function handleAdmin(request: Request, env: Env, path: string): Promise<Response> {
  const method = request.method;

  if (path === '/api/admin/status' && method === 'GET') {
    const admin = await env.DB.prepare(`SELECT email FROM admins WHERE id = 1`).first<{ email: string }>();
    const session = admin ? await currentAdmin(request, env) : null;
    return json({ configured: Boolean(admin), authenticated: Boolean(session), email: session?.email ?? '' });
  }

  if (method !== 'GET' && method !== 'HEAD' && !isSameOrigin(request)) {
    return fail('Origine della richiesta non consentita.', 403);
  }

  if (path === '/api/admin/setup' && method === 'POST') {
    const body = await readJson(request);
    if (!body) return fail('Richiesta non valida.');
    const email = clean(body.email, 160).toLowerCase();
    const password = str(body.password);
    if (!validEmail(email)) return fail('Inserisci un indirizzo email valido.');
    if (password.length < 10 || password.length > 200) {
      return fail('La password deve avere almeno 10 caratteri.');
    }
    const salt = randomToken(16);
    const hash = await hashPassword(password, salt);
    const result = await env.DB.prepare(
      `INSERT INTO admins (id, email, password_hash, salt, created_at)
       SELECT 1, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM admins WHERE id = 1)`,
    )
      .bind(email, hash, salt, new Date().toISOString())
      .run();
    if (!result.meta.changes) return fail('Amministratore già configurato. Accedi.', 409);
    const cookie = await createSession(request, env);
    return json({ email }, 201, { 'Set-Cookie': cookie });
  }

  if (path === '/api/admin/login' && method === 'POST') {
    const body = await readJson(request);
    if (!body) return fail('Richiesta non valida.');
    const email = clean(body.email, 160).toLowerCase();
    const password = str(body.password);
    const admin = await env.DB.prepare(
      `SELECT email, password_hash, salt FROM admins WHERE id = 1`,
    ).first<{ email: string; password_hash: string; salt: string }>();
    let ok = false;
    if (admin && email === admin.email.toLowerCase() && password.length <= 200) {
      ok = safeEqual(await hashPassword(password, admin.salt), admin.password_hash);
    }
    if (!ok) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      return fail('Email o password non corretti.', 401);
    }
    const cookie = await createSession(request, env);
    return json({ email: admin!.email }, 200, { 'Set-Cookie': cookie });
  }

  if (path === '/api/admin/logout' && method === 'POST') {
    const admin = await currentAdmin(request, env);
    if (admin) await env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(admin.tokenHash).run();
    return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(request, '', 0) });
  }

  const session = await currentAdmin(request, env);
  if (!session) return fail('Sessione non valida o scaduta. Accedi di nuovo.', 401);

  if (path === '/api/admin/data' && method === 'GET') {
    return json(await buildAdminData(env, session.email));
  }

  // ── Prodotti ────────────────────────────────────────────────
  if (path === '/api/admin/products' && method === 'POST') {
    const body = await readJson(request);
    if (!body) return fail('Richiesta non valida.');
    const categoryIds = new Set((await getCategories(env)).map((category) => category.id));
    const checked = validateProduct(body, categoryIds);
    if (!checked.value) return fail(checked.error ?? 'Dati prodotto non validi.');
    const value = checked.value;
    const base = slugify(value.name);
    const existing = await env.DB.prepare(`SELECT id FROM products WHERE id = ?`).bind(base).first();
    const id = existing ? `${base}-${randomToken(2)}` : base;
    await env.DB.prepare(
      `INSERT INTO products
       (id, category_id, name, description, ingredients, price_cents, image, badge, group_label, featured, available, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        value.categoryId,
        value.name,
        value.description,
        value.ingredients,
        value.priceCents,
        value.image,
        value.badge,
        value.groupLabel,
        value.featured ? 1 : 0,
        value.available ? 1 : 0,
        value.sortOrder,
      )
      .run();
    return json({ id }, 201);
  }

  const productMatch = path.match(/^\/api\/admin\/products\/([a-z0-9-]+)$/i);
  if (productMatch && (method === 'PUT' || method === 'DELETE')) {
    const id = productMatch[1];
    const existing = await env.DB.prepare(`SELECT id FROM products WHERE id = ?`).bind(id).first();
    if (!existing) return fail('Prodotto non trovato.', 404);
    if (method === 'DELETE') {
      await env.DB.prepare(`DELETE FROM products WHERE id = ?`).bind(id).run();
      return json({ ok: true });
    }
    const body = await readJson(request);
    if (!body) return fail('Richiesta non valida.');
    const categoryIds = new Set((await getCategories(env)).map((category) => category.id));
    const checked = validateProduct(body, categoryIds);
    if (!checked.value) return fail(checked.error ?? 'Dati prodotto non validi.');
    const value = checked.value;
    await env.DB.prepare(
      `UPDATE products SET category_id = ?, name = ?, description = ?, ingredients = ?, price_cents = ?, image = ?,
       badge = ?, group_label = ?, featured = ?, available = ?, sort_order = ? WHERE id = ?`,
    )
      .bind(
        value.categoryId,
        value.name,
        value.description,
        value.ingredients,
        value.priceCents,
        value.image,
        value.badge,
        value.groupLabel,
        value.featured ? 1 : 0,
        value.available ? 1 : 0,
        value.sortOrder,
        id,
      )
      .run();
    return json({ ok: true, id });
  }

  // ── Categorie ───────────────────────────────────────────────
  if (path === '/api/admin/categories' && method === 'POST') {
    const body = await readJson(request);
    if (!body) return fail('Richiesta non valida.');
    const name = clean(body.name, 60);
    const subtitle = clean(body.subtitle, 100);
    const sortOrder = Math.max(0, Math.min(100_000, int(body.sortOrder, 99)));
    if (name.length < 2) return fail('Il nome della categoria deve avere almeno 2 caratteri.');
    const base = slugify(name);
    const existing = await env.DB.prepare(`SELECT id FROM categories WHERE id = ?`).bind(base).first();
    const id = existing ? `${base}-${randomToken(2)}` : base;
    await env.DB.prepare(`INSERT INTO categories (id, name, subtitle, sort_order) VALUES (?, ?, ?, ?)`)
      .bind(id, name, subtitle, sortOrder)
      .run();
    return json({ id }, 201);
  }

  const categoryMatch = path.match(/^\/api\/admin\/categories\/([a-z0-9-]+)$/i);
  if (categoryMatch && (method === 'PUT' || method === 'DELETE')) {
    const id = categoryMatch[1];
    const existing = await env.DB.prepare(`SELECT id FROM categories WHERE id = ?`).bind(id).first();
    if (!existing) return fail('Categoria non trovata.', 404);
    if (method === 'DELETE') {
      const count = await env.DB.prepare(`SELECT COUNT(*) AS total FROM products WHERE category_id = ?`)
        .bind(id)
        .first<{ total: number }>();
      if ((count?.total ?? 0) > 0) {
        return fail('La categoria contiene prodotti: spostali o eliminali prima di cancellarla.', 409);
      }
      await env.DB.prepare(`DELETE FROM categories WHERE id = ?`).bind(id).run();
      return json({ ok: true });
    }
    const body = await readJson(request);
    if (!body) return fail('Richiesta non valida.');
    const name = clean(body.name, 60);
    const subtitle = clean(body.subtitle, 100);
    const sortOrder = Math.max(0, Math.min(100_000, int(body.sortOrder, 0)));
    if (name.length < 2) return fail('Il nome della categoria deve avere almeno 2 caratteri.');
    await env.DB.prepare(`UPDATE categories SET name = ?, subtitle = ?, sort_order = ? WHERE id = ?`)
      .bind(name, subtitle, sortOrder, id)
      .run();
    return json({ ok: true });
  }

  // ── Impostazioni ────────────────────────────────────────────
  if (path === '/api/admin/settings' && method === 'PUT') {
    const body = await readJson(request);
    if (!body) return fail('Richiesta non valida.');
    const base = await getSettings(env);
    const rawHours = Array.isArray(body.hours) ? body.hours.slice(0, 14) : base.hours;
    const hours = rawHours
      .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === 'object')
      .map((entry) => ({ day: clean(entry.day, 24), hours: clean(entry.hours, 60) }))
      .filter((entry) => entry.day.length > 0);
    if (!hours.length) return fail('Inserisci almeno un orario di apertura.');

    const server = clean(body.discordServer, 300);
    if (!/^https:\/\/(discord\.gg|discord\.com)\/[^\s]+$/i.test(server)) {
      return fail('Inserisci un invito Discord valido (https://discord.gg/...).');
    }
    const next: Settings = {
      restaurantName: clean(body.restaurantName, 60) || base.restaurantName,
      tagline: clean(body.tagline, 80) || base.tagline,
      address: clean(body.address, 240) || base.address,
      hours,
      discordServer: server,
      discordDirector: clean(body.discordDirector, 60).replace(/^@/, '') || base.discordDirector,
      discordDeputy: clean(body.discordDeputy, 60).replace(/^@/, '') || base.discordDeputy,
      deliveryNote: clean(body.deliveryNote, 200) || base.deliveryNote,
    };
    await env.DB.prepare(`INSERT OR REPLACE INTO settings (key, value_json) VALUES ('site', ?)`)
      .bind(JSON.stringify(next))
      .run();
    return json({ ok: true, settings: next });
  }

  return fail('Risorsa admin non trovata.', 404);
}

// ─────────────────────────────────────────────────────────────
// Router API
// ─────────────────────────────────────────────────────────────

async function handleApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method;

  if (path === '/api/health' && method === 'GET') return json({ ok: true, service: 'la-mesa' });

  await ensureDb(env);

  if (path === '/api/menu' && method === 'GET') {
    const [categories, products, settings] = await Promise.all([
      getCategories(env),
      getProducts(env),
      getSettings(env),
    ]);
    return json({ categories, products, settings, source: 'database' });
  }

  // Gli ordini online sono disattivati: il locale opera su ER:LC e le richieste si gestiscono via Discord.
  if (path === '/api/orders') {
    return fail('Gli ordini online sono disattivati. Contattaci su Discord per feste, eventi o consegne a domicilio.', 410);
  }

  if (path.startsWith('/api/admin')) return handleAdmin(request, env, path);

  return fail('Risorsa non trovata.', 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env);
      } catch (error) {
        console.error('API error', error);
        return fail('Si è verificato un errore interno. Riprova tra poco.', 500);
      }
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Asset non disponibili.', { status: 404 });
  },
};
