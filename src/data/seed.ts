import type { Category, Product, Settings } from '../types';

export const seedCategories: Category[] = [
  { id: 'antipasti', name: 'Antipasti', subtitle: 'Per cominciare', sortOrder: 1 },
  { id: 'secondi', name: 'Secondi', subtitle: 'Dalla griglia e dalla casa', sortOrder: 2 },
  { id: 'tacos', name: 'Tacos & Burritos', subtitle: 'Tre pezzi o uno intero', sortOrder: 3 },
  { id: 'cocktail', name: 'Cocktail', subtitle: 'Signature e classici', sortOrder: 4 },
  { id: 'birre', name: 'Birre', subtitle: 'Lager e michelada', sortOrder: 5 },
  { id: 'vini', name: 'Vini', subtitle: 'Rosso, bianco e bollicine', sortOrder: 6 },
  { id: 'distillati', name: 'Distillati', subtitle: 'Tequila e mezcal', sortOrder: 7 },
  { id: 'dolci', name: 'Dolci', subtitle: 'Il finale dolce', sortOrder: 8 },
  { id: 'analcolici', name: 'Analcolici', subtitle: 'Agua fresca e caffè', sortOrder: 9 },
  { id: 'exclusive', name: 'Exclusive', subtitle: 'Collezione, alta cucina ed esperienze', sortOrder: 10 },
];

type RawProduct = Omit<Product, 'sortOrder' | 'available'>;

const p = (
  id: string,
  categoryId: string,
  groupLabel: string,
  badge: string,
  name: string,
  description: string,
  ingredients: string,
  priceCents: number,
  image: string,
  featured = false,
): RawProduct => ({
  id,
  categoryId,
  groupLabel,
  badge,
  name,
  description,
  ingredients,
  priceCents,
  image,
  featured,
});

