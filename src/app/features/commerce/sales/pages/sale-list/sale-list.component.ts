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

import { Button } from 'primeng/button';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Paginator } from 'primeng/paginator';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { Tooltip } from 'primeng/tooltip';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import {
  LucideLayoutGrid,
  LucideListFilter,
  LucidePackage,
  LucidePhone,
  LucideShoppingCart,
  LucideTable2,
  LucideX
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';
import { LoggerService } from '@core/services/logger.service';

import { DataSkeletonComponent } from '@shared/components/ui/data-skeleton/data-skeleton.component';

import { SaleDrawerComponent } from '../../components/sale-drawer/sale-drawer.component';
import { SaleFilterDrawerComponent } from '../../components/sale-filter-drawer/sale-filter-drawer.component';
import {
  getCostingMethodBadgeClass,
  getCostingMethodShortLabel,
  getSaleTotalUnits,
  getSaleUniqueBatches,
  Sale,
  SaleBatchSummary
} from '../../models/sale.model';
import { SaleService } from '../../services/sale.service';
import { SaleFilterService, SaleFilterState } from '../../services/sale-filter.service';

@Component({
  selector: 'app-sale-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    Paginator,
    Tag,
    Button,
    InputText,
    IconField,
    InputIcon,
    Tooltip,
    LucideShoppingCart,
    LucideTable2,
    LucideLayoutGrid,
    LucideListFilter,
    LucidePackage,
    LucideX,
    LucidePhone,
    DataSkeletonComponent,
    SaleDrawerComponent,
    SaleFilterDrawerComponent
  ],
  templateUrl: './sale-list.component.html',
  styleUrls: ['./sale-list.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SaleListComponent implements OnInit {
  private readonly saleService = inject(SaleService);
  private readonly filterService = inject(SaleFilterService);
  private readonly logger = inject(LoggerService);

  // View Mode: 'table' (ERP / Backoffice) vs 'cards' (Comercial / Visual)
  readonly viewMode = signal<'table' | 'cards'>(
    (typeof localStorage !== 'undefined' &&
      (localStorage.getItem('uyuni_sales_view_mode') as 'table' | 'cards')) ||
      'table'
  );

  // State Signals
  readonly salesList = signal<Sale[]>([]);
  readonly totalRecords = signal<number>(0);
  readonly isLoading = signal<boolean>(false);
  readonly first = signal<number>(0);
  readonly rows = signal<number>(
    (typeof localStorage !== 'undefined' &&
      localStorage.getItem('uyuni_sales_view_mode') === 'cards')
      ? 12
      : 15
  );

  // Search Debouncing
  private readonly searchSubject = new Subject<string>();
  readonly searchValue = signal<string>('');

  // Catalogs
  readonly salesChannels = signal<CatalogItem[]>([]);
  readonly paymentStatuses = signal<CatalogItem[]>([]);
  readonly paymentMethods = signal<CatalogItem[]>([]);
  readonly deliveryModalities = signal<CatalogItem[]>([]);
  readonly deliveryPaidBy = signal<CatalogItem[]>([]);
  readonly deliveryStatuses = signal<CatalogItem[]>([]);
  readonly batches = signal<CatalogItem[]>([]);

  // Row expansion state
  readonly expandedRowKeys = signal<Record<string, boolean>>({});

  // Filters State
  readonly selectedChannel = signal<string | null>(null);
  readonly selectedPaymentStatus = signal<string | null>(null);
  readonly selectedDeliveryStatus = signal<string | null>(null);
  readonly selectedBatchId = signal<string | null>(null);
  readonly selectedCostingMethod = signal<string | null>(null);
  readonly filterDrawerVisible = signal<boolean>(false);

  readonly activeFilterCount = computed<number>(() => {
    let count = 0;
    if (this.selectedChannel()) count++;
    if (this.selectedPaymentStatus()) count++;
    if (this.selectedDeliveryStatus()) count++;
    if (this.selectedBatchId()) count++;
    if (this.selectedCostingMethod()) count++;
    return count;
  });

  readonly currentFilterState = computed<SaleFilterState>(() => ({
    selectedChannel: this.selectedChannel(),
    selectedPaymentStatus: this.selectedPaymentStatus(),
    selectedDeliveryStatus: this.selectedDeliveryStatus(),
    selectedBatchId: this.selectedBatchId(),
    selectedCostingMethod: this.selectedCostingMethod()
  }));

  // Drawer
  readonly drawerVisible = signal<boolean>(false);
  readonly selectedSale = signal<Sale | null>(null);
  readonly drawerMode = signal<'create' | 'edit'>('create');

  // Mappings
  readonly paymentStatusesMap = computed(() => {
    return new Map(this.paymentStatuses().map(s => [String(s.value), s.label]));
  });

  readonly deliveryStatusesMap = computed(() => {
    return new Map(this.deliveryStatuses().map(d => [String(d.value), d.label]));
  });

  readonly paymentMethodsMap = computed(() => {
    return new Map(this.paymentMethods().map(p => [String(p.value), p.label]));
  });

  readonly deliveryModalitiesMap = computed(() => {
    return new Map(this.deliveryModalities().map(m => [String(m.value), m.label]));
  });

  // Track current sort
  private currentSortField: string | undefined = 'sale_number';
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
      });
  }

  ngOnInit(): void {
    this.loadCatalogs();
  }

  setViewMode(mode: 'table' | 'cards'): void {
    this.viewMode.set(mode);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('uyuni_sales_view_mode', mode);
    }
    this.rows.set(mode === 'cards' ? 12 : 15);
    this.first.set(0);
    this.fetchData(this.searchValue());
  }

  openFilterDrawer(): void {
    this.filterDrawerVisible.set(true);
  }

  onFilterApplied(state: SaleFilterState): void {
    this.selectedChannel.set(state.selectedChannel);
    this.selectedPaymentStatus.set(state.selectedPaymentStatus);
    this.selectedDeliveryStatus.set(state.selectedDeliveryStatus);
    this.selectedBatchId.set(state.selectedBatchId);
    this.selectedCostingMethod.set(state.selectedCostingMethod);
    this.first.set(0);
    this.fetchData(this.searchValue());
  }

  onFilterCleared(): void {
    this.selectedChannel.set(null);
    this.selectedPaymentStatus.set(null);
    this.selectedDeliveryStatus.set(null);
    this.selectedBatchId.set(null);
    this.selectedCostingMethod.set(null);
    this.first.set(0);
    this.fetchData(this.searchValue());
  }

  clearChannelFilter(): void {
    this.selectedChannel.set(null);
    this.first.set(0);
    this.fetchData(this.searchValue());
  }

  clearPaymentStatusFilter(): void {
    this.selectedPaymentStatus.set(null);
    this.first.set(0);
    this.fetchData(this.searchValue());
  }

  clearDeliveryStatusFilter(): void {
    this.selectedDeliveryStatus.set(null);
    this.first.set(0);
    this.fetchData(this.searchValue());
  }

  clearBatchFilter(): void {
    this.selectedBatchId.set(null);
    this.first.set(0);
    this.fetchData(this.searchValue());
  }

  clearCostingMethodFilter(): void {
    this.selectedCostingMethod.set(null);
    this.first.set(0);
    this.fetchData(this.searchValue());
  }

  clearAllFilters(): void {
    this.searchValue.set('');
    this.selectedChannel.set(null);
    this.selectedPaymentStatus.set(null);
    this.selectedDeliveryStatus.set(null);
    this.selectedBatchId.set(null);
    this.selectedCostingMethod.set(null);
    this.first.set(0);
    this.fetchData('');
  }

  onPageChange(event: { first?: number; rows?: number }): void {
    this.first.set(event.first ?? 0);
    this.rows.set(event.rows ?? 12);
    this.fetchData(this.searchValue());
  }

  private loadCatalogs(): void {
    this.saleService.getSaleCatalogs().subscribe({
      next: catalogs => {
        this.salesChannels.set(catalogs.salesChannels);
        this.paymentStatuses.set(catalogs.paymentStatuses);
        this.paymentMethods.set(catalogs.paymentMethods);
        this.deliveryModalities.set(catalogs.deliveryModalities);
        this.deliveryPaidBy.set(catalogs.deliveryPaidBy);
        this.deliveryStatuses.set(catalogs.deliveryStatuses);
        this.batches.set(catalogs.batches);
      },
      error: err => {
        this.logger.error('Error loading sale catalogs', err, 'SaleListComponent');
      }
    });
  }

  onLazyLoad(event: TableLazyLoadEvent): void {
    this.first.set(event.first ?? 0);
    this.rows.set(event.rows ?? 15);
    const field = Array.isArray(event.sortField) ? event.sortField[0] : event.sortField;
    this.currentSortField = field ?? 'sale_number';
    this.currentSortOrder = field ? (event.sortOrder ?? -1) : -1;

    this.fetchData(this.searchValue());
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    const term = input.value;
    this.searchValue.set(term);
    this.searchSubject.next(term);
  }

  fetchData(search = ''): void {
    this.isLoading.set(true);

    const filterState: SaleFilterState = {
      selectedChannel: this.selectedChannel(),
      selectedPaymentStatus: this.selectedPaymentStatus(),
      selectedDeliveryStatus: this.selectedDeliveryStatus(),
      selectedBatchId: this.selectedBatchId(),
      selectedCostingMethod: this.selectedCostingMethod()
    };

    const params = this.filterService.buildParams(
      filterState,
      search,
      this.first(),
      this.rows(),
      this.currentSortField,
      this.currentSortOrder
    );

    this.saleService.loadSalePage(params).subscribe({
      next: result => {
        this.salesList.set(result.data);
        this.totalRecords.set(result.total);
        this.expandedRowKeys.set({});
        this.isLoading.set(false);
      },
      error: err => {
        this.logger.error('Error fetching sales page', err, 'SaleListComponent');
        this.isLoading.set(false);
      }
    });
  }

  openCreate(): void {
    this.selectedSale.set(null);
    this.drawerMode.set('create');
    this.drawerVisible.set(true);
  }

  openEdit(sale: Sale): void {
    this.selectedSale.set(sale);
    this.drawerMode.set('edit');
    this.drawerVisible.set(true);
  }

  onSaleSaved(sale: Sale): void {
    this.logger.info('Sale saved successfully', { id: sale.id, sale_number: sale.sale_number }, 'SaleListComponent');
    this.selectedSale.set(sale);
    this.drawerMode.set('edit');
    this.fetchData(this.searchValue());
  }

  onSaleDeleted(id: string): void {
    this.logger.info('Sale deleted successfully', { id }, 'SaleListComponent');
    this.fetchData(this.searchValue());
  }

  toggleRowExpansion(saleId: string): void {
    this.expandedRowKeys.update(current => {
      const next = { ...current };
      if (next[saleId]) {
        delete next[saleId];
      } else {
        next[saleId] = true;
      }
      return next;
    });
  }

  isRowExpanded(saleId: string): boolean {
    return this.expandedRowKeys()[saleId] === true;
  }

  getTotalUnits(sale: Sale): number {
    return getSaleTotalUnits(sale);
  }

  getUniqueBatches(sale: Sale): SaleBatchSummary[] {
    return getSaleUniqueBatches(sale);
  }

  getBatchMethodLabel(method?: string | null): string {
    return getCostingMethodShortLabel(method);
  }

  getBatchMethodBadgeClass(method?: string | null): string {
    return getCostingMethodBadgeClass(method);
  }

  getBatchTooltip(batch: SaleBatchSummary): string {
    const namePart = batch.name || batch.code || 'Lote';
    const methodPart = getCostingMethodShortLabel(batch.costingMethod);
    return `${namePart} · ${methodPart}`;
  }

  getItemsTooltip(sale: Sale): string {
    if (!sale.items?.length) return 'Sin productos registrados';
    return sale.items
      .map(item => {
        const batch = item.batch_code || item.batch_name;
        const batchSuffix = batch ? ` [${batch}]` : '';
        return `${item.quantity}× ${item.product_name}${batchSuffix}`;
      })
      .join('\n');
  }

  getBatchFilterLabel(batchId: string | null): string {
    if (!batchId) return '';
    const found = this.batches().find(b => String(b.value) === String(batchId));
    return found ? found.label : batchId;
  }

  getChannelLabel(channel: string | null): string {
    if (!channel) return '';
    const found = this.salesChannels().find(c => c.value === channel || c.label === channel);
    return found ? found.label : channel;
  }

  getPaymentStatusLabel(status: string | null): string {
    if (!status) return '';
    return this.paymentStatusesMap().get(status) || status;
  }

  getDeliveryStatusLabel(status: string | null): string {
    if (!status) return '';
    return this.deliveryStatusesMap().get(status) || status;
  }

  getPaymentStatusSeverity(status: string): 'success' | 'warn' | 'info' | 'danger' | 'secondary' {
    switch (status) {
      case 'COLLECTED':
        return 'success';
      case 'PENDING':
        return 'warn';
      case 'COURTESY':
        return 'info';
      case 'REFUNDED':
        return 'danger';
      default:
        return 'secondary';
    }
  }

  getDeliveryStatusSeverity(status: string): 'success' | 'warn' | 'secondary' {
    switch (status) {
      case 'DELIVERED':
        return 'success';
      case 'PENDING':
        return 'warn';
      default:
        return 'secondary';
    }
  }
}
