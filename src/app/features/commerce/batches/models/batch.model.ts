import { CatalogItem } from '@core/models/catalog.model';

export interface Batch {
  id: string;
  code: string;
  name: string;
  investment_round_id?: string | null;
  provider?: string | null;
  batch_type?: string | null;
  costing_method?: 'WEIGHTED_RETAIL' | 'SPECIFIC_ITEM' | 'FLAT_AVERAGE' | string;
  purchase_date?: string | null;
  purchase_price: number;
  freight_cost: number;
  total_cost: number;
  currency: string;
  initial_items_count: number;
  merma_items_count: number;
  sellable_items_count: number;
  unit_cost: number;
  status: string;
  financial_status: string;
  observations?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  created_by_id?: string | null;
  updated_by_id?: string | null;
}

export interface BatchParams {
  offset?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  investment_round_id?: string;
  status?: string;
  financial_status?: string;
}

export interface BatchCreatePayload {
  code?: string | null;
  name: string;
  investment_round_id?: string | null;
  provider?: string | null;
  batch_type?: string | null;
  costing_method?: 'WEIGHTED_RETAIL' | 'SPECIFIC_ITEM' | 'FLAT_AVERAGE' | string;
  purchase_date?: string | null;
  purchase_price?: number;
  freight_cost?: number;
  total_cost?: number;
  currency?: string;
  initial_items_count?: number;
  merma_items_count?: number;
  sellable_items_count?: number;
  unit_cost?: number;
  status?: string;
  financial_status?: string;
  observations?: string | null;
}

export interface BatchUpdatePayload {
  code?: string | null;
  name?: string;
  investment_round_id?: string | null;
  provider?: string | null;
  batch_type?: string | null;
  costing_method?: 'WEIGHTED_RETAIL' | 'SPECIFIC_ITEM' | 'FLAT_AVERAGE' | string;
  purchase_date?: string | null;
  purchase_price?: number;
  freight_cost?: number;
  total_cost?: number;
  currency?: string;
  initial_items_count?: number;
  merma_items_count?: number;
  sellable_items_count?: number;
  unit_cost?: number;
  status?: string;
  financial_status?: string;
  observations?: string | null;
}

export interface BatchCatalogs {
  investmentRounds: CatalogItem[];
  statuses: CatalogItem[];
  financialStatuses: CatalogItem[];
}

export interface BatchMetrics {
  id?: string;
  batch_id?: string;
  code: string;
  name: string;
  investment_round_id?: string | null;
  round_code?: string | null;
  round_name?: string | null;
  provider?: string | null;
  status?: string;
  purchase_date?: string | null;
  days_in_inventory?: number | null;
  total_cost: number;
  unit_cost: number;
  financial_status: string;
  currency: string;

  // Caja y Ventas
  collected_amount: number;
  pending_amount: number;
  committed_sales_amount: number;
  cash_balance: number;
  committed_balance: number;
  recovery_progress_percent: number;
  remaining_to_breakeven: number;
  realized_cogs: number;
  realized_gross_profit: number;
  realized_gross_margin_percent: number;

  // Inventario
  initial_items_count: number;
  merma_items_count: number;
  sellable_items_count: number;
  available_items: number;
  sold_items: number;
  courtesy_items: number;
  courtesy_cost: number;

  // Proyecciones: Escenario Conservador (Piso)
  remaining_stock_min_value: number;
  projected_total_min_revenue: number;
  projected_min_net_profit: number;
  projected_min_roi_percent: number;

  // Proyecciones: Escenario Objetivo (Publicado)
  remaining_stock_published_value: number;
  projected_total_published_revenue: number;
  projected_published_net_profit: number;
  projected_published_roi_percent: number;
}

