import {
  auditBatchInventory,
  BatchMetrics,
  BatchPortfolioReport,
  BatchPortfolioSummary,
  formatBatchCurrency,
  getBatchFinancialStatusInfo
} from '../../models/batch.model';

function sumField(items: BatchMetrics[], selector: (item: BatchMetrics) => number | null | undefined): number {
  return items.reduce((acc, item) => acc + (Number(selector(item)) || 0), 0);
}

/**
 * Consolida el resumen de portafolio usando el summary del backend y rellenando
 * cualquier total derivado faltante a partir de items.
 */
export function resolvePortfolioSummary(report: BatchPortfolioReport | null): BatchPortfolioSummary | null {
  if (!report) return null;
  const s = report.summary;
  const items = report.items ?? [];

  const totalCost = s.total_cost ?? sumField(items, i => i.total_cost);
  const collectedAmount = s.collected_amount ?? sumField(items, i => i.collected_amount);
  const pendingAmount = s.pending_amount ?? sumField(items, i => i.pending_amount);
  const committedSales = s.committed_sales_amount ?? sumField(items, i => i.committed_sales_amount);
  const cashBalance = s.cash_balance ?? sumField(items, i => i.cash_balance);
  const committedBalance = s.committed_balance ?? sumField(items, i => i.committed_balance);
  const remainingToBreakeven = s.remaining_to_breakeven ?? Math.max(0, totalCost - collectedAmount);
  const recoveryProgress =
    s.recovery_progress_percent ?? (totalCost > 0 ? (collectedAmount / totalCost) * 100 : 0);

  const realizedCogs = s.realized_cogs ?? sumField(items, i => i.realized_cogs);
  const realizedGrossProfit = s.realized_gross_profit ?? sumField(items, i => i.realized_gross_profit);
  const realizedGrossMarginPercent =
    s.realized_gross_margin_percent ??
    (collectedAmount > 0 ? (realizedGrossProfit / collectedAmount) * 100 : 0);

  const remainingStockMin = s.remaining_stock_min_value ?? sumField(items, i => i.remaining_stock_min_value);
  const projectedTotalMinRev =
    s.projected_total_min_revenue ?? sumField(items, i => i.projected_total_min_revenue);
  const projectedMinNetProfit =
    s.projected_min_net_profit ?? sumField(items, i => i.projected_min_net_profit);
  const projectedMinRoi =
    s.projected_min_roi_percent ?? (totalCost > 0 ? (projectedMinNetProfit / totalCost) * 100 : 0);

  const remainingStockPub =
    s.remaining_stock_published_value ?? sumField(items, i => i.remaining_stock_published_value);
  const projectedTotalPubRev =
    s.projected_total_published_revenue ?? sumField(items, i => i.projected_total_published_revenue);
  const projectedPubNetProfit =
    s.projected_published_net_profit ?? sumField(items, i => i.projected_published_net_profit);
  const projectedPubRoi =
    s.projected_published_roi_percent ?? (totalCost > 0 ? (projectedPubNetProfit / totalCost) * 100 : 0);

  return {
    total_batches: s.total_batches ?? items.length,
    recovered_batches: s.recovered_batches ?? 0,
    near_breakeven_batches: s.near_breakeven_batches ?? 0,
    in_recovery_batches: s.in_recovery_batches ?? 0,
    currency: s.currency || items[0]?.currency || 'BOB',

    total_cost: totalCost,
    unit_cost: s.unit_cost,
    collected_amount: collectedAmount,
    pending_amount: pendingAmount,
    committed_sales_amount: committedSales,
    cash_balance: cashBalance,
    committed_balance: committedBalance,
    recovery_progress_percent: recoveryProgress,
    remaining_to_breakeven: remainingToBreakeven,
    realized_cogs: realizedCogs,
    realized_gross_profit: realizedGrossProfit,
    realized_gross_margin_percent: realizedGrossMarginPercent,

    initial_items_count: s.initial_items_count ?? sumField(items, i => i.initial_items_count),
    merma_items_count: s.merma_items_count ?? sumField(items, i => i.merma_items_count),
    sellable_items_count: s.sellable_items_count ?? sumField(items, i => i.sellable_items_count),
    available_items: s.available_items ?? sumField(items, i => i.available_items),
    sold_items: s.sold_items ?? sumField(items, i => i.sold_items),
    courtesy_items: s.courtesy_items ?? sumField(items, i => i.courtesy_items),
    courtesy_cost: s.courtesy_cost ?? sumField(items, i => i.courtesy_cost),

    remaining_stock_min_value: remainingStockMin,
    projected_total_min_revenue: projectedTotalMinRev,
    projected_min_net_profit: projectedMinNetProfit,
    projected_min_roi_percent: projectedMinRoi,

    remaining_stock_published_value: remainingStockPub,
    projected_total_published_revenue: projectedTotalPubRev,
    projected_published_net_profit: projectedPubNetProfit,
    projected_published_roi_percent: projectedPubRoi
  };
}

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  if (raw.includes('"') || raw.includes(',') || raw.includes('\n') || raw.includes('\r')) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

