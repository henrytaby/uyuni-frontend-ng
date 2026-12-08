import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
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
import { InputNumber } from 'primeng/inputnumber';
import { Select } from 'primeng/select';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { Tooltip } from 'primeng/tooltip';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, of, Subject, switchMap } from 'rxjs';
import {
  LucideAlertTriangle,
  LucideCheck,
  LucidePlus,
  LucideTrash2,
  LucideX
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';
import { LoggerService } from '@core/services/logger.service';

import { CloudinaryUrlPipe } from '@shared/pipe/cloudinary-url.pipe';

import {
  AvailableProductForSale,
  isDeliveryPaidByCustomer,
  LocalSaleItemRow
} from '../../models/sale.model';
import { SaleService } from '../../services/sale.service';

function normalizeSearchText(text: unknown): string {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

@Component({
  selector: 'app-sale-items-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Button,
    InputNumber,
    Select,
    ToggleSwitch,
    Tooltip,
    CloudinaryUrlPipe,
    LucideAlertTriangle,
    LucideCheck,
    LucidePlus,
    LucideTrash2,
    LucideX
  ],
  templateUrl: './sale-items-tab.component.html',
  styleUrls: ['./sale-items-tab.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SaleItemsTabComponent implements OnInit {
  private readonly saleService = inject(SaleService);
  private readonly logger = inject(LoggerService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly primeFilterService = inject(FilterService);

  // Inputs from orchestrator
  readonly mode = input<'create' | 'edit'>('create');
  readonly availableProductsInput = input<AvailableProductForSale[]>([]);
  readonly originalSaleItemQuantities = input<Record<string, number>>({});
  readonly originalSaleProducts = input<AvailableProductForSale[]>([]);
  readonly paymentMethods = input<CatalogItem[]>([]);
  readonly deliveryCost = input<number>(0);
  readonly deliveryCostPaidBy = input<string>('FREE');
  readonly isCustomerPaidDelivery = computed<boolean>(() =>
    isDeliveryPaidByCustomer(this.deliveryCostPaidBy())
  );
  readonly effectiveTotalCollected = input<number>(0);
  readonly calculatedChange = input<number>(0);
  readonly paymentMethodLabel = input<string>('');
  readonly hasBelowMinimumItem = input<boolean>(false);
  readonly itemsValidation = input<{ isValid: boolean; error: string | null }>({
    isValid: true,
    error: null
  });

  // Two-way bound state with orchestrator
  readonly saleItems = model<LocalSaleItemRow[]>([]);
  readonly allowBelowMinimum = model<boolean>(false);
  readonly paymentMethod = model<string>('QR');
  readonly amountTendered = model<number | null>(null);

  // Outputs
  readonly itemsChanged = output<void>();
  readonly dirtyChange = output<void>();

  // Local POS adder state
  readonly productSelectComponent = viewChild<Select>('productSelect');
  readonly initialProducts = signal<AvailableProductForSale[]>([]);
  readonly displayProducts = signal<AvailableProductForSale[]>([]);
  readonly isSearchingProducts = signal<boolean>(false);
  readonly selectedProductDetails = signal<AvailableProductForSale | null>(null);
  readonly selectedProductIdToAdd = signal<string | null>(null);
  readonly itemQuantityToAdd = signal<number>(1);
  readonly itemPriceToAdd = signal<number>(0);

  private readonly searchProduct$ = new Subject<string>();

  readonly isQuantityExceeded = computed<boolean>(() => {
    const prod = this.selectedProductDetails();
    if (!prod) return false;
    return this.itemQuantityToAdd() > this.getEffectiveAvailableStock(prod);
  });

  readonly isBelowMinimumPrice = computed<boolean>(() => {
    const prod = this.selectedProductDetails();
    if (!prod || !prod.minimum_price) return false;
    return this.itemPriceToAdd() < prod.minimum_price;
  });

  readonly canAddCurrentItem = computed<boolean>(() => {
    const prodId = this.selectedProductIdToAdd();
    const qty = this.itemQuantityToAdd();
    const prod = this.selectedProductDetails();
    if (!prodId || !prod) return false;
    if (qty <= 0) return false;
    return qty <= this.getEffectiveAvailableStock(prod);
  });

  constructor() {
    // Regla híbrida insensible a tildes para permitir coincidencia con o sin '#' en PrimeNG p-select
    this.primeFilterService.register('contains', (value: unknown, filter: string) => {
      const cleanFilter = normalizeSearchText(filter).trim();
      if (!cleanFilter) return true;
      const val = normalizeSearchText(value);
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

    // Búsqueda reactiva con debounce de 300ms
    this.searchProduct$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(query => {
          const term = query.trim();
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

    // Sincronizar productos iniciales cuando se proveen por input (ej. tests)
    effect(() => {
      const prods = this.availableProductsInput();
      if (prods && prods.length > 0 && this.initialProducts().length === 0) {
        const mapped = prods.map(p => this.mapProductForDisplay(p));
        this.initialProducts.set(mapped);
        const withReleased = this.mergeReleasedOriginalProducts(mapped);
        const selected = this.selectedProductDetails();
        if (selected && !withReleased.some(p => p.id === selected.id)) {
          this.displayProducts.set([selected, ...withReleased]);
        } else {
          this.displayProducts.set(withReleased);
        }
      }
    });
  }

  ngOnInit(): void {
    if (this.availableProductsInput().length > 0) {
      const mapped = this.availableProductsInput().map(p => this.mapProductForDisplay(p));
      this.initialProducts.set(mapped);
      this.displayProducts.set(mapped);
    }
  }

  mapProductForDisplay(p: AvailableProductForSale): AvailableProductForSale {
    const itemNum = p.item_number != null ? `#${p.item_number}` : '';
    const itemNumBare = p.item_number != null ? `${p.item_number}` : '';
    const dispName = p.display_name || (p.item_number ? `#${p.item_number} · ${p.name}` : p.name);
    const searchKey = normalizeSearchText(
      `${itemNum} ${itemNumBare} ${p.name ?? ''} ${p.variant_name ?? ''} ${dispName} ${p.batch_code ?? ''} ${p.batch_name ?? ''} ${p.code ?? ''}`
    );

    return {
      ...p,
      display_name: dispName,
      search_key: searchKey
    };
  }

  getInitials(name?: string | null): string {
    if (!name) return 'PR';
    const words = name.trim().split(/\s+/);
    if (words.length >= 2) {
      return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  getEffectiveAvailableStock(prod: AvailableProductForSale): number {
    const catalogStock = prod.available_quantity ?? 0;
    const originalQty = this.mode() === 'edit' ? (this.originalSaleItemQuantities()[prod.id] ?? 0) : 0;
    const currentCartQty = this.saleItems()
      .filter(it => it.product_id === prod.id)
      .reduce((sum, it) => sum + it.quantity, 0);
    return Math.max(0, catalogStock + originalQty - currentCartQty);
  }

  private mergeReleasedOriginalProducts(
    baseList: AvailableProductForSale[],
    searchTerm = ''
  ): AvailableProductForSale[] {
    if (this.mode() !== 'edit' || this.originalSaleProducts().length === 0) {
      return baseList;
    }

    const cleanTerm = normalizeSearchText(searchTerm).trim();
    const strippedTerm = cleanTerm.replace(/^#\s*/, '');

    const released = this.originalSaleProducts()
      .filter(orig => {
        if (baseList.some(b => b.id === orig.id)) return false;
        if (this.getEffectiveAvailableStock(orig) <= 0) return false;
        if (!cleanTerm) return true;
        const key = normalizeSearchText(orig.search_key ?? `${orig.name ?? ''} ${orig.display_name ?? ''} ${orig.code ?? ''}`);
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
        // Enriquecer ítems del carrito con item_number/code si no vinieron del backend
        const currentRows = this.saleItems();
        if (currentRows.some(r => r.item_number == null && !r.code)) {
          let anyUpdated = false;
          const enriched = currentRows.map(r => {
            if (r.item_number != null || r.code) return r;
            const match = mapped.find(p => p.id === r.product_id);
            if (!match) return r;
            anyUpdated = true;
            return { ...r, item_number: match.item_number ?? null, code: match.code ?? null };
          });
          if (anyUpdated) {
            this.saleItems.set(enriched);
          }
        }
        this.isSearchingProducts.set(false);
      },
      error: err => {
        this.logger.error('Error loading initial products for sale drawer', err, 'SaleItemsTabComponent');
        this.isSearchingProducts.set(false);
      }
    });
  }

  resetProductAdderState(): void {
    this.selectedProductIdToAdd.set(null);
    this.selectedProductDetails.set(null);
    this.itemQuantityToAdd.set(1);
    this.itemPriceToAdd.set(0);
    this.displayProducts.set(this.mergeReleasedOriginalProducts(this.initialProducts()));
    this.productSelectComponent()?.resetFilter();
  }

  onProductCleared(): void {
    this.resetProductAdderState();
  }

  clearSearchFilter(): void {
    this.displayProducts.set(this.mergeReleasedOriginalProducts(this.initialProducts()));
    this.productSelectComponent()?.resetFilter();
  }

  onProductSelectHide(): void {
    const baseList = this.mergeReleasedOriginalProducts(this.initialProducts());
    const selected = this.selectedProductDetails();
    if (selected && !baseList.some(p => p.id === selected.id)) {
      this.displayProducts.set([selected, ...baseList]);
    } else {
      this.displayProducts.set(baseList);
    }
  }

  onProductFilter(event: { filter?: string }): void {
    this.searchProduct$.next(event?.filter ?? '');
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
      this.availableProductsInput().find(p => p.id === productId);

    if (prod) {
      this.selectedProductDetails.set(prod);
      this.itemPriceToAdd.set(prod.published_price || 0);
      this.itemQuantityToAdd.set(1);

      if (!this.displayProducts().some(p => p.id === prod.id)) {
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
      this.availableProductsInput().find(p => p.id === prodId);

    if (!prod) return;

    const qty = this.itemQuantityToAdd() || 1;
    const price = this.itemPriceToAdd() || 0;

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
    this.itemsChanged.emit();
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
        this.displayProducts.set(this.mergeReleasedOriginalProducts(this.initialProducts()));
        this.itemsChanged.emit();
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
    this.itemsChanged.emit();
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
    this.itemsChanged.emit();
  }
}
