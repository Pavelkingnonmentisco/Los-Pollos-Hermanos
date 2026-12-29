import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Asterisk,
  CalendarHeart,
  Check,
  ChefHat,
  Clock,
  Copy,
  ExternalLink,
  Flame,
  Gamepad2,
  Leaf,
  Map as MapIcon,
  MapPin,
  Menu as MenuIcon,
  MessagesSquare,
  PartyPopper,
  Quote,
  RefreshCw,
  Sparkles,
  Star,
  Store,
  Truck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import ErlcMap from '../components/ErlcMap';
import HeroScene from '../components/HeroScene';
import Lightbox, { type LightboxItem } from '../components/Lightbox';
import ProductCard from '../components/ProductCard';
import { demoReviews, galleryItems, menuSheets } from '../data/seed';
import { api, cx, formatPrice } from '../lib/format';
import type { MenuPayload, Product, Settings } from '../types';

type Props = { onNavigateAdmin: () => void };

const PAPEL_COLORS = ['#de3b2f', '#f3b22c', '#3c7a4a', '#fff4df', '#d64a82'];
const NAV_LINKS = [
  { href: '#menu', label: 'Il menù' },
  { href: '#exclusive', label: 'Exclusive' },
  { href: '#chi-siamo', label: 'Chi siamo' },
  { href: '#galleria', label: 'Galleria' },
  { href: '#recensioni', label: 'Recensioni' },
  { href: '#contatti', label: 'Contatti' },
];

const EXCLUSIVE_GROUP_META: Record<string, { key: string; title: string; intro: string }> = {
  'Bottiglie da collezione': {
    key: 'collezione',
    title: 'Collezione',
    intro: 'Bottiglie da collezione, servite al tavolo.',
  },
  'Alta cucina': {
    key: 'alta-cucina',
    title: 'Alta cucina',
    intro: 'Piatti di alta cucina, fuori dalla carta.',
  },
  Esperienze: {
    key: 'esperienze',
    title: 'Esperienze',
    intro: 'Serate su misura, in sala riservata.',
  },
};

function slugifyLabel(label: string): string {
  return (
    label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'exclusive'
  );
}