function formatNum(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return (0).toFixed(decimals);
  }
  return Number(value).toFixed(decimals);
}

/**
 * Construye el contenido CSV compatible con Excel (UTF-8 con BOM) para el reporte de portafolio.
 */
export function buildPortfolioCsvContent(
  items: BatchMetrics[],
  summary: BatchPortfolioSummary | null
): string {
  const headers = [
    'Código',
    'Nombre Caja',
    'Ronda Código',
    'Ronda Nombre',
    'Estado Financiero',
    'Días en Inventario',
    'Moneda',
    'Costo Total',
    'Costo Unitario',
    'Cobrado en Cuenta',
    'Por Cobrar',
    'Ventas Comprometidas',
    'Balance Real en Cuenta',
    'Balance Comprometido',
    'Recuperación (%)',
    'Faltante Empate',
    'COGS Realizado',
    'Ganancia Bruta Realizada',
    'Margen Bruto Realizado (%)',
    'Stock Inicial',
    'Merma',
    'Vendibles',
    'Vendidos',
    'Disponibles',
    'Cortesías (u.)',
    'Costo Cortesías',
    'Valor Stock Restante (Piso)',
    'Ingreso Total Proyectado (Piso)',
    'Ganancia Neta Proyectada (Piso)',
    'ROI Proyectado (%) (Piso)',
    'Valor Stock Restante (Publicado)',
    'Ingreso Total Proyectado (Publicado)',
    'Ganancia Neta Proyectada (Publicado)',
    'ROI Proyectado (%) (Publicado)'
  ];

  const rows: string[][] = items.map(item => [
    item.code,
    item.name,
    item.round_code || '',
    item.round_name || '',
    getBatchFinancialStatusInfo(item.financial_status).label,
    item.days_in_inventory !== null && item.days_in_inventory !== undefined
      ? String(item.days_in_inventory)
      : '',
    item.currency || 'BOB',
    formatNum(item.total_cost),
    formatNum(item.unit_cost),
    formatNum(item.collected_amount),
    formatNum(item.pending_amount),
    formatNum(item.committed_sales_amount),
    formatNum(item.cash_balance),
    formatNum(item.committed_balance),
    formatNum(item.recovery_progress_percent, 1),
    formatNum(item.remaining_to_breakeven),
    formatNum(item.realized_cogs),
    formatNum(item.realized_gross_profit),
    formatNum(item.realized_gross_margin_percent, 1),
    String(item.initial_items_count ?? 0),
    String(item.merma_items_count ?? 0),
    String(item.sellable_items_count ?? 0),
    String(item.sold_items ?? 0),
    String(item.available_items ?? 0),
    String(item.courtesy_items ?? 0),
    formatNum(item.courtesy_cost),
    formatNum(item.remaining_stock_min_value),
    formatNum(item.projected_total_min_revenue),
    formatNum(item.projected_min_net_profit),
    formatNum(item.projected_min_roi_percent, 1),
    formatNum(item.remaining_stock_published_value),
    formatNum(item.projected_total_published_revenue),
    formatNum(item.projected_published_net_profit),
    formatNum(item.projected_published_roi_percent, 1)
  ]);

  if (summary) {
    rows.push([
      'TOTALES',
      `PORTAFOLIO (${summary.total_batches} cajas)`,
      '',
      '',
      '',
      '',
      summary.currency || 'BOB',
      formatNum(summary.total_cost),
      '',
      formatNum(summary.collected_amount),
      formatNum(summary.pending_amount),
      formatNum(summary.committed_sales_amount),
      formatNum(summary.cash_balance),
      formatNum(summary.committed_balance),
      formatNum(summary.recovery_progress_percent, 1),
      formatNum(summary.remaining_to_breakeven),
      formatNum(summary.realized_cogs),
      formatNum(summary.realized_gross_profit),
      formatNum(summary.realized_gross_margin_percent, 1),
      String(summary.initial_items_count ?? 0),
      String(summary.merma_items_count ?? 0),
      String(summary.sellable_items_count ?? 0),
      String(summary.sold_items ?? 0),
      String(summary.available_items ?? 0),
      String(summary.courtesy_items ?? 0),
      formatNum(summary.courtesy_cost),
      formatNum(summary.remaining_stock_min_value),
      formatNum(summary.projected_total_min_revenue),
      formatNum(summary.projected_min_net_profit),
      formatNum(summary.projected_min_roi_percent, 1),
      formatNum(summary.remaining_stock_published_value),
      formatNum(summary.projected_total_published_revenue),
      formatNum(summary.projected_published_net_profit),
      formatNum(summary.projected_published_roi_percent, 1)
    ]);
  }

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map(row => row.map(escapeCsvCell).join(','))
  ];

  return '\uFEFF' + lines.join('\r\n');
}

