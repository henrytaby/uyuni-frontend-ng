import { CatalogItem } from '@core/models/catalog.model';

export interface ProductMaster {
  id: string;
  item_number: number;
  code?: string | null;
  name: string;
  description?: string | null;
  category_id?: string | null;
  storage_location_id?: string | null;
  brand?: string | null;
  model?: string | null;
  official_price: number;
  minimum_price: number;
  published_price: number;
  currency: string;
  cover_image_url?: string | null;
  marketplace_url?: string | null;
  external_info_url?: string | null;
  features?: string | null;
  marketing_details?: string | null;
  is_reviewed: boolean;
  is_fb_verified: boolean;
  has_video: boolean;
  is_published_marketplace: boolean;
  is_whatsapp_published: boolean;
  is_active: boolean;
  total_available_stock: number;
  total_sold_stock: number;
  total_merma_stock: number;
  images?: ProductImage[];
  images_count?: number;
  external_links?: ProductMasterExternalLink[];
  external_links_count?: number;
  reference_links?: ProductMasterExternalLink[];
  reference_links_count?: number;
  marketplace_links?: ProductMasterExternalLink[];
  marketplace_links_count?: number;
  video_links?: ProductMasterExternalLink[];
  video_links_count?: number;
  created_at?: string | null;
  updated_at?: string | null;
  created_by_id?: string | null;
  updated_by_id?: string | null;
}

export type ProductStockStatusFilter = 'in_stock' | 'out_of_stock';

export interface ProductMasterParams {
  offset?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  category_id?: string;
  storage_location_id?: string;
  storage_location_ids?: string[];
  is_active?: boolean;
  stock_status?: ProductStockStatusFilter;
  is_whatsapp_published?: boolean;
  is_reviewed?: boolean;
  has_video?: boolean;
}

export interface ProductMasterCreatePayload {
  item_number?: number | null;
  code?: string | null;
  name: string;
  description?: string | null;
  category_id?: string | null;
  storage_location_id?: string | null;
  brand?: string | null;
  model?: string | null;
  official_price?: number;
  minimum_price?: number;
  published_price?: number;
  currency?: string;
  cover_image_url?: string | null;
  marketplace_url?: string | null;
  external_info_url?: string | null;
  features?: string | null;
  marketing_details?: string | null;
  is_reviewed?: boolean;
  is_fb_verified?: boolean;
  is_published_marketplace?: boolean;
  is_whatsapp_published?: boolean;
  is_active?: boolean;
}

export interface ProductMasterUpdatePayload {
  // Nota: item_number es inmutable en el backend una vez creado
  code?: string | null;
  name?: string;
  description?: string | null;
  category_id?: string | null;
  storage_location_id?: string | null;
  brand?: string | null;
  model?: string | null;
  official_price?: number;
  minimum_price?: number;
  published_price?: number;
  currency?: string;
  cover_image_url?: string | null;
  marketplace_url?: string | null;
  external_info_url?: string | null;
  features?: string | null;
  marketing_details?: string | null;
  is_reviewed?: boolean;
  is_fb_verified?: boolean;
  is_published_marketplace?: boolean;
  is_whatsapp_published?: boolean;
  is_active?: boolean;
}

export interface CommerceCatalogs {
  categories: CatalogItem[];
  storageLocations: CatalogItem[];
}

