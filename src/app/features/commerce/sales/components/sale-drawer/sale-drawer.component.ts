import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  HostListener,
  inject,
  input,
  model,
  OnInit,
  output,
  signal,
  viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';

import { ConfirmationService, FilterService, MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Drawer } from 'primeng/drawer';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { Textarea } from 'primeng/textarea';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { Tooltip } from 'primeng/tooltip';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, of, Subject, switchMap } from 'rxjs';
import {
  LucideAlertTriangle,
  LucideCheck,
  LucideCopy,
  LucideCreditCard,
  LucideDollarSign,
  LucideMaximize2,
  LucideMinimize2,
  LucidePlus,
  LucideShoppingCart,
  LucideTrash2,
  LucideTruck,
  LucideUser,
  LucideX
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';
import { LoggerService } from '@core/services/logger.service';

import {
  AvailableProductForSale,
  Sale,
  SaleCreatePayload,
  SaleItemCreatePayload,
  SaleUpdatePayload
} from '../../models/sale.model';
import { SaleService } from '../../services/sale.service';

export interface LocalSaleItemRow {
  product_id: string;
  item_number?: number | null;
  code?: string | null;
  product_name: string;
  variant_name?: string | null;
  quantity: number;
  unit_price: number;
  minimum_price: number;
  total_price: number;
}

@Component({
  selector: 'app-sale-drawer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Drawer,
    DatePicker,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
    Button,
    InputText,
    InputNumber,
    Select,
    Textarea,
    ToggleSwitch,
    Tooltip,
    LucideShoppingCart,
    LucideUser,
    LucideCreditCard,
    LucideDollarSign,
    LucideTruck,
    LucideCopy,
    LucideTrash2,
    LucideAlertTriangle,
    LucideMaximize2,
    LucideMinimize2,
    LucideX,
    LucideCheck,
    LucidePlus
  ],
  templateUrl: './sale-drawer.component.html',
  styleUrls: ['./sale-drawer.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SaleDrawerComponent implements OnInit {
  private readonly saleService = inject(SaleService);
  private readonly logger = inject(LoggerService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly primeFilterService = inject(FilterService);

  // Two-way and inputs
  readonly visible = model<boolean>(false);
  readonly sale = input<Sale | null>(null);
  readonly mode = input<'create' | 'edit'>('create');
  readonly salesChannels = input<CatalogItem[]>([]);
  readonly paymentStatuses = input<CatalogItem[]>([]);
  readonly paymentMethods = input<CatalogItem[]>([]);
  readonly deliveryModalities = input<CatalogItem[]>([]);
  readonly deliveryPaidBy = input<CatalogItem[]>([]);
  readonly deliveryStatuses = input<CatalogItem[]>([]);
  readonly availableProducts = input<AvailableProductForSale[]>([]);

  // Product signals for hybrid POS catalog search
  readonly initialProducts = signal<AvailableProductForSale[]>([]);
  readonly displayProducts = signal<AvailableProductForSale[]>([]);
  readonly isSearchingProducts = signal<boolean>(false);
  readonly selectedProductDetails = signal<AvailableProductForSale | null>(null);

  // ViewChild reference to PrimeNG Select
  readonly productSelectComponent = viewChild<Select>('productSelect');

  // Debounced search subject
  private readonly searchProduct$ = new Subject<string>();

  // Outputs
  readonly saleSaved = output<Sale>();
  readonly saleDeleted = output<string>();

  // State
  readonly activeTab = signal<string>('0');
  readonly isSubmitting = signal<boolean>(false);
  readonly savingAction = signal<'save' | 'saveAndClose' | null>(null);
  readonly isLoadingDetails = signal<boolean>(false);
  readonly freshSale = signal<Sale | null>(null);
  readonly isMaximized = signal<boolean>(false);
  readonly isDirty = signal<boolean>(false);
  readonly itemsDirty = signal<boolean>(false);
  private readonly originalSaleItemQuantities = signal<Record<string, number>>({});
  private readonly originalSaleProducts = signal<AvailableProductForSale[]>([]);

  readonly currentDisplaySale = computed<Sale | null>(() => {
    return this.freshSale() || this.sale();
  });

  onTabChange(tab: string | number | undefined): void {
    if (tab !== undefined) {
      this.activeTab.set(String(tab));
    }
  }

  toggleMaximize(): void {
    this.isMaximized.update(v => !v);
  }

  markAsDirty(): void {
    this.isDirty.set(true);
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscapeKey(event: Event): void {
    if (this.visible()) {
      event.preventDefault();
      this.requestClose();
    }
  }

  onVisibleChange(isVisible: boolean): void {
    if (!isVisible) {
      this.requestClose();
    } else {
      this.visible.set(true);
    }
  }

  requestClose(): void {
    if (this.isDirty()) {
      this.confirmationService.confirm({
        header: 'Cambios sin Guardar',
        message: 'Tiene modificaciones sin guardar en esta transacción. ¿Está seguro de cerrar y descartar los cambios?',
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Descartar y Salir',
        rejectLabel: 'Continuar Editando',
        acceptButtonProps: { severity: 'danger', size: 'small' },
        rejectButtonProps: { severity: 'secondary', size: 'small', outlined: true },
        accept: () => {
          this.isDirty.set(false);
          this.resetProductAdderState();
          this.visible.set(false);
        }
      });
    } else {
      this.resetProductAdderState();
      this.visible.set(false);
    }
  }

  // Form Signals - Tab 0: Cliente y Canal
  readonly customerName = signal<string>('Cliente Casual');
  readonly customerPhone = signal<string>('');
  readonly channelId = signal<string | null>(null);
  readonly channelName = signal<string>('Marketplace');
  readonly saleDate = signal<Date | null>(new Date());

  // Form Signals - Tab 1: Ítems y Precios
  readonly saleItems = signal<LocalSaleItemRow[]>([]);
  readonly selectedProductIdToAdd = signal<string | null>(null);
  readonly itemQuantityToAdd = signal<number>(1);
  readonly itemPriceToAdd = signal<number>(0);
  readonly allowBelowMinimum = signal<boolean>(false);
  readonly customTotalCollected = signal<number | null>(null);

  // Form Signals - Tab 2: Pago y Entrega
  readonly paymentMethod = signal<string>('QR');
  readonly paymentStatus = signal<string>('COLLECTED');
  readonly amountTendered = signal<number | null>(null);
  readonly deliveryModality = signal<string>('FREE_MEETING_POINT');
  readonly deliveryAddress = signal<string>('');
  readonly deliveryCost = signal<number>(0);
  readonly deliveryCostPaidBy = signal<string>('FREE');
  readonly deliveryStatus = signal<string>('DELIVERED');
  readonly currency = signal<string>('BOB');
  readonly observations = signal<string>('');

  // Computed Values
  readonly totalItemsPrice = computed<number>(() => {
    const items = this.saleItems();
    return items.reduce((sum, item) => sum + item.total_price, 0);
  });

  readonly effectiveTotalCollected = computed<number>(() => {
    if (this.saleItems().length > 0) {
      return this.totalItemsPrice();
    }
    if (this.customTotalCollected() !== null && this.customTotalCollected() !== undefined) {
      return this.customTotalCollected()!;
    }
    return this.totalItemsPrice();
  });

  readonly calculatedChange = computed<number>(() => {
    const tendered = this.amountTendered() ?? 0;
    const total = this.effectiveTotalCollected() ?? 0;
    return tendered > total ? Number((tendered - total).toFixed(2)) : 0;
  });

  readonly paymentMethodLabel = computed<string>(() => {
    const method = this.paymentMethod();
    const found = this.paymentMethods().find(m => m.value === method);
    return found ? found.label : method;
  });

  readonly hasBelowMinimumItem = computed<boolean>(() => {
    return this.saleItems().some(
      item => item.minimum_price > 0 && item.unit_price < item.minimum_price
    );
  });

  readonly isQuantityExceeded = computed<boolean>(() => {
    const prod = this.selectedProductDetails();
    if (!prod) return false;
    const qty = this.itemQuantityToAdd();
    return qty > this.getEffectiveAvailableStock(prod);
  });

  readonly isBelowMinimumPrice = computed<boolean>(() => {
    const prod = this.selectedProductDetails();
    if (!prod || !prod.minimum_price) return false;
    const price = this.itemPriceToAdd();
    return price < prod.minimum_price;
  });

  readonly canAddCurrentItem = computed<boolean>(() => {
    const prodId = this.selectedProductIdToAdd();
    const qty = this.itemQuantityToAdd();
    const prod = this.selectedProductDetails();
    if (!prodId || !prod) return false;
    if (qty <= 0) return false;
    if (qty > this.getEffectiveAvailableStock(prod)) return false;
    return true;
  });

  /**
   * Calcula el stock efectivo disponible para un producto considerando
   * las unidades originales de la venta en edición y las actuales en el carrito.
   */
  getEffectiveAvailableStock(prod: AvailableProductForSale): number {
    const catalogStock = prod.available_quantity ?? 0;
    const originalQty = this.mode() === 'edit' ? (this.originalSaleItemQuantities()[prod.id] ?? 0) : 0;
    const currentCartQty = this.saleItems()
      .filter(it => it.product_id === prod.id)
      .reduce((sum, it) => sum + it.quantity, 0);
    return Math.max(0, catalogStock + originalQty - currentCartQty);
  }

  // Validations
  readonly customerValidation = computed<{ isValid: boolean; error: string | null }>(() => {
    const val = this.customerName().trim();
    if (!val) {
      return { isValid: false, error: 'El nombre del cliente es obligatorio (Ej: Cliente Casual).' };
    }
    return { isValid: true, error: null };
  });

  readonly itemsValidation = computed<{ isValid: boolean; error: string | null }>(() => {
    if (this.saleItems().length === 0) {
      return { isValid: false, error: 'Debe agregar al menos un producto a la venta.' };
    }
    if (this.itemsDirty() && this.hasBelowMinimumItem() && !this.allowBelowMinimum()) {
      return {
        isValid: false,
        error: 'Uno o más productos tienen precio menor al mínimo permitido. Active la casilla de autorización para continuar.'
      };
    }
    if (this.mode() === 'create' && this.hasBelowMinimumItem() && !this.allowBelowMinimum()) {
      return {
        isValid: false,
        error: 'Uno o más productos tienen precio menor al mínimo permitido. Active la casilla de autorización para continuar.'
      };
    }
    return { isValid: true, error: null };
  });

  readonly isFormValid = computed<boolean>(() => {
    return this.customerValidation().isValid && this.itemsValidation().isValid;
  });

  private lastOpenedSaleId: string | null = null;
  private lastVisibleState = false;

  constructor() {
    // Registrar regla de filtrado híbrida para permitir coincidencia exacta con o sin '#'
    this.primeFilterService.register('contains', (value: unknown, filter: string) => {
      if (!filter || !filter.trim()) return true;
      const cleanFilter = filter.trim().toLowerCase();
      const val = String(value ?? '').toLowerCase();
      if (val.includes(cleanFilter)) return true;

      const strippedFilter = cleanFilter.replace(/^#\s*/, '');
      if (strippedFilter.length > 0 && val.includes(strippedFilter)) return true;

      const tokens = cleanFilter.split(/\s+/).filter(t => t.length > 0);
      if (tokens.length > 1) {
        const allTokensMatch = tokens.every(token => {
          const strippedToken = token.replace(/^#\s*/, '');
          return val.includes(token) || (strippedToken.length > 0 && val.includes(strippedToken));
        });
        if (allTokensMatch) return true;
      }

      return false;
    });

    // Configurar búsqueda reactiva con debounce de 300ms
    this.searchProduct$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(query => {
          const term = query.trim();
          // Si borra el texto, restaurar los productos iniciales (manteniendo el seleccionado si existe)
          if (!term) {
            this.isSearchingProducts.set(false);
            const withReleased = this.mergeReleasedOriginalProducts(this.initialProducts());
            const selected = this.selectedProductDetails();
            if (selected && !withReleased.some(p => p.id === selected.id)) {
              return of([selected, ...withReleased]);
            }
            return of(withReleased);
          }
          this.isSearchingProducts.set(true);
          return this.saleService.getAvailableProducts(term, 30).pipe(
            map(prods => {
              const mapped = prods.map(p => this.mapProductForDisplay(p));
              const withReleased = this.mergeReleasedOriginalProducts(mapped, term);
              const selected = this.selectedProductDetails();
              if (selected && !withReleased.some(p => p.id === selected.id)) {
                return [selected, ...withReleased];
              }
              return withReleased;
            }),
            catchError(() => of([])),
            finalize(() => this.isSearchingProducts.set(false))
          );
        }),
        takeUntilDestroyed()
      )
      .subscribe(products => {
        this.displayProducts.set(products);
      });

    // Sincronizar productos iniciales con el input si se proporciona
    effect(() => {
      const prods = this.availableProducts();
      if (prods && prods.length > 0 && this.initialProducts().length === 0) {
        const mapped = prods.map(p => this.mapProductForDisplay(p));
        this.initialProducts.set(mapped);
        const selected = this.selectedProductDetails();
        const withReleased = this.mergeReleasedOriginalProducts(mapped);
        if (selected && !withReleased.some(p => p.id === selected.id)) {
          this.displayProducts.set([selected, ...withReleased]);
        } else {
          this.displayProducts.set(withReleased);
        }
      }
    });

    effect(() => {
      const isVisible = this.visible();
      const currentSale = this.sale();
      const currentMode = this.mode();

      if (!isVisible) {
        this.lastVisibleState = false;
        this.lastOpenedSaleId = null;
        return;
      }

      const sId = currentSale?.id ?? null;
      const isNewOpen = !this.lastVisibleState || this.lastOpenedSaleId !== sId;
      this.lastVisibleState = true;
      this.lastOpenedSaleId = sId;

      if (isNewOpen) {
        this.activeTab.set('0');
        this.isMaximized.set(false);
        this.resetProductAdderState();

        // Cargar productos disponibles solo al abrir el drawer (lazy load para stock actualizado)
        if (this.availableProducts().length === 0) {
          this.loadInitialProducts();
        } else {
          this.displayProducts.set(this.initialProducts());
        }

        if (currentMode === 'edit' && sId) {
          this.freshSale.set(null);
          this.initForm(currentSale);

          this.isLoadingDetails.set(true);
          this.saleService.getSaleById(sId).subscribe({
            next: fresh => {
              this.freshSale.set(fresh);
              this.initForm(fresh);
              this.isLoadingDetails.set(false);
            },
            error: err => {
              this.logger.error('Error fetching authoritative sale detail', err, 'SaleDrawerComponent');
              this.isLoadingDetails.set(false);
            }
          });
        } else {
          this.freshSale.set(null);
          this.initForm(null);
        }
      }
    });
  }

  ngOnInit(): void {
    if (this.availableProducts().length > 0) {
      const mapped = this.availableProducts().map(p => this.mapProductForDisplay(p));
      this.initialProducts.set(mapped);
      this.displayProducts.set(mapped);
    }
  }

  /**
   * Carga los 50 productos iniciales para disponibilidad inmediata en el POS
   */
  /**
   * Mapea el producto con display_name y search_key normalizados para filtrado perfecto
   */
  private mapProductForDisplay(p: AvailableProductForSale): AvailableProductForSale {
    const itemNum = p.item_number != null ? `#${p.item_number}` : '';
    const itemNumBare = p.item_number != null ? `${p.item_number}` : '';
    const dispName = p.display_name || (p.item_number ? `#${p.item_number} · ${p.name}` : p.name);
    const searchKey = `${itemNum} ${itemNumBare} ${p.name ?? ''} ${dispName} ${p.batch_code ?? ''} ${p.batch_name ?? ''} ${p.code ?? ''}`.toLowerCase();

    return {
      ...p,
      display_name: dispName,
      search_key: searchKey
    };
  }

  private mergeReleasedOriginalProducts(
    baseList: AvailableProductForSale[],
    searchTerm = ''
  ): AvailableProductForSale[] {
    if (this.mode() !== 'edit' || this.originalSaleProducts().length === 0) {
      return baseList;
    }

    const cleanTerm = searchTerm.trim().toLowerCase();
    const strippedTerm = cleanTerm.replace(/^#\s*/, '');

    const released = this.originalSaleProducts()
      .filter(orig => {
        if (baseList.some(b => b.id === orig.id)) return false;
        if (this.getEffectiveAvailableStock(orig) <= 0) return false;
        if (!cleanTerm) return true;
        const key = orig.search_key ?? '';
        return key.includes(cleanTerm) || (strippedTerm.length > 0 && key.includes(strippedTerm));
      })
      .map(orig => ({
        ...orig,
        available_quantity: this.getEffectiveAvailableStock(orig)
      }));

    return released.length > 0 ? [...released, ...baseList] : baseList;
  }

  loadInitialProducts(): void {
    this.isSearchingProducts.set(true);
    this.saleService.getAvailableProducts('', 50).subscribe({
      next: prods => {
        const mapped = prods.map(p => this.mapProductForDisplay(p));
        this.initialProducts.set(mapped);
        const selected = this.selectedProductDetails();
        const withReleased = this.mergeReleasedOriginalProducts(mapped);
        if (selected && !withReleased.some(p => p.id === selected.id)) {
          this.displayProducts.set([selected, ...withReleased]);
        } else {
          this.displayProducts.set(withReleased);
        }
        // Enriquecer ítems ya cargados en el carrito con item_number/code si no vinieron del backend
        this.saleItems.update(rows =>
          rows.map(r => {
            if (r.item_number != null || r.code) return r;
            const match = mapped.find(p => p.id === r.product_id);
            return match ? { ...r, item_number: match.item_number ?? null, code: match.code ?? null } : r;
          })
        );
        this.isSearchingProducts.set(false);
      },
      error: err => {
        this.logger.error('Error loading initial products for sale drawer', err, 'SaleDrawerComponent');
        this.isSearchingProducts.set(false);
      }
    });
  }

  /**
   * Resetea el selector de productos, precio, cantidad, detalles y filtro de búsqueda
   */
  resetProductAdderState(): void {
    this.selectedProductIdToAdd.set(null);
    this.selectedProductDetails.set(null);
    this.itemQuantityToAdd.set(1);
    this.itemPriceToAdd.set(0);
    this.displayProducts.set(this.initialProducts());
    this.productSelectComponent()?.resetFilter();
  }

  /**
   * Se ejecuta cuando el usuario hace clic en el botón de limpiar (x) del selector
   * o en el botón de descartar selección
   */
  onProductCleared(): void {
    this.resetProductAdderState();
  }

  /**
   * Limpia el texto de búsqueda del selector y restaura la lista inicial de productos
   */
  clearSearchFilter(): void {
    this.displayProducts.set(this.mergeReleasedOriginalProducts(this.initialProducts()));
    this.productSelectComponent()?.resetFilter();
  }

  /**
   * Al cerrar el desplegable del selector, asegura que la lista vuelva a los iniciales
   * manteniendo el producto actualmente seleccionado si existe
   */
  onProductSelectHide(): void {
    const baseList = this.mergeReleasedOriginalProducts(this.initialProducts());
    const selected = this.selectedProductDetails();
    if (selected) {
      const existsInList = baseList.some(p => p.id === selected.id);
      if (!existsInList) {
        this.displayProducts.set([selected, ...baseList]);
      } else {
        this.displayProducts.set(baseList);
      }
    } else {
      this.displayProducts.set(baseList);
    }
  }

  /**
   * Evento emitido por el buscador de PrimeNG al escribir con búsqueda híbrida
   */
  onProductFilter(event: { filter?: string }): void {
    const query = event?.filter ?? '';
    this.searchProduct$.next(query);
  }

  private initForm(s: Sale | null): void {
    this.resetProductAdderState();

    if (s) {
      this.customerName.set(s.customer_name || 'Cliente Casual');
      this.customerPhone.set(s.customer_phone || '');
      this.channelId.set(s.channel_id || null);
      this.channelName.set(s.channel_name || s.channel || 'Marketplace');
      if (s.sale_date) {
        const d = new Date(s.sale_date);
        this.saleDate.set(isNaN(d.getTime()) ? null : d);
      } else {
        this.saleDate.set(null);
      }
      this.paymentMethod.set(s.payment_method || 'QR');
      this.paymentStatus.set(s.payment_status || 'COLLECTED');
      this.amountTendered.set(s.amount_tendered ?? null);
      this.deliveryModality.set(s.delivery_modality || 'FREE_MEETING_POINT');
      this.deliveryAddress.set(s.delivery_address || '');
      this.deliveryCost.set(s.delivery_cost ?? 0);
      this.deliveryCostPaidBy.set(s.delivery_cost_paid_by || 'FREE');
      this.deliveryStatus.set(s.delivery_status || 'DELIVERED');
      this.currency.set(s.currency || 'BOB');
      this.observations.set(s.observations || '');
      this.customTotalCollected.set(s.total_collected);
      this.allowBelowMinimum.set(false);

      if (s.items && s.items.length > 0) {
        const knownProds = this.initialProducts();
        const origQtys: Record<string, number> = {};
        for (const it of s.items) {
          origQtys[it.product_id] = (origQtys[it.product_id] ?? 0) + it.quantity;
        }
        this.originalSaleItemQuantities.set(origQtys);
        this.originalSaleProducts.set(
          s.items.map(it => {
            const match = knownProds.find(p => p.id === it.product_id);
            return this.mapProductForDisplay({
              id: it.product_id,
              master_product_id: match?.master_product_id ?? it.product_id,
              item_number: it.item_number ?? match?.item_number ?? null,
              code: it.code ?? match?.code ?? null,
              name: it.product_name,
              variant_name: match?.variant_name ?? null,
              batch_code: match?.batch_code ?? null,
              batch_name: match?.batch_name ?? null,
              available_quantity: match?.available_quantity ?? 0,
              published_price: match?.published_price ?? it.unit_price,
              minimum_price: match?.minimum_price ?? 0,
              official_price: match?.official_price ?? it.unit_price,
              discount_margin: match?.discount_margin ?? 0,
              currency: s.currency || 'BOB',
              image_url: match?.image_url ?? null
            });
          })
        );
        this.saleItems.set(
          s.items.map(it => {
            const match = knownProds.find(p => p.id === it.product_id);
            return {
              product_id: it.product_id,
              item_number: it.item_number ?? match?.item_number ?? null,
              code: it.code ?? match?.code ?? null,
              product_name: it.product_name,
              variant_name: match?.variant_name ?? null,
              quantity: it.quantity,
              unit_price: it.unit_price,
              minimum_price: match?.minimum_price ?? 0,
              total_price: it.total_price
            };
          })
        );
      } else {
        this.originalSaleItemQuantities.set({});
        this.originalSaleProducts.set([]);
        this.saleItems.set([]);
      }
    } else {
      this.originalSaleItemQuantities.set({});
      this.originalSaleProducts.set([]);
      this.customerName.set('Cliente Casual');
      this.customerPhone.set('');
      this.channelId.set(null);
      this.channelName.set('Marketplace');
      this.saleDate.set(new Date());
      this.saleItems.set([]);
      this.selectedProductIdToAdd.set(null);
      this.selectedProductDetails.set(null);
      this.itemQuantityToAdd.set(1);
      this.itemPriceToAdd.set(0);
      this.allowBelowMinimum.set(false);
      this.customTotalCollected.set(null);
      this.paymentMethod.set('QR');
      this.paymentStatus.set('COLLECTED');
      this.amountTendered.set(null);
      this.deliveryModality.set('FREE_MEETING_POINT');
      this.deliveryAddress.set('');
      this.deliveryCost.set(0);
      this.deliveryCostPaidBy.set('FREE');
      this.deliveryStatus.set('DELIVERED');
      this.currency.set('BOB');
      this.observations.set('');
    }

    this.selectedProductDetails.set(null);
    this.isDirty.set(false);
    this.itemsDirty.set(false);
  }

  onProductSelectedForAdd(productId: string | null): void {
    this.selectedProductIdToAdd.set(productId);
    if (!productId) {
      this.selectedProductDetails.set(null);
      this.itemPriceToAdd.set(0);
      this.itemQuantityToAdd.set(1);
      return;
    }

    const prod =
      this.displayProducts().find(p => p.id === productId) ||
      this.initialProducts().find(p => p.id === productId) ||
      this.availableProducts().find(p => p.id === productId);

    if (prod) {
      this.selectedProductDetails.set(prod);
      this.itemPriceToAdd.set(prod.published_price || 0);
      this.itemQuantityToAdd.set(1);

      // Asegurar que el producto seleccionado siempre permanezca en displayProducts para que PrimeNG resuelva su label
      const exists = this.displayProducts().some(p => p.id === prod.id);
      if (!exists) {
        this.displayProducts.update(list => [prod, ...list]);
      }
    } else {
      this.selectedProductDetails.set(null);
      this.itemPriceToAdd.set(0);
      this.itemQuantityToAdd.set(1);
    }
  }

  addItemToSale(): void {
    const prodId = this.selectedProductIdToAdd();
    if (!prodId) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Seleccione un Producto',
        detail: 'Elija un producto del inventario para agregarlo a la venta.'
      });
      return;
    }

    const prod =
      this.selectedProductDetails() ||
      this.displayProducts().find(p => p.id === prodId) ||
      this.initialProducts().find(p => p.id === prodId) ||
      this.availableProducts().find(p => p.id === prodId);

    if (!prod) return;

    const qty = this.itemQuantityToAdd() || 1;
    const price = this.itemPriceToAdd() || 0;

    // Check stock (considerando unidades originales en edición)
    const effectiveStock = this.getEffectiveAvailableStock(prod);
    if (effectiveStock < qty) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Stock Insuficiente',
        detail: `Solo hay ${effectiveStock} unidades disponibles de "${prod.name}".`
      });
      return;
    }

    if (qty <= 0) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Cantidad Inválida',
        detail: 'La cantidad a agregar debe ser mayor a 0.'
      });
      return;
    }

    const row: LocalSaleItemRow = {
      product_id: prod.id,
      item_number: prod.item_number ?? null,
      code: prod.code ?? null,
      product_name: prod.name,
      variant_name: prod.variant_name,
      quantity: qty,
      unit_price: price,
      minimum_price: prod.minimum_price || 0,
      total_price: Math.round(qty * price * 100) / 100
    };

    this.saleItems.update(current => [...current, row]);
    this.itemsDirty.set(true);
    this.markAsDirty();

    // Reset selector y buscador
    this.resetProductAdderState();
  }

  removeItemFromSale(index: number): void {
    const item = this.saleItems()[index];
    if (!item) return;

    const itemLabel = item.item_number
      ? `#${item.item_number} · ${item.product_name}`
      : item.product_name;

    this.confirmationService.confirm({
      header: 'Quitar Producto',
      message: `¿Está seguro de quitar "${itemLabel}" de esta venta?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, Quitar',
      rejectLabel: 'Cancelar',
      acceptButtonProps: { severity: 'danger', size: 'small' },
      rejectButtonProps: { severity: 'secondary', size: 'small', outlined: true },
      accept: () => {
        this.saleItems.update(current => current.filter((_, i) => i !== index));
        this.itemsDirty.set(true);
        this.displayProducts.set(this.mergeReleasedOriginalProducts(this.initialProducts()));
        this.markAsDirty();
      }
    });
  }

  updateCartItemQuantity(index: number, newQty: number | null): void {
    const qty = Math.max(1, Math.floor(newQty ?? 1));
    this.saleItems.update(rows =>
      rows.map((row, i) =>
        i === index
          ? {
              ...row,
              quantity: qty,
              total_price: Math.round(qty * row.unit_price * 100) / 100
            }
          : row
      )
    );
    this.itemsDirty.set(true);
    this.markAsDirty();
  }

  updateCartItemPrice(index: number, newPrice: number | null): void {
    const price = Math.max(0, Number(newPrice ?? 0));
    this.saleItems.update(rows =>
      rows.map((row, i) =>
        i === index
          ? {
              ...row,
              unit_price: price,
              total_price: Math.round(row.quantity * price * 100) / 100
            }
          : row
      )
    );
    this.itemsDirty.set(true);
    this.markAsDirty();
  }

  saveSale(closeAfterSave = true): void {
    if (!this.isFormValid()) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Formulario Incompleto',
        detail: 'Revise los campos obligatorios y la lista de productos antes de guardar.'
      });
      return;
    }

    this.isSubmitting.set(true);
    this.savingAction.set(closeAfterSave ? 'saveAndClose' : 'save');

    if (this.mode() === 'create') {
      const itemsPayload: SaleItemCreatePayload[] = this.saleItems().map(it => ({
        product_id: it.product_id,
        quantity: it.quantity,
        unit_price: it.unit_price
      }));

      // Find channel name if channelId is chosen
      let resolvedChannel = this.channelName() || 'Marketplace';
      if (this.channelId()) {
        const found = this.salesChannels().find(c => c.value === this.channelId());
        if (found) resolvedChannel = found.label;
      }

      const isCash = (this.paymentMethod() || '').toUpperCase() === 'CASH';
      const tendered = isCash ? this.amountTendered() : null;
      const change = isCash ? this.calculatedChange() : null;

      const payload: SaleCreatePayload = {
        customer_name: this.customerName().trim(),
        customer_phone: this.customerPhone().trim() || null,
        channel_id: this.channelId() || null,
        channel: resolvedChannel,
        sale_date: this.saleDate() ? this.saleDate()!.toISOString() : null,
        payment_method: this.paymentMethod() || 'QR',
        payment_status: this.paymentStatus() || 'COLLECTED',
        delivery_modality: this.deliveryModality() || 'FREE_MEETING_POINT',
        delivery_address: this.deliveryAddress().trim() || null,
        delivery_cost: this.deliveryCost() || 0,
        delivery_cost_paid_by: this.deliveryCostPaidBy() || 'FREE',
        delivery_status: this.deliveryStatus() || 'DELIVERED',
        amount_tendered: tendered,
        change_given: change,
        total_collected: this.effectiveTotalCollected(),
        currency: this.currency() || 'BOB',
        observations: this.observations().trim() || null,
        allow_below_minimum: this.allowBelowMinimum(),
        items: itemsPayload
      };

      this.saleService.createSale(payload).subscribe({
        next: created => {
          this.isSubmitting.set(false);
          this.savingAction.set(null);
          this.isDirty.set(false);
          this.messageService.add({
            severity: 'success',
            summary: 'Venta Registrada',
            detail: `La venta #${created.sale_number} fue creada exitosamente.`
          });
          this.saleSaved.emit(created);

          if (closeAfterSave) {
            this.visible.set(false);
          } else {
            this.freshSale.set(created);
            this.loadInitialProducts();
          }
        },
        error: err => {
          this.isSubmitting.set(false);
          this.savingAction.set(null);
          this.logger.error('Error creating sale', err, 'SaleDrawerComponent');
          const detail = err?.error?.detail || 'Ocurrió un error al registrar la venta.';
          this.messageService.add({
            severity: 'error',
            summary: 'Error al Registrar Venta',
            detail
          });
        }
      });
    } else {
      const current = this.currentDisplaySale();
      if (!current?.id) {
        this.isSubmitting.set(false);
        this.savingAction.set(null);
        return;
      }

      let resolvedChannel = this.channelName() || 'Marketplace';
      if (this.channelId()) {
        const found = this.salesChannels().find(c => c.value === this.channelId());
        if (found) resolvedChannel = found.label;
      }

      const isCash = (this.paymentMethod() || '').toUpperCase() === 'CASH';
      const tendered = isCash ? this.amountTendered() : null;
      const change = isCash ? this.calculatedChange() : null;

      const payload: SaleUpdatePayload = {
        sale_date: this.saleDate() ? this.saleDate()!.toISOString() : null,
        customer_name: this.customerName().trim(),
        customer_phone: this.customerPhone().trim() || null,
        channel_id: this.channelId() || null,
        channel: resolvedChannel,
        payment_method: this.paymentMethod() || 'QR',
        payment_status: this.paymentStatus() || 'COLLECTED',
        delivery_modality: this.deliveryModality() || 'FREE_MEETING_POINT',
        delivery_address: this.deliveryAddress().trim() || null,
        delivery_cost: this.deliveryCost() || 0,
        delivery_cost_paid_by: this.deliveryCostPaidBy() || 'FREE',
        delivery_status: this.deliveryStatus() || 'DELIVERED',
        amount_tendered: tendered,
        change_given: change,
        total_collected: this.effectiveTotalCollected(),
        currency: this.currency() || 'BOB',
        observations: this.observations().trim() || null
      };

      // Envío condicional de ítems solo si fueron modificados en el carrito
      if (this.itemsDirty()) {
        payload.items = this.saleItems().map(it => ({
          product_id: it.product_id,
          quantity: it.quantity,
          unit_price: it.unit_price
        }));
        payload.allow_below_minimum = this.allowBelowMinimum();
      }

      this.saleService.updateSale(current.id, payload).subscribe({
        next: updated => {
          this.isSubmitting.set(false);
          this.savingAction.set(null);
          this.isDirty.set(false);
          this.itemsDirty.set(false);
          this.messageService.add({
            severity: 'success',
            summary: 'Venta Actualizada',
            detail: `La venta #${updated.sale_number} fue modificada correctamente.`
          });
          this.saleSaved.emit(updated);

          if (closeAfterSave) {
            this.visible.set(false);
          } else {
            this.freshSale.set(updated);
            this.initForm(updated);
            this.loadInitialProducts();
          }
        },
        error: err => {
          this.isSubmitting.set(false);
          this.savingAction.set(null);
          this.logger.error('Error updating sale', err, 'SaleDrawerComponent');
          const detail = err?.error?.detail || 'Ocurrió un error al actualizar la venta.';
          this.messageService.add({
            severity: 'error',
            summary: 'Error al Actualizar Venta',
            detail
          });
        }
      });
    }
  }

  confirmDelete(): void {
    const current = this.currentDisplaySale();
    if (!current?.id) return;

    this.confirmationService.confirm({
      message: `¿Está seguro de eliminar la venta #${current.sale_number} de ${current.customer_name}? Esta acción no se puede deshacer.`,
      header: 'Confirmar Eliminación de Venta',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonProps: { severity: 'danger', size: 'small' },
      rejectButtonProps: { severity: 'secondary', size: 'small', outlined: true },
      accept: () => {
        this.isSubmitting.set(true);
        this.saleService.deleteSale(current.id).subscribe({
          next: () => {
            this.isSubmitting.set(false);
            this.isDirty.set(false);
            this.messageService.add({
              severity: 'success',
              summary: 'Venta Eliminada',
              detail: `La transacción #${current.sale_number} fue eliminada del sistema.`
            });
            this.saleDeleted.emit(current.id);
            this.visible.set(false);
          },
          error: err => {
            this.isSubmitting.set(false);
            this.logger.error('Error deleting sale', err, 'SaleDrawerComponent');
            const detail = err?.error?.detail || 'No se pudo eliminar la venta.';
            this.messageService.add({
              severity: 'error',
              summary: 'Error al Eliminar',
              detail
            });
          }
        });
      }
    });
  }

  copyToClipboard(text: string, label: string): void {
    navigator.clipboard.writeText(text).then(() => {
      this.messageService.add({
        severity: 'info',
        summary: 'Copiado al Portapapeles',
        detail: `${label} copiado con éxito.`,
        life: 2000
      });
    });
  }
}
