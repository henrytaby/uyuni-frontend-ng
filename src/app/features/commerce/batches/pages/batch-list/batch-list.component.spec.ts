import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { Batch, BatchPortfolioReport } from '../../models/batch.model';
import { BatchService } from '../../services/batch.service';
import { BatchFilterService } from '../../services/batch-filter.service';
import { BatchListComponent } from './batch-list.component';

describe('BatchListComponent', () => {
  let component: BatchListComponent;
  let fixture: ComponentFixture<BatchListComponent>;
  let batchService: jest.Mocked<BatchService>;
  let router: Router;

  beforeAll(() => {
    global.ResizeObserver = class {
      observe = jest.fn();
      unobserve = jest.fn();
      disconnect = jest.fn();
    } as unknown as typeof ResizeObserver;
  });

  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  const sampleBatches: Batch[] = [
    {
      id: 'b-1',
      code: 'ATAUD-1',
      name: 'Ataúd 1',
      purchase_price: 6400,
      freight_cost: 50,
      total_cost: 6450,
      currency: 'BOB',
      initial_items_count: 93,
      merma_items_count: 3,
      sellable_items_count: 90,
      unit_cost: 71.67,
      status: 'active',
      financial_status: 'EN_RECUPERACION'
    }
  ];

  const samplePortfolioReport: BatchPortfolioReport = {
    summary: {
      total_batches: 1,
      recovered_batches: 0,
      near_breakeven_batches: 0,
      in_recovery_batches: 1,
      currency: 'BOB',
      total_cost: 6450,
      collected_amount: 3225,
      pending_amount: 500,
      cash_balance: -3225,
      recovery_progress_percent: 50,
      available_items: 45,
      remaining_stock_min_value: 4100,
      remaining_stock_published_value: 5200
    },
    items: [
      {
        id: 'b-1',
        code: 'ATAUD-1',
        name: 'Ataúd 1',
        round_code: 'RONDA-01',
        round_name: 'Ronda 1',
        days_in_inventory: 15,
        total_cost: 6450,
        unit_cost: 71.67,
        financial_status: 'EN_RECUPERACION',
        currency: 'BOB',
        collected_amount: 3225,
        pending_amount: 500,
        committed_sales_amount: 3725,
        cash_balance: -3225,
        committed_balance: -2725,
        recovery_progress_percent: 50,
        remaining_to_breakeven: 3225,
        realized_cogs: 3225,
        realized_gross_profit: 0,
        realized_gross_margin_percent: 0,
        initial_items_count: 93,
        merma_items_count: 3,
        sellable_items_count: 90,
        available_items: 45,
        sold_items: 45,
        courtesy_items: 0,
        courtesy_cost: 0,
        remaining_stock_min_value: 4100,
        projected_total_min_revenue: 7825,
        projected_min_net_profit: 1375,
        projected_min_roi_percent: 21.3,
        remaining_stock_published_value: 5200,
        projected_total_published_revenue: 8925,
        projected_published_net_profit: 2475,
        projected_published_roi_percent: 38.4
      }
    ]
  };

  beforeEach(async () => {
    const batchServiceMock = {
      getBatches: jest.fn().mockReturnValue(of(sampleBatches)),
      getBatchesCount: jest.fn().mockReturnValue(of(1)),
      loadBatchPage: jest.fn().mockReturnValue(of({ data: sampleBatches, total: 1 })),
      getPortfolioMetrics: jest.fn().mockReturnValue(of(samplePortfolioReport)),
      getBatchCatalogs: jest.fn().mockReturnValue(of({
        investmentRounds: [{ value: 'r-1', label: 'Ronda 1' }],
        statuses: [{ value: 'active', label: 'Activo' }],
        financialStatuses: [{ value: 'EN_RECUPERACION', label: 'En Recuperación' }]
      }))
    };

    await TestBed.configureTestingModule({
      imports: [BatchListComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        BatchFilterService,
        { provide: BatchService, useValue: batchServiceMock },
        { provide: LoggerService, useValue: mockLogger }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BatchListComponent);
    component = fixture.componentInstance;
    batchService = TestBed.inject(BatchService) as jest.Mocked<BatchService>;
    router = TestBed.inject(Router);
  });

  it('should initialize and load batches, catalogs and global KPIs', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(batchService.getBatchCatalogs).toHaveBeenCalled();
    expect(batchService.getPortfolioMetrics).toHaveBeenCalled();
    expect(component.batchList().length).toBe(1);
    expect(component.totalRecords()).toBe(1);

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Capital Invertido');
    expect(text).toContain('6,450.00');
    expect(text).toContain('50.0%');
    expect(text).toContain('Piso:');
    expect(text).toContain('Pub:');
    expect(text).toContain('45 u. disponibles');
    expect(text).toContain('45 disp.');
    expect(text).toContain('45 vend.');
    expect(text).toContain('-3,225.00');
    expect(text).toContain('1 caja ·');
    expect(batchService.loadBatchPage).toHaveBeenCalledWith(
      expect.objectContaining({
        sort_by: 'purchase_date',
        sort_order: 'desc'
      })
    );
  });

  it('should compute 100% + surplus widths when recovery exceeds 100%', () => {
    expect(component.getBaseBarWidth(158)).toBeCloseTo(63.29, 1);
    expect(component.getSurplusBarWidth(158)).toBeCloseTo(36.71, 1);
    expect(component.getSurplusPercent(158)).toBe(58);
  });

  it('should refresh portfolio metrics on save, delete and recalculate', () => {
    fixture.detectChanges();
    batchService.getPortfolioMetrics.mockClear();

    component.onBatchSaved(sampleBatches[0]);
    component.onBatchDeleted('b-1');
    component.onBatchRecalculated(sampleBatches[0]);

    expect(batchService.getPortfolioMetrics).toHaveBeenCalledTimes(3);
  });

  it('should navigate to portfolio report view', () => {
    const navSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);
    component.openPortfolioReport();
    expect(navSpy).toHaveBeenCalledWith(['/commerce/batches/portfolio-report']);
  });

  it('should open didactic financial guide drawer on openGuide()', () => {
    fixture.detectChanges();
    expect(component.guideVisible()).toBe(false);

    component.openGuide();
    fixture.detectChanges();

    expect(component.guideVisible()).toBe(true);
  });

  it('should compute activeFilterCount dynamically', () => {
    expect(component.activeFilterCount()).toBe(0);

    component.selectedStatus.set('active');
    expect(component.activeFilterCount()).toBe(1);

    component.selectedFinancialStatus.set('EN_RECUPERACION');
    expect(component.activeFilterCount()).toBe(2);

    component.selectedRound.set('r-1');
    expect(component.activeFilterCount()).toBe(3);

    component.clearFilters();
    expect(component.activeFilterCount()).toBe(0);
  });

  it('should open and apply filters from filter drawer and recalculate KPIs with filter params', () => {
    fixture.detectChanges();
    batchService.getPortfolioMetrics.mockClear();
    batchService.loadBatchPage.mockClear();

    component.openFilterDrawer();
    expect(component.filterDrawerVisible()).toBe(true);

    component.onFilterApplied({
      selectedStatus: 'active',
      selectedFinancialStatus: 'RECUPERADO',
      selectedRound: 'r-1'
    });

    expect(component.selectedStatus()).toBe('active');
    expect(component.selectedFinancialStatus()).toBe('RECUPERADO');
    expect(component.selectedRound()).toBe('r-1');
    expect(component.first()).toBe(0);
    expect(batchService.loadBatchPage).toHaveBeenCalledWith(
      expect.objectContaining({
        investment_round_id: 'r-1',
        status: 'active',
        financial_status: 'RECUPERADO'
      })
    );
    expect(batchService.getPortfolioMetrics).toHaveBeenCalledWith({
      investment_round_id: 'r-1',
      status: 'active',
      financial_status: 'RECUPERADO'
    });
  });

  it('should clear individual filters properly', () => {
    component.selectedStatus.set('active');
    component.selectedFinancialStatus.set('EN_RECUPERACION');
    component.selectedRound.set('r-1');

    component.clearStatusFilter();
    expect(component.selectedStatus()).toBeNull();
    expect(component.selectedFinancialStatus()).toBe('EN_RECUPERACION');

    component.clearFinancialStatusFilter();
    expect(component.selectedFinancialStatus()).toBeNull();

    component.clearRoundFilter();
    expect(component.selectedRound()).toBeNull();
  });

  it('should detect and display inventory mismatch alerts when available + sold != sellable', () => {
    const mismatchBatch: Batch = {
      ...sampleBatches[0],
      id: 'b-2',
      code: 'ATAUD-2',
      name: 'Ataúd 2',
      initial_items_count: 68,
      merma_items_count: 1,
      sellable_items_count: 67
    };
    const mismatchReport: BatchPortfolioReport = {
      ...samplePortfolioReport,
      items: [
        {
          ...samplePortfolioReport.items[0],
          id: 'b-2',
          code: 'ATAUD-2',
          name: 'Ataúd 2',
          initial_items_count: 68,
          merma_items_count: 1,
          sellable_items_count: 67,
          available_items: 39,
          sold_items: 30,
          courtesy_items: 0
        }
      ]
    };

    fixture.detectChanges();

    batchService.loadBatchPage.mockReturnValue(of({ data: [mismatchBatch], total: 1 }));
    batchService.getPortfolioMetrics.mockReturnValue(of(mismatchReport));
    component.loadPortfolioMetrics();
    component.onLazyLoad({ first: 0, rows: 15 });
    fixture.detectChanges();

    expect(component.inconsistentBatches().length).toBe(1);
    expect(component.inconsistentBatches()[0].audit.difference).toBe(2);

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Se detectó una inconsistencia de existencias en 1 caja');
    expect(text).toContain('Descuadre (+2 u.)');
    expect(component.getExistenciasTooltip(mismatchBatch, mismatchReport.items[0])).toContain('Sobran 2 u.');
  });
});
