import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { MessageService } from 'primeng/api';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { LucideShoppingCart, LucideUser } from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';
import { LoggerService } from '@core/services/logger.service';

import { FormDrawerComponent } from '@shared/components/form-drawer/form-drawer.component';
import { ValidationResult } from '@shared/models/validation.model';
import { extractApiErrorMessage } from '@shared/utils/api-error.utils';
import {
  allValid,
  firstError,
  requiredDate,
  requiredText,
  requiredValue
} from '@shared/utils/validation.utils';

import {
  AvailableProductForSale,
  isDeliveryPaidByFree,
  LocalSaleItemRow,
  Sale,
  SaleCreatePayload,
  SaleItemCreatePayload,
  SaleUpdatePayload
} from '../../models/sale.model';
import { SaleService } from '../../services/sale.service';
import { SaleCustomerLogisticsTabComponent } from '../sale-customer-logistics-tab/sale-customer-logistics-tab.component';
import { SaleItemsTabComponent } from '../sale-items-tab/sale-items-tab.component';

@Component({
  selector: 'app-sale-drawer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FormDrawerComponent,
    SaleCustomerLogisticsTabComponent,
    SaleItemsTabComponent,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
    LucideShoppingCart,
    LucideUser
  ],
  templateUrl: './sale-drawer.component.html',
  styleUrls: ['./sale-drawer.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SaleDrawerComponent {
  private readonly saleService = inject(SaleService);
  private readonly logger = inject(LoggerService);
  private readonly messageService = inject(MessageService);

  // Two-way and inputs
  readonly visible = model<boolean>(false);
  readonly sale = model<Sale | null>(null);
  readonly mode = model<'create' | 'edit'>('create');
  readonly salesChannels = input<CatalogItem[]>([]);
  readonly paymentStatuses = input<CatalogItem[]>([]);
  readonly paymentMethods = input<CatalogItem[]>([]);
  readonly deliveryModalities = input<CatalogItem[]>([]);
  readonly deliveryPaidBy = input<CatalogItem[]>([]);
  readonly deliveryStatuses = input<CatalogItem[]>([]);
  readonly availableProducts = input<AvailableProductForSale[]>([]);

  readonly itemsTab = viewChild(SaleItemsTabComponent);

  // Outputs
  readonly saleSaved = output<Sale>();
  readonly saleDeleted = output<string>();

  // Drawer State
  readonly activeTab = signal<string>('0');
  readonly isSubmitting = signal<boolean>(false);
  readonly formSubmitted = signal<boolean>(false);
  readonly savingAction = signal<'save' | 'saveAndClose' | null>(null);
  readonly isLoadingDetails = signal<boolean>(false);
  readonly freshSale = signal<Sale | null>(null);
  readonly isDirty = signal<boolean>(false);
  readonly itemsDirty = signal<boolean>(false);
  readonly originalSaleItemQuantities = signal<Record<string, number>>({});
  readonly originalSaleProducts = signal<AvailableProductForSale[]>([]);

  readonly currentDisplaySale = computed<Sale | null>(() => {
    return this.freshSale() || this.sale();
  });

  // Form Signals - Tab 0: Cliente y Logística
  readonly customerName = signal<string>('Cliente Casual');
  readonly customerPhone = signal<string>('');
  readonly channelId = signal<string | null>(null);
  readonly channelName = signal<string>('Marketplace');
  readonly saleDate = signal<Date | null>(new Date());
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

  // Form Signals - Tab 1: Ítems y Precios
  readonly saleItems = signal<LocalSaleItemRow[]>([]);
  readonly allowBelowMinimum = signal<boolean>(false);
  readonly customTotalCollected = signal<number | null>(null);

  // Computed Financial & Validation Values
  readonly totalItemsPrice = computed<number>(() => {
    return this.saleItems().reduce((sum, item) => sum + item.total_price, 0);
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

  readonly customerValidation = computed<ValidationResult>(() =>
    requiredText(
      this.customerName(),
      'El nombre del cliente es obligatorio (Ej: Cliente Casual).'
    )
  );

  readonly channelValidation = computed<ValidationResult>(() =>
    requiredValue(this.channelId(), 'El canal de venta es obligatorio.')
  );

  readonly saleDateValidation = computed<ValidationResult>(() =>
    requiredDate(this.saleDate(), 'La fecha y hora de la transacción es obligatoria.')
  );

  readonly paymentMethodValidation = computed<ValidationResult>(() =>
    requiredValue(this.paymentMethod(), 'El método de pago es obligatorio.')
  );

  readonly paymentStatusValidation = computed<ValidationResult>(() =>
    requiredValue(this.paymentStatus(), 'El estado de pago es obligatorio.')
  );

  readonly deliveryModalityValidation = computed<ValidationResult>(() =>
    requiredValue(this.deliveryModality(), 'La modalidad de entrega es obligatoria.')
  );

  readonly deliveryStatusValidation = computed<ValidationResult>(() =>
    requiredValue(
      this.deliveryStatus(),
      'El estado de logística / entrega es obligatorio.'
    )
  );

  readonly isDeliveryCostDisabled = computed<boolean>(() => {
    return isDeliveryPaidByFree(this.deliveryCostPaidBy());
  });

  readonly deliveryCostValidation = computed<ValidationResult>(() => {
    if (this.isDeliveryCostDisabled()) {
      return { isValid: true, error: null };
    }
    if (this.deliveryCost() <= 0) {
      return {
        isValid: false,
        error: 'El costo de transporte / envío es obligatorio y debe ser mayor a 0.'
      };
    }
    return { isValid: true, error: null };
  });

  readonly effectiveDeliveryCost = computed<number>(() => {
    return this.isDeliveryCostDisabled() ? 0 : (this.deliveryCost() || 0);
  });

  readonly itemsValidation = computed<ValidationResult>(() => {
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

  readonly validations = computed<ValidationResult[]>(() => [
    this.customerValidation(),
    this.channelValidation(),
    this.saleDateValidation(),
    this.paymentMethodValidation(),
    this.paymentStatusValidation(),
    this.deliveryModalityValidation(),
    this.deliveryStatusValidation(),
    this.deliveryCostValidation(),
    this.itemsValidation()
  ]);

  readonly isFormValid = computed<boolean>(() => allValid(this.validations()));

  private lastOpenedSaleId: string | null = null;
  private lastVisibleState = false;

  constructor() {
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
        this.itemsTab()?.resetProductAdderState();

        if (this.availableProducts().length === 0) {
          this.itemsTab()?.loadInitialProducts();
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

  onTabChange(tab: string | number | undefined): void {
    if (tab !== undefined) {
      this.activeTab.set(String(tab));
    }
  }

  markAsDirty(): void {
    this.isDirty.set(true);
  }

  markItemsDirty(): void {
    this.itemsDirty.set(true);
    this.isDirty.set(true);
  }

  onDiscardChanges(): void {
    this.isDirty.set(false);
    this.itemsTab()?.resetProductAdderState();
  }

  onDeliveryCostPaidByChange(paidBy: string): void {
    this.deliveryCostPaidBy.set(paidBy);
    if (isDeliveryPaidByFree(paidBy)) {
      this.deliveryCost.set(0);
    }
    this.markAsDirty();
  }

  private initForm(s: Sale | null): void {
    this.itemsTab()?.resetProductAdderState();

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
      const paidBy = s.delivery_cost_paid_by || 'FREE';
      this.deliveryCostPaidBy.set(paidBy);
      this.deliveryCost.set(isDeliveryPaidByFree(paidBy) ? 0 : (s.delivery_cost ?? 0));
      this.deliveryStatus.set(s.delivery_status || 'DELIVERED');
      this.currency.set(s.currency || 'BOB');
      this.observations.set(s.observations || '');
      this.customTotalCollected.set(s.total_collected);
      this.allowBelowMinimum.set(false);

      if (s.items && s.items.length > 0) {
        const knownProds = this.itemsTab()?.initialProducts() ?? [];
        const origQtys: Record<string, number> = {};
        for (const it of s.items) {
          origQtys[it.product_id] = (origQtys[it.product_id] ?? 0) + it.quantity;
        }
        this.originalSaleItemQuantities.set(origQtys);
        this.originalSaleProducts.set(
          s.items.map(it => {
            const match = knownProds.find(p => p.id === it.product_id);
            const fallbackMapper = this.itemsTab();
            const stub: AvailableProductForSale = {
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
            };
            return fallbackMapper ? fallbackMapper.mapProductForDisplay(stub) : stub;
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

    this.isDirty.set(false);
    this.itemsDirty.set(false);
    this.formSubmitted.set(false);
  }

  saveSale(closeAfterSave = true): void {
    if (this.isSubmitting()) {
      return;
    }

    this.formSubmitted.set(true);

    if (!this.isFormValid()) {
      const errorMsg =
        firstError(...this.validations()) ??
        'Revise los campos obligatorios y la lista de productos antes de guardar.';

      this.messageService.add({
        severity: 'warn',
        summary: 'Formulario Incompleto',
        detail: errorMsg
      });
      return;
    }

    this.isSubmitting.set(true);
    this.savingAction.set(closeAfterSave ? 'saveAndClose' : 'save');

    let resolvedChannel = this.channelName() || 'Marketplace';
    if (this.channelId()) {
      const found = this.salesChannels().find(c => c.value === this.channelId());
      if (found) resolvedChannel = found.label;
    }

    const isCash = (this.paymentMethod() || '').toUpperCase() === 'CASH';
    const tendered = isCash ? this.amountTendered() : null;
    const change = isCash ? this.calculatedChange() : null;

    if (this.mode() === 'create') {
      const itemsPayload: SaleItemCreatePayload[] = this.saleItems().map(it => ({
        product_id: it.product_id,
        quantity: it.quantity,
        unit_price: it.unit_price
      }));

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
        delivery_cost: this.effectiveDeliveryCost(),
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
          if (closeAfterSave) {
            this.visible.set(false);
            this.saleSaved.emit(created);
          } else {
            this.lastVisibleState = true;
            this.lastOpenedSaleId = created.id;
            this.freshSale.set(created);
            this.initForm(created);
            this.itemsDirty.set(false);
            this.itemsTab()?.loadInitialProducts();
            this.mode.set('edit');
            this.sale.set(created);
            this.saleSaved.emit(created);
          }
        },
        error: err => {
          this.isSubmitting.set(false);
          this.savingAction.set(null);
          this.logger.error('Error creating sale', err, 'SaleDrawerComponent');
          const detail = extractApiErrorMessage(err, 'Ocurrió un error al registrar la venta.');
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
        delivery_cost: this.effectiveDeliveryCost(),
        delivery_cost_paid_by: this.deliveryCostPaidBy() || 'FREE',
        delivery_status: this.deliveryStatus() || 'DELIVERED',
        amount_tendered: tendered,
        change_given: change,
        total_collected: this.effectiveTotalCollected(),
        currency: this.currency() || 'BOB',
        observations: this.observations().trim() || null
      };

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
          if (closeAfterSave) {
            this.visible.set(false);
            this.saleSaved.emit(updated);
          } else {
            this.lastVisibleState = true;
            this.lastOpenedSaleId = updated.id;
            this.freshSale.set(updated);
            this.initForm(updated);
            this.itemsTab()?.loadInitialProducts();
            this.sale.set(updated);
            this.saleSaved.emit(updated);
          }
        },
        error: err => {
          this.isSubmitting.set(false);
          this.savingAction.set(null);
          this.logger.error('Error updating sale', err, 'SaleDrawerComponent');
          const detail = extractApiErrorMessage(err, 'Ocurrió un error al actualizar la venta.');
          this.messageService.add({
            severity: 'error',
            summary: 'Error al Actualizar Venta',
            detail
          });
        }
      });
    }
  }

  executeDelete(): void {
    const current = this.currentDisplaySale();
    if (!current?.id) return;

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
        const detail = extractApiErrorMessage(err, 'No se pudo eliminar la venta.');
        this.messageService.add({
          severity: 'error',
          summary: 'Error al Eliminar',
          detail
        });
      }
    });
  }
}
