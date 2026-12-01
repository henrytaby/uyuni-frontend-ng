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

import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Paginator } from 'primeng/paginator';
import { Select } from 'primeng/select';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { Tooltip } from 'primeng/tooltip';
import { Subject } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import {
  LucideCircleCheck,
  LucideCircleQuestionMark,
  LucideCopy,
  LucideExternalLink,
  LucideLayoutGrid,
  LucideListFilter,
  LucideMapPin,
  LucidePackage,
  LucidePencil,
  LucideTable2,
  LucideVideo,
  LucideX
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';
import { LoggerService } from '@core/services/logger.service';

import { DataSkeletonComponent } from '@shared/components/ui/data-skeleton/data-skeleton.component';
import { CloudinaryUrlPipe } from '@shared/pipe/cloudinary-url.pipe';

import { CommerceAssistantDrawerComponent } from '../../../assistant/components/commerce-assistant-drawer/commerce-assistant-drawer.component';
import { ProductMasterDrawerComponent } from '../../components/product-master-drawer/product-master-drawer.component';
import { ProductMasterFilterDrawerComponent } from '../../components/product-master-filter-drawer/product-master-filter-drawer.component';
import { ProductMasterGuideDrawerComponent } from '../../components/product-master-guide-drawer/product-master-guide-drawer.component';
import {
  formatProductCurrency,
  getProductMarketingProgress,
  getProductPriceTooltip,
  ProductMarketingProgress,
  ProductMaster,
  ProductMasterExternalLink,
  ProductStockStatusFilter
} from '../../models/product-master.model';
import { ProductMasterService } from '../../services/product-master.service';
import { ProductMasterFilterService, ProductMasterFilterState } from '../../services/product-master-filter.service';

@Component({
  selector: 'app-product-master-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    Paginator,
    Select,
    Tag,
    Button,
    InputText,
    IconField,
    InputIcon,
    Tooltip,
    LucideCircleCheck,
    LucideCircleQuestionMark,
    LucideVideo,
    LucideListFilter,
    LucideX,
    LucideTable2,
    LucideLayoutGrid,
    LucidePackage,
    LucidePencil,
    LucideExternalLink,
    LucideCopy,
    LucideMapPin,
    DataSkeletonComponent,
    CloudinaryUrlPipe,
    ProductMasterDrawerComponent,
    ProductMasterFilterDrawerComponent,
    ProductMasterGuideDrawerComponent,
    CommerceAssistantDrawerComponent
  ],
  templateUrl: './product-master-list.component.html',
  styleUrls: ['./product-master-list.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductMasterListComponent implements OnInit {
  private readonly productMasterService = inject(ProductMasterService);
  private readonly filterService = inject(ProductMasterFilterService);
  private readonly messageService = inject(MessageService);
  private readonly logger = inject(LoggerService);

  // View Mode: 'table' (ERP / Backoffice) vs 'cards' (Comercial / Live)
  readonly viewMode = signal<'table' | 'cards'>(
    (typeof localStorage !== 'undefined' &&
      (localStorage.getItem('uyuni_pm_view_mode') as 'table' | 'cards')) ||
      'table'
  );

  // State Signals
  readonly productList = signal<ProductMaster[]>([]);
  readonly totalRecords = signal<number>(0);
  readonly isLoading = signal<boolean>(false);
  readonly first = signal<number>(0);
  readonly rows = signal<number>(
    (typeof localStorage !== 'undefined' &&
      localStorage.getItem('uyuni_pm_view_mode') === 'cards')
      ? 12
      : 15
  );

  // Search Debouncing
  private readonly searchSubject = new Subject<string>();
  readonly searchInput = signal<string>('');
  readonly searchValue = signal<string>('');

  // Sorting State (default: most recent item_number first)
  readonly sortField = signal<string>('item_number');
  readonly sortOrder = signal<number>(-1);
  readonly selectedSortKey = signal<string>('item_number:desc');
  readonly sortOptions: { label: string; value: string }[] = [
    { label: '# Ítem: Reciente → Antiguo', value: 'item_number:desc' },
    { label: '# Ítem: Antiguo → Reciente', value: 'item_number:asc' },
    { label: 'Nombre: A → Z', value: 'name:asc' },
    { label: 'Nombre: Z → A', value: 'name:desc' },
    { label: 'Precio Publ.: Mayor → Menor', value: 'published_price:desc' },
    { label: 'Precio Publ.: Menor → Mayor', value: 'published_price:asc' },
    { label: 'Precio Oficial: Mayor → Menor', value: 'official_price:desc' },
    { label: 'Precio Oficial: Menor → Mayor', value: 'official_price:asc' },
    { label: 'Estado: Activos primero', value: 'is_active:desc' },
    { label: 'Estado: Inactivos primero', value: 'is_active:asc' }
  ];

  // Catalogs
  readonly categories = signal<CatalogItem[]>([]);
  readonly storageLocations = signal<CatalogItem[]>([]);

  // Filters State
  readonly selectedCategory = signal<string | null>(null);
  readonly selectedStorageLocation = signal<string | null>(null);
  readonly selectedStockStatus = signal<ProductStockStatusFilter | null>(null);
  readonly selectedHasVideo = signal<boolean | null>(null);
  readonly selectedWhatsappPublished = signal<boolean | null>(null);
  readonly selectedReviewed = signal<boolean | null>(null);
  readonly selectedActivo = signal<boolean | null>(null);
  readonly filterDrawerVisible = signal<boolean>(false);

  readonly activeFilterCount = computed<number>(() => {
    let count = 0;
    if (this.selectedCategory()) count++;
    if (this.selectedStorageLocation()) count++;
    if (this.selectedStockStatus() !== null) count++;
    if (this.selectedHasVideo() !== null) count++;
    if (this.selectedWhatsappPublished() !== null) count++;
    if (this.selectedReviewed() !== null) count++;
    if (this.selectedActivo() !== null) count++;
    return count;
  });

  readonly currentFilterState = computed<ProductMasterFilterState>(() => ({
    selectedCategory: this.selectedCategory(),
    selectedStorageLocation: this.selectedStorageLocation(),
    selectedStockStatus: this.selectedStockStatus(),
    selectedHasVideo: this.selectedHasVideo(),
    selectedWhatsappPublished: this.selectedWhatsappPublished(),
    selectedReviewed: this.selectedReviewed(),
    selectedActivo: this.selectedActivo()
  }));

  // Drawer
  readonly drawerVisible = signal<boolean>(false);
  readonly selectedProduct = signal<ProductMaster | null>(null);
  readonly drawerMode = signal<'create' | 'edit'>('create');
  readonly drawerInitialTab = signal<string>('0');
  readonly guideVisible = signal<boolean>(false);
  readonly isAssistantVisible = signal<boolean>(false);

  readonly activoOptions: { label: string; value: boolean }[] = [
    { label: 'Activos', value: true },
    { label: 'Inactivos', value: false }
  ];

  // Mapas para lookup rápido de etiquetas en la tabla
  readonly categoriesMap = computed(() => {
    return new Map(this.categories().map(c => [String(c.value), c.label]));
  });

  readonly storageLocationsMap = computed(() => {
    return new Map(this.storageLocations().map(b => [String(b.value), b.label]));
  });

  constructor() {
    this.searchSubject
      .pipe(debounceTime(400), takeUntilDestroyed())
      .subscribe(value => {
        if (this.searchInput() !== value || value === this.searchValue()) return;
        this.searchValue.set(value);
        this.first.set(0);
        this.loadData({ first: 0, rows: this.rows() });
      });
  }

  ngOnInit(): void {
    this.loadCatalogs();
    if (this.viewMode() === 'cards') {
      this.loadData({ first: this.first(), rows: this.rows() });
    }
  }

  setViewMode(mode: 'table' | 'cards'): void {
    const prevMode = this.viewMode();
    this.viewMode.set(mode);
    try {
      localStorage.setItem('uyuni_pm_view_mode', mode);
    } catch {
      // ignore storage error
    }

    if (prevMode !== mode) {
      const targetRows = mode === 'cards' ? 12 : 15;
      this.rows.set(targetRows);
      this.first.set(0);
      if (mode === 'cards') {
        this.loadData({ first: 0, rows: targetRows });
      }
    }
  }

  private loadCatalogs(): void {
    this.productMasterService.getCommerceCatalogs().subscribe({
      next: catalogs => {
        this.categories.set(catalogs.categories);
        this.storageLocations.set(catalogs.storageLocations);
      },
      error: err => {
        this.logger.error('Error loading commerce catalogs', err, 'ProductMasterListComponent');
      }
    });
  }

  openCreateProduct(): void {
    this.selectedProduct.set(null);
    this.drawerMode.set('create');
    this.drawerInitialTab.set('0');
    this.drawerVisible.set(true);
  }

  openEditProduct(product: ProductMaster, initialTab = '0'): void {
    this.selectedProduct.set(product);
    this.drawerMode.set('edit');
    this.drawerInitialTab.set(initialTab);
    this.drawerVisible.set(true);
  }

  openGuide(): void {
    this.guideVisible.set(true);
  }

  openAssistant(): void {
    this.isAssistantVisible.set(true);
  }

  onOpenProductFromAssistant(itemNumber: number): void {
    this.logger.info('Opening product master from AI assistant', { itemNumber }, 'ProductMasterListComponent');
    this.productMasterService.getProductMasterByNumber(itemNumber).subscribe({
      next: product => {
        this.openEditProduct(product);
      },
      error: err => {
        this.logger.error('Error fetching product master from assistant', err, 'ProductMasterListComponent');
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: `No se pudo abrir la Ficha Maestra #${itemNumber}.`
        });
      }
    });
  }

  onProductSaved(saved: ProductMaster): void {
    this.logger.info('Product master saved, reloading table', { id: saved.id }, 'ProductMasterListComponent');
    this.selectedProduct.set(saved);
    this.drawerMode.set('edit');
    this.loadData({ first: this.first(), rows: this.rows() });
  }

  onProductDeleted(id: string): void {
    this.logger.info('Product master deleted, reloading table', { id }, 'ProductMasterListComponent');
    this.loadData({ first: this.first(), rows: this.rows() });
  }

  onCoverImageChanged(event: { masterId: string; coverUrl: string | null }): void {
    this.logger.info('Product master cover image updated reactively', event, 'ProductMasterListComponent');
    this.productList.update(list =>
      list.map(p => (p.id === event.masterId ? { ...p, cover_image_url: event.coverUrl } : p))
    );
  }

  onVideoLinksChanged(event: {
    masterId: string;
    videoLinks: ProductMasterExternalLink[];
    hasVideo: boolean;
  }): void {
    this.logger.info(
      'Product master video links updated reactively',
      { masterId: event.masterId, count: event.videoLinks.length, hasVideo: event.hasVideo },
      'ProductMasterListComponent'
    );
    this.productList.update(list =>
      list.map(p =>
        p.id === event.masterId
          ? {
              ...p,
              has_video: event.hasVideo,
              video_links: event.videoLinks,
              video_links_count: event.videoLinks.length
            }
          : p
      )
    );
  }

  openFilterDrawer(): void {
    this.filterDrawerVisible.set(true);
  }

  onFilterApplied(state: ProductMasterFilterState): void {
    this.selectedCategory.set(state.selectedCategory);
    this.selectedStorageLocation.set(state.selectedStorageLocation);
    this.selectedStockStatus.set(state.selectedStockStatus ?? null);
    this.selectedHasVideo.set(state.selectedHasVideo ?? null);
    this.selectedWhatsappPublished.set(state.selectedWhatsappPublished ?? null);
    this.selectedReviewed.set(state.selectedReviewed ?? null);
    this.selectedActivo.set(state.selectedActivo);
    this.resetAndReload();
  }

  onFilterCleared(): void {
    this.selectedCategory.set(null);
    this.selectedStorageLocation.set(null);
    this.selectedStockStatus.set(null);
    this.selectedHasVideo.set(null);
    this.selectedWhatsappPublished.set(null);
    this.selectedReviewed.set(null);
    this.selectedActivo.set(null);
    this.resetAndReload();
  }

  clearCategoryFilter(): void {
    this.selectedCategory.set(null);
    this.resetAndReload();
  }

  clearStorageLocationFilter(): void {
    this.selectedStorageLocation.set(null);
    this.resetAndReload();
  }

  clearStockStatusFilter(): void {
    this.selectedStockStatus.set(null);
    this.resetAndReload();
  }

  clearHasVideoFilter(): void {
    this.selectedHasVideo.set(null);
    this.resetAndReload();
  }

  clearWhatsappPublishedFilter(): void {
    this.selectedWhatsappPublished.set(null);
    this.resetAndReload();
  }

  clearReviewedFilter(): void {
    this.selectedReviewed.set(null);
    this.resetAndReload();
  }

  clearActivoFilter(): void {
    this.selectedActivo.set(null);
    this.resetAndReload();
  }

  clearFilters(): void {
    this.onFilterCleared();
  }

  private resetAndReload(): void {
    this.first.set(0);
    this.loadData({ first: 0, rows: this.rows() });
  }

  loadData(event: TableLazyLoadEvent | { first: number; rows: number }): void {
    this.isLoading.set(true);

    const newFirst = event.first ?? 0;
    const newRows = event.rows ?? 15;

    this.first.set(newFirst);
    this.rows.set(newRows);

    const filterState = this.currentFilterState();

    if ('sortField' in event && event.sortField) {
      const nextSortField = event.sortField.toString();
      const nextSortOrder = event.sortOrder ?? -1;
      this.sortField.set(nextSortField);
      this.sortOrder.set(nextSortOrder);
      this.selectedSortKey.set(`${nextSortField}:${nextSortOrder === 1 ? 'asc' : 'desc'}`);
    }

    const params = this.filterService.buildParams(
      filterState,
      this.searchValue(),
      newFirst,
      newRows,
      this.sortField(),
      this.sortOrder()
    );

    this.productMasterService.loadProductMasterPage(params).subscribe({
      next: result => {
        this.productList.set(result.data);
        this.totalRecords.set(result.total);
        this.isLoading.set(false);
      },
      error: err => {
        this.logger.error('Error loading product masters data', err, 'ProductMasterListComponent');
        this.isLoading.set(false);
      }
    });
  }

  onPaginatorChange(event: { first?: number; rows?: number }): void {
    const f = event.first ?? 0;
    const r = event.rows ?? this.rows();
    this.first.set(f);
    this.rows.set(r);
    this.loadData({ first: f, rows: r });
  }

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchInput.set(value);
    this.searchSubject.next(value);
  }

  clearSearch(): void {
    this.searchInput.set('');
    if (this.searchValue() === '') return;
    this.searchValue.set('');
    this.first.set(0);
    this.loadData({ first: 0, rows: this.rows() });
  }

  onCardSortChange(sortKey: string): void {
    const [field, order] = sortKey.split(':');
    if (!field) return;
    this.selectedSortKey.set(sortKey);
    this.sortField.set(field);
    this.sortOrder.set(order === 'asc' ? 1 : -1);
    this.first.set(0);
    this.loadData({ first: 0, rows: this.rows() });
  }

  formatCurrency(currency?: string | null): string {
    return formatProductCurrency(currency);
  }

  getMarketingProgress(prod: ProductMaster): ProductMarketingProgress {
    return getProductMarketingProgress(prod);
  }

  getPriceTooltip(prod: ProductMaster): string {
    return getProductPriceTooltip(prod);
  }

  getCategoryLabel(id?: string | null): string {
    if (!id) return 'General';
    return this.categoriesMap().get(id) || 'General';
  }

  getStorageLocationLabel(id?: string | null): string {
    if (!id) return '';
    return this.storageLocationsMap().get(id) || '';
  }

  getInitials(name?: string | null): string {
    if (!name) return 'PR';
    const words = name.trim().split(/\s+/);
    if (words.length >= 2) {
      return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  copyPitch(prod: ProductMaster): void {
    const pricePub = prod.published_price ? `Bs. ${prod.published_price.toFixed(2)}` : 'A consultar';
    const text = `*${prod.name}* (Ítem #${prod.item_number})\n` +
      `💰 *Precio de Oferta:* ${pricePub}\n` +
      (prod.description ? `📝 ${prod.description}\n` : '') +
      `📦 Stock disponible: ${prod.total_available_stock} unid.`;

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        this.messageService.add({
          severity: 'success',
          summary: 'Copiado para WhatsApp',
          detail: `Ficha #${prod.item_number} lista para compartir.`
        });
      });
    }
  }

  openWhatsAppShare(prod: ProductMaster): void {
    const pricePub = prod.published_price ? `Bs. ${prod.published_price.toFixed(2)}` : 'A consultar';
    const text = encodeURIComponent(
      `Hola! Te comparto información de:\n*${prod.name}* (Ítem #${prod.item_number})\n` +
      `💰 Precio: ${pricePub}\n` +
      (prod.description ? `${prod.description}\n` : '')
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  }
}