const rawProducts: RawProduct[] = [
  // ── Antipasti ────────────────────────────────────────────────
  p('nachos-la-mesa', 'antipasti', 'Per cominciare', 'Da condividere', 'Nachos La Mesa', 'Formaggio fuso, jalapeño, pico de gallo', 'Tortilla chips, formaggio fuso, jalapeño, pico de gallo', 1100, '/food/nachos.webp', true),
  p('guacamole-al-molcajete', 'antipasti', 'Per cominciare', 'Preparato al momento', 'Guacamole al Molcajete', 'Preparato al momento, con totopos', 'Avocado, pomodoro, cipolla, coriandolo, lime, totopos', 1000, '/food/guacamole.webp', true),
  p('quesadillas', 'antipasti', 'Per cominciare', 'Filo di formaggio', 'Quesadillas', 'Pollo, formaggio, panna acida', 'Tortilla, pollo, formaggio fuso, panna acida', 1200, '/food/tacos-fiesta.webp'),
  p('ceviche-de-camaron', 'antipasti', 'Per cominciare', 'Fresco di mare', 'Ceviche de Camarón', 'Gamberi marinati al lime', 'Gamberi, succo di lime, pomodoro, cipolla, coriandolo, avocado', 1600, '/food/tacos-gamberi.webp'),

  // ── Secondi ──────────────────────────────────────────────────
  p('fajitas-de-pollo', 'secondi', 'Dalla griglia', 'Dalla griglia', 'Fajitas de Pollo', 'Peperoni, cipolla e tortillas calde', 'Pollo alla griglia, peperoni, cipolla, tortillas calde', 2200, '/food/pollo-croccante.webp', true),
  p('carne-asada', 'secondi', 'Dalla griglia', 'Dalla griglia', 'Carne Asada', 'Controfiletto, fagioli e riso', 'Controfiletto alla griglia, fagioli, riso, salsa chimichurri', 2800, '/food/burger-1.webp'),
  p('costillas-bbq', 'secondi', 'Dalla griglia', 'Dalla griglia', 'Costillas BBQ', 'Costine glassate al chipotle', 'Costine di maiale, salsa BBQ al chipotle, contorno della casa', 2600, '/food/burger-2.webp'),
  p('parrillada-la-mesa', 'secondi', 'Dalla griglia', 'Per due', 'Parrillada La Mesa', 'Grigliata mista per due persone', 'Selezione di carni alla griglia, verdure, fagioli, riso, tortillas', 4800, '/food/patatine.webp', true),
  p('tomahawk-del-patron', 'secondi', 'Dalla griglia', 'Per due', 'Tomahawk del Patrón', 'Manzo per due, tre salse', 'Tomahawk di manzo, tre salse della casa, contorno', 6000, '/food/burger-1.webp'),
  p('enchiladas-rojas', 'secondi', 'Della casa', 'Della casa', 'Enchiladas Rojas', 'Pollo, salsa rossa, formaggio', 'Tortillas, pollo, salsa rossa, formaggio, panna acida', 1900, '/food/burrito-salsa.webp'),
  p('mole-poblano', 'secondi', 'Della casa', 'Della casa', 'Mole Poblano', 'Pollo in salsa di cacao e peperoncini', 'Pollo, salsa mole con cacao e peperoncini, sesamo, riso', 2400, '/food/pollo-croccante.webp'),
  p('langosta-a-la-mexicana', 'secondi', 'Della casa', 'Della casa', 'Langosta a la Mexicana', 'Aragosta, burro all’aglio e chili', 'Aragosta, burro all’aglio, chili, pomodoro, coriandolo', 5500, '/food/tacos-gamberi.webp'),

  // ── Tacos & Burritos ─────────────────────────────────────────
  p('tacos-al-pastor', 'tacos', 'Tacos e burritos', 'Il classico', 'Tacos al Pastor', 'Maiale marinato e ananas', 'Maiale marinato, ananas, cipolla, coriandolo, tortillas di mais', 1400, '/food/tacos-pastor.webp', true),
  p('tacos-de-carne-asada', 'tacos', 'Tacos e burritos', 'Signature', 'Tacos de Carne Asada', 'Manzo alla griglia, cipolla, coriandolo', 'Manzo alla griglia, cipolla, coriandolo, lime, tortillas di mais', 1600, '/food/tacos-asada.webp'),
  p('tacos-de-pescado', 'tacos', 'Tacos e burritos', 'Del mare', 'Tacos de Pescado', 'Pesce croccante, cavolo, lime', 'Pesce croccante, cavolo, lime, panna acida, salsa piccante', 1500, '/food/tacos-pescado.webp'),
  p('burrito-el-jefe', 'tacos', 'Tacos e burritos', 'Il più amato', 'Burrito El Jefe', 'Manzo, riso, fagioli, guacamole', 'Manzo, riso, fagioli, guacamole, formaggio, salsa', 1800, '/food/burrito-jefe.webp', true),

  // ── Cocktail ─────────────────────────────────────────────────
  p('el-sombrero', 'cocktail', 'Signature', 'Signature', 'El Sombrero', 'Tequila reposado, mango, lime, sale al chili', 'Tequila reposado, mango, lime, sale al chili', 1200, '/food/cocktail-berry.webp', true),
  p('la-mesa-margarita', 'cocktail', 'Signature', 'Signature', 'La Mesa Margarita', 'Tequila, triple sec, lime fresco', 'Tequila, triple sec, succo di lime fresco, sale', 950, '/food/margarita.webp', true),
  p('diablo-rojo', 'cocktail', 'Signature', 'Signature', 'Diablo Rojo', 'Tequila, cassis, ginger beer, peperoncino', 'Tequila, cassis, ginger beer, peperoncino', 1300, '/food/cocktail-pour.webp'),
  p('oaxaca-old-fashioned', 'cocktail', 'Signature', 'Signature', 'Oaxaca Old Fashioned', 'Mezcal, agave, bitter al cacao', 'Mezcal, sciroppo d’agave, bitter al cacao, scorza d’arancia', 1800, '/food/cocktail-old.webp'),
  p('oro-de-azteca', 'cocktail', 'Signature', 'Da celebrare', 'Oro de Azteca', 'Tequila extra añejo, champagne, foglia d’oro', 'Tequila extra añejo, champagne, foglia d’oro', 5000, '/food/champagne.webp'),
  p('paloma', 'cocktail', 'Classici', 'Classico', 'Paloma', 'Tequila, pompelmo, soda', 'Tequila, succo di pompelmo, soda, lime, sale', 900, '/food/cocktail-lime.webp'),
  p('mojito', 'cocktail', 'Classici', 'Classico', 'Mojito', 'Rum, menta, lime, zucchero', 'Rum bianco, menta fresca, lime, zucchero di canna, soda', 850, '/food/mojito.webp'),
  p('pina-colada', 'cocktail', 'Classici', 'Classico', 'Piña Colada', 'Rum, cocco, ananas', 'Rum, crema di cocco, succo d’ananas', 950, '/food/coppa.webp'),
  p('negroni', 'cocktail', 'Classici', 'Classico', 'Negroni', 'Gin, vermouth rosso, bitter', 'Gin, vermouth rosso, bitter, scorza d’arancia', 1000, '/food/cocktail-berry.webp'),

  // ── Birre ────────────────────────────────────────────────────
  p('corona-extra', 'birre', 'Birre', 'Con lime', 'Corona Extra', 'Con spicchio di lime, 33 cl', 'Birra lager, spicchio di lime, 33 cl', 800, '/food/beer-pour.webp'),
  p('modelo-especial', 'birre', 'Birre', 'Lager messicana', 'Modelo Especial', 'Lager messicana, 35,5 cl', 'Birra lager messicana, 35,5 cl', 850, '/food/beer-mug.webp'),
  p('michelada', 'birre', 'Birre', 'Piccante', 'Michelada', 'Birra, lime, salse piccanti, sale', 'Birra, succo di lime, salse piccanti, sale', 1000, '/food/cocktail-pour.webp'),

  // ── Vini ─────────────────────────────────────────────────────
  p('rosso-della-casa', 'vini', 'Vini, bottiglia', 'Bottiglia', 'Rosso della Casa', 'Tempranillo della Baja California', 'Tempranillo della Baja California, bottiglia', 1800, '/food/wine-red.webp'),
  p('bianco-fresco', 'vini', 'Vini, bottiglia', 'Bottiglia', 'Bianco Fresco', 'Chenin blanc, secco', 'Chenin blanc secco, bottiglia', 1600, '/food/white-wine.webp'),
  p('champagne-brut', 'vini', 'Vini, bottiglia', 'Bottiglia', 'Champagne Brut', 'Per le grandi serate', 'Champagne Brut, bottiglia', 4500, '/food/champagne.webp'),

  // ── Distillati ───────────────────────────────────────────────
  p('tequila-blanco', 'distillati', 'Distillati, al bicchiere', 'Al bicchiere', 'Tequila Blanco', '100% agave', 'Tequila blanco 100% agave, servizio al bicchiere', 900, '/food/tequila.webp'),
  p('mezcal-artigianale', 'distillati', 'Distillati, al bicchiere', 'Al bicchiere', 'Mezcal Artigianale', 'Affumicato, con arancia e sale', 'Mezcal artigianale, arancia, sale, servizio al bicchiere', 1500, '/food/whiskey.webp'),
  p('tequila-extra-anejo', 'distillati', 'Distillati, al bicchiere', 'Riserva', 'Tequila Extra Añejo Riserva', 'Invecchiata oltre tre anni', 'Tequila extra añejo invecchiata oltre tre anni, servizio al bicchiere', 6000, '/food/tequila.webp'),

  // ── Dolci ────────────────────────────────────────────────────
  p('churros', 'dolci', 'Dolci', 'Caldo e croccante', 'Churros', 'Zucchero, cannella, cioccolato caldo', 'Churros, zucchero, cannella, cioccolato caldo', 1000, '/food/dessert-burger.webp', true),
  p('tres-leches', 'dolci', 'Dolci', 'Dolce della casa', 'Tres Leches', 'Torta soffice ai tre latti', 'Pan di spagna, tre latti, panna montata, cannella', 1100, '/food/choco-cake.webp', true),
  p('flan-de-cajeta', 'dolci', 'Dolci', 'Caramello', 'Flan de Cajeta', 'Crème caramel al dulce de leche', 'Flan, caramello, dulce de leche', 950, '/food/coppa.webp'),
  p('gelato-al-mango', 'dolci', 'Dolci', 'Fresco', 'Gelato al Mango', 'Con lime e chili', 'Gelato al mango, lime, chili', 800, '/food/coppa.webp'),

  // ── Analcolici ───────────────────────────────────────────────
  p('agua-fresca', 'analcolici', 'Analcolici', 'Senza alcol', 'Agua Fresca', 'Anguria, ananas o ibisco', 'Frutta fresca a scelta: anguria, ananas o ibisco, acqua, lime', 800, '/food/cocktail-lime.webp'),
  p('horchata', 'analcolici', 'Analcolici', 'Senza alcol', 'Horchata', 'Riso, cannella, latte', 'Riso, cannella, latte, zucchero', 850, '/food/horchata.webp'),
  p('virgin-margarita', 'analcolici', 'Analcolici', 'Senza alcol', 'Virgin Margarita', 'Lime, agave, sale', 'Lime, agave, sale, soda', 900, '/food/margarita.webp'),
  p('cafe-de-olla', 'analcolici', 'Analcolici', 'Senza alcol', 'Café de Olla', 'Caffè speziato alla cannella', 'Caffè, cannella, piloncillo, chiodi di garofano', 800, '/food/cafe.webp'),

  // ── Exclusive ────────────────────────────────────────────────
  p('champagne-gran-reserva', 'exclusive', 'Bottiglie da collezione', 'Collezione', 'Champagne Gran Reserva', 'Magnum servita al tavolo', 'Champagne Gran Reserva, magnum servita al tavolo', 180000, '/food/champagne.webp', true),
  p('tequila-patron-anejo', 'exclusive', 'Bottiglie da collezione', 'Collezione', 'Tequila Extra Añejo del Patrón', 'Bottiglia in cristallo numerata', 'Tequila extra añejo, bottiglia in cristallo numerata', 350000, '/food/tequila.webp'),
  p('mezcal-ancestral', 'exclusive', 'Bottiglie da collezione', 'Collezione', 'Mezcal Ancestral', 'Produzione limitata, bottiglia', 'Mezcal ancestral, produzione limitata, bottiglia', 220000, '/food/whiskey.webp'),
  p('vino-grande-cru', 'exclusive', 'Bottiglie da collezione', 'Collezione', 'Vino Grande Cru', 'Annata da cantina privata', 'Vino Grande Cru, annata da cantina privata, bottiglia', 280000, '/food/wine-red.webp'),
  p('aragosta-imperiale', 'exclusive', 'Alta cucina', 'Alta cucina', 'Aragosta Imperiale', 'Aragosta intera, burro al tartufo', 'Aragosta intera, burro al tartufo', 150000, '/food/tacos-gamberi.webp'),
  p('tomahawk-doro', 'exclusive', 'Alta cucina', 'Alta cucina', 'Tomahawk d’Oro', 'Manzo Wagyu ricoperto di foglia d’oro', 'Manzo Wagyu, foglia d’oro, contorno della casa', 250000, '/food/burger-1.webp', true),
  p('caviale-e-tacos', 'exclusive', 'Alta cucina', 'Alta cucina', 'Caviale e Tacos', 'Sei tacos con caviale selezionato', 'Sei tacos, caviale selezionato, crema fresca', 120000, '/food/tacos-fiesta.webp'),
  p('cena-del-don', 'exclusive', 'Esperienze', 'Esperienza', 'Cena del Don', 'Menù completo per due, sala privata', 'Menù completo per due persone, sala privata', 500000, '/food/interior-2.webp', true),
  p('la-notte-la-mesa', 'exclusive', 'Esperienze', 'Esperienza', 'La Notte La Mesa', 'Sala riservata, mariachi e champagne, fino a 10', 'Sala riservata, mariachi, champagne, fino a 10 ospiti', 1000000, '/food/interior-1.webp', true),
];

