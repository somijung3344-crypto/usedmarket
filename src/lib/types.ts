export type Model = { id: string; name: string; category: string; keywords: string[]; base: number };
export type Seller = { id: string; nickname: string; joined_days_ago: number; listings_today: number; trust: number };
export type Product = {
  id: string;
  model_id: string | null;
  title: string;
  category: string;
  price: number;
  condition: string;
  region: string;
  status: string;
  description: string;
  created_at: string;
  seller_id: string;
  images: string[];
};
export type Transaction = { model_id: string; price: number; condition: string; sold_at: string };
export type Seed = {
  models: Model[];
  sellers: Seller[];
  products: Product[];
  transactions: Transaction[];
  blacklist: { accounts: string[]; phones: string[]; keywords_ids: string[] };
};
