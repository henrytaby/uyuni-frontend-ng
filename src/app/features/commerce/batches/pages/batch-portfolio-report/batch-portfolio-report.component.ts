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

import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { Tooltip } from 'primeng/tooltip';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import {
  LucideArrowLeft,
  LucideChartBar,
  LucideCircleCheck,
  LucideCircleQuestionMark,
  LucideFileSpreadsheet,
  LucideTarget,
  LucideTrendingUp,
  LucideTriangleAlert,
  LucideWallet
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';
import { LoggerService } from '@core/services/logger.service';

import { DataSkeletonComponent } from '@shared/components/ui/data-skeleton/data-skeleton.component';
import { extractApiErrorMessage } from '@shared/utils/api-error.utils';

import { BatchDrawerComponent } from '../../components/batch-drawer/batch-drawer.component';
import { BatchPortfolioGuideDrawerComponent } from '../../components/batch-portfolio-guide-drawer/batch-portfolio-guide-drawer.component';
import { GuideSectionId } from '../../components/batch-portfolio-guide-drawer/batch-portfolio-guide-drawer.data';
import {
  auditBatchInventory,
  Batch,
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
import {
  buildPortfolioCsvContent,
  buildPortfolioInsights,
  PortfolioInsights,
  resolvePortfolioSummary,
  triggerCsvDownload
} from './batch-portfolio-report.utils';

@Component({
  selector: 'app-batch-portfolio-report',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    Button,
    InputText,
    IconField,
    InputIcon,
    Select,
    Tag,
    Tooltip,
    LucideArrowLeft,
    LucideFileSpreadsheet,
    LucideWallet,
    LucideTrendingUp,
    LucideChartBar,
    LucideTarget,
    LucideCircleQuestionMark,
    LucideCircleCheck,
    LucideTriangleAlert,
    DataSkeletonComponent,
    BatchDrawerComponent,
    BatchPortfolioGuideDrawerComponent
  ],
  templateUrl: './batch-portfolio-report.component.html',
  styleUrls: ['./batch-portfolio-report.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BatchPortfolioReportComponent implements OnInit {
  private readonly batchService = inject(BatchService);
  private readonly logger = inject(LoggerService);
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);

  private readonly search$ = new Subject<string>();

  // State
  readonly report = signal<BatchPortfolioReport | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  // Catalogs
  readonly investmentRounds = signal<CatalogItem[]>([]);
  readonly statuses = signal<CatalogItem[]>([]);
  readonly financialStatuses = signal<CatalogItem[]>([]);

  // Filters
  readonly searchValue = signal<string>('');
  readonly selectedRound = signal<string | null>(null);
  readonly selectedFinancialStatus = signal<string | null>(null);
  readonly selectedStatus = signal<string | null>(null);

  // Drawer preview/edit & guide
  readonly drawerVisible = signal<boolean>(false);
  readonly selectedBatch = signal<Batch | null>(null);
  readonly guideVisible = signal<boolean>(false);
  readonly guideSection = signal<GuideSectionId>('all');
  readonly guideBlockId = signal<string>('all');

  // Derived data
  readonly items = computed<BatchMetrics[]>(() => this.report()?.items ?? []);
  readonly summary = computed(() => resolvePortfolioSummary(this.report()));
  readonly insights = computed<PortfolioInsights | null>(() =>
    buildPortfolioInsights(this.summary(), this.items())
  );

  readonly activeFilterCount = computed<number>(() => {
    let count = 0;
    if (this.searchValue().trim()) count++;
    if (this.selectedRound()) count++;
    if (this.selectedFinancialStatus()) count++;
    if (this.selectedStatus()) count++;
    return count;
  });

  readonly financialStatusesMap = computed(() => {
    return new Map(this.financialStatuses().map(f => [String(f.value), f.label]));
  });

  constructor() {
    this.search$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(() => {
        this.loadReport();
      });
  }

  ngOnInit(): void {
    this.loadCatalogs();
    this.loadReport();
  }

  private loadCatalogs(): void {
    this.batchService.getBatchCatalogs().subscribe({
      next: catalogs => {
        this.investmentRounds.set(catalogs.investmentRounds);
        this.statuses.set(catalogs.statuses);
        this.financialStatuses.set(catalogs.financialStatuses);
      },
      error: err => {
        this.logger.error('Error loading batch catalogs for portfolio report', err, 'BatchPortfolioReportComponent');
      }
    });
  }

  loadReport(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const params: BatchPortfolioParams = {};
    const search = this.searchValue().trim();
    if (search) params.search = search;
    if (this.selectedRound()) params.investment_round_id = this.selectedRound()!;
    if (this.selectedFinancialStatus()) params.financial_status = this.selectedFinancialStatus()!;
    if (this.selectedStatus()) params.status = this.selectedStatus()!;

    this.batchService.getPortfolioMetrics(params).subscribe({
      next: data => {
        this.report.set(data);
        this.isLoading.set(false);
      },
      error: err => {
        this.logger.error('Error fetching portfolio metrics report', err, 'BatchPortfolioReportComponent');
        this.errorMessage.set(
          extractApiErrorMessage(err, 'No se pudo cargar el reporte financiero del portafolio.')
        );
        this.isLoading.set(false);
      }
    });
  }

  onSearchInput(event: Event): void {
    const val = (event.target as HTMLInputElement)?.value || '';
    this.searchValue.set(val);
    this.search$.next(val);
  }

  onRoundFilterChange(roundId: string | null): void {
    this.selectedRound.set(roundId);
    this.loadReport();
  }

  onFinancialStatusFilterChange(status: string | null): void {
    this.selectedFinancialStatus.set(status);
    this.loadReport();
  }

  onStatusFilterChange(status: string | null): void {
    this.selectedStatus.set(status);
    this.loadReport();
  }

  clearFilters(): void {
    this.searchValue.set('');
    this.selectedRound.set(null);
    this.selectedFinancialStatus.set(null);
    this.selectedStatus.set(null);
    this.loadReport();
  }

  goBack(): void {
    this.router.navigate(['/commerce/batches']);
  }

  openGuide(): void {
    this.guideSection.set('all');
    this.guideBlockId.set('all');
    this.guideVisible.set(true);
  }

  openGuideBlock(blockId: string, event?: Event): void {
    event?.stopPropagation();
    this.guideSection.set('columns');
    this.guideBlockId.set(blockId);
    this.guideVisible.set(true);
  }

  canOpenBatch(item: BatchMetrics): boolean {
    return Boolean(item.id || item.batch_id);
  }

  openBatchDrawer(item: BatchMetrics): void {
    const batchId = item.id || item.batch_id;
    if (!batchId) return;

    const stubBatch: Batch = {
      id: batchId,
      code: item.code,
      name: item.name,
      investment_round_id: item.investment_round_id ?? null,
      provider: item.provider ?? null,
      purchase_date: item.purchase_date ?? null,
      purchase_price: item.total_cost,
      freight_cost: 0,
      total_cost: item.total_cost,
      currency: item.currency || 'BOB',
      initial_items_count: item.initial_items_count,
      merma_items_count: item.merma_items_count,
      sellable_items_count: item.sellable_items_count,
      unit_cost: item.unit_cost,
      status: item.status || 'active',
      financial_status: item.financial_status
    };

    this.selectedBatch.set(stubBatch);
    this.drawerVisible.set(true);
  }

  onDrawerChanged(): void {
    this.loadReport();
  }

  getFinancialStatusLabel(status: string): string {
    const mapped = this.financialStatusesMap().get(status);
    return mapped || getBatchFinancialStatusInfo(status).label;
  }

  getFinancialStatusSeverity(status: string): 'success' | 'warn' | 'info' | 'secondary' {
    return getBatchFinancialStatusInfo(status).severity;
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

  formatCurrency(currency?: string | null): string {
    return formatBatchCurrency(currency);
  }

  getInventoryAudit(item: BatchMetrics): ReturnType<typeof auditBatchInventory> {
    return auditBatchInventory(item);
  }

  exportCsv(): void {
    const rows = this.items();
    if (rows.length === 0) return;

    const csv = buildPortfolioCsvContent(rows, this.summary());
    const today = new Date().toISOString().slice(0, 10);
    const filename = `reporte-portafolio-cajas-${today}.csv`;

    triggerCsvDownload(csv, filename);
    this.messageService.add({
      severity: 'success',
      summary: 'Reporte Exportado',
      detail: `Se descargó "${filename}" con ${rows.length} caja(s) y fila de totales.`
    });
  }
}