export interface BatchPortfolioParams {
  investment_round_id?: string;
  status?: string;
  financial_status?: string;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface BatchPortfolioSummary {
  total_batches: number;
  recovered_batches: number;
  near_breakeven_batches: number;
  in_recovery_batches: number;
  currency?: string;

  total_cost: number;
  unit_cost?: number;
  collected_amount: number;
  pending_amount: number;
  committed_sales_amount?: number;
  cash_balance?: number;
  committed_balance?: number;
  recovery_progress_percent: number;
  remaining_to_breakeven?: number;
  realized_cogs?: number;
  realized_gross_profit?: number;
  realized_gross_margin_percent?: number;

  initial_items_count?: number;
  merma_items_count?: number;
  sellable_items_count?: number;
  available_items: number;
  sold_items?: number;
  courtesy_items?: number;
  courtesy_cost?: number;

  remaining_stock_min_value: number;
  projected_total_min_revenue?: number;
  projected_min_net_profit?: number;
  projected_min_roi_percent?: number;

  remaining_stock_published_value: number;
  projected_total_published_revenue?: number;
  projected_published_net_profit?: number;
  projected_published_roi_percent?: number;
}

export interface BatchPortfolioReport {
  summary: BatchPortfolioSummary;
  items: BatchMetrics[];
}

export interface BatchFinancialStatusInfo {
  label: string;
  severity: 'success' | 'warn' | 'info' | 'secondary';
}

/**
 * Convierte el código de moneda ISO ('BOB') en su símbolo de visualización comercial ('Bs.').
 */
export function formatBatchCurrency(currency?: string | null): string {
  const norm = (currency || 'BOB').trim().toUpperCase();
  return norm === 'BOB' ? 'Bs.' : norm;
}

/** Limita el porcentaje de recuperación al rango visual [0, 100]. */
export function getClampedRecoveryProgress(percent?: number | null): number {
  return Math.min(100, Math.max(0, percent ?? 0));
}

/** Ancho porcentual del tramo base (hasta 100%) dentro de la barra apilada cuando supera el 100%. */
export function getRecoveryBaseBarWidth(percent?: number | null): number {
  const val = Math.max(0, percent ?? 0);
  if (val <= 100) return val;
  return (100 / val) * 100;
}

/** Ancho porcentual del tramo excedente (ganancia sobre 100%) dentro de la barra apilada. */
export function getRecoverySurplusBarWidth(percent?: number | null): number {
  const val = Math.max(0, percent ?? 0);
  if (val <= 100) return 0;
  return ((val - 100) / val) * 100;
}

/** Puntos porcentuales que exceden el 100% de recuperación de capital. */
export function getRecoverySurplusPercent(percent?: number | null): number {
  return Math.max(0, (percent ?? 0) - 100);
}

/** Clase de color Tailwind para barras de recuperación <= 100%. */
export function getRecoveryProgressBarClass(percent?: number | null): string {
  const val = percent ?? 0;
  if (val >= 100) return 'bg-emerald-500 dark:bg-emerald-400';
  if (val >= 80) return 'bg-amber-500 dark:bg-amber-400';
  return 'bg-sky-500 dark:bg-sky-400';
}

export interface BatchInventoryAudit {
  isConsistent: boolean;
  difference: number;
  initialMismatch: number;
  badgeLabel: string;
  messages: string[];
  summaryText: string;
}

/**
 * Audita la consistencia física del inventario de una caja:
 * 1) Inicial - Merma === Vendible
 * 2) Disponibles + Salidas (incl. cortesías) === Vendible
 */
export function auditBatchInventory(data: {
  initial_items_count?: number | null;
  merma_items_count?: number | null;
  sellable_items_count?: number | null;
  available_items?: number | null;
  sold_items?: number | null;
  courtesy_items?: number | null;
} | null | undefined): BatchInventoryAudit {
  if (!data) {
    return {
      isConsistent: true,
      difference: 0,
      initialMismatch: 0,
      badgeLabel: '',
      messages: [],
      summaryText: ''
    };
  }

  const initial = Number(data.initial_items_count ?? 0);
  const merma = Number(data.merma_items_count ?? 0);
  const sellable = Number(data.sellable_items_count ?? 0);
  const hasMovement =
    data.available_items !== null &&
    data.available_items !== undefined &&
    data.sold_items !== null &&
    data.sold_items !== undefined;
  const available = hasMovement ? Number(data.available_items) : 0;
  const sold = hasMovement ? Number(data.sold_items) : 0;
  const courtesy = Number(data.courtesy_items ?? 0);

  const initialMismatch = initial - merma - sellable;
  const accounted = available + sold;
  const difference = hasMovement ? accounted - sellable : 0;
  const messages: string[] = [];

  if (initial < 0 || merma < 0 || sellable < 0 || (hasMovement && (available < 0 || sold < 0))) {
    messages.push('Conteo negativo detectado en los campos de inventario.');
  }

  if (initialMismatch !== 0) {
    messages.push(
      `Desfase base: Inicial (${initial}) - Merma (${merma}) = ${initial - merma}, pero figura Vendible = ${sellable}.`
    );
  }

  if (hasMovement && difference !== 0) {
    if (difference > 0) {
      messages.push(
        `Sobran ${difference} u.: Disponibles (${available}) + Salidas (${sold}) suman ${accounted}, pero Vendible = ${sellable}. Verifica si se registró una venta mayor al stock del producto (ej. producto con cantidad 1 vendido 2 veces) o productos duplicados.`
      );
    } else {
      messages.push(
        `Faltan ${Math.abs(difference)} u.: Disponibles (${available}) + Salidas (${sold}) suman ${accounted} frente a Vendible = ${sellable}. Verifica productos pendientes de desempacar, mermas no registradas o recalcula totales.`
      );
    }
  }

  if (hasMovement && courtesy > sold) {
    messages.push(`Cortesías (${courtesy}) supera el total de salidas registradas (${sold}).`);
  }

  const isConsistent = messages.length === 0;
  let badgeLabel = '';
  if (!isConsistent) {
    if (difference !== 0) {
      const sign = difference > 0 ? '+' : '';
      badgeLabel = `Descuadre (${sign}${difference} u.)`;
    } else {
      badgeLabel = 'Revisar stock';
    }
  }

  return {
    isConsistent,
    difference,
    initialMismatch,
    badgeLabel,
    messages,
    summaryText: messages.join(' ')
  };
}

/**
 * Normaliza etiquetas y severidades para estados financieros de cajas (soporta variantes ES/EN).
 */
export function getBatchFinancialStatusInfo(status?: string | null): BatchFinancialStatusInfo {
  const normalized = (status || '').trim().toUpperCase();
  switch (normalized) {
    case 'RECUPERADO':
    case 'RECOVERED':
      return { label: 'Recuperado', severity: 'success' };
    case 'CASI_TABLAS':
    case 'NEAR_BREAKEVEN':
      return { label: 'Casi Tablas', severity: 'warn' };
    case 'EN_RECUPERACION':
    case 'IN_RECOVERY':
      return { label: 'En Recuperación', severity: 'info' };
    default:
      return { label: status || 'En Recuperación', severity: 'secondary' };
  }
}

