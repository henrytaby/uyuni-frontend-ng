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
  LucideCircleCheck,
  LucideEye,
  LucideMapPin,
  LucidePackage,
  LucideSlidersHorizontal,
  LucideSparkles,
  LucideTag,
  LucideVideo,
  LucideX
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';

import { ProductStockStatusFilter } from '../../models/product-master.model';
import { ProductMasterFilterState } from '../../services/product-master-filter.service';

type TriStateValue = string | boolean | null;

interface PillFilterOption {
  label: string;
  value: TriStateValue;
  dotActiveClass?: string;
  dotInactiveClass?: string;
  activeClass: string;
  inactiveClass: string;
}

interface PillFilterGroup {
  id: 'stock' | 'video' | 'whatsapp' | 'reviewed' | 'activo';
  label: string;
  clearLabel: string;
  getValue: () => TriStateValue;
  setValue: (value: TriStateValue) => void;
  options: PillFilterOption[];
}

const NEUTRAL_ALL_OPTION: PillFilterOption = {
  label: 'Todos',
  value: null,
  activeClass: 'bg-gray-800 text-white dark:bg-gray-100 dark:text-gray-900 shadow-2xs font-semibold',
  inactiveClass:
    'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750'
};

@Component({
  selector: 'app-product-master-filter-drawer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Drawer,
    Button,
    Select,
    LucideSlidersHorizontal,
    LucideTag,
    LucideMapPin,
    LucidePackage,
    LucideEye,
    LucideCircleCheck,
    LucideSparkles,
    LucideVideo,
    LucideX
  ],
  templateUrl: './product-master-filter-drawer.component.html',
  styleUrls: ['./product-master-filter-drawer.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductMasterFilterDrawerComponent {
  // Two-way visibility
  readonly visible = model<boolean>(false);

  // Inputs
  readonly categories = input<CatalogItem[]>([]);
  readonly storageLocations = input<CatalogItem[]>([]);
  readonly filterState = input<ProductMasterFilterState>({
    selectedCategory: null,
    selectedStorageLocation: null,
    selectedActivo: null,
    selectedStockStatus: null,
    selectedWhatsappPublished: null,
    selectedReviewed: null,
    selectedHasVideo: null
  });

  // Outputs
  readonly filterApplied = output<ProductMasterFilterState>();
  readonly filterCleared = output<void>();

  // Internal draft signals (applied only when clicking 'Aplicar Filtros')
  readonly draftCategory = signal<string | null>(null);
  readonly draftStorageLocation = signal<string | null>(null);
  readonly draftActivo = signal<boolean | null>(null);
  readonly draftStockStatus = signal<ProductStockStatusFilter | null>(null);
  readonly draftWhatsappPublished = signal<boolean | null>(null);
  readonly draftReviewed = signal<boolean | null>(null);
  readonly draftHasVideo = signal<boolean | null>(null);

  readonly pillFilterGroups: PillFilterGroup[] = [
    {
      id: 'stock',
      label: 'Stock Físico',
      clearLabel: 'Quitar filtro de stock',
      getValue: () => this.draftStockStatus(),
      setValue: value => this.draftStockStatus.set(value as ProductStockStatusFilter | null),
      options: [
        NEUTRAL_ALL_OPTION,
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
          label: 'Agotados',
          value: 'out_of_stock',
          dotActiveClass: 'bg-white',
          dotInactiveClass: 'bg-rose-500',
          activeClass: 'bg-rose-600 text-white font-semibold shadow-2xs border border-rose-600',
          inactiveClass:
            'bg-white dark:bg-gray-800 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-50/60 dark:hover:bg-rose-950/30'
        }
      ]
    },
    {
      id: 'video',
      label: 'Video Comercial',
      clearLabel: 'Quitar filtro de video',
      getValue: () => this.draftHasVideo(),
      setValue: value => this.draftHasVideo.set(value as boolean | null),
      options: [
        NEUTRAL_ALL_OPTION,
        {
          label: 'Con video',
          value: true,
          dotActiveClass: 'bg-white',
          dotInactiveClass: 'bg-indigo-500',
          activeClass: 'bg-indigo-600 text-white font-semibold shadow-2xs border border-indigo-600',
          inactiveClass:
            'bg-white dark:bg-gray-800 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30'
        },
        {
          label: 'Sin video',
          value: false,
          dotActiveClass: 'bg-white',
          dotInactiveClass: 'bg-amber-500',
          activeClass: 'bg-amber-600 text-white font-semibold shadow-2xs border border-amber-600',
          inactiveClass:
            'bg-white dark:bg-gray-800 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-50/60 dark:hover:bg-amber-950/30'
        }
      ]
    },
    {
      id: 'whatsapp',
      label: 'Catálogo WhatsApp',
      clearLabel: 'Quitar filtro de WhatsApp',
      getValue: () => this.draftWhatsappPublished(),
      setValue: value => this.draftWhatsappPublished.set(value as boolean | null),
      options: [
        NEUTRAL_ALL_OPTION,
        {
          label: 'Publicados',
          value: true,
          dotActiveClass: 'bg-white',
          dotInactiveClass: 'bg-emerald-500',
          activeClass: 'bg-emerald-600 text-white font-semibold shadow-2xs border border-emerald-600',
          inactiveClass:
            'bg-white dark:bg-gray-800 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30'
        },
        {
          label: 'Sin publicar',
          value: false,
          dotActiveClass: 'bg-white',
          dotInactiveClass: 'bg-amber-500',
          activeClass: 'bg-amber-600 text-white font-semibold shadow-2xs border border-amber-600',
          inactiveClass:
            'bg-white dark:bg-gray-800 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-50/60 dark:hover:bg-amber-950/30'
        }
      ]
    },
    {
      id: 'reviewed',
      label: 'Revisión de Ficha',
      clearLabel: 'Quitar filtro de revisión',
      getValue: () => this.draftReviewed(),
      setValue: value => this.draftReviewed.set(value as boolean | null),
      options: [
        NEUTRAL_ALL_OPTION,
        {
          label: 'Revisadas',
          value: true,
          dotActiveClass: 'bg-white',
          dotInactiveClass: 'bg-emerald-500',
          activeClass: 'bg-emerald-600 text-white font-semibold shadow-2xs border border-emerald-600',
          inactiveClass:
            'bg-white dark:bg-gray-800 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30'
        },
        {
          label: 'Sin revisar',
          value: false,
          dotActiveClass: 'bg-white',
          dotInactiveClass: 'bg-amber-500',
          activeClass: 'bg-amber-600 text-white font-semibold shadow-2xs border border-amber-600',
          inactiveClass:
            'bg-white dark:bg-gray-800 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-50/60 dark:hover:bg-amber-950/30'
        }
      ]
    },
    {
      id: 'activo',
      label: 'Estado de la Ficha',
      clearLabel: 'Quitar estado',
      getValue: () => this.draftActivo(),
      setValue: value => this.draftActivo.set(value as boolean | null),
      options: [
        NEUTRAL_ALL_OPTION,
        {
          label: 'Activos',
          value: true,
          dotActiveClass: 'bg-white',
          dotInactiveClass: 'bg-emerald-500',
          activeClass: 'bg-emerald-600 text-white font-semibold shadow-2xs border border-emerald-600',
          inactiveClass:
            'bg-white dark:bg-gray-800 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30'
        },
        {
          label: 'Inactivos',
          value: false,
          dotActiveClass: 'bg-white',
          dotInactiveClass: 'bg-rose-500',
          activeClass: 'bg-rose-600 text-white font-semibold shadow-2xs border border-rose-600',
          inactiveClass:
            'bg-white dark:bg-gray-800 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-50/60 dark:hover:bg-rose-950/30'
        }
      ]
    }
  ];

  readonly activeDraftCount = computed<number>(() => {
    let count = 0;
    if (this.draftCategory()) count++;
    if (this.draftStorageLocation()) count++;
    if (this.draftStockStatus() !== null) count++;
    if (this.draftHasVideo() !== null) count++;
    if (this.draftWhatsappPublished() !== null) count++;
    if (this.draftReviewed() !== null) count++;
    if (this.draftActivo() !== null) count++;
    return count;
  });

  constructor() {
    effect(() => {
      // Sincronizar estado actual cuando se abre el drawer
      if (this.visible()) {
        const current = this.filterState();
        this.draftCategory.set(current.selectedCategory ?? null);
        this.draftStorageLocation.set(current.selectedStorageLocation ?? null);
        this.draftStockStatus.set(current.selectedStockStatus ?? null);
        this.draftHasVideo.set(current.selectedHasVideo ?? null);
        this.draftWhatsappPublished.set(current.selectedWhatsappPublished ?? null);
        this.draftReviewed.set(current.selectedReviewed ?? null);
        this.draftActivo.set(current.selectedActivo ?? null);
      }
    });
  }

  resetDraft(): void {
    this.draftCategory.set(null);
    this.draftStorageLocation.set(null);
    this.draftStockStatus.set(null);
    this.draftHasVideo.set(null);
    this.draftWhatsappPublished.set(null);
    this.draftReviewed.set(null);
    this.draftActivo.set(null);
  }

  applyFilters(): void {
    this.filterApplied.emit({
      selectedCategory: this.draftCategory(),
      selectedStorageLocation: this.draftStorageLocation(),
      selectedStockStatus: this.draftStockStatus(),
      selectedHasVideo: this.draftHasVideo(),
      selectedWhatsappPublished: this.draftWhatsappPublished(),
      selectedReviewed: this.draftReviewed(),
      selectedActivo: this.draftActivo()
    });
    this.visible.set(false);
  }

  clearAll(): void {
    this.resetDraft();
    this.filterCleared.emit();
    this.visible.set(false);
  }
}