function scrollToMenu() {
  document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function LegalModal({
  kind,
  settings,
  onClose,
}: {
  kind: 'privacy' | 'cookie';
  settings: Settings;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div className="legal" role="dialog" aria-modal="true" aria-label={kind === 'privacy' ? 'Privacy Policy' : 'Cookie Policy'} onClick={onClose}>
      <article className="legal__panel" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="legal__close" onClick={onClose} aria-label="Chiudi">
          <X size={21} />
        </button>
        <span className="eyebrow eyebrow--plain">La Mesa · informative</span>
        <h2>{kind === 'privacy' ? 'Privacy Policy' : 'Cookie Policy'}</h2>
        {kind === 'privacy' ? (
          <>
            <p>
              Questo sito è un catalogo informativo di {settings.restaurantName}, locale gestito all’interno
              dell’esperienza Roleplay su Roblox (ER:LC). Il sito non raccoglie dati personali tramite moduli, non
              gestisce ordini online e non richiede la creazione di account per i visitatori.
            </p>
            <p>
              Le richieste per feste, eventi o consegne a domicilio vengono gestite direttamente sul server Discord
              indicato nella sezione Contatti. I messaggi, gli username e i dati condivisi su Discord sono trattati
              secondo le condizioni e l’informativa privacy di Discord, non del sito.
            </p>
            <p>
              L’area riservata è protetta da un cookie tecnico di sessione (vedi Cookie Policy) e non contiene dati
              dei visitatori. Per informazioni sul trattamento dei dati relativi alla comunità è possibile contattare
              la direzione tramite il server Discord: {settings.discordDirector} (Direttore) e {settings.discordDeputy}{' '}
              (Vice Direttore).
            </p>
            <p>
              Questa informativa è un modello di base da adattare al titolare effettivo e ai servizi eventualmente
              collegati prima della pubblicazione definitiva.
            </p>
          </>
        ) : (
          <>
            <p>
              Il sito non utilizza cookie pubblicitari, di profilazione o strumenti di analytics di terze parti.
            </p>
            <p>
              <strong>Cookie tecnico di sessione.</strong> Il pannello amministrativo imposta un cookie HttpOnly
              chiamato <code>lm_session</code>, necessario per mantenere l’accesso riservato e non utilizzato per
              finalità di marketing.
            </p>
            <p>
              <strong>Archivio locale del browser.</strong> Il sito pubblico non salva dati nel browser e non utilizza
              carrelli o archivi locali. La mappa interattiva carica i riquadri panoramici dalla stessa origine del
              sito; per il dettaglio fuori dall’area di La Mesa può richiedere immagini a ER:LC Tools (erlc-tools.com).
            </p>
            <p>
              Se in futuro verranno aggiunti servizi di terze parti (pagamenti, statistiche o recensioni esterne), la
              presente policy dovrà essere aggiornata e, ove necessario, raccogliere il consenso dell’utente.
            </p>
          </>
        )}
      </article>
    </div>
  );
}

export default function Home({ onNavigateAdmin }: Props) {
  const [menu, setMenu] = useState<MenuPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);
  const [legal, setLegal] = useState<'privacy' | 'cookie' | null>(null);
  const [copied, setCopied] = useState('');
  const heroRef = useRef<HTMLElement>(null);
  const toastTimer = useRef<number | null>(null);

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const payload = await api<MenuPayload>('/api/menu');
      setMenu(payload);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Impossibile caricare il menù.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -7% 0px', threshold: 0.08 },
    );
    elements.forEach((element) => {
      if (!element.classList.contains('is-visible')) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [menu, activeCategory]);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (window.scrollY > window.innerHeight * 1.3) return;
      hero.style.setProperty('--hero-shift', `${Math.min(window.scrollY, 900)}px`);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const close = () => setMobileOpen(false);
    window.addEventListener('resize', close);
    return () => window.removeEventListener('resize', close);
  }, [mobileOpen]);

  const settings = menu?.settings;
  const categories = useMemo(
    () => (menu ? [...menu.categories].sort((a, b) => a.sortOrder - b.sortOrder) : []),
    [menu],
  );
  const products = useMemo(
    () => (menu ? menu.products.filter((product) => product.available) : []),
    [menu],
  );
  const categoryName = useMemo(() => new Map(categories.map((category) => [category.id, category.name])), [categories]);

  // La carta ordinaria esclude l’Exclusive, che ha una sezione dedicata.
  const menuCategories = useMemo(() => categories.filter((category) => category.id !== 'exclusive'), [categories]);
  const regularProducts = useMemo(() => products.filter((product) => product.categoryId !== 'exclusive'), [products]);
  const exclusiveProducts = useMemo(
    () => products.filter((product) => product.categoryId === 'exclusive'),
    [products],
  );

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'all') return regularProducts;
    return regularProducts.filter((product) => product.categoryId === activeCategory);
  }, [regularProducts, activeCategory]);

  const featuredProduct = useMemo(() => {
    return products.find((product) => product.id === 'fajitas-de-pollo') ?? products.find((product) => product.featured) ?? null;
  }, [products]);
  const exclusiveGroups = useMemo(() => {
    const groups = new Map<string, Product[]>();
    for (const product of exclusiveProducts) {
      const label = product.groupLabel || 'Exclusive';
      const list = groups.get(label);
      if (list) list.push(product);
      else groups.set(label, [product]);
    }
    return Array.from(groups, ([label, items]) => {
      const meta = EXCLUSIVE_GROUP_META[label] ?? {
        key: slugifyLabel(label),
        title: label,
        intro: 'Proposte fuori carta, disponibili su richiesta.',
      };
      return { ...meta, label, items };
    });
  }, [exclusiveProducts]);
  const activeCategoryInfo = menuCategories.find((category) => category.id === activeCategory) ?? null;

  const showToast = (message: string) => {
    const element = document.getElementById('menu-toast');
    if (!element) return;
    element.textContent = message;
    element.classList.add('is-visible');
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => element.classList.remove('is-visible'), 1900);
  };

  const copyUsername = async (username: string) => {
    try {
      await navigator.clipboard.writeText(username);
      setCopied(username);
      showToast(`Username ${username} copiato`);
      window.setTimeout(() => setCopied(''), 1800);
    } catch {
      showToast(`Copia manualmente lo username: ${username}`);
    }
  };

  const openOriginalMenu = () => {
    setLightbox({
      items: menuSheets.map((sheet) => ({ src: sheet.src, title: sheet.title, caption: sheet.caption })),
      index: 0,
    });
  };

  const openGallery = (index: number) => {
    setLightbox({
      items: galleryItems.map((item) => ({ src: item.src, title: item.title, caption: item.tag })),
      index,
    });
  };

  const goToCategory = (id: string) => {
    setActiveCategory(id);
    window.setTimeout(scrollToMenu, 30);
  };

  if (loading && !menu) {
    return (
      <div className="page-loading">
        <img src="/logo.png" alt="La Mesa Mexican Restaurant" />
        <span className="page-loading__bar" aria-hidden="true" />
        <p>Prepariamo la mesa…</p>
      </div>
    );
  }

  if (loadError || !menu || !settings) {
    return (
      <div className="page-error">
        <img src="/logo.png" alt="La Mesa Mexican Restaurant" />
        <h1>La cucina è un attimo impegnata.</h1>
        <p>{loadError || 'Non riusciamo a caricare il menù in questo momento.'}</p>
        <button type="button" className="btn btn--red" onClick={() => void loadMenu()}>
          <RefreshCw size={17} />
          Riprova
        </button>
      </div>
    );
  }

  const todayLabel = new Intl.DateTimeFormat('it-IT', { weekday: 'long' }).format(new Date());
  const normalizedToday = todayLabel.charAt(0).toUpperCase() + todayLabel.slice(1);
  const discordContacts = [
    { name: settings.discordDirector, role: 'Direttore', note: 'Direzione e organizzazione eventi' },
    { name: settings.discordDeputy, role: 'Vice Direttore', note: 'Richieste, feste e consegne a domicilio' },
  ];

  return (
    <div className="site" id="top">
      <div className="topbar">
        <div className="container topbar__inner">
          <span>
            <Gamepad2 size={13} />
            Mexican restaurant & cocktail bar · ER:LC Roleplay
          </span>
          <span className="topbar__right">
            <span>Roma, civico 208</span>
            <span className="topbar__dot" />
            <a href={settings.discordServer} target="_blank" rel="noreferrer">
              Entra nel Discord
            </a>
          </span>
        </div>
      </div>

      <header className={cx('header', scrolled && 'is-scrolled')}>
        <div className="container header__inner">
          <a href="#top" className="brand" aria-label="La Mesa Mexican Restaurant, torna all’inizio">
            <img src="/logo.png" alt="La Mesa Mexican Restaurant" width="720" height="504" />
          </a>
          <nav className="nav" aria-label="Navigazione principale">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
          <div className="header__actions">
            <a className="btn btn--red btn--small header__order" href="#contatti">
              <MessagesSquare size={16} />
              Contattaci
            </a>
            <button
              type="button"
              className="header__burger"
              aria-label={mobileOpen ? 'Chiudi menu di navigazione' : 'Apri menu di navigazione'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((value) => !value)}
            >
              {mobileOpen ? <X size={23} /> : <MenuIcon size={23} />}
            </button>
          </div>
        </div>
        {mobileOpen && (
          <div className="mobile-nav">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setMobileOpen(false)}>
                {link.label}
                <ArrowRight size={17} />
              </a>
            ))}
            <a
              className="btn btn--red btn--full"
              href={settings.discordServer}
              target="_blank"
              rel="noreferrer"
              onClick={() => setMobileOpen(false)}
            >
              <MessagesSquare size={17} />
              Scrivici su Discord
            </a>
          </div>
        )}
      </header>

      <main>
        <section className="hero" ref={heroRef} aria-labelledby="hero-title">
          <div className="papel" aria-hidden="true">
            {Array.from({ length: 18 }).map((_, index) => (
              <span key={index} style={{ background: PAPEL_COLORS[index % PAPEL_COLORS.length] }} />
            ))}
          </div>

          <div className="container hero__grid">
            <div className="hero__copy">
              <div className="hero__logo" data-reveal>
                <img src="/logo.png" alt="La Mesa Mexican Restaurant" width="720" height="504" />
              </div>
              <span className="hero__eyebrow" data-reveal>
                <Sparkles size={15} />
                Messico autentico, servito con passione
              </span>
              <h1 id="hero-title" data-reveal>
                Il vero <em>gusto</em> del Messico.
              </h1>
              <p className="hero__sub" data-reveal>
                Un’esplosione di sapori, passione e tradizione. Dalla griglia al bicchiere, ogni dettaglio è pensato per
                farti tornare a La Mesa. Ci trovi a Roma, civico 208.
              </p>
              <div className="hero__cta" data-reveal>
                <button type="button" className="btn btn--ink btn--large" onClick={scrollToMenu}>
                  Scopri il menù
                  <ArrowDown size={19} />
                </button>
                <a className="btn btn--ghost btn--large" href="#contatti">
                  Parla con noi
                  <ArrowUpRight size={19} />
                </a>
              </div>
              <ul className="hero__points" data-reveal>
                <li>
                  <ChefHat size={18} /> Cucina a vista
                </li>
                <li>
                  <Flame size={18} /> Fuoco e spezie
                </li>
                <li>
                  <PartyPopper size={18} /> Feste su richiesta
                </li>
              </ul>
            </div>

            <div className="hero__stage" data-reveal>
              <div className="hero__sunburst" aria-hidden="true" />
              <HeroScene />
              <div className="seal" aria-hidden="true">
                <svg viewBox="0 0 130 130">
                  <defs>
                    <path id="seal-circle" d="M65,65 m-47,0 a47,47 0 1,1 94,0 a47,47 0 1,1 -94,0" />
                  </defs>
                  <circle cx="65" cy="65" r="62" fill="none" stroke="currentColor" strokeWidth="1" />
                  <circle cx="65" cy="65" r="35" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 5" />
                  <text>
                    <textPath href="#seal-circle" startOffset="0">
                      HECHO CON PASIÓN · LA MESA · MEXICAN ·
                    </textPath>
                  </text>
                  <path d="M56 78c9-3 16-10 19-19 2-5 1-9-2-11-3 2-5 6-5 10-3-3-8-3-10-1-3 2-4 5-3 8 1 3 5 4 9 3-2 3-5 6-8 10z" fill="currentColor" />
                </svg>
              </div>
              {featuredProduct && (
                <button type="button" className="hero-card" onClick={() => goToCategory(featuredProduct.categoryId)}>
                  <img src={featuredProduct.image} alt="" />
                  <span>
                    <small>Il piatto della casa</small>
                    <strong>{featuredProduct.name}</strong>
                  </span>
                  <b>{formatPrice(featuredProduct.priceCents)}</b>
                </button>
              )}
              <span className="hero__scribble" aria-hidden="true">
                hecho a mano
              </span>
            </div>
          </div>

          <div className="ticker" aria-hidden="true">
            <div className="ticker__track">
              {[0, 1].map((copy) => (
                <div className="ticker__group" key={copy}>
                  {['Pollo croccante', 'Tacos al pastor', 'Burritos', 'Cocktail d’autore', 'Carni alla griglia', 'Dolci della casa'].map(
                    (item) => (
                      <span key={item}>
                        {item}
                        <Asterisk size={19} />
                      </span>
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="manifesto">
          <div className="container manifesto__grid">
            <div data-reveal>
              <span className="eyebrow">La nostra mesa</span>
              <h2>
                Messico autentico,
                <br />
                <em>senza scorciatoie.</em>
              </h2>
            </div>
            <div data-reveal>
              <p className="manifesto__lead">
                Ricette ispirate alla tradizione messicana, ingredienti selezionati e una sala pensata per stare bene a
                tavola. Qui il cibo è generoso, il fuoco è vero e ogni bicchiere ha qualcosa da raccontare.
              </p>
              <div className="pillars">
                <div className="pillar">
                  <span>01</span>
                  <div>
                    <h3>Tradición</h3>
                    <p>Il sapore di una cucina viva, fatta di gesti, tempo e materie prime.</p>
                  </div>
                </div>
                <div className="pillar">
                  <span>02</span>
                  <div>
                    <h3>Fuego</h3>
                    <p>Griglia, peperoncini e salse della casa: il calore giusto, mai eccessivo.</p>
                  </div>
                </div>
                <div className="pillar">
                  <span>03</span>
                  <div>
                    <h3>Encuentro</h3>
                    <p>Piatti da condividere, cocktail da sorseggiare, serate che si allungano.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="menu-section section" id="menu" aria-labelledby="menu-title">
          <div className="container">
            <header className="section-head section-head--split" data-reveal>
              <div>
                <span className="eyebrow">La carta</span>
                <h2 id="menu-title">
                  Una fiesta <em>di sapori.</em>
                </h2>
              </div>
              <div className="section-head__side">
                <p>
                  Dalle grigliate ai cocktail d’autore, passando per tacos, dolci e distillati. Sfoglia la carta e
                  fermati dove vuoi: le proposte <a href="#exclusive" className="section-head__link">Exclusive</a>{' '}
                  hanno una sezione tutta loro. Per richieste speciali, feste o consegne a domicilio scrivici su
                  Discord.
                </p>
                <button type="button" className="text-link" onClick={openOriginalMenu}>
                  <span>Sfoglia il menù originale</span>
                  <ArrowUpRight size={17} />
                </button>
              </div>
            </header>

            <div className="menu-tabs" role="tablist" aria-label="Categorie del menù">
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === 'all'}
                className={cx('menu-tab', activeCategory === 'all' && 'is-active')}
                onClick={() => setActiveCategory('all')}
              >
                Tutti
                <span>{regularProducts.length}</span>
              </button>
              {menuCategories.map((category) => {
                const total = regularProducts.filter((product) => product.categoryId === category.id).length;
                return (
                  <button
                    key={category.id}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === category.id}
                    className={cx('menu-tab', activeCategory === category.id && 'is-active')}
                    onClick={() => setActiveCategory(category.id)}
                  >
                    {category.name}
                    <span>{total}</span>
                  </button>
                );
              })}
            </div>

            {activeCategoryInfo && (
              <div className="menu-catline">
                <h3>{activeCategoryInfo.name}</h3>
                <p>{activeCategoryInfo.subtitle}</p>
              </div>
            )}

            <div className="menu-grid">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} categoryName={categoryName.get(product.categoryId)} />
              ))}
            </div>
            {filteredProducts.length === 0 && (
              <div className="menu-empty">
                <h3>Ancora nessun piatto in questa sezione.</h3>
                <p>Il ristorante la sta preparando: torna presto o scegli un’altra categoria.</p>
              </div>
            )}

            {exclusiveProducts.length > 0 && (
              <aside className="menu-bridge" data-reveal>
                <span className="menu-bridge__icon" aria-hidden="true">
                  <Sparkles size={19} />
                </span>
                <div className="menu-bridge__copy">
                  <strong>Cerchi qualcosa di speciale?</strong>
                  <p>
                    Collezione, alta cucina ed esperienze sono raccolte nella sezione <b>La Mesa Exclusive</b>, fuori
                    dalla carta ordinaria.
                  </p>
                </div>
                <a className="btn btn--gold btn--small" href="#exclusive">
                  Vai all’Exclusive
                  <ArrowDown size={15} />
                </a>
              </aside>
            )}

            <div className="menu-footnote">
              <p>
                <Leaf size={16} />
                Prezzi in euro, IVA inclusa. Le fotografie sono illustrative: immagini e descrizioni possono essere
                aggiornate dal ristorante. Per allergie e intolleranze parlane con noi su Discord.
              </p>
              <button type="button" className="btn btn--ghost btn--small" onClick={openOriginalMenu}>
                Vedi i sei fogli del menù
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </section>

        {exclusiveProducts.length > 0 && (
          <section className="exclusive section" id="exclusive" aria-labelledby="exclusive-title">
            <div className="exclusive__glow" aria-hidden="true" />
            <span className="exclusive__watermark" aria-hidden="true">
              Exclusive
            </span>
            <div className="container exclusive__inner">
              <header className="exclusive__head" data-reveal>
                <div>
                  <span className="exclusive__label">
                    <Asterisk size={15} /> La Mesa Exclusive
                  </span>
                  <h2 id="exclusive-title">
                    Fuori carta. <em>Dentro la sera.</em>
                  </h2>
                </div>
                <div className="exclusive__head-side">
                  <p>
                    Bottiglie da collezione, alta cucina ed esperienze su misura: una sezione a parte, dedicata ai
                    momenti speciali. Poche proposte, tutte su richiesta.
                  </p>
                  <div className="exclusive__actions">
                    <a className="btn btn--gold btn--large" href={settings.discordServer} target="_blank" rel="noreferrer">
                      Prenota su Discord
                      <ArrowUpRight size={18} />
                    </a>
                    <a className="btn btn--outline-light btn--large" href="#contatti">
                      Parla con noi
                    </a>
                  </div>
                </div>
              </header>

              <div className="exclusive__chapters">
                {exclusiveGroups.map((group, groupIndex) => (
                  <section
                    className={`exclusive-chapter exclusive-chapter--${group.key}`}
                    key={group.key}
                    aria-labelledby={`exclusive-group-${group.key}`}
                    data-reveal
                  >
                    <header className="exclusive-chapter__head">
                      <span className="exclusive-chapter__index">{String(groupIndex + 1).padStart(2, '0')}</span>
                      <h3 id={`exclusive-group-${group.key}`}>{group.title}</h3>
                      <p>{group.intro}</p>
                      <span className="exclusive-chapter__count">
                        {group.items.length} {group.items.length === 1 ? 'proposta' : 'proposte'}
                      </span>
                    </header>
                    <div className="exclusive-chapter__grid">
                      {group.items.map((item) => (
                        <article className="exclusive-item" key={item.id}>
                          <div className="exclusive-item__media">
                            <img src={item.image} alt={item.name} loading="lazy" decoding="async" />
                          </div>
                          <div className="exclusive-item__body">
                            <span className="exclusive-item__badge">{item.badge}</span>
                            <h4>{item.name}</h4>
                            <p>{item.description}</p>
                            <div className="exclusive-item__foot">
                              <strong>{formatPrice(item.priceCents)}</strong>
                              <span>Su richiesta</span>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="about section" id="chi-siamo" aria-labelledby="about-title">
          <div className="container about__grid">
            <div className="about__visuals" data-reveal>
              <figure className="about__img about__img--main">
                <img src="/food/chef.webp" alt="Chef al lavoro nella cucina a vista di La Mesa" loading="lazy" decoding="async" />
              </figure>
              <figure className="about__img about__img--wide">
                <img src="/food/interior-2.webp" alt="La sala del ristorante La Mesa" loading="lazy" decoding="async" />
              </figure>
              <figure className="about__img about__img--small">
                <img src="/food/pollo-croccante.webp" alt="Pollo croccante appena preparato" loading="lazy" decoding="async" />
              </figure>
              <div className="about__stamp" aria-hidden="true">
                <span>Cucina</span>
                <strong>a vista</strong>
                <small>La Mesa</small>
              </div>
            </div>
            <div className="about__copy" data-reveal>
              <span className="eyebrow">Chi siamo</span>
              <h2 id="about-title">
                Più di un semplice <em>fast food.</em>
              </h2>
              <p className="about__lead">
                La Mesa è il luogo dove il gusto incontra la passione. Ispirati alla cucina messicana, portiamo in tavola
                sapori intensi, ingredienti selezionati e un’esperienza tutta da vivere.
              </p>
              <p>
                La sala profuma di spezie e tortillas calde, il bancone dei cocktail si accende alla sera e la cucina
                lavora a vista: perché quello che arriva in tavola è importante quanto il momento che lo accompagna.
              </p>
              <p>
                Che sia una cena in due, una serata tra amici o una festa nel server, a La Mesa trovi un posto in più:
                il tuo.
              </p>
              <div className="about__stats">
                <div>
                  <strong>{products.length}</strong>
                  <span>proposte in carta</span>
                </div>
                <div>
                  <strong>{categories.length}</strong>
                  <span>sezioni da scoprire</span>
                </div>
                <div>
                  <strong>100%</strong>
                  <span>passione messicana</span>
                </div>
              </div>
              <div className="about__actions">
                <a href="#galleria" className="btn btn--ink">
                  Guarda la galleria
                  <ArrowRight size={17} />
                </a>
                <a href="#menu" className="text-link">
                  <span>Torna alla carta</span>
                  <UtensilsCrossed size={17} />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="gallery section" id="galleria" aria-labelledby="gallery-title">
          <div className="container">
            <header className="section-head section-head--split" data-reveal>
              <div>
                <span className="eyebrow">Galleria</span>
                <h2 id="gallery-title">
                  Uno sguardo <em>dentro La Mesa.</em>
                </h2>
              </div>
              <div className="section-head__side">
                <p>Colori, fuoco, dettagli. Clicca su una foto per vederla da vicino.</p>
              </div>
            </header>
            <div className="gallery__grid">
              {galleryItems.map((item, index) => (
                <button
                  type="button"
                  key={`${item.src}-${index}`}
                  className={cx('gallery__item', item.className)}
                  onClick={() => openGallery(index)}
                  aria-label={`Apri foto: ${item.title}`}
                  data-reveal
                >
                  <img src={item.src} alt={item.title} loading="lazy" decoding="async" />
                  <span className="gallery__shade" aria-hidden="true" />
                  <span className="gallery__label">
                    <small>{item.tag}</small>
                    <strong>{item.title}</strong>
                  </span>
                  <span className="gallery__zoom" aria-hidden="true">
                    <ArrowUpRight size={18} />
                  </span>
                </button>
              ))}
            </div>
            <p className="gallery__credit">Fotografie illustrative · Unsplash</p>
          </div>
        </section>

        <section className="reviews section" id="recensioni" aria-labelledby="reviews-title">
          <div className="container">
            <header className="section-head section-head--center" data-reveal>
              <span className="eyebrow">Dicono di noi</span>
              <h2 id="reviews-title">
                A tavola si torna <em>per le sensazioni.</em>
              </h2>
              <span className="demo-flag">
                <Asterisk size={14} />
                Recensioni dimostrative
              </span>
            </header>
            <div className="reviews__grid">
              {demoReviews.map((review, index) => (
                <article key={review.name} className="review-card" data-reveal style={{ '--delay': `${index * 90}ms` } as React.CSSProperties}>
                  <div className="review-card__top">
                    <Quote size={30} />
                    <div className="review-card__stars" aria-label={`${review.stars} stelle su 5`}>
                      {Array.from({ length: 5 }).map((_, star) => (
                        <Star key={star} size={17} fill={star < review.stars ? 'currentColor' : 'none'} />
                      ))}
                    </div>
                  </div>
                  <p>“{review.text}”</p>
                  <footer>
                    <span className="review-card__avatar">{review.name.charAt(0)}</span>
                    <div>
                      <strong>{review.name}</strong>
                      <small>{review.label} · {review.dish}</small>
                    </div>
                  </footer>
                </article>
              ))}
            </div>
            <p className="reviews__note">
              <Sparkles size={16} />
              I contenuti qui sopra sono di esempio e non sono recensioni reali. L’integrazione con Google o Tripadvisor
              è da configurare.
            </p>
          </div>
        </section>

        <section className="contact section" id="contatti" aria-labelledby="contact-title">
          <div className="container">
            <header className="section-head section-head--split" data-reveal>
              <div>
                <span className="eyebrow">Dove siamo e come contattarci</span>
                <h2 id="contact-title">
                  Vieni a trovarci. <em>Oppure scrivici su Discord.</em>
                </h2>
              </div>
              <div className="section-head__side">
                <p>
                  Siamo a Roma, civico 208, nel server ER:LC. Per una festa, un evento o un ordine a domicilio parla
                  direttamente con la direzione su Discord.
                </p>
              </div>
            </header>

            <div className="discord-panel" data-reveal>
              <div className="discord-panel__main">
                <span className="discord-panel__icon">
                  <MessagesSquare size={26} />
                </span>
                <div>
                  <span className="eyebrow eyebrow--light">Il modo più rapido</span>
                  <h3>Entra nel nostro server Discord</h3>
                  <p>
                    {settings.deliveryNote} Trovi la direzione, gli annunci del locale e puoi aprire un ticket o
                    scrivere in chat.
                  </p>
                </div>
              </div>
              <div className="discord-panel__actions">
                <a className="btn btn--sun btn--large" href={settings.discordServer} target="_blank" rel="noreferrer">
                  <Gamepad2 size={19} />
                  Entra nel server
                  <ExternalLink size={16} />
                </a>
                <span className="discord-panel__link">{settings.discordServer.replace(/^https?:\/\//, '')}</span>
              </div>
            </div>

            <div className="contact__grid">
              <div className="contact__info" data-reveal>
                <div className="contact-block">
                  <span className="contact-block__icon">
                    <MapPin size={21} />
                  </span>
                  <div>
                    <small>Indirizzo</small>
                    <strong>{settings.address || 'Roma, civico 208'}</strong>
                    <span>Liberty County · mappa ER:LC (autunno 2026).</span>
                  </div>
                </div>

                <div className="discord-contacts">
                  <span className="discord-contacts__title">Contatti diretti su Discord</span>
                  {discordContacts.map((contact) => (
                    <div className="discord-contact" key={contact.role}>
                      <span className="discord-contact__avatar" aria-hidden="true">
                        {contact.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="discord-contact__main">
                        <small>{contact.role}</small>
                        <strong>{contact.name}</strong>
                        <span>{contact.note}</span>
                      </div>
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => void copyUsername(contact.name)}
                        aria-label={`Copia lo username Discord di ${contact.name}`}
                        title="Copia username"
                      >
                        {copied === contact.name ? <Check size={17} /> : <Copy size={16} />}
                      </button>
                    </div>
                  ))}
                  <p className="discord-contacts__hint">
                    Cerca lo username su Discord (o copialo) e scrivi direttamente al referente. Per richieste
                    pubbliche è comunque consigliato usare il server.
                  </p>
                </div>

                <div className="contact-block contact-block--last">
                  <span className="contact-block__icon">
                    <PartyPopper size={21} />
                  </span>
                  <div>
                    <small>Feste, eventi e domicilio</small>
                    <strong>Organizziamo tutto su richiesta</strong>
                    <span>
                      Scrivici su Discord indicando data, numero di ospiti e cosa ti serve: ti rispondiamo direttamente
                      in chat.
                    </span>
                  </div>
                </div>

                <div className="contact-hours">
                  <div className="contact-hours__head">
                    <Clock size={20} />
                    <h3>Orari di apertura</h3>
                  </div>
                  <ul>
                    {settings.hours.map((entry) => (
                      <li key={entry.day} className={cx(entry.day.toLowerCase() === normalizedToday.toLowerCase() && 'is-today')}>
                        <span>{entry.day}</span>
                        <strong>{entry.hours}</strong>
                      </li>
                    ))}
                  </ul>
                  <p className="contact-hours__note">Orari di esempio, aggiornabili dal pannello Admin.</p>
                </div>
              </div>

              <div className="contact__map" data-reveal>
                <div className="contact__map-head">
                  <div>
                    <span className="eyebrow eyebrow--plain">Mappa interattiva</span>
                    <h3>La Mesa in città</h3>
                  </div>
                  <span className="map-source">
                    <Store size={15} />
                    Liberty County
                  </span>
                </div>
                <ErlcMap />
                <div className="contact__map-notes">
                  <p>
                    <MapPin size={15} />
                    <span>
                      Nel gioco ci trovi a <strong>Roma, civico 208</strong>: sulla mappa il locale è segnato come{' '}
                      <strong>La Mesa Restaurant</strong>.
                    </span>
                  </p>
                  <p>
                    <MapIcon size={15} />
                    <span>
                      Esplora tutto <strong>Liberty County</strong>: trascina la mappa, usa lo zoom o premi{' '}
                      <strong>Vista città</strong> per l’insieme. Il mirino ti riporta a La Mesa.
                    </span>
                  </p>
                  <p>
                    <Truck size={15} />
                    <span>Consegne a domicilio e feste: organizza tutto tramite Discord con la direzione.</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="order-cta" aria-labelledby="cta-title">
          <div className="order-cta__word" aria-hidden="true">
            La Mesa
          </div>
          <div className="container order-cta__inner" data-reveal>
            <div>
              <span className="eyebrow eyebrow--light">Hai in mente una festa?</span>
              <h2 id="cta-title">
                Ci vediamo <em>a La Mesa.</em>
              </h2>
            </div>
            <div className="order-cta__actions">
              <a className="btn btn--sun btn--large" href={settings.discordServer} target="_blank" rel="noreferrer">
                <MessagesSquare size={19} />
                Scrivici su Discord
              </a>
              <a className="btn btn--outline-light btn--large" href="#menu">
                <UtensilsCrossed size={18} />
                Torna alla carta
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer__grid">
          <div className="footer__brand">
            <img src="/logo.png" alt="La Mesa Mexican Restaurant" loading="lazy" />
            <p>
              Il gusto del Messico a tavola: cucina generosa, cocktail d’autore e un’accoglienza che ti fa sentire a
              casa. Mucho gusto, amigo.
            </p>
            <div className="footer__socials">
              <a href={settings.discordServer} target="_blank" rel="noreferrer" aria-label="Server Discord di La Mesa">
                <MessagesSquare size={18} />
              </a>
            </div>
          </div>
          <div className="footer__col">
            <h3>Esplora</h3>
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
            <button type="button" className="footer__admin" onClick={onNavigateAdmin}>
              Area riservata
            </button>
          </div>
          <div className="footer__col">
            <h3>Contatti</h3>
            <span>Roma, civico 208 · ER:LC</span>
            <a href={settings.discordServer} target="_blank" rel="noreferrer">
              Server Discord
            </a>
            <span>Direttore: {settings.discordDirector}</span>
            <span>Vice Direttore: {settings.discordDeputy}</span>
          </div>
          <div className="footer__col footer__col--wide">
            <h3>La nostra filosofia</h3>
            <p>
              Tradizione messicana, prodotti scelti e ospitalità sincera. Ogni piatto è preparato al momento e ogni
              serata è una piccola festa.
            </p>
            <div className="footer__badges">
              <span>
                <MessagesSquare size={15} /> Richieste via Discord
              </span>
              <span>
                <PartyPopper size={15} /> Feste & eventi
              </span>
              <span>
                <Truck size={15} /> Domicilio su richiesta
              </span>
            </div>
          </div>
        </div>
        <div className="container footer__bottom">
          <span>© {new Date().getFullYear()} La Mesa Mexican Restaurant. Tutti i diritti riservati.</span>
          <div>
            <button type="button" onClick={() => setLegal('privacy')}>
              Privacy Policy
            </button>
            <button type="button" onClick={() => setLegal('cookie')}>
              Cookie Policy
            </button>
          </div>
        </div>
        <div className="container footer__demo">
          Sito dimostrativo: contatti, orari e recensioni sono dati di esempio modificabili dal pannello Admin. Le
          fotografie sono illustrative. Dati cartografici ER:LC Tools · Police Roleplay Community.
        </div>
      </footer>

      <div id="menu-toast" className="toast" role="status" aria-live="polite" />

      <Lightbox
        items={lightbox?.items ?? []}
        index={lightbox?.index ?? null}
        onClose={() => setLightbox(null)}
        onIndexChange={(index) => setLightbox((current) => (current ? { ...current, index } : current))}
      />

      {legal && <LegalModal kind={legal} settings={settings} onClose={() => setLegal(null)} />}
    </div>
  );
}
