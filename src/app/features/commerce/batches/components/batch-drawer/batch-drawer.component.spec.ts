import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { Product } from '@features/commerce/products/models/product.model';
import { ProductService } from '@features/commerce/products/services/product.service';

import { Batch, BatchMetrics } from '../../models/batch.model';
import { BatchService } from '../../services/batch.service';
import { BatchDrawerComponent } from './batch-drawer.component';

describe('BatchDrawerComponent', () => {
  let component: BatchDrawerComponent;
  let fixture: ComponentFixture<BatchDrawerComponent>;
  let batchService: jest.Mocked<BatchService>;
  let messageService: MessageService;
  let confirmationService: ConfirmationService;

  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  beforeAll(() => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class ResizeObserver {
        observe = jest.fn();
        unobserve = jest.fn();
        disconnect = jest.fn();
      };
    }
  });

  const sampleBatch: Batch = {
    id: '01a1b8dc-ddb0-71f4-bbec-6966db6633ef',
    code: 'CAJA-01',
    name: 'Caja Amazon Electrónicos',
    investment_round_id: '01a1b8dc-ddb0-71f4-bbec-6966db663300',
    provider: 'Amazon Liquidations',
    batch_type: 'Electrónicos',
    costing_method: 'WEIGHTED_RETAIL',
    purchase_date: '2026-11-14',
    purchase_price: 1500,
    freight_cost: 300,
    total_cost: 1800,
    currency: 'BOB',
    initial_items_count: 50,
    merma_items_count: 5,
    sellable_items_count: 45,
    unit_cost: 40,
    status: 'active',
    financial_status: 'EN_RECUPERACION',
    observations: 'Precinto intacto'
  };

  const sampleBatchMetrics: BatchMetrics = {
    id: '01a1b8dc-ddb0-71f4-bbec-6966db6633ef',
    code: 'CAJA-01',
    name: 'Caja Amazon Electrónicos',
    round_code: 'RONDA-01',
    round_name: 'Ronda Inicial',
    days_in_inventory: 18,
    total_cost: 1800,
    unit_cost: 40,
    financial_status: 'EN_RECUPERACION',
    currency: 'BOB',
    collected_amount: 1200,
    pending_amount: 200,
    committed_sales_amount: 1400,
    cash_balance: -600,
    committed_balance: -400,
    recovery_progress_percent: 66.67,
    remaining_to_breakeven: 600,
    realized_cogs: 720,
    realized_gross_profit: 480,
    realized_gross_margin_percent: 40,
    initial_items_count: 50,
    merma_items_count: 5,
    sellable_items_count: 45,
    available_items: 25,
    sold_items: 18,
    courtesy_items: 2,
    courtesy_cost: 80,
    remaining_stock_min_value: 1500,
    projected_total_min_revenue: 2900,
    projected_min_net_profit: 1100,
    projected_min_roi_percent: 61.1,
    remaining_stock_published_value: 1950,
    projected_total_published_revenue: 3350,
    projected_published_net_profit: 1550,
    projected_published_roi_percent: 86.1
  };

  beforeEach(async () => {
    const batchServiceMock = {
      getBatchById: jest.fn().mockReturnValue(of(sampleBatch)),
      createBatch: jest.fn().mockReturnValue(of(sampleBatch)),
      updateBatch: jest.fn().mockReturnValue(of(sampleBatch)),
      deleteBatch: jest.fn().mockReturnValue(of({ message: 'Deleted' })),
      recalculateBatch: jest.fn().mockReturnValue(of(sampleBatch)),
      allocateRelativeCosts: jest.fn().mockReturnValue(of(sampleBatch)),
      getBatchMetrics: jest.fn().mockReturnValue(of(sampleBatchMetrics))
    };

    const productServiceMock = {
      getProducts: jest.fn().mockReturnValue(of([]))
    };

    await TestBed.configureTestingModule({
      imports: [BatchDrawerComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        { provide: BatchService, useValue: batchServiceMock },
        { provide: ProductService, useValue: productServiceMock },
        { provide: LoggerService, useValue: mockLogger }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BatchDrawerComponent);
    component = fixture.componentInstance;
    batchService = TestBed.inject(BatchService) as jest.Mocked<BatchService>;
    messageService = TestBed.inject(MessageService);
    confirmationService = TestBed.inject(ConfirmationService);
  });

  it('should initialize with default values', () => {
    expect(component).toBeTruthy();
    expect(component.store.costingMethod()).toBe('WEIGHTED_RETAIL');
    expect(component.store.isPurchasePriceDisabled()).toBe(false);
    expect(component.store.financialStatus()).toBe('EN_RECUPERACION');
    expect(component.store.status()).toBe('active');
    expect(component.store.codeValidation().isValid).toBe(true);
    expect(component.store.activeTab()).toBe('0');
  });

  describe('Pestaña 0: Identificación y Compra', () => {
    it('should have 3 costing method options', () => {
      expect(component.store.costingMethodOptions).toHaveLength(3);
      expect(component.store.costingMethodOptions[0].value).toBe('WEIGHTED_RETAIL');
      expect(component.store.costingMethodOptions[1].value).toBe('SPECIFIC_ITEM');
      expect(component.store.costingMethodOptions[2].value).toBe('FLAT_AVERAGE');
    });

    it('should allow code and purchaseDate to be optional when required fields are provided', () => {
      component.store.code.set('');
      component.store.name.set('Caja Sin Código Previo');
      component.store.investmentRoundId.set('01a1b8dc-ddb0-71f4-bbec-6966db663300');
      component.store.purchaseDate.set(null);
      component.store.purchasePrice.set(100);
      component.store.freightCost.set(20);

      expect(component.store.codeValidation().isValid).toBe(true);
      expect(component.store.nameValidation().isValid).toBe(true);
      expect(component.store.investmentRoundValidation().isValid).toBe(true);
      expect(component.store.isFormValid()).toBe(true);
    });

    it('should require investmentRoundId', () => {
      component.store.name.set('Caja Incompleta');
      component.store.investmentRoundId.set(null);
      component.store.purchaseDate.set(null);

      expect(component.store.investmentRoundValidation().isValid).toBe(false);
      expect(component.store.investmentRoundValidation().error).toBe(
        'La ronda de inversión es obligatoria.'
      );
      expect(component.store.isFormValid()).toBe(false);

      const messageSpy = jest.spyOn(messageService, 'add');
      component.store.saveBatch();

      expect(batchService.createBatch).not.toHaveBeenCalled();
      expect(messageSpy).toHaveBeenCalledWith(
        expect.objectContaining({ severity: 'warn', summary: 'Formulario Incompleto' })
      );
    });

    it('should send code as null when empty during create', () => {
      const messageSpy = jest.spyOn(messageService, 'add');
      component.store.code.set('   ');
      component.store.name.set('Nueva Caja');
      component.store.investmentRoundId.set('01a1b8dc-ddb0-71f4-bbec-6966db663300');
      component.store.purchaseDate.set(new Date(2026, 7, 15));
      component.store.purchasePrice.set(500);

      component.store.saveBatch();

      expect(batchService.createBatch).toHaveBeenCalledWith(
        expect.objectContaining({
          code: null,
          name: 'Nueva Caja',
          investment_round_id: '01a1b8dc-ddb0-71f4-bbec-6966db663300',
          purchase_date: '2026-08-15',
          costing_method: 'WEIGHTED_RETAIL'
        })
      );
      expect(messageSpy).toHaveBeenCalledWith(
        expect.objectContaining({ severity: 'success' })
      );
    });

    it('should format purchaseDate properly using datepicker Date object', () => {
      component.store.code.set('CAJA-10');
      component.store.name.set('Caja Con Fecha');
      component.store.investmentRoundId.set('01a1b8dc-ddb0-71f4-bbec-6966db663300');
      component.store.purchaseDate.set(new Date(2026, 7, 15)); // 15 de Agosto de 2026

      component.store.saveBatch();

      expect(batchService.createBatch).toHaveBeenCalledWith(
        expect.objectContaining({
          purchase_date: '2026-08-15'
        })
      );
    });
  });

  describe('Pestaña 1: Costos y Rendimiento', () => {
    it('should disable purchase_price when costing_method is SPECIFIC_ITEM', () => {
      component.store.onCostingMethodChange('SPECIFIC_ITEM');

      expect(component.store.costingMethod()).toBe('SPECIFIC_ITEM');
      expect(component.store.isPurchasePriceDisabled()).toBe(true);
      expect(component.store.purchasePrice()).toBe(0);
    });

    it('should enable purchase_price for WEIGHTED_RETAIL and FLAT_AVERAGE', () => {
      component.store.onCostingMethodChange('FLAT_AVERAGE');
      expect(component.store.isPurchasePriceDisabled()).toBe(false);

      component.store.onCostingMethodChange('WEIGHTED_RETAIL');
      expect(component.store.isPurchasePriceDisabled()).toBe(false);
    });

    it('should calculate total cost accurately (purchase + freight)', () => {
      component.store.purchasePrice.set(1250.5);
      component.store.freightCost.set(249.5);

      expect(component.store.calculatedTotalCost()).toBe(1500);
    });

    it('should calculate sellable items and unit cost', () => {
      component.store.purchasePrice.set(1000);
      component.store.freightCost.set(200);
      component.store.initialItemsCount.set(30);
      component.store.mermaItemsCount.set(6);

      expect(component.store.calculatedSellableItems()).toBe(24);
      expect(component.store.calculatedUnitCost()).toBe(50); // 1200 / 24
    });

    it('should default currency to BOB and omit currency selector from form payload', () => {
      expect(component.store.currency()).toBe('BOB');

      component.store.name.set('Caja Sin Selector Moneda');
      component.store.investmentRoundId.set('01a1b8dc-ddb0-71f4-bbec-6966db663300');
      component.store.purchaseDate.set(new Date(2026, 7, 15));
      component.store.purchasePrice.set(500);
      component.store.saveBatch(true);

      const sentPayload = batchService.createBatch.mock.calls[0][0];
      expect(sentPayload.currency).toBeUndefined();
    });

    it('should sum unpacked product costs when switching to SPECIFIC_ITEM', () => {
      component.store.batchProducts.set([
        { id: 'p1', name: 'Prod 1', cost_price: 35, initial_quantity: 2 } as unknown as Product,
        { id: 'p2', name: 'Prod 2', cost_price: 50, initial_quantity: 1 } as unknown as Product
      ]);

      component.store.onCostingMethodChange('SPECIFIC_ITEM');
      expect(component.store.purchasePrice()).toBe(120); // (35 * 2) + (50 * 1) = 120
    });
  });

  describe('Pestaña 2: Estado y Sincronización', () => {
    it('should map financial status severities correctly', () => {
      expect(component.store.getFinancialStatusSeverity('RECUPERADO')).toBe('success');
      expect(component.store.getFinancialStatusSeverity('CASI_TABLAS')).toBe('warn');
      expect(component.store.getFinancialStatusSeverity('EN_RECUPERACION')).toBe('info');
      expect(component.store.getFinancialStatusSeverity('UNKNOWN')).toBe('secondary');
    });

    it('should map financial status labels correctly', () => {
      expect(component.store.getFinancialStatusLabel('RECUPERADO')).toBe('Recuperado');
      expect(component.store.getFinancialStatusLabel('CASI_TABLAS')).toBe('Casi Tablas');
      expect(component.store.getFinancialStatusLabel('EN_RECUPERACION')).toBe('En Recuperación');
      expect(component.store.getFinancialStatusLabel('RECOVERED')).toBe('Recuperado');
      expect(component.store.getFinancialStatusLabel('NEAR_BREAKEVEN')).toBe('Casi Tablas');
      expect(component.store.getFinancialStatusLabel('IN_RECOVERY')).toBe('En Recuperación');
    });

    it('should recalculate from products, refresh metrics and emit batchRecalculated', () => {
      const recalcSpy = jest.spyOn(component.batchRecalculated, 'emit');
      component.store.freshBatch.set(sampleBatch);

      component.store.recalculateFromProducts();

      expect(batchService.recalculateBatch).toHaveBeenCalledWith(sampleBatch.id, true, false);
      expect(batchService.getBatchMetrics).toHaveBeenCalledWith(sampleBatch.id);
      expect(recalcSpy).toHaveBeenCalledWith(sampleBatch);
    });
  });

  describe('Pestaña 4: Rentabilidad', () => {
    it('should load batch metrics automatically when opened in edit mode', () => {
      fixture.componentRef.setInput('mode', 'edit');
      fixture.componentRef.setInput('batch', sampleBatch);
      component.visible.set(true);
      fixture.detectChanges();

      expect(batchService.getBatchMetrics).toHaveBeenCalledWith(sampleBatch.id);
      expect(component.store.batchMetrics()).toEqual(sampleBatchMetrics);
      expect(fixture.nativeElement.textContent).toContain('Rentabilidad');
    });

    it('should refresh metrics after allocateRelativeCosts confirms', () => {
      jest.spyOn(confirmationService, 'confirm').mockImplementation(config => {
        if (config.accept) {
          (config.accept as () => void)();
        }
        return confirmationService;
      });

      component.store.freshBatch.set(sampleBatch);
      component.store.batchProducts.set([
        { id: 'p1', name: 'Prod 1', cost_price: 35, initial_quantity: 2 } as unknown as Product
      ]);

      component.store.confirmAllocateRelativeCosts();
      expect(batchService.getBatchMetrics).toHaveBeenCalledWith(sampleBatch.id);
    });
  });

  describe('Pestaña 3: Productos Desempacados y Prorrateo Ponderado', () => {
    it('should call allocateRelativeCosts when user confirms in confirmAllocateRelativeCosts', () => {
      const messageSpy = jest.spyOn(messageService, 'add');
      jest.spyOn(confirmationService, 'confirm').mockImplementation(config => {
        if (config.accept) {
          (config.accept as () => void)();
        }
        return confirmationService;
      });

      component.store.freshBatch.set(sampleBatch);
      component.store.batchProducts.set([
        { id: 'p1', name: 'Prod 1', cost_price: 35, initial_quantity: 2 } as unknown as Product
      ]);

      component.store.confirmAllocateRelativeCosts();

      expect(batchService.allocateRelativeCosts).toHaveBeenCalledWith(
        sampleBatch.id,
        'published_price',
        true
      );
      expect(messageSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'success',
          summary: 'Costos Prorrateados'
        })
      );
    });
  });

  describe('Guardar, Guardar y Salir y Descartar Cambios', () => {
    it('should close drawer when saveBatch(true) is invoked', () => {
      const savedSpy = jest.spyOn(component.batchSaved, 'emit');
      component.visible.set(true);
      component.store.name.set('Caja para Salir');
      component.store.investmentRoundId.set('01a1b8dc-ddb0-71f4-bbec-6966db663300');
      component.store.purchaseDate.set(new Date(2026, 7, 15));
      component.store.purchasePrice.set(200);

      component.store.saveBatch(true);

      expect(batchService.createBatch).toHaveBeenCalled();
      expect(savedSpy).toHaveBeenCalledWith(sampleBatch);
      expect(component.visible()).toBe(false);
    });

    it('should keep drawer open, switch to edit mode, and update on subsequent save when saveBatch(false) is invoked', () => {
      const savedSpy = jest.spyOn(component.batchSaved, 'emit');
      component.visible.set(true);
      component.store.name.set('Caja para Continuar');
      component.store.investmentRoundId.set('01a1b8dc-ddb0-71f4-bbec-6966db663300');
      component.store.purchaseDate.set(new Date(2026, 7, 15));
      component.store.purchasePrice.set(300);

      component.store.saveBatch(false);

      expect(batchService.createBatch).toHaveBeenCalledTimes(1);
      expect(savedSpy).toHaveBeenCalledWith(sampleBatch);
      expect(component.visible()).toBe(true);
      expect(component.mode()).toBe('edit');
      expect(component.batch()).toEqual(sampleBatch);

      // Segundo guardado consecutivo debe actualizar y NO volver a crear
      component.store.name.set('Caja Modificada');
      component.store.saveBatch(false);

      expect(batchService.createBatch).toHaveBeenCalledTimes(1);
      expect(batchService.updateBatch).toHaveBeenCalledWith(
        sampleBatch.id,
        expect.objectContaining({ name: 'Caja Modificada' })
      );
    });

    it('should reset dirty state when onDiscardChanges is called', () => {
      component.store.name.set('Nombre Modificado');
      expect(component.store.isDirty()).toBe(true);

      component.store.onDiscardChanges();
      expect(component.store.isDirty()).toBe(false);
    });

    it('should mark form as dirty in create mode when purchaseDate is set', () => {
      expect(component.store.isDirty()).toBe(false);

      component.store.purchaseDate.set(new Date(2026, 7, 15));
      expect(component.store.isDirty()).toBe(true);

      component.store.onDiscardChanges();
      expect(component.store.isDirty()).toBe(false);
    });
  });

  describe('Eliminar Caja', () => {
    it('should delete batch and emit batchDeleted on executeDelete', () => {
      const deletedSpy = jest.spyOn(component.batchDeleted, 'emit');
      component.visible.set(true);
      component.store.freshBatch.set(sampleBatch);

      component.store.executeDelete();

      expect(batchService.deleteBatch).toHaveBeenCalledWith(sampleBatch.id);
      expect(deletedSpy).toHaveBeenCalledWith(sampleBatch.id);
      expect(component.visible()).toBe(false);
    });

    it('should display err.error.detail in toast when deleteBatch fails', () => {
      const errorResponse = {
        error: {
          detail: 'No se puede eliminar la caja porque contiene 8 producto(s) asociado(s).'
        }
      };
      batchService.deleteBatch.mockReturnValue(throwError(() => errorResponse));

      const messageSpy = jest.spyOn(messageService, 'add');
      component.store.freshBatch.set(sampleBatch);
      component.store.executeDelete();

      expect(batchService.deleteBatch).toHaveBeenCalledWith(sampleBatch.id);
      expect(messageSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'error',
          summary: 'Error al Eliminar',
          detail: 'No se puede eliminar la caja porque contiene 8 producto(s) asociado(s).'
        })
      );
    });
  });
});
