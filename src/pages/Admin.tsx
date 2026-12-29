import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Eye,
  EyeOff,
  FolderPlus,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessagesSquare,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Star,
  Trash2,
} from 'lucide-react';
import type { AdminData, Category, Product, Settings } from '../types';
import { api, cx, formatPrice, parseEuroInput } from '../lib/format';
import type { ApiError } from '../lib/format';

type Props = { onNavigateHome: () => void };
type Stage = 'loading' | 'setup' | 'login' | 'ready' | 'error';
type Tab = 'overview' | 'products' | 'categories' | 'settings';
type Notice = { type: 'ok' | 'error'; text: string } | null;
type ShowNotice = (type: 'ok' | 'error', text: string) => void;

const TAB_META: Record<Tab, { label: string; title: string; subtitle: string }> = {
  overview: { label: 'Panoramica', title: 'Panoramica', subtitle: 'Il catalogo e i contatti del locale in un colpo d’occhio.' },
  products: { label: 'Prodotti', title: 'Prodotti', subtitle: 'Aggiungi, modifica, disponi o elimina le voci del menù.' },
  categories: { label: 'Categorie', title: 'Categorie', subtitle: 'Organizza le sezioni della carta e il loro ordine.' },
  settings: { label: 'Contatti & orari', title: 'Contatti, orari e Discord', subtitle: 'Aggiorna indirizzo, orari e riferimenti Discord mostrati sul sito.' },
};

const FOOD_IMAGES = [
  '/food/nachos.webp', '/food/guacamole.webp', '/food/tacos-fiesta.webp', '/food/tacos-gamberi.webp',
  '/food/tacos-pastor.webp', '/food/tacos-asada.webp', '/food/tacos-pescado.webp', '/food/tacos-canasta.webp',
  '/food/burrito-jefe.webp', '/food/burrito-salsa.webp', '/food/pollo-croccante.webp', '/food/pollo-vassoio.webp',
  '/food/pollo-fritto.webp', '/food/patatine.webp', '/food/burger-1.webp', '/food/burger-2.webp',
  '/food/chef.webp', '/food/choco-cake.webp', '/food/coppa.webp', '/food/dessert-burger.webp',
  '/food/mojito.webp', '/food/margarita.webp', '/food/beer-mug.webp', '/food/beer-pour.webp',
  '/food/cocktail-old.webp', '/food/cocktail-pour.webp', '/food/cocktail-berry.webp', '/food/cocktail-lime.webp',
  '/food/wine-red.webp', '/food/wine-vineyard.webp', '/food/white-wine.webp', '/food/champagne.webp',
  '/food/tequila.webp', '/food/whiskey.webp', '/food/interior-1.webp', '/food/interior-2.webp',
  '/food/interior-3.webp', '/food/cafe.webp', '/food/horchata.webp',
];

function Loading({ label }: { label: string }) {
  return (
    <div className="admin-loading">
      <Loader2 size={22} className="spin" />
      <span>{label}</span>
    </div>
  );
}

function cloneSettings(settings: Settings): Settings {
  return { ...settings, hours: settings.hours.map((entry) => ({ ...entry })) };
}

// ─────────────────────────────────────────────────────────────
// Accesso / primo avvio
// ─────────────────────────────────────────────────────────────