export const seedProducts: Product[] = rawProducts.map((product, index) => ({
  ...product,
  sortOrder: index + 1,
  available: true,
}));

export const defaultSettings: Settings = {
  restaurantName: 'La Mesa',
  tagline: 'Mexican Restaurant',
  address: 'Roma, civico 208',
  hours: [
    { day: 'Lunedì', hours: 'Chiuso' },
    { day: 'Martedì', hours: '18:30 – 23:30' },
    { day: 'Mercoledì', hours: '18:30 – 23:30' },
    { day: 'Giovedì', hours: '18:30 – 23:30' },
    { day: 'Venerdì', hours: '18:30 – 00:30' },
    { day: 'Sabato', hours: '12:30 – 15:00 · 18:30 – 00:30' },
    { day: 'Domenica', hours: '12:30 – 15:00 · 18:30 – 23:00' },
  ],
  discordServer: 'https://discord.gg/fN93saKBFx',
  discordDirector: 'kakazzoo',
  discordDeputy: 'Best.pavel',
  deliveryNote: 'Per feste, eventi e consegne a domicilio scrivici su Discord.',
};

export const menuSheets = [
  { src: '/menu/antipasti-tacos.webp', title: 'Antipasti e tacos', caption: 'Per cominciare · Tacos e burritos' },
  { src: '/menu/secondi.webp', title: 'Secondi', caption: 'Dalla griglia · Della casa' },
  { src: '/menu/cocktail.webp', title: 'Cocktail', caption: 'Signature · Classici' },
  { src: '/menu/birre-vini.webp', title: 'Birre, vini e alcolici', caption: 'Birre · Vini · Distillati' },
  { src: '/menu/dolci-analcolici.webp', title: 'Dolci e analcolici', caption: 'Dolci · Analcolici' },
  { src: '/menu/exclusive.webp', title: 'Exclusive', caption: 'Collezione · Alta cucina · Esperienze' },
];

