import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { ProductService } from '@features/commerce/products/services/product.service';

import { Batch, BatchMetrics } from '../../models/batch.model';
import { BatchService } from '../../services/batch.service';
import { BatchDrawerStore } from '../batch-drawer/batch-drawer.store';
import { BatchProfitabilityTabComponent } from './batch-profitability-tab.component';

describe('BatchProfitabilityTabComponent', () => {
  let component: BatchProfitabilityTabComponent;
  let fixture: ComponentFixture<BatchProfitabilityTabComponent>;
  let store: BatchDrawerStore;
  let batchServiceMock: { getBatchById: jest.Mock; getBatchMetrics: jest.Mock };

  const sampleMetrics: BatchMetrics = {
    id: 'b-1',
    code: 'CAJA-01',
    name: 'Caja Demo',
    round_code: 'RONDA-01',
    round_name: 'Ronda Piloto',
    days_in_inventory: 22,
    total_cost: 2000,
    unit_cost: 50,
    financial_status: 'EN_RECUPERACION',
    currency: 'BOB',
    collected_amount: 1500,
    pending_amount: 300,
    committed_sales_amount: 1800,
    cash_balance: -500,
    committed_balance: -200,
    recovery_progress_percent: 75,
    remaining_to_breakeven: 500,
    realized_cogs: 1000,
    realized_gross_profit: 500,
    realized_gross_margin_percent: 33.3,
    initial_items_count: 42,
    merma_items_count: 2,
    sellable_items_count: 40,
    available_items: 18,
    sold_items: 22,
    courtesy_items: 2,
    courtesy_cost: 100,
    remaining_stock_min_value: 1400,
    projected_total_min_revenue: 3200,
    projected_min_net_profit: 1200,
    projected_min_roi_percent: 60,
    remaining_stock_published_value: 1850,
    projected_total_published_revenue: 3650,
    projected_published_net_profit: 1650,
    projected_published_roi_percent: 82.5
  };

  beforeEach(async () => {
    batchServiceMock = {
      getBatchById: jest.fn().mockReturnValue(of(null)),
      getBatchMetrics: jest.fn().mockReturnValue(of(sampleMetrics))
    };

    await TestBed.configureTestingModule({
      imports: [BatchProfitabilityTabComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        BatchDrawerStore,
        { provide: BatchService, useValue: batchServiceMock },
        { provide: ProductService, useValue: { getProducts: jest.fn().mockReturnValue(of([])) } },
        { provide: LoggerService, useValue: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BatchProfitabilityTabComponent);
    component = fixture.componentInstance;
    store = TestBed.inject(BatchDrawerStore);
    fixture.detectChanges();
  });

  it('should render cash flow, stock breakdown and closing projections', () => {
    store.batchMetrics.set(sampleMetrics);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Flujo de Caja y Payback');
    expect(text).toContain('2,000.00');
    expect(text).toContain('-500.00');
    expect(text).toContain('75.0%');
    expect(text).toContain('Faltan 500.00 Bs.');
    expect(text).toContain('Costo cortesías: 100.00 Bs.');
    expect(text).toContain('Escenario Conservador (Piso)');
    expect(text).toContain('Escenario Objetivo (Publicado)');
    expect(text).toContain('+1,650.00 Bs.');
  });

  it('should render green cash balance when positive', () => {
    store.batchMetrics.set({
      ...sampleMetrics,
      collected_amount: 2500,
      cash_balance: 500,
      recovery_progress_percent: 125,
      remaining_to_breakeven: 0
    });
    fixture.detectChanges();

    expect(component.clampedRecoveryPercent()).toBe(100);
    expect(component.baseBarWidth()).toBe(80);
    expect(component.surplusBarWidth()).toBe(20);
    expect(component.surplusPercent()).toBe(25);
    expect(component.recoveryBarClass()).toContain('bg-emerald-500');
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('+500.00');
    expect(text).toContain('+25.0%');
    expect(text).toContain('Empate cubierto');
  });

  it('should display error state and retry loading metrics', () => {
    batchServiceMock.getBatchMetrics.mockReturnValueOnce(
      throwError(() => ({ error: { detail: 'Error de red' } }))
    );
    store.freshBatch.set({ id: 'b-1', code: 'CAJA-01', name: 'Caja Demo' } as Batch);
    store.loadBatchMetrics('b-1');
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('No se pudieron obtener las métricas financieras');
    expect(text).toContain('Error de red');

    batchServiceMock.getBatchMetrics.mockReturnValueOnce(of(sampleMetrics));
    component.retryLoadMetrics();
    fixture.detectChanges();

    expect(store.batchMetrics()).toEqual(sampleMetrics);
  });

  it('should alert when inventory breakdown has a discrepancy and hide alert when consistent', () => {
    store.batchMetrics.set(sampleMetrics);
    fixture.detectChanges();
    expect(component.inventoryAudit().isConsistent).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent || '').not.toContain('Inconsistencia detectada');

    store.batchMetrics.set({
      ...sampleMetrics,
      initial_items_count: 68,
      merma_items_count: 1,
      sellable_items_count: 67,
      available_items: 39,
      sold_items: 30,
      courtesy_items: 0
    });
    fixture.detectChanges();

    expect(component.inventoryAudit().isConsistent).toBe(false);
    expect(component.inventoryAudit().difference).toBe(2);
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Inconsistencia detectada en el conteo de existencias');
    expect(text).toContain('Descuadre (+2 u.)');
    expect(text).toContain('Sobran 2 u.');
  });
});
