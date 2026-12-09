import { CatalogItem } from '@core/models/catalog.model';

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  item_number?: number | null;
  code?: string | null;
  product_name: string;
  variant_name?: string | null;
  batch_id?: string | null;
  batch_code?: string | null;
  batch_name?: string | null;
  batch_costing_method?: string | null;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  total_price: number;
  net_margin: number;
}

export interface SaleItemCreatePayload {
  product_id: string;
  quantity: number;
  unit_price: number;
}

export interface LocalSaleItemRow {
  product_id: string;
  item_number?: number | null;
  code?: string | null;
  product_name: string;
  variant_name?: string | null;
  batch_id?: string | null;
  batch_code?: string | null;
  batch_name?: string | null;
  batch_costing_method?: string | null;
  quantity: number;
  unit_price: number;
  minimum_price: number;
  total_price: number;
}

export interface Sale {
  id: string;
  sale_number: number | string;
  sheet_sale_id?: number | null;
  sale_date: string;
  customer_name: string;
  customer_phone?: string | null;
  channel_id?: string | null;
  channel: string;
  channel_name?: string | null;
  payment_method: string;
  payment_status: string;
  delivery_modality: string;
  delivery_address?: string | null;
  delivery_cost: number;
  delivery_cost_paid_by: string;
  delivery_status: string;
  amount_tendered?: number | null;
  change_given?: number | null;
  total_collected: number;
  total_cost: number;
  net_profit: number;
  currency: string;
  observations?: string | null;
  items?: SaleItem[];
  created_at?: string | null;
  updated_at?: string | null;
  created_by_id?: string | null;
  updated_by_id?: string | null;
}

export interface SaleParams {
  offset?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  channel?: string;
  payment_status?: string;
  delivery_status?: string;
  batch_id?: string;
  costing_method?: string;
}

export interface SaleCreatePayload {
  sale_number?: number | string | null;
  sheet_sale_id?: number | null;
  sale_date?: string | null;
  customer_name: string;
  customer_phone?: string | null;
  channel_id?: string | null;
  channel: string;
  channel_name?: string | null;
  payment_method: string;
  payment_status: string;
  delivery_modality: string;
  delivery_address?: string | null;
  delivery_cost?: number;
  delivery_cost_paid_by?: string;
  delivery_status?: string;
  amount_tendered?: number | null;
  change_given?: number | null;
  total_collected?: number | null;
  currency?: string;
  observations?: string | null;
  allow_below_minimum?: boolean;
  items: SaleItemCreatePayload[];
}

export interface SaleUpdatePayload {
  sale_date?: string | null;
  customer_name?: string;
  customer_phone?: string | null;
  channel_id?: string | null;
  channel?: string;
  payment_method?: string;
  payment_status?: string;
  delivery_modality?: string;
  delivery_address?: string | null;
  delivery_cost?: number;
  delivery_cost_paid_by?: string;
  delivery_status?: string;
  amount_tendered?: number | null;
  change_given?: number | null;
  total_collected?: number | null;
  currency?: string;
  observations?: string | null;
  allow_below_minimum?: boolean;
  items?: SaleItemCreatePayload[];
}

export interface SaleCatalogs {
  salesChannels: CatalogItem[];
  paymentStatuses: CatalogItem[];
  paymentMethods: CatalogItem[];
  deliveryModalities: CatalogItem[];
  deliveryPaidBy: CatalogItem[];
  deliveryStatuses: CatalogItem[];
  batches: CatalogItem[];
}

export interface SaleBatchSummary {
  key: string;
  id: string | null;
  code: string | null;
  name: string | null;
  costingMethod: string | null;
  label: string;
}

export const SALE_COSTING_METHOD_OPTIONS: CatalogItem[] = [
  { value: 'WEIGHTED_RETAIL', label: 'Caja Sorpresa / Normal (Amazon)' },
  { value: 'SPECIFIC_ITEM', label: 'Bazar / Reventa (Costeo por Ítem)' },
  { value: 'FLAT_AVERAGE', label: 'Lote Mayorista (Promedio Plano)' }
];

export function getSaleTotalUnits(sale: Pick<Sale, 'items'>): number {
  if (!sale.items?.length) return 0;
  return sale.items.reduce((sum, item) => sum + (item.quantity || 0), 0);
}

export function getSaleUniqueBatches(sale: Pick<Sale, 'items'>): SaleBatchSummary[] {
  if (!sale.items?.length) return [];
  const seen = new Map<string, SaleBatchSummary>();
  for (const item of sale.items) {
    const id = item.batch_id ?? null;
    const code = item.batch_code ?? null;
    const name = item.batch_name ?? null;
    if (!id && !code && !name) continue;
    const key = id || code || name || '';
    if (!seen.has(key)) {
      seen.set(key, {
        key,
        id,
        code,
        name,
        costingMethod: item.batch_costing_method ?? null,
        label: code || name || 'Lote'
      });
    }
  }
  return Array.from(seen.values());
}

export function getCostingMethodShortLabel(method?: string | null): string {
  switch ((method ?? '').trim().toUpperCase()) {
    case 'WEIGHTED_RETAIL':
      return 'Caja Normal';
    case 'SPECIFIC_ITEM':
      return 'Bazar / Reventa';
    case 'FLAT_AVERAGE':
      return 'Lote Mayorista';
    case 'ON_DEMAND':
      return 'Bajo Pedido';
    default:
      return method?.trim() || 'Sin Lote';
  }
}

export function getCostingMethodBadgeClass(method?: string | null): string {
  switch ((method ?? '').trim().toUpperCase()) {
    case 'SPECIFIC_ITEM':
      return 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    case 'FLAT_AVERAGE':
      return 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
    case 'WEIGHTED_RETAIL':
      return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    default:
      return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700';
  }
}

export interface AvailableProductForSale {
  id: string;
  master_product_id: string;
  item_number?: number | null;
  code?: string | null;
  name: string;
  display_name?: string;
  search_key?: string;
  variant_name?: string | null;
  batch_code?: string | null;
  batch_name?: string | null;
  available_quantity: number;
  published_price: number;
  minimum_price: number;
  official_price: number;
  discount_margin: number;
  currency: string;
  image_url?: string | null;
}

function normalizeDeliveryPaidBy(paidBy?: string | null): string {
  return (paidBy ?? '').trim().toUpperCase();
}

/**
 * Determina si la opción de "Flete Pagado Por" corresponde a envío sin costo.
 * Solo el valor explícito `FREE` exime el flete; cualquier valor desconocido
 * o vacío se trata como "no gratuito" (fail-safe) para no registrar costo 0.
 */
export function isDeliveryPaidByFree(paidBy?: string | null): boolean {
  return normalizeDeliveryPaidBy(paidBy) === 'FREE';
}

/**
 * Determina si el flete lo paga el cliente (`CUSTOMER`), normalizando
 * mayúsculas y espacios para que UI y validaciones coincidan.
 */
export function isDeliveryPaidByCustomer(paidBy?: string | null): boolean {
  return normalizeDeliveryPaidBy(paidBy) === 'CUSTOMER';
}