function AdminAuth({
  mode,
  busy,
  error,
  onSubmit,
}: {
  mode: 'setup' | 'login';
  busy: boolean;
  error: string;
  onSubmit: (payload: { email: string; password: string }) => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [localError, setLocalError] = useState('');

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setLocalError('');
    if (!email.trim() || !password) {
      setLocalError('Compila email e password.');
      return;
    }
    if (mode === 'setup') {
      if (password.length < 10) {
        setLocalError('Scegli una password di almeno 10 caratteri.');
        return;
      }
      if (password !== confirm) {
        setLocalError('Le due password non coincidono.');
        return;
      }
    }
    onSubmit({ email: email.trim(), password });
  };

  const shownError = localError || error;

  return (
    <div className="auth">
      <div className="auth__visual">
        <div className="auth__visual-top">
          <img src="/logo.png" alt="La Mesa Mexican Restaurant" />
          <button type="button" className="auth__back" onClick={() => { window.location.href = '/'; }}>
            <ArrowLeft size={16} />
            Torna al sito
          </button>
        </div>
        <div className="auth__visual-copy">
          <span className="eyebrow eyebrow--light">Area riservata</span>
          <h1>
            La regia della tua <em>mesa.</em>
          </h1>
          <p>Menù, contatti, orari e Discord: tutto ciò che serve per gestire il catalogo di La Mesa, in un unico posto.</p>
          <ul>
            <li>
              <ChefHat size={18} /> Menù, prezzi e foto aggiornabili in tempo reale
            </li>
            <li>
              <MessagesSquare size={18} /> Contatti Discord, indirizzo e orari del locale
            </li>
            <li>
              <BarChart3 size={18} /> Statistiche del catalogo, senza ordini online
            </li>
          </ul>
        </div>
        <span className="auth__visual-word" aria-hidden="true">
          La Mesa
        </span>
      </div>

      <div className="auth__form-wrap">
        <form className="auth__form" onSubmit={submit} noValidate>
          <span className="auth__badge">
            <Lock size={14} />
            {mode === 'setup' ? 'Primo avvio' : 'Accesso amministratore'}
          </span>
          <h2>{mode === 'setup' ? 'Crea il tuo account amministratore.' : 'Bentornato a La Mesa.'}</h2>
          <p className="auth__intro">
            {mode === 'setup'
              ? 'Non esiste una password predefinita. Il primo account viene creato da te e protetto con password cifrata; da quel momento solo chi conosce le credenziali può entrare.'
              : 'Inserisci le credenziali dell’account amministratore per gestire il locale.'}
          </p>

          <label className="field field--full">
            <span>Email amministratore</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@lamesa.it"
              autoComplete="username"
              maxLength={160}
              required
            />
          </label>
          <label className="field field--full">
            <span>Password</span>
            <div className="password-field">
              <input
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === 'setup' ? 'Almeno 10 caratteri' : 'La tua password'}
                autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
                maxLength={200}
                required
              />
              <button type="button" onClick={() => setShow((value) => !value)} aria-label={show ? 'Nascondi password' : 'Mostra password'}>
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          {mode === 'setup' && (
            <label className="field field--full">
              <span>Ripeti password</span>
              <input
                type={show ? 'text' : 'password'}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                placeholder="Ripeti la password"
                autoComplete="new-password"
                maxLength={200}
                required
              />
            </label>
          )}

          {shownError && (
            <p className="notice notice--error" role="alert">
              <AlertCircle size={17} />
              {shownError}
            </p>
          )}

          <button type="submit" className="btn btn--red btn--full btn--large" disabled={busy}>
            {busy ? (
              <>
                <Loader2 size={18} className="spin" /> Verifica in corso…
              </>
            ) : (
              <>
                {mode === 'setup' ? 'Crea account e entra' : 'Accedi al pannello'}
                <ArrowRight size={18} />
              </>
            )}
          </button>
          <p className="auth__security">
            <Lock size={14} />
            Password protetta con PBKDF2-SHA256. Sessione con cookie HttpOnly di 7 giorni. Non condividere le credenziali.
          </p>
          {mode === 'login' && (
            <p className="auth__hint">
              Password dimenticata? Per sicurezza non è recuperabile via email: può essere reimpostata solo con accesso al database.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Panoramica
// ─────────────────────────────────────────────────────────────

function OverviewTab({
  data,
  refresh,
  setTab,
  refreshing,
}: {
  data: AdminData;
  refresh: () => Promise<void>;
  setTab: (tab: Tab) => void;
  refreshing: boolean;
}) {
  const { stats, settings } = data;
  const featured = data.products.filter((product) => product.featured).slice(0, 5);

  return (
    <div className="admin-tab">
      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-card__icon stat-card__icon--ink">
            <Package size={20} />
          </span>
          <small>Prodotti in carta</small>
          <strong>{stats.productsCount}</strong>
          <span>Voci totali del catalogo</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__icon stat-card__icon--green">
            <CheckCircle2 size={20} />
          </span>
          <small>Disponibili sul sito</small>
          <strong>{stats.availableProducts}</strong>
          <span>{stats.productsCount - stats.availableProducts} nascosti dal catalogo</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__icon stat-card__icon--gold">
            <FolderPlus size={20} />
          </span>
          <small>Categorie</small>
          <strong>{stats.categoriesCount}</strong>
          <span>Sezioni del menù</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__icon stat-card__icon--red">
            <Star size={20} />
          </span>
          <small>In evidenza</small>
          <strong>{stats.featuredCount}</strong>
          <span>Segnalati in vetrina</span>
        </div>
      </div>

      <div className="admin-columns">
        <section className="admin-card">
          <header className="admin-card__head">
            <div>
              <h2>Vetrina del menù</h2>
              <p>I prodotti segnati come “in evidenza” nel catalogo.</p>
            </div>
            <button type="button" className="text-link" onClick={() => setTab('products')}>
              <span>Tutti i prodotti</span>
              <ArrowRight size={16} />
            </button>
          </header>
          {featured.length === 0 ? (
            <div className="admin-empty">
              <Star size={26} />
              <h3>Nessun prodotto in evidenza.</h3>
              <p>Apri un prodotto e attiva “Metti in evidenza” per mostrarlo qui.</p>
            </div>
          ) : (
            <div className="featured-mini">
              <div className="featured-mini__list">
                {featured.map((product) => (
                  <div key={product.id}>
                    <img src={product.image} alt="" />
                    <span>{product.name}</span>
                    <strong>{formatPrice(product.priceCents)}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="admin-side-col">
          <section className="admin-card">
            <header className="admin-card__head">
              <div>
                <h2>Azioni rapide</h2>
                <p>Le attività più comuni.</p>
              </div>
            </header>
            <div className="quick-actions">
              <button type="button" onClick={() => setTab('products')}>
                <Plus size={18} />
                <span>
                  <strong>Nuovo prodotto</strong>
                  <small>Aggiungi una voce alla carta</small>
                </span>
                <ArrowRight size={16} />
              </button>
              <button type="button" onClick={() => setTab('settings')}>
                <SettingsIcon size={18} />
                <span>
                  <strong>Contatti e orari</strong>
                  <small>Indirizzo, Discord e orari del locale</small>
                </span>
                <ArrowRight size={16} />
              </button>
              <button type="button" onClick={() => void refresh()} disabled={refreshing}>
                <RefreshCw size={18} className={refreshing ? 'spin' : undefined} />
                <span>
                  <strong>Aggiorna i dati</strong>
                  <small>Ricarica catalogo e statistiche</small>
                </span>
                <ArrowRight size={16} />
              </button>
            </div>
          </section>

          <section className="admin-card">
            <header className="admin-card__head">
              <div>
                <h2>Riferimenti del locale</h2>
                <p>Le informazioni pubblicate sul sito.</p>
              </div>
            </header>
            <ul className="reference-list">
              <li>
                <MapPin size={17} />
                <div>
                  <small>Indirizzo</small>
                  <strong>{settings.address || 'Roma, civico 208'}</strong>
                </div>
              </li>
              <li>
                <MessagesSquare size={17} />
                <div>
                  <small>Server Discord</small>
                  <a href={settings.discordServer} target="_blank" rel="noreferrer">
                    {settings.discordServer.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              </li>
              <li>
                <Star size={17} />
                <div>
                  <small>Direzione</small>
                  <strong>{settings.discordDirector} · Direttore</strong>
                  <span>{settings.discordDeputy} · Vice Direttore</span>
                </div>
              </li>
              <li>
                <Clock size={17} />
                <div>
                  <small>Orari</small>
                  <button type="button" className="text-link" onClick={() => setTab('settings')}>
                    <span>Modifica orari e contatti</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Editor prodotto
// ─────────────────────────────────────────────────────────────

function ProductEditor({
  product,
  categories,
  onClose,
  onSaved,
}: {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const [form, setForm] = useState(() => ({
    name: product?.name ?? '',
    categoryId: product?.categoryId ?? categories[0]?.id ?? '',
    groupLabel: product?.groupLabel ?? '',
    badge: product?.badge ?? '',
    price: product ? (product.priceCents / 100).toFixed(2).replace('.', ',') : '',
    description: product?.description ?? '',
    ingredients: product?.ingredients ?? '',
    image: product?.image ?? '/food/nachos.webp',
    sortOrder: String(product?.sortOrder ?? 999),
    featured: product?.featured ?? false,
    available: product?.available ?? true,
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, saving]);

  const update = <K extends keyof typeof form>(field: K, value: (typeof form)[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (error) setError('');
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const priceCents = parseEuroInput(form.price);
    if (form.name.trim().length < 2) {
      setError('Il nome del prodotto deve avere almeno 2 caratteri.');
      return;
    }
    if (!form.categoryId) {
      setError('Seleziona una categoria.');
      return;
    }
    if (!Number.isFinite(priceCents) || priceCents < 0) {
      setError('Inserisci un prezzo valido, per esempio 12,50.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      groupLabel: form.groupLabel.trim(),
      badge: form.badge.trim(),
      priceCents,
      description: form.description.trim(),
      ingredients: form.ingredients.trim(),
      image: form.image.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      featured: form.featured,
      available: form.available,
    };
    try {
      if (product) {
        await api(`/api/admin/products/${product.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        await onSaved(`“${payload.name}” aggiornato.`);
      } else {
        await api('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        await onSaved(`“${payload.name}” aggiunto al menù.`);
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Salvataggio non riuscito.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={product ? 'Modifica prodotto' : 'Nuovo prodotto'} onClick={onClose}>
      <form className="modal__panel modal__panel--wide" onSubmit={submit} onClick={(event) => event.stopPropagation()} noValidate>
        <header className="modal__head">
          <div>
            <span className="eyebrow eyebrow--plain">{product ? 'Modifica voce' : 'Nuova voce'}</span>
            <h2>{product ? product.name : 'Aggiungi un prodotto'}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Chiudi" disabled={saving}>
            ✕
          </button>
        </header>

        <div className="modal__body">
          <div className="product-form">
            <div className="product-form__main">
              <div className="form-grid">
                <label className="field field--full">
                  <span>Nome prodotto *</span>
                  <input type="text" value={form.name} onChange={(event) => update('name', event.target.value)} maxLength={100} placeholder="Es. Tacos al Pastor" required />
                </label>
                <label className="field">
                  <span>Categoria *</span>
                  <select value={form.categoryId} onChange={(event) => update('categoryId', event.target.value)}>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Prezzo (€) *</span>
                  <input type="text" inputMode="decimal" value={form.price} onChange={(event) => update('price', event.target.value)} placeholder="12,50" required />
                </label>
                <label className="field">
                  <span>Gruppo / sottosezione</span>
                  <input type="text" value={form.groupLabel} onChange={(event) => update('groupLabel', event.target.value)} maxLength={60} placeholder="Es. Dalla griglia" />
                </label>
                <label className="field">
                  <span>Etichetta (badge)</span>
                  <input type="text" value={form.badge} onChange={(event) => update('badge', event.target.value)} maxLength={40} placeholder="Es. Signature" />
                </label>
                <label className="field field--full">
                  <span>Descrizione breve</span>
                  <textarea value={form.description} onChange={(event) => update('description', event.target.value)} rows={2} maxLength={600} placeholder="La descrizione mostrata sotto il nome" />
                </label>
                <label className="field field--full">
                  <span>Ingredienti</span>
                  <textarea value={form.ingredients} onChange={(event) => update('ingredients', event.target.value)} rows={3} maxLength={600} placeholder="Elenca gli ingredienti principali" />
                </label>
                <label className="field field--full">
                  <span>Immagine (percorso locale o URL https)</span>
                  <input
                    type="text"
                    list="food-images"
                    value={form.image}
                    onChange={(event) => update('image', event.target.value)}
                    maxLength={500}
                    placeholder="/food/nome-file.webp"
                  />
                  <datalist id="food-images">
                    {FOOD_IMAGES.map((image) => (
                      <option key={image} value={image} />
                    ))}
                  </datalist>
                </label>
                <label className="field">
                  <span>Ordine di visualizzazione</span>
                  <input type="number" min={0} max={100000} value={form.sortOrder} onChange={(event) => update('sortOrder', event.target.value)} />
                </label>
                <div className="field field--checks">
                  <label className="check">
                    <input type="checkbox" checked={form.featured} onChange={(event) => update('featured', event.target.checked)} />
                    <span>Metti in evidenza</span>
                  </label>
                  <label className="check">
                    <input type="checkbox" checked={form.available} onChange={(event) => update('available', event.target.checked)} />
                    <span>Disponibile nel catalogo</span>
                  </label>
                </div>
              </div>
            </div>
            <aside className="product-form__preview">
              <span className="field__label">Anteprima immagine</span>
              <div className="image-preview">
                {form.image ? (
                  <img
                    src={form.image}
                    alt="Anteprima del prodotto"
                    onError={(event) => {
                      (event.currentTarget as HTMLImageElement).style.opacity = '0';
                    }}
                  />
                ) : (
                  <ImageIcon size={28} />
                )}
              </div>
              <p>Usa una foto della libreria locale <code>/food/…</code> oppure incolla un URL <code>https://</code>. Le foto sono illustrative.</p>
              <div className="library-strip" aria-hidden="true">
                {FOOD_IMAGES.slice(0, 8).map((image) => (
                  <button type="button" key={image} onClick={() => update('image', image)} tabIndex={-1}>
                    <img src={image} alt="" />
                  </button>
                ))}
              </div>
            </aside>
          </div>
          {error && (
            <p className="notice notice--error" role="alert">
              <AlertCircle size={17} /> {error}
            </p>
          )}
        </div>

        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Annulla
          </button>
          <button type="submit" className="btn btn--red" disabled={saving}>
            {saving ? (
              <>
                <Loader2 size={17} className="spin" /> Salvataggio…
              </>
            ) : (
              <>
                <Check size={17} /> {product ? 'Salva modifiche' : 'Aggiungi prodotto'}
              </>
            )}
          </button>
        </footer>
      </form>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Prodotti
// ─────────────────────────────────────────────────────────────

function ProductsTab({ data, refresh, showNotice }: { data: AdminData; refresh: () => Promise<void>; showNotice: ShowNotice }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('tutte');
  const [editor, setEditor] = useState<{ product: Product | null } | null>(null);
  const [busyId, setBusyId] = useState('');

  const categoryName = useMemo(() => new Map(data.categories.map((category) => [category.id, category.name])), [data.categories]);
  const categoryOrder = useMemo(() => new Map(data.categories.map((category) => [category.id, category.sortOrder])), [data.categories]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...data.products]
      .sort((a, b) => {
        const byCategory = (categoryOrder.get(a.categoryId) ?? 999) - (categoryOrder.get(b.categoryId) ?? 999);
        return byCategory !== 0 ? byCategory : a.sortOrder - b.sortOrder;
      })
      .filter((product) => {
        const matchesCategory = categoryFilter === 'tutte' || product.categoryId === categoryFilter;
        const haystack = `${product.name} ${product.description} ${product.groupLabel} ${product.badge}`.toLowerCase();
        return matchesCategory && (!query || haystack.includes(query));
      });
  }, [data.products, categoryFilter, search, categoryOrder]);

  const toggleAvailability = async (product: Product) => {
    setBusyId(product.id);
    try {
      await api(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...product, available: !product.available }),
      });
      await refresh();
      showNotice('ok', `“${product.name}” è ora ${product.available ? 'nascosto dal catalogo' : 'visibile nel catalogo'}.`);
    } catch (error) {
      showNotice('error', error instanceof Error ? error.message : 'Modifica non riuscita.');
    } finally {
      setBusyId('');
    }
  };

  const removeProduct = async (product: Product) => {
    const confirmed = window.confirm(`Eliminare definitivamente “${product.name}” dal menù? L’operazione non si può annullare.`);
    if (!confirmed) return;
    setBusyId(product.id);
    try {
      await api(`/api/admin/products/${product.id}`, { method: 'DELETE' });
      await refresh();
      showNotice('ok', `“${product.name}” è stato eliminato.`);
    } catch (error) {
      showNotice('error', error instanceof Error ? error.message : 'Eliminazione non riuscita.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="admin-tab">
      <div className="admin-toolbar">
        <div className="admin-toolbar__filters">
          <label className="search-field">
            <Search size={17} />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cerca prodotto" aria-label="Cerca prodotto" />
          </label>
          <label className="select-field">
            <span className="sr-only">Filtra per categoria</span>
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option value="tutte">Tutte le categorie</option>
              {data.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="button" className="btn btn--red" onClick={() => setEditor({ product: null })}>
          <Plus size={17} /> Nuovo prodotto
        </button>
      </div>

      <div className="admin-card admin-card--flush">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Prodotto</th>
                <th>Categoria</th>
                <th>Prezzo</th>
                <th>Nel catalogo</th>
                <th aria-label="Azioni" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((product) => (
                <tr key={product.id} className={cx(busyId === product.id && 'is-busy')}>
                  <td>
                    <div className="admin-product">
                      <img src={product.image} alt="" loading="lazy" />
                      <div>
                        <strong>{product.name}</strong>
                        <span>
                          {product.groupLabel || categoryName.get(product.categoryId) || '—'}
                          {product.featured ? ' · in evidenza' : ''}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td data-label="Categoria">{categoryName.get(product.categoryId) ?? product.categoryId}</td>
                  <td data-label="Prezzo">
                    <strong>{formatPrice(product.priceCents)}</strong>
                  </td>
                  <td data-label="Nel catalogo">
                    <button
                      type="button"
                      className={cx('switch', product.available && 'is-on')}
                      role="switch"
                      aria-checked={product.available}
                      aria-label={`Disponibilità nel catalogo di ${product.name}`}
                      onClick={() => void toggleAvailability(product)}
                      disabled={busyId === product.id}
                    >
                      <span />
                    </button>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button type="button" className="icon-button" onClick={() => setEditor({ product })} aria-label={`Modifica ${product.name}`}>
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        className="icon-button icon-button--danger"
                        onClick={() => void removeProduct(product)}
                        aria-label={`Elimina ${product.name}`}
                        disabled={busyId === product.id}
                      >
                        {busyId === product.id ? <Loader2 size={17} className="spin" /> : <Trash2 size={17} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="admin-empty">
            <Package size={26} />
            <h3>Nessun prodotto trovato.</h3>
            <p>Modifica la ricerca o aggiungi una nuova voce al menù.</p>
          </div>
        )}
      </div>
      <p className="admin-hint">
        <Package size={15} />
        {filtered.length} di {data.products.length} prodotti visualizzati. Le modifiche a prezzi, foto e disponibilità sono immediate sul sito.
      </p>

      {editor && (
        <ProductEditor
          product={editor.product}
          categories={data.categories}
          onClose={() => setEditor(null)}
          onSaved={async (message) => {
            setEditor(null);
            await refresh();
            showNotice('ok', message);
          }}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Categorie
// ─────────────────────────────────────────────────────────────

function CategoryRow({
  category,
  productCount,
  onSave,
  onDelete,
  busy,
}: {
  category: Category;
  productCount: number;
  onSave: (id: string, payload: { name: string; subtitle: string; sortOrder: number }) => Promise<void>;
  onDelete: (category: Category) => Promise<void>;
  busy: boolean;
}) {
  const [name, setName] = useState(category.name);
  const [subtitle, setSubtitle] = useState(category.subtitle);
  const [sortOrder, setSortOrder] = useState(String(category.sortOrder));

  return (
    <div className="category-row">
      <div className="category-row__fields">
        <label className="field">
          <span>Nome categoria</span>
          <input type="text" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} />
        </label>
        <label className="field">
          <span>Sottotitolo</span>
          <input type="text" value={subtitle} onChange={(event) => setSubtitle(event.target.value)} maxLength={100} />
        </label>
        <label className="field field--small">
          <span>Ordine</span>
          <input type="number" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} min={0} max={100000} />
        </label>
      </div>
      <div className="category-row__aside">
        <span>{productCount} {productCount === 1 ? 'prodotto' : 'prodotti'}</span>
        <div>
          <button
            type="button"
            className="btn btn--ink btn--small"
            disabled={busy}
            onClick={() => void onSave(category.id, { name: name.trim(), subtitle: subtitle.trim(), sortOrder: Number(sortOrder) || 0 })}
          >
            <Check size={15} /> Salva
          </button>
          <button
            type="button"
            className="icon-button icon-button--danger"
            disabled={busy}
            onClick={() => void onDelete(category)}
            aria-label={`Elimina categoria ${category.name}`}
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}

function CategoriesTab({ data, refresh, showNotice }: { data: AdminData; refresh: () => Promise<void>; showNotice: ShowNotice }) {
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [sortOrder, setSortOrder] = useState('');
  const [busyId, setBusyId] = useState('');
  const [creating, setCreating] = useState(false);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of data.products) map.set(product.categoryId, (map.get(product.categoryId) ?? 0) + 1);
    return map;
  }, [data.products]);

  const createCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      showNotice('error', 'Il nome della categoria deve avere almeno 2 caratteri.');
      return;
    }
    setCreating(true);
    try {
      await api('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          subtitle: subtitle.trim(),
          sortOrder: Number(sortOrder) || Math.max(0, ...data.categories.map((category) => category.sortOrder)) + 1,
        }),
      });
      setName('');
      setSubtitle('');
      setSortOrder('');
      await refresh();
      showNotice('ok', 'Nuova categoria creata.');
    } catch (error) {
      showNotice('error', error instanceof Error ? error.message : 'Creazione non riuscita.');
    } finally {
      setCreating(false);
    }
  };

  const saveCategory = async (id: string, payload: { name: string; subtitle: string; sortOrder: number }) => {
    if (payload.name.length < 2) {
      showNotice('error', 'Il nome della categoria deve avere almeno 2 caratteri.');
      return;
    }
    setBusyId(id);
    try {
      await api(`/api/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      await refresh();
      showNotice('ok', 'Categoria aggiornata.');
    } catch (error) {
      showNotice('error', error instanceof Error ? error.message : 'Modifica non riuscita.');
    } finally {
      setBusyId('');
    }
  };

  const deleteCategory = async (category: Category) => {
    if (!window.confirm(`Eliminare la categoria “${category.name}”? Puoi farlo solo se non contiene prodotti.`)) return;
    setBusyId(category.id);
    try {
      await api(`/api/admin/categories/${category.id}`, { method: 'DELETE' });
      await refresh();
      showNotice('ok', 'Categoria eliminata.');
    } catch (error) {
      showNotice('error', error instanceof Error ? error.message : 'Eliminazione non riuscita.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="admin-tab">
      <form className="admin-card" onSubmit={createCategory}>
        <header className="admin-card__head">
          <div>
            <h2>Nuova categoria</h2>
            <p>Crea una nuova sezione del menù; poi potrai aggiungerle dei prodotti.</p>
          </div>
        </header>
        <div className="category-create">
          <label className="field">
            <span>Nome *</span>
            <input type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="Es. Brunch" maxLength={60} />
          </label>
          <label className="field">
            <span>Sottotitolo</span>
            <input type="text" value={subtitle} onChange={(event) => setSubtitle(event.target.value)} placeholder="Es. La domenica fino alle 15" maxLength={100} />
          </label>
          <label className="field field--small">
            <span>Ordine</span>
            <input type="number" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} placeholder="11" min={0} max={100000} />
          </label>
          <button type="submit" className="btn btn--red" disabled={creating}>
            {creating ? <Loader2 size={17} className="spin" /> : <FolderPlus size={17} />}
            Aggiungi
          </button>
        </div>
      </form>

      <div className="category-list">
        {[...data.categories]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              productCount={counts.get(category.id) ?? 0}
              onSave={saveCategory}
              onDelete={deleteCategory}
              busy={busyId === category.id}
            />
          ))}
      </div>
      <p className="admin-hint">
        <AlertCircle size={15} /> Una categoria con prodotti non può essere eliminata: sposta prima i prodotti in un’altra sezione.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Contatti, orari e Discord
// ─────────────────────────────────────────────────────────────

function SettingsForm({ data, refresh, showNotice }: { data: AdminData; refresh: () => Promise<void>; showNotice: ShowNotice }) {
  const [form, setForm] = useState<Settings>(() => cloneSettings(data.settings));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(cloneSettings(data.settings));
  }, [data.settings]);

  const update = <K extends keyof Settings>(field: K, value: Settings[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const updateHour = (index: number, field: 'day' | 'hours', value: string) => {
    setForm((current) => ({
      ...current,
      hours: current.hours.map((entry, entryIndex) => (entryIndex === index ? { ...entry, [field]: value } : entry)),
    }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^https:\/\/(discord\.gg|discord\.com)\/[^\s]+$/i.test(form.discordServer.trim())) {
      showNotice('error', 'Inserisci un invito Discord valido (per esempio https://discord.gg/…).');
      return;
    }
    if (!form.hours.some((entry) => entry.day.trim().length > 0)) {
      showNotice('error', 'Inserisci almeno un orario di apertura.');
      return;
    }
    setSaving(true);
    try {
      await api('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          hours: form.hours
            .map((entry) => ({ day: entry.day.trim(), hours: entry.hours.trim() }))
            .filter((entry) => entry.day.length > 0),
        }),
      });
      await refresh();
      showNotice('ok', 'Contatti, orari e Discord aggiornati.');
    } catch (error) {
      showNotice('error', error instanceof Error ? error.message : 'Salvataggio non riuscito.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="admin-tab settings-form" onSubmit={submit} noValidate>
      <section className="admin-card">
        <header className="admin-card__head">
          <div>
            <h2>Identità del locale</h2>
            <p>Nome e descrizione breve usati nelle comunicazioni del sito.</p>
          </div>
        </header>
        <div className="form-grid">
          <label className="field">
            <span>Nome locale</span>
            <input type="text" value={form.restaurantName} onChange={(event) => update('restaurantName', event.target.value)} maxLength={60} />
          </label>
          <label className="field">
            <span>Tagline</span>
            <input type="text" value={form.tagline} onChange={(event) => update('tagline', event.target.value)} maxLength={80} />
          </label>
        </div>
      </section>

      <section className="admin-card">
        <header className="admin-card__head">
          <div>
            <h2>Indirizzo e note</h2>
            <p>Queste informazioni compaiono nella sezione “Dove siamo”, nel footer e nel riquadro Discord.</p>
          </div>
        </header>
        <div className="form-grid">
          <label className="field field--full">
            <span>Indirizzo</span>
            <input type="text" value={form.address} onChange={(event) => update('address', event.target.value)} maxLength={240} placeholder="Roma, civico 208" />
          </label>
          <label className="field field--full">
            <span>Nota per feste, eventi e consegne a domicilio</span>
            <input type="text" value={form.deliveryNote} onChange={(event) => update('deliveryNote', event.target.value)} maxLength={200} placeholder="Per feste, eventi e consegne a domicilio scrivici su Discord." />
          </label>
        </div>
        <p className="admin-hint">
          <AlertCircle size={15} /> Sulla mappa ER:LC il locale è segnato come “La Mesa Restaurant” (mappa autunno 2026): il segnaposto sulla mappa non cambia con l’indirizzo. Il sito non gestisce ordini online.
        </p>
      </section>

      <section className="admin-card">
        <header className="admin-card__head">
          <div>
            <h2>Contatti Discord</h2>
            <p>Invito al server e referenti diretti mostrati nella sezione Contatti.</p>
          </div>
        </header>
        <div className="form-grid">
          <label className="field field--full">
            <span>Invito al server Discord (URL https)</span>
            <input
              type="url"
              value={form.discordServer}
              onChange={(event) => update('discordServer', event.target.value)}
              maxLength={300}
              placeholder="https://discord.gg/…"
            />
          </label>
          <label className="field">
            <span>Direttore (username Discord)</span>
            <input type="text" value={form.discordDirector} onChange={(event) => update('discordDirector', event.target.value)} maxLength={60} placeholder="kakazzoo" />
          </label>
          <label className="field">
            <span>Vice Direttore (username Discord)</span>
            <input type="text" value={form.discordDeputy} onChange={(event) => update('discordDeputy', event.target.value)} maxLength={60} placeholder="Best.pavel" />
          </label>
        </div>
        <p className="admin-hint">
          <MessagesSquare size={15} /> Gli username vengono mostrati senza la chiocciola; è possibile copiarli con un clic dalla sezione Contatti del sito.
        </p>
      </section>

      <section className="admin-card">
        <header className="admin-card__head">
          <div>
            <h2>Orari di apertura</h2>
            <p>Puoi indicare più fasce nello stesso giorno, per esempio “12:30 – 15:00 · 18:30 – 00:30”.</p>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => update('hours', [...form.hours, { day: 'Nuovo giorno', hours: '18:30 – 23:30' }])}
          >
            <Plus size={15} /> Aggiungi riga
          </button>
        </header>
        <div className="hours-editor">
          {form.hours.map((entry, index) => (
            <div className="hours-row" key={`${index}-${entry.day}`}>
              <label className="field field--small">
                <span>Giorno</span>
                <input type="text" value={entry.day} onChange={(event) => updateHour(index, 'day', event.target.value)} maxLength={24} />
              </label>
              <label className="field">
                <span>Orario</span>
                <input type="text" value={entry.hours} onChange={(event) => updateHour(index, 'hours', event.target.value)} maxLength={60} />
              </label>
              <button
                type="button"
                className="icon-button icon-button--danger"
                onClick={() => update('hours', form.hours.filter((_, entryIndex) => entryIndex !== index))}
                aria-label={`Rimuovi ${entry.day}`}
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
        </div>
        <p className="admin-hint">
          <Clock size={15} /> Gli orari sono dati di esempio mostrati sul sito e possono essere aggiornati quando vuoi.
        </p>
      </section>

      <div className="settings-save">
        <button type="button" className="btn btn--ghost" onClick={() => setForm(cloneSettings(data.settings))} disabled={saving}>
          Annulla modifiche
        </button>
        <button type="submit" className="btn btn--red btn--large" disabled={saving}>
          {saving ? (
            <>
              <Loader2 size={18} className="spin" /> Salvataggio…
            </>
          ) : (
            <>
              <Check size={18} /> Salva impostazioni
            </>
          )}
        </button>
      </div>
    </form>
  );
}

// ─────────────────────────────────────────────────────────────
// Pannello principale
// ─────────────────────────────────────────────────────────────

export default function Admin({ onNavigateHome }: Props) {
  const [stage, setStage] = useState<Stage>('loading');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [checkError, setCheckError] = useState('');

  const showNotice: ShowNotice = useCallback((type, text) => setNotice({ type, text }), []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const loadData = useCallback(async () => {
    const next = await api<AdminData>('/api/admin/data');
    setData(next);
    setStage('ready');
  }, []);

  const handleAuthError = useCallback((error: unknown) => {
    const status = (error as ApiError | undefined)?.status;
    if (status === 401) {
      setData(null);
      setStage('login');
      setAuthError('La sessione è scaduta. Accedi di nuovo.');
      return;
    }
    showNotice('error', error instanceof Error ? error.message : 'Operazione non riuscita.');
  }, [showNotice]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadData();
    } catch (error) {
      handleAuthError(error);
    } finally {
      setRefreshing(false);
    }
  }, [loadData, handleAuthError]);

  const checkSession = useCallback(async () => {
    setStage('loading');
    setCheckError('');
    try {
      const status = await api<{ configured: boolean; authenticated: boolean }>('/api/admin/status');
      if (status.authenticated) {
        await loadData();
      } else {
        setStage(status.configured ? 'login' : 'setup');
      }
    } catch (error) {
      setCheckError(error instanceof Error ? error.message : 'Impossibile verificare lo stato del pannello.');
      setStage('error');
    }
  }, [loadData]);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const submitAuth = async ({ email, password }: { email: string; password: string }) => {
    setAuthBusy(true);
    setAuthError('');
    try {
      if (stage === 'setup') {
        await api('/api/admin/setup', { method: 'POST', body: JSON.stringify({ email, password }) });
      } else {
        await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      }
      await loadData();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Accesso non riuscito.');
    } finally {
      setAuthBusy(false);
    }
  };

  const logout = async () => {
    try {
      await api('/api/admin/logout', { method: 'POST' });
    } catch {
      // La sessione locale viene comunque chiusa.
    }
    setData(null);
    setTab('overview');
    setAuthError('');
    setStage('login');
  };

  if (stage === 'loading') {
    return (
      <div className="admin-gate">
        <img src="/logo.png" alt="La Mesa Mexican Restaurant" />
        <Loading label="Verifica della sessione…" />
      </div>
    );
  }

  if (stage === 'error') {
    return (
      <div className="admin-gate">
        <img src="/logo.png" alt="La Mesa Mexican Restaurant" />
        <h1>Pannello momentaneamente non disponibile.</h1>
        <p>{checkError}</p>
        <div className="admin-gate__actions">
          <button type="button" className="btn btn--red" onClick={() => void checkSession()}>
            <RefreshCw size={17} /> Riprova
          </button>
          <button type="button" className="btn btn--ghost" onClick={onNavigateHome}>
            <ArrowLeft size={17} /> Torna al sito
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'setup' || stage === 'login' || !data) {
    return <AdminAuth mode={stage === 'setup' ? 'setup' : 'login'} busy={authBusy} error={authError} onSubmit={submitAuth} />;
  }

  const tabMeta = TAB_META[tab];
  const tabIcons: Record<Tab, React.ReactNode> = {
    overview: <LayoutDashboard size={19} />,
    products: <Package size={19} />,
    categories: <FolderPlus size={19} />,
    settings: <SettingsIcon size={19} />,
  };

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <button type="button" className="admin-side__brand" onClick={onNavigateHome} aria-label="Torna al sito La Mesa">
          <img src="/logo.png" alt="La Mesa Mexican Restaurant" />
        </button>
        <span className="admin-side__caption">Pannello di controllo</span>
        <nav className="admin-nav" aria-label="Sezioni pannello amministrativo">
          {(['overview', 'products', 'categories', 'settings'] as Tab[]).map((item) => (
            <button
              type="button"
              key={item}
              className={cx('admin-nav__item', tab === item && 'is-active')}
              onClick={() => setTab(item)}
              aria-current={tab === item ? 'page' : undefined}
            >
              {tabIcons[item]}
              <span>{TAB_META[item].label}</span>
              {item === 'products' && <b className="is-neutral">{data.stats.productsCount}</b>}
              {item === 'categories' && <b className="is-neutral">{data.stats.categoriesCount}</b>}
            </button>
          ))}
        </nav>
        <div className="admin-side__foot">
          <div className="admin-side__user">
            <span className="admin-side__avatar"><Lock size={15} /></span>
            <div>
              <strong>Amministratore</strong>
              <small>{data.admin.email}</small>
            </div>
          </div>
          <button type="button" className="admin-side__link" onClick={onNavigateHome}>
            <ArrowLeft size={17} /> Vai al sito
          </button>
          <button type="button" className="admin-side__link admin-side__link--danger" onClick={() => void logout()}>
            <LogOut size={17} /> Esci
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-head">
          <div>
            <span className="eyebrow eyebrow--plain">La Mesa · amministrazione</span>
            <h1>{tabMeta.title}</h1>
            <p>{tabMeta.subtitle}</p>
          </div>
          <button type="button" className="btn btn--ghost btn--small" onClick={() => void refresh()} disabled={refreshing}>
            <RefreshCw size={16} className={refreshing ? 'spin' : undefined} />
            Aggiorna
          </button>
        </header>

        {tab === 'overview' && <OverviewTab data={data} refresh={refresh} setTab={setTab} refreshing={refreshing} />}
        {tab === 'products' && <ProductsTab data={data} refresh={refresh} showNotice={showNotice} />}
        {tab === 'categories' && <CategoriesTab data={data} refresh={refresh} showNotice={showNotice} />}
        {tab === 'settings' && <SettingsForm data={data} refresh={refresh} showNotice={showNotice} />}
      </div>

      {notice && (
        <div className={cx('admin-toast', notice.type === 'error' && 'admin-toast--error')} role="status" aria-live="polite">
          {notice.type === 'ok' ? <CheckCircle2 size={19} /> : <AlertCircle size={19} />}
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Chiudi notifica">
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
