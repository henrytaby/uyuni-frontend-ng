import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';

import { ConfirmationService, MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { Tag } from 'primeng/tag';
import { Tooltip } from 'primeng/tooltip';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import {
  LucideMapPin,
  LucideSearch,
  LucideShare2,
  LucideSlidersHorizontal,
  LucideTag
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';
import { LoggerService } from '@core/services/logger.service';

import { DataSkeletonComponent } from '@shared/components/ui/data-skeleton/data-skeleton.component';
import { extractApiErrorMessage } from '@shared/utils/api-error.utils';

import { CategoryDialogComponent } from '../../components/category-dialog/category-dialog.component';
import { ChannelDialogComponent } from '../../components/channel-dialog/channel-dialog.component';
import { StorageLocationDialogComponent } from '../../components/storage-location-dialog/storage-location-dialog.component';
import {
  CommerceCategory,
  CommerceChannel,
  DEFAULT_STORAGE_LOCATION_TYPE_OPTIONS,
  StorageLocation,
  StorageLocationType
} from '../../models/commerce-catalog.model';
import { CommerceCatalogService } from '../../services/commerce-catalog.service';

@Component({
  selector: 'app-catalog-hub',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
    TableModule,
    Tag,
    Button,
    InputText,
    IconField,
    InputIcon,
    Select,
    Tooltip,
    LucideSlidersHorizontal,
    LucideTag,
    LucideShare2,
    LucideMapPin,
    LucideSearch,
    DataSkeletonComponent,
    CategoryDialogComponent,
    ChannelDialogComponent,
    StorageLocationDialogComponent
  ],
  templateUrl: './catalog-hub.component.html',
  styleUrls: ['./catalog-hub.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CatalogHubComponent implements OnInit {
  private readonly catalogService = inject(CommerceCatalogService);
  private readonly logger = inject(LoggerService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);

  readonly activeTab = signal<string>('0');

  // Debounced search per tab
  private readonly categorySearch$ = new Subject<string>();
  readonly categorySearch = signal<string>('');

  private readonly channelSearch$ = new Subject<string>();
  readonly channelSearch = signal<string>('');

  private readonly locationSearch$ = new Subject<string>();
  readonly locationSearch = signal<string>('');

  // 1. Categories State
  readonly categories = signal<CommerceCategory[]>([]);
  readonly totalCategories = signal<number>(0);
  readonly isLoadingCategories = signal<boolean>(false);
  readonly categoryDialogVisible = signal<boolean>(false);
  readonly selectedCategory = signal<CommerceCategory | null>(null);
  readonly categoryMode = signal<'create' | 'edit'>('create');

  // 2. Channels State
  readonly channels = signal<CommerceChannel[]>([]);
  readonly totalChannels = signal<number>(0);
  readonly isLoadingChannels = signal<boolean>(false);
  readonly channelDialogVisible = signal<boolean>(false);
  readonly selectedChannel = signal<CommerceChannel | null>(null);
  readonly channelMode = signal<'create' | 'edit'>('create');

  // 3. Storage Locations State
  readonly storageLocations = signal<StorageLocation[]>([]);
  readonly storageLocationTypes = signal<CatalogItem[]>(DEFAULT_STORAGE_LOCATION_TYPE_OPTIONS);
  readonly selectedLocationType = signal<StorageLocationType | null>(null);
  readonly totalStorageLocations = signal<number>(0);
  readonly isLoadingLocations = signal<boolean>(false);
  readonly locationDialogVisible = signal<boolean>(false);
  readonly selectedLocation = signal<StorageLocation | null>(null);
  readonly locationMode = signal<'create' | 'edit'>('create');

  constructor() {
    this.categorySearch$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(term => this.fetchCategories(term));

    this.channelSearch$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(term => this.fetchChannels(term));

    this.locationSearch$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(term => this.fetchStorageLocations(term));
  }

  ngOnInit(): void {
    this.fetchCategories();
    this.fetchChannels();
    this.fetchStorageLocationTypes();
    this.fetchStorageLocations();
  }

  onTabChange(tab: string | number | undefined): void {
    if (tab !== undefined) {
      this.activeTab.set(String(tab));
    }
  }

  // =========================================================================
  // 1. CATEGORÍAS
  // =========================================================================

  fetchCategories(search = this.categorySearch()): void {
    this.isLoadingCategories.set(true);
    this.catalogService.loadCategoriesPage({ offset: 0, limit: 100, search }).subscribe({
      next: res => {
        this.categories.set(res.data);
        this.totalCategories.set(res.total);
        this.isLoadingCategories.set(false);
      },
      error: err => {
        this.logger.error('Error fetching categories', err, 'CatalogHubComponent');
        this.isLoadingCategories.set(false);
      }
    });
  }

  onCategorySearch(term: string): void {
    this.categorySearch.set(term);
    this.categorySearch$.next(term);
  }

  openCreateCategory(): void {
    this.selectedCategory.set(null);
    this.categoryMode.set('create');
    this.categoryDialogVisible.set(true);
  }

  openEditCategory(cat: CommerceCategory): void {
    this.selectedCategory.set(cat);
    this.categoryMode.set('edit');
    this.categoryDialogVisible.set(true);
  }

  onCategorySaved(): void {
    this.fetchCategories();
  }

  confirmDeleteCategory(cat: CommerceCategory): void {
    this.confirmationService.confirm({
      message: `¿Eliminar la categoría "${cat.name}"? Los productos vinculados conservarán sus datos pero perderán esta clasificación.`,
      header: 'Confirmar Eliminación de Categoría',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger p-button-sm',
      rejectButtonStyleClass: 'p-button-text p-button-secondary p-button-sm',
      accept: () => {
        this.catalogService.deleteCategory(cat.id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Categoría Eliminada', detail: `Categoría "${cat.name}" eliminada.` });
            this.fetchCategories();
          },
          error: err => {
            this.logger.error('Error deleting category', err, 'CatalogHubComponent');
            this.messageService.add({
              severity: 'error',
              summary: 'Error al Eliminar',
              detail: extractApiErrorMessage(err, 'No se pudo eliminar.')
            });
          }
        });
      }
    });
  }

  // =========================================================================
  // 2. CANALES DE VENTA
  // =========================================================================

  fetchChannels(search = this.channelSearch()): void {
    this.isLoadingChannels.set(true);
    this.catalogService.loadChannelsPage({ offset: 0, limit: 100, search }).subscribe({
      next: res => {
        this.channels.set(res.data);
        this.totalChannels.set(res.total);
        this.isLoadingChannels.set(false);
      },
      error: err => {
        this.logger.error('Error fetching channels', err, 'CatalogHubComponent');
        this.isLoadingChannels.set(false);
      }
    });
  }

  onChannelSearch(term: string): void {
    this.channelSearch.set(term);
    this.channelSearch$.next(term);
  }

  openCreateChannel(): void {
    this.selectedChannel.set(null);
    this.channelMode.set('create');
    this.channelDialogVisible.set(true);
  }

  openEditChannel(ch: CommerceChannel): void {
    this.selectedChannel.set(ch);
    this.channelMode.set('edit');
    this.channelDialogVisible.set(true);
  }

  onChannelSaved(): void {
    this.fetchChannels();
  }

  confirmDeleteChannel(ch: CommerceChannel): void {
    this.confirmationService.confirm({
      message: `¿Eliminar el canal comercial "${ch.name}"?`,
      header: 'Confirmar Eliminación de Canal',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger p-button-sm',
      rejectButtonStyleClass: 'p-button-text p-button-secondary p-button-sm',
      accept: () => {
        this.catalogService.deleteChannel(ch.id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Canal Eliminado', detail: `Canal "${ch.name}" eliminado.` });
            this.fetchChannels();
          },
          error: err => {
            this.logger.error('Error deleting channel', err, 'CatalogHubComponent');
            this.messageService.add({
              severity: 'error',
              summary: 'Error al Eliminar',
              detail: extractApiErrorMessage(err, 'No se pudo eliminar.')
            });
          }
        });
      }
    });
  }

  // =========================================================================
  // 3. UBICACIONES FÍSICAS (STORAGE LOCATIONS)
  // =========================================================================

  fetchStorageLocationTypes(): void {
    this.catalogService.getStorageLocationTypes().subscribe({
      next: types => this.storageLocationTypes.set(types),
      error: err => {
        this.logger.warn('Fallback to default storage location types', err, 'CatalogHubComponent');
      }
    });
  }

  fetchStorageLocations(search = this.locationSearch()): void {
    this.isLoadingLocations.set(true);
    this.catalogService
      .loadStorageLocationsPage({
        offset: 0,
        limit: 100,
        sort_by: 'code',
        sort_order: 'asc',
        search,
        location_type: this.selectedLocationType() || undefined
      })
      .subscribe({
        next: res => {
          this.storageLocations.set(res.data);
          this.totalStorageLocations.set(res.total);
          this.isLoadingLocations.set(false);
        },
        error: err => {
          this.logger.error('Error fetching storage locations', err, 'CatalogHubComponent');
          this.isLoadingLocations.set(false);
        }
      });
  }

  onLocationSearch(term: string): void {
    this.locationSearch.set(term);
    this.locationSearch$.next(term);
  }

  onLocationTypeFilterChange(type: StorageLocationType | null): void {
    this.selectedLocationType.set(type);
    this.fetchStorageLocations();
  }

  getLocationTypeLabel(type: StorageLocationType | string | null | undefined): string {
    if (!type) return 'Otro';
    const found = this.storageLocationTypes().find(item => String(item.value) === String(type));
    return found?.label || String(type);
  }

  openCreateLocation(): void {
    this.selectedLocation.set(null);
    this.locationMode.set('create');
    this.locationDialogVisible.set(true);
  }

  openEditLocation(loc: StorageLocation): void {
    this.selectedLocation.set(loc);
    this.locationMode.set('edit');
    this.locationDialogVisible.set(true);
  }

  onLocationSaved(): void {
    this.fetchStorageLocations();
  }

  confirmDeleteLocation(loc: StorageLocation): void {
    this.confirmationService.confirm({
      message: `¿Eliminar la ubicación física "${loc.label}"?`,
      header: 'Confirmar Eliminación de Ubicación Física',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger p-button-sm',
      rejectButtonStyleClass: 'p-button-text p-button-secondary p-button-sm',
      accept: () => {
        this.catalogService.deleteStorageLocation(loc.id).subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Ubicación Eliminada',
              detail: `Ubicación "${loc.label}" eliminada.`
            });
            this.fetchStorageLocations();
          },
          error: err => {
            this.logger.error('Error deleting storage location', err, 'CatalogHubComponent');
            this.messageService.add({
              severity: 'error',
              summary: 'Error al Eliminar',
              detail: extractApiErrorMessage(err, 'No se pudo eliminar.')
            });
          }
        });
      }
    });
  }
}