export const galleryItems = [
  { src: '/food/pollo-croccante.webp', title: 'Pollo croccante', tag: 'Dalla cucina', className: 'g-tall' },
  { src: '/food/tacos-fiesta.webp', title: 'Tacos appena farciti', tag: 'Street food', className: 'g-wide' },
  { src: '/food/interior-1.webp', title: 'La sala', tag: 'Atmosfera', className: 'g-std' },
  { src: '/food/margarita.webp', title: 'Margarita della casa', tag: 'Cocktail bar', className: 'g-std' },
  { src: '/food/burrito-jefe.webp', title: 'Burrito El Jefe', tag: 'Signature', className: 'g-std' },
  { src: '/food/chef.webp', title: 'Cucina a vista', tag: 'Dietro le quinte', className: 'g-tall2' },
  { src: '/food/nachos.webp', title: 'Nachos La Mesa', tag: 'Da condividere', className: 'g-std' },
  { src: '/food/interior-3.webp', title: 'Tramonto in terrazza', tag: 'La Mesa', className: 'g-wide' },
];

// Contenuti dimostrativi: non rappresentano recensioni reali.
export const demoReviews = [
  {
    name: 'Giulia R.',
    label: 'Recensione dimostrativa',
    stars: 5,
    text: 'Atmosfera calda, luci dorate e un profumo di spezie appena entrati. I nachos sono perfetti da condividere.',
    dish: 'Nachos La Mesa',
  },
  {
    name: 'Marco T.',
    label: 'Recensione dimostrativa',
    stars: 5,
    text: 'I tacos al pastor e la margarita fanno viaggiare. Servizio attento e locale curato in ogni dettaglio.',
    dish: 'Tacos al Pastor',
  },
  {
    name: 'Sofia B.',
    label: 'Recensione dimostrativa',
    stars: 4,
    text: 'Abbiamo provato la Parrillada: porzione generosa e presentazione bellissima. Torneremo per i dolci.',
    dish: 'Parrillada La Mesa',
  },
];
