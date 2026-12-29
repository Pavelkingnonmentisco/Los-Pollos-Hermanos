export type Category = {
  id: string;
  name: string;
  subtitle: string;
  sortOrder: number;
};

export type Product = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  ingredients: string;
  priceCents: number;
  image: string;
  badge: string;
  groupLabel: string;
  featured: boolean;
  available: boolean;
  sortOrder: number;
};

export type DayHours = { day: string; hours: string };

export type Settings = {
  restaurantName: string;
  tagline: string;
  address: string;
  hours: DayHours[];
  discordServer: string;
  discordDirector: string;
  discordDeputy: string;
  deliveryNote: string;
};

export type MenuPayload = {
  categories: Category[];
  products: Product[];
  settings: Settings;
  source: 'database';
};

export type AdminStats = {
  productsCount: number;
  availableProducts: number;
  categoriesCount: number;
  featuredCount: number;
};

export type AdminData = {
  admin: { email: string };
  products: Product[];
  categories: Category[];
  settings: Settings;
  stats: AdminStats;
};
