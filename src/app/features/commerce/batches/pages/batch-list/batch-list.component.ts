import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { Button } from 'primeng/button';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { Tooltip } from 'primeng/tooltip';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import {
  LucideBoxes,
  LucideCircleQuestionMark,
  LucideClock,
  LucideListFilter,
  LucidePackage,
  LucidePencil,
  LucideTrendingUp,
  LucideTriangleAlert,
  LucideWallet,
  LucideX
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';
import { LoggerService } from '@core/services/logger.service';

import { DataSkeletonComponent } from '@shared/components/ui/data-skeleton/data-skeleton.component';

import { BatchDrawerComponent } from '../../components/batch-drawer/batch-drawer.component';
import { BatchFilterDrawerComponent } from '../../components/batch-filter-drawer/batch-filter-drawer.component';
import { BatchPortfolioGuideDrawerComponent } from '../../components/batch-portfolio-guide-drawer/batch-portfolio-guide-drawer.component';
import {
  auditBatchInventory,
  Batch,
  BatchInventoryAudit,
  BatchMetrics,
  BatchPortfolioParams,
  BatchPortfolioReport,
  formatBatchCurrency,
  getBatchFinancialStatusInfo,
  getClampedRecoveryProgress,
  getRecoveryBaseBarWidth,
  getRecoveryProgressBarClass,
  getRecoverySurplusBarWidth,
  getRecoverySurplusPercent
} from '../../models/batch.model';
import { BatchService } from '../../services/batch.service';
import { BatchFilterService, BatchFilterState } from '../../services/batch-filter.service';
import { resolvePortfolioSummary } from '../batch-portfolio-report/batch-portfolio-report.utils';

@Component({
  selector: 'app-batch-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    Tag,
    Button,
    InputText,
    IconField,
    InputIcon,
    Tooltip,
    LucideBoxes,
    LucideCircleQuestionMark,
    LucideWallet,
    LucideTrendingUp,
    LucideClock,
    LucidePackage,
    LucidePencil,
    LucideTriangleAlert,
    LucideListFilter,
    LucideX,
    DataSkeletonComponent,
    BatchDrawerComponent,
    BatchFilterDrawerComponent,
    BatchPortfolioGuideDrawerComponent
  ],
  templateUrl: './batch-list.component.html',
  styleUrls: ['./batch-list.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BatchListComponent implements OnInit {
  private readonly batchService = inject(BatchService);
  private readonly filterService = inject(BatchFilterService);
  private readonly logger = inject(LoggerService);
  private readonly router = inject(Router);

  // State Signals
  readonly batchList = signal<Batch[]>([]);
  readonly totalRecords = signal<number>(0);
  readonly isLoading = signal<boolean>(false);
  readonly first = signal<number>(0);
  readonly rows = signal<number>(15);

  // Portfolio Global KPIs
  readonly portfolioReport = signal<BatchPortfolioReport | null>(null);
  readonly isLoadingPortfolio = signal<boolean>(false);
  readonly portfolioSummary = computed(() => resolvePortfolioSummary(this.portfolioReport()));
  readonly batchMetricsByKey = computed<Map<string, BatchMetrics>>(() => {
    const map = new Map<string, BatchMetrics>();
    const items = this.portfolioReport()?.items ?? [];
    for (const item of items) {
      if (item.id) map.set(item.id, item);
      if (item.batch_id) map.set(item.batch_id, item);
      if (item.code) map.set(item.code, item);
    }
    return map;
  });
  readonly inconsistentBatches = computed<{ batch: Batch; audit: BatchInventoryAudit }[]>(() => {
    const result: { batch: Batch; audit: BatchInventoryAudit }[] = [];
    for (const batch of this.batchList()) {
      const metrics = this.getRowMetrics(batch);
      const audit = auditBatchInventory(metrics ?? batch);
      if (!audit.isConsistent) {
        result.push({ batch, audit });
      }
    }
    return result;
  });

  // Search Debouncing
  private readonly searchSubject = new Subject<string>();
  readonly searchValue = signal<string>('');

  // Catalogs
  readonly investmentRounds = signal<CatalogItem[]>([]);
  readonly statuses = signal<CatalogItem[]>([]);
  readonly financialStatuses = signal<CatalogItem[]>([]);

  // Filters
  readonly selectedStatus = signal<string | null>(null);
  readonly selectedFinancialStatus = signal<string | null>(null);
  readonly selectedRound = signal<string | null>(null);
  readonly filterDrawerVisible = signal<boolean>(false);

  // Active filters count
  readonly activeFilterCount = computed<number>(() => {
    let count = 0;
    if (this.selectedStatus()) count++;
    if (this.selectedFinancialStatus()) count++;
    if (this.selectedRound()) count++;
    return count;
  });

  readonly currentFilterState = computed<BatchFilterState>(() => ({
    selectedStatus: this.selectedStatus(),
    selectedFinancialStatus: this.selectedFinancialStatus(),
    selectedRound: this.selectedRound()
  }));

  // Drawer
  readonly drawerVisible = signal<boolean>(false);
  readonly selectedBatch = signal<Batch | null>(null);
  readonly drawerMode = signal<'create' | 'edit'>('create');
  readonly guideVisible = signal<boolean>(false);

  // Mappings
  readonly statusesMap = computed(() => {
    return new Map(this.statuses().map(s => [String(s.value), s.label]));
  });

  readonly financialStatusesMap = computed(() => {
    return new Map(this.financialStatuses().map(f => [String(f.value), f.label]));
  });

  readonly roundsMap = computed(() => {
    return new Map(this.investmentRounds().map(r => [String(r.value), r.label]));
  });

  // Track current sort (default: más reciente primero)
  private currentSortField: string | undefined = 'purchase_date';
  private currentSortOrder: number | undefined = -1;

  constructor() {
    this.searchSubject
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        takeUntilDestroyed()
      )
      .subscribe(term => {
        this.first.set(0);
        this.fetchData(term);
        this.loadPortfolioMetrics(term);
      });
  }

  ngOnInit(): void {
    this.loadCatalogs();
    this.loadPortfolioMetrics();
  }

  private buildPortfolioParams(search = this.searchValue()): BatchPortfolioParams {
    const params: BatchPortfolioParams = {};
    const trimmedSearch = search.trim();
    if (trimmedSearch) params.search = trimmedSearch;
    if (this.selectedRound()) params.investment_round_id = this.selectedRound()!;
    if (this.selectedStatus()) params.status = this.selectedStatus()!;
    if (this.selectedFinancialStatus()) params.financial_status = this.selectedFinancialStatus()!;
    return params;
  }

  loadPortfolioMetrics(search = this.searchValue()): void {
    this.isLoadingPortfolio.set(true);
    const params = this.buildPortfolioParams(search);
    this.batchService.getPortfolioMetrics(params).subscribe({
      next: report => {
        this.portfolioReport.set(report);
        this.isLoadingPortfolio.set(false);
      },
      error: err => {
        this.logger.error('Error loading portfolio metrics', err, 'BatchListComponent');
        this.isLoadingPortfolio.set(false);
      }
    });
  }

  openPortfolioReport(): void {
    this.router.navigate(['/commerce/batches/portfolio-report']);
  }

  openGuide(): void {
    this.guideVisible.set(true);
  }

  getRowMetrics(batch: Batch): BatchMetrics | undefined {
    const map = this.batchMetricsByKey();
    return map.get(batch.id) || map.get(batch.code);
  }

  getClampedProgress(percent?: number | null): number {
    return getClampedRecoveryProgress(percent);
  }

  getBaseBarWidth(percent?: number | null): number {
    return getRecoveryBaseBarWidth(percent);
  }

  getSurplusBarWidth(percent?: number | null): number {
    return getRecoverySurplusBarWidth(percent);
  }

  getSurplusPercent(percent?: number | null): number {
    return getRecoverySurplusPercent(percent);
  }

  getRecoveryBarClass(percent?: number | null): string {
    return getRecoveryProgressBarClass(percent);
  }

  getInventoryAudit(data: Batch | BatchMetrics | null | undefined): BatchInventoryAudit {
    return auditBatchInventory(data);
  }

  getExistenciasTooltip(batch: Batch, metrics?: BatchMetrics): string {
    const audit = auditBatchInventory(metrics ?? batch);
    const alertSuffix = audit.isConsistent ? '' : ` | ⚠ ${audit.summaryText}`;
    if (!metrics) {
      return `Vendibles: ${batch.sellable_items_count} | Iniciales: ${batch.initial_items_count} | Merma: ${batch.merma_items_count}${alertSuffix}`;
    }
    const courtesyNote = metrics.courtesy_items > 0 ? ` (incl. ${metrics.courtesy_items} cortesías)` : '';
    return `Inicial: ${metrics.initial_items_count} | Merma: ${metrics.merma_items_count} | Vendibles: ${metrics.sellable_items_count} | Disponibles: ${metrics.available_items} | Salidas: ${metrics.sold_items}${courtesyNote}${alertSuffix}`;
  }

  formatCurrency(currency?: string | null): string {
    return formatBatchCurrency(currency);
  }

  getFinancialStatusTooltip(batch: Batch): string {
    const m = this.getRowMetrics(batch);
    if (!m) return '';
    const currency = formatBatchCurrency(m.currency || batch.currency);
    const sign = m.cash_balance >= 0 ? '+' : '';
    if (m.recovery_progress_percent > 100) {
      const surplus = (m.recovery_progress_percent - 100).toFixed(1);
      return `Capital 100% recuperado (+${surplus}% excedente) | Cobrado: ${m.collected_amount.toFixed(2)} ${currency} | Balance real: ${sign}${m.cash_balance.toFixed(2)} ${currency}`;
    }
    return `Recuperado: ${m.recovery_progress_percent.toFixed(1)}% | Cobrado: ${m.collected_amount.toFixed(2)} ${currency} | Balance real: ${sign}${m.cash_balance.toFixed(2)} ${currency}`;
  }

  private loadCatalogs(): void {
    this.batchService.getBatchCatalogs().subscribe({
      next: catalogs => {
        this.investmentRounds.set(catalogs.investmentRounds);
        this.statuses.set(catalogs.statuses);
        this.financialStatuses.set(catalogs.financialStatuses);
      },
      error: err => {
        this.logger.error('Error loading batch catalogs', err, 'BatchListComponent');
      }
    });
  }

  onLazyLoad(event: TableLazyLoadEvent): void {
    this.first.set(event.first ?? 0);
    this.rows.set(event.rows ?? 15);
    const field = Array.isArray(event.sortField) ? event.sortField[0] : event.sortField;
    this.currentSortField = field ?? undefined;
    this.currentSortOrder = event.sortOrder ?? undefined;

    this.fetchData(this.searchValue());
  }

  onSearchChange(term: string): void {
    this.searchValue.set(term);
    this.searchSubject.next(term);
  }

  onSearchInput(event: Event): void {
    const term = (event.target as HTMLInputElement)?.value || '';
    this.onSearchChange(term);
  }

  openFilterDrawer(): void {
    this.filterDrawerVisible.set(true);
  }

  onFilterApplied(state: BatchFilterState): void {
    this.selectedStatus.set(state.selectedStatus);
    this.selectedFinancialStatus.set(state.selectedFinancialStatus);
    this.selectedRound.set(state.selectedRound);
    this.first.set(0);
    this.fetchData(this.searchValue());
    this.loadPortfolioMetrics(this.searchValue());
  }

  onFilterCleared(): void {
    this.clearFilters();
  }

  clearStatusFilter(): void {
    this.selectedStatus.set(null);
    this.first.set(0);
    this.fetchData(this.searchValue());
    this.loadPortfolioMetrics(this.searchValue());
  }

  clearFinancialStatusFilter(): void {
    this.selectedFinancialStatus.set(null);
    this.first.set(0);
    this.fetchData(this.searchValue());
    this.loadPortfolioMetrics(this.searchValue());
  }

  clearRoundFilter(): void {
    this.selectedRound.set(null);
    this.first.set(0);
    this.fetchData(this.searchValue());
    this.loadPortfolioMetrics(this.searchValue());
  }

  clearFilters(): void {
    this.searchValue.set('');
    this.selectedStatus.set(null);
    this.selectedFinancialStatus.set(null);
    this.selectedRound.set(null);
    this.first.set(0);
    this.fetchData('');
    this.loadPortfolioMetrics('');
  }

  getStatusLabel(status: string): string {
    return this.statusesMap().get(status) || status;
  }

  getFinancialStatusLabel(status: string): string {
    return this.financialStatusesMap().get(status) || status;
  }

  getRoundLabel(roundId: string): string {
    return this.roundsMap().get(roundId) || roundId;
  }

  fetchData(search = ''): void {
    this.isLoading.set(true);

    const filterState: BatchFilterState = {
      selectedStatus: this.selectedStatus(),
      selectedFinancialStatus: this.selectedFinancialStatus(),
      selectedRound: this.selectedRound()
    };

    const params = this.filterService.buildParams(
      filterState,
      search,
      this.first(),
      this.rows(),
      this.currentSortField,
      this.currentSortOrder
    );

    this.batchService.loadBatchPage(params).subscribe({
      next: result => {
        this.batchList.set(result.data);
        this.totalRecords.set(result.total);
        this.isLoading.set(false);
      },
      error: err => {
        this.logger.error('Error fetching batches page', err, 'BatchListComponent');
        this.isLoading.set(false);
      }
    });
  }

  openCreate(): void {
    this.selectedBatch.set(null);
    this.drawerMode.set('create');
    this.drawerVisible.set(true);
  }

  openEdit(batch: Batch): void {
    this.selectedBatch.set(batch);
    this.drawerMode.set('edit');
    this.drawerVisible.set(true);
  }

  onBatchSaved(batch: Batch): void {
    this.logger.info('Batch saved successfully', { id: batch.id, code: batch.code }, 'BatchListComponent');
    this.selectedBatch.set(batch);
    this.drawerMode.set('edit');
    this.fetchData(this.searchValue());
    this.loadPortfolioMetrics();
  }

  onBatchDeleted(id: string): void {
    this.logger.info('Batch deleted successfully', { id }, 'BatchListComponent');
    this.fetchData(this.searchValue());
    this.loadPortfolioMetrics();
  }

  onBatchRecalculated(batch: Batch): void {
    this.logger.info('Batch recalculated successfully', { id: batch.id, code: batch.code }, 'BatchListComponent');
    this.fetchData(this.searchValue());
    this.loadPortfolioMetrics();
  }

  getStatusSeverity(status: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    switch (status) {
      case 'active':
        return 'info';
      case 'liquidated':
        return 'success';
      case 'archived':
        return 'secondary';
      default:
        return 'secondary';
    }
  }

  getFinancialStatusSeverity(status: string): 'success' | 'warn' | 'info' | 'danger' | 'secondary' {
    return getBatchFinancialStatusInfo(status).severity;
  }
}
