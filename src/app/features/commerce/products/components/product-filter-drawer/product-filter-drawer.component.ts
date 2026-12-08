import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Button } from 'primeng/button';
import { Drawer } from 'primeng/drawer';
import { Select } from 'primeng/select';
import {
  LucideBoxes,
  LucideEye,
  LucideMapPin,
  LucidePackage,
  LucideSlidersHorizontal,
  LucideSparkles,
  LucideTag,
  LucideX
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';

import { ProductStockStatusFilter } from '../../models/product.model';
import { ProductFilterState } from '../../services/product-filter.service';

interface StockPillOption {
  label: string;
  value: ProductStockStatusFilter | null;
  dotActiveClass?: string;
  dotInactiveClass?: string;
  activeClass: string;
  inactiveClass: string;
}

const NEUTRAL_ALL_ACTIVE_CLASS =
  'bg-gray-800 text-white dark:bg-gray-100 dark:text-gray-900 shadow-2xs font-semibold';
const NEUTRAL_ALL_INACTIVE_CLASS =
  'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750';

@Component({
  selector: 'app-product-filter-drawer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Drawer,
    Button,
    Select,
    LucideSlidersHorizontal,
    LucideBoxes,
    LucideTag,
    LucideMapPin,
    LucidePackage,
    LucideEye,
    LucideSparkles,
    LucideX
  ],
  templateUrl: './product-filter-drawer.component.html',
  styleUrls: ['./product-filter-drawer.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductFilterDrawerComponent {
  // Two-way visibility
  readonly visible = model<boolean>(false);

  // Inputs
  readonly batches = input<CatalogItem[]>([]);
  readonly categories = input<CatalogItem[]>([]);
  readonly storageLocations = input<CatalogItem[]>([]);
  readonly filterState = input<ProductFilterState>({
    selectedBatch: null,
    selectedCategory: null,
    selectedStorageLocation: null,
    selectedStockStatus: null,
    selectedIsReviewed: null
  });

  // Outputs
  readonly filterApplied = output<ProductFilterState>();
  readonly filterCleared = output<void>();

  // Internal draft signals (applied only on 'Aplicar Filtros')
  readonly draftBatch = signal<string | null>(null);
  readonly draftCategory = signal<string | null>(null);
  readonly draftStorageLocation = signal<string | null>(null);
  readonly draftStockStatus = signal<ProductStockStatusFilter | null>(null);
  readonly draftIsReviewed = signal<boolean | null>(null);

  readonly stockStatusOptions: StockPillOption[] = [
    {
      label: 'Todos',
      value: null,
      activeClass: NEUTRAL_ALL_ACTIVE_CLASS,
      inactiveClass: NEUTRAL_ALL_INACTIVE_CLASS
    },
    {
      label: 'Con Stock',
      value: 'in_stock',
      dotActiveClass: 'bg-white',
      dotInactiveClass: 'bg-emerald-500',
      activeClass: 'bg-emerald-600 text-white font-semibold shadow-2xs border border-emerald-600',
      inactiveClass:
        'bg-white dark:bg-gray-800 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30'
    },
    {
      label: 'Agotado',
      value: 'out_of_stock',
      dotActiveClass: 'bg-white',
      dotInactiveClass: 'bg-rose-500',
      activeClass: 'bg-rose-600 text-white font-semibold shadow-2xs border border-rose-600',
      inactiveClass:
        'bg-white dark:bg-gray-800 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-50/60 dark:hover:bg-rose-950/30'
    }
  ];

  readonly reviewedOptions: { label: string; value: boolean | null }[] = [
    { label: 'Todos', value: null },
    { label: 'Probados', value: true },
    { label: 'Sin probar', value: false }
  ];

  readonly activeDraftCount = computed<number>(() => {
    let count = 0;
    if (this.draftBatch()) count++;
    if (this.draftCategory()) count++;
    if (this.draftStorageLocation()) count++;
    if (this.draftStockStatus() !== null) count++;
    if (this.draftIsReviewed() !== null) count++;
    return count;
  });

  constructor() {
    effect(() => {
      if (this.visible()) {
        const current = this.filterState();
        this.draftBatch.set(current.selectedBatch ?? null);
        this.draftCategory.set(current.selectedCategory ?? null);
        this.draftStorageLocation.set(current.selectedStorageLocation ?? null);
        this.draftStockStatus.set(current.selectedStockStatus ?? null);
        this.draftIsReviewed.set(current.selectedIsReviewed ?? null);
      }
    });
  }

  resetDraft(): void {
    this.draftBatch.set(null);
    this.draftCategory.set(null);
    this.draftStorageLocation.set(null);
    this.draftStockStatus.set(null);
    this.draftIsReviewed.set(null);
  }

  applyFilters(): void {
    const newState: ProductFilterState = {
      selectedBatch: this.draftBatch(),
      selectedCategory: this.draftCategory(),
      selectedStorageLocation: this.draftStorageLocation(),
      selectedStockStatus: this.draftStockStatus(),
      selectedIsReviewed: this.draftIsReviewed()
    };
    this.filterApplied.emit(newState);
    this.visible.set(false);
  }

  clearAll(): void {
    this.resetDraft();
    this.filterCleared.emit();
    this.visible.set(false);
  }
}