export function triggerCsvDownload(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface PortfolioInsights {
  tone: 'success' | 'info' | 'warn';
  headline: string;
  recoveredCount: number;
  slowBatchesCount: number;
  slowBatchesLabel: string;
  mermaItems: number;
  courtesyItems: number;
  inconsistentBatchesCount: number;
  inconsistentBatchesLabel: string;
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

/**
 * Resume señales prácticas de liquidez, breakeven, lentitud, merma e inconsistencias de stock para el banner ejecutivo.
 */
export function buildPortfolioInsights(
  summary: BatchPortfolioSummary | null,
  items: BatchMetrics[]
): PortfolioInsights | null {
  if (!summary || items.length === 0) return null;

  const currency = formatBatchCurrency(summary.currency);
  const remaining = summary.remaining_to_breakeven ?? 0;
  const cashBalance = summary.cash_balance ?? 0;
  const pending = summary.pending_amount ?? 0;
  const committedBalance = summary.committed_balance ?? 0;

  let tone: PortfolioInsights['tone'] = 'warn';
  let headline: string;

  if (remaining <= 0) {
    tone = 'success';
    const sign = cashBalance >= 0 ? '+' : '';
    headline = `Capital 100% recuperado en el portafolio visible (${sign}${formatMoney(cashBalance)} ${currency} de ganancia libre en cuenta).`;
  } else if (committedBalance >= 0) {
    tone = 'info';
    headline = `Faltan ${formatMoney(remaining)} ${currency} para empate en caja, ya cubiertos con ${formatMoney(pending)} ${currency} por cobrar (Bal. Comp. +${formatMoney(committedBalance)} ${currency}).`;
  } else {
    tone = 'warn';
    headline = `Faltan ${formatMoney(remaining)} ${currency} para empate en caja (${formatMoney(pending)} ${currency} por cobrar; resto respaldado en stock disponible).`;
  }

  const recoveredCount = items.filter(i => i.recovery_progress_percent >= 100).length;
  const slowBatches = items.filter(
    i => (i.days_in_inventory ?? 0) >= 60 && i.recovery_progress_percent < 80
  );
  const inconsistent = items
    .map(item => ({ item, audit: auditBatchInventory(item) }))
    .filter(entry => !entry.audit.isConsistent);

  return {
    tone,
    headline,
    recoveredCount,
    slowBatchesCount: slowBatches.length,
    slowBatchesLabel: slowBatches
      .map(b => `${b.code} (${b.days_in_inventory}d, ${b.recovery_progress_percent.toFixed(1)}%)`)
      .join(' · '),
    mermaItems: summary.merma_items_count ?? 0,
    courtesyItems: summary.courtesy_items ?? 0,
    inconsistentBatchesCount: inconsistent.length,
    inconsistentBatchesLabel: inconsistent
      .map(e => `${e.item.code}: ${e.audit.summaryText}`)
      .join(' | ')
  };
}