export interface ProductImage {
  id: string;
  product_master_id: string;
  product_id?: string | null;
  url: string;
  public_id: string;
  image_type: 'CATALOG' | 'REAL' | 'MARKETING' | 'BANNER' | string;
  title?: string | null;
  original_filename?: string | null;
  file_size_bytes?: number | null;
  width?: number | null;
  height?: number | null;
  format?: string | null;
  is_cover: boolean;
  sort_order: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface ProductImageReorderItem {
  id: string;
  sort_order: number;
}

export type ProductLinkPortal =
  | 'FACEBOOK'
  | 'AMAZON'
  | 'EBAY'
  | 'ALIBABA'
  | 'ALIEXPRESS'
  | 'WALMART'
  | 'MERCADOLIBRE'
  | 'YOUTUBE'
  | 'TIKTOK'
  | 'INSTAGRAM'
  | 'VIMEO'
  | 'WHATSAPP'
  | 'SHEIN'
  | 'TEMU'
  | 'OTHER'
  | string;

export type ExternalLinkType = 'REFERENCE' | 'MARKETPLACE' | 'VIDEO';
export type ProductLinkType = ExternalLinkType;
export type VideoPlayerType = 'EMBED_IFRAME' | 'HTML5_VIDEO' | 'EXTERNAL_ONLY';

export interface ProductMasterExternalLink {
  id: string;
  product_master_id: string;
  url: string;
  portal: ProductLinkPortal;
  link_type: ExternalLinkType;
  label?: string | null;
  is_primary: boolean;
  is_public: boolean;
  sort_order: number;
  embed_url?: string | null;
  player_type?: VideoPlayerType | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface ProductMasterExternalLinkCreate {
  url: string;
  link_type?: ExternalLinkType;
  label?: string | null;
  is_primary?: boolean;
  is_public?: boolean;
}

export interface ProductMasterExternalLinkUpdate {
  url?: string;
  link_type?: ExternalLinkType;
  label?: string | null;
  is_primary?: boolean;
  is_public?: boolean;
  sort_order?: number;
}

export interface ProductMasterExternalLinkReorderItem {
  id: string;
  sort_order: number;
}

export interface ProductMarketingProgress {
  completed: number;
  total: number;
  pendingLabels: string[];
  tooltipText: string;
}

/** Formatea código ISO ('BOB') al símbolo comercial ('Bs.'). */
export function formatProductCurrency(currency?: string | null): string {
  const norm = (typeof currency === 'string' && currency.trim() ? currency.trim() : 'BOB').toUpperCase();
  return norm === 'BOB' ? 'Bs.' : norm;
}

/** Calcula avance del checklist comercial (4 hitos) y cuáles faltan por completar. */
export function getProductMarketingProgress(
  prod: Pick<ProductMaster, 'has_video' | 'is_published_marketplace' | 'is_reviewed' | 'is_whatsapp_published'>
): ProductMarketingProgress {
  const checks: { ok: boolean; label: string }[] = [
    { ok: Boolean(prod.has_video), label: 'Video comercial' },
    { ok: Boolean(prod.is_published_marketplace), label: 'Marketplace FB' },
    { ok: Boolean(prod.is_reviewed), label: 'Ficha verificada' },
    { ok: Boolean(prod.is_whatsapp_published), label: 'Catálogo WhatsApp' }
  ];

  const completed = checks.filter(c => c.ok).length;
  const pendingLabels = checks.filter(c => !c.ok).map(c => c.label);
  const tooltipText =
    pendingLabels.length === 0
      ? `Marketing completo (${completed}/${checks.length}). Haz clic para editar en Marketing y Redes.`
      : `Marketing ${completed}/${checks.length}. Falta: ${pendingLabels.join(', ')}. Haz clic para editar esta pestaña.`;

  return { completed, total: checks.length, pendingLabels, tooltipText };
}

/** Genera tooltip didáctico de precios y margen disponible de regateo (Publicado - Piso). */
export function getProductPriceTooltip(
  prod: Pick<ProductMaster, 'official_price' | 'published_price' | 'minimum_price' | 'currency'>
): string {
  const cur = formatProductCurrency(prod.currency);
  const official = Number(prod.official_price ?? 0);
  const published = Number(prod.published_price ?? 0);
  const minimum = Number(prod.minimum_price ?? 0);
  const margin = Math.max(0, published - minimum);
  const marginPct = published > 0 ? ((margin / published) * 100).toFixed(1) : '0.0';

  return `Oficial: ${cur} ${official.toFixed(2)} | Publ.: ${cur} ${published.toFixed(2)} | Piso: ${cur} ${minimum.toFixed(2)} | Margen regateo: ${cur} ${margin.toFixed(2)} (${marginPct}%)`;
}




