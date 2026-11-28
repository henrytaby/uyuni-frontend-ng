import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { BatchMetrics, BatchPortfolioReport } from '../../models/batch.model';
import { BatchService } from '../../services/batch.service';
import { BatchPortfolioReportComponent } from './batch-portfolio-report.component';
import {
  buildPortfolioCsvContent,
  buildPortfolioInsights,
  resolvePortfolioSummary
} from './batch-portfolio-report.utils';

describe('BatchPortfolioReportComponent', () => {
  let component: BatchPortfolioReportComponent;
  let fixture: ComponentFixture<BatchPortfolioReportComponent>;
  let batchService: jest.Mocked<BatchService>;
  let router: Router;

  beforeAll(() => {
    global.ResizeObserver = class {
      observe = jest.fn();
      unobserve = jest.fn();
      disconnect = jest.fn();
    } as unknown as typeof ResizeObserver;
  });

  const sampleItem: BatchMetrics = {
    id: 'b-1',
    code: 'CAJA-01',
    name: 'Caja Amazon "Mixto"',
    round_code: 'RONDA-01',
    round_name: 'Ronda Piloto',
    days_in_inventory: 30,
    total_cost: 3000,
    unit_cost: 100,
    financial_status: 'CASI_TABLAS',
    currency: 'BOB',
    collected_amount: 2700,
    pending_amount: 300,
    committed_sales_amount: 3000,
    cash_balance: -300,
    committed_balance: 0,
    recovery_progress_percent: 90,
    remaining_to_breakeven: 300,
    realized_cogs: 1800,
    realized_gross_profit: 900,
    realized_gross_margin_percent: 30,
    initial_items_count: 32,
    merma_items_count: 2,
    sellable_items_count: 30,
    available_items: 10,
    sold_items: 20,
    courtesy_items: 2,
    courtesy_cost: 200,
    remaining_stock_min_value: 1100,
    projected_total_min_revenue: 4100,
    projected_min_net_profit: 1100,
    projected_min_roi_percent: 36.7,
    remaining_stock_published_value: 1500,
    projected_total_published_revenue: 4500,
    projected_published_net_profit: 1500,
    projected_published_roi_percent: 50
  };

  const sampleReport: BatchPortfolioReport = {
    summary: {
      total_batches: 1,
      recovered_batches: 0,
      near_breakeven_batches: 1,
      in_recovery_batches: 0,
      currency: 'BOB',
      total_cost: 3000,
      collected_amount: 2700,
      pending_amount: 300,
      recovery_progress_percent: 90,
      available_items: 10,
      remaining_stock_min_value: 1100,
      remaining_stock_published_value: 1500
    },
    items: [sampleItem]
  };

  beforeEach(async () => {
    const batchServiceMock = {
      getBatchCatalogs: jest.fn().mockReturnValue(
        of({
          investmentRounds: [{ value: 'rnd-1', label: 'RONDA-01 · Ronda Piloto' }],
          statuses: [{ value: 'active', label: 'Activo' }],
          financialStatuses: [{ value: 'CASI_TABLAS', label: 'Casi Tablas' }]
        })
      ),
      getPortfolioMetrics: jest.fn().mockReturnValue(of(sampleReport))
    };

    await TestBed.configureTestingModule({
      imports: [BatchPortfolioReportComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        { provide: BatchService, useValue: batchServiceMock },
        { provide: LoggerService, useValue: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BatchPortfolioReportComponent);
    component = fixture.componentInstance;
    batchService = TestBed.inject(BatchService) as jest.Mocked<BatchService>;
    router = TestBed.inject(Router);
  });

  it('should load portfolio report and render fixed totals footer', () => {
    fixture.detectChanges();

    expect(batchService.getBatchCatalogs).toHaveBeenCalled();
    expect(batchService.getPortfolioMetrics).toHaveBeenCalledWith({});

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Reporte Financiero de Portafolio');
    expect(text).toContain('CAJA-01');
    expect(text).toContain('TOTALES / PORTAFOLIO (1)');
    expect(text).toContain('Consolidado (Bs.)');
    expect(text).toContain('3,000.00');

    const footerCells = (fixture.nativeElement as HTMLElement).querySelectorAll('tfoot td');
    const numericFooterCells = Array.from(footerCells).slice(1);
    expect(numericFooterCells.length).toBeGreaterThan(20);
    expect(numericFooterCells.every(td => td.classList.contains('text-right') || td.classList.contains('text-center'))).toBe(true);
    expect(footerCells[9].classList.contains('text-center')).toBe(true);
    expect(footerCells[9].querySelector('.w-28')).not.toBeNull();
  });

  it('should render stacked 100% + surplus bar when recovery_progress_percent exceeds 100%', () => {
    const surplusItem: BatchMetrics = {
      ...sampleItem,
      id: 'b-2',
      code: 'DIGITAL',
      recovery_progress_percent: 158.2
    };
    batchService.getPortfolioMetrics.mockReturnValue(
      of({
        summary: {
          ...sampleReport.summary,
          recovery_progress_percent: 158.2
        },
        items: [surplusItem]
      })
    );

    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('100% +58.2%');
    expect(component.getBaseBarWidth(158.2) + component.getSurplusBarWidth(158.2)).toBeCloseTo(100, 5);
  });

  it('should reload report with investment_round_id and financial_status filters', () => {
    fixture.detectChanges();
    batchService.getPortfolioMetrics.mockClear();

    component.onRoundFilterChange('rnd-1');
    expect(batchService.getPortfolioMetrics).toHaveBeenLastCalledWith({
      investment_round_id: 'rnd-1'
    });

    component.onFinancialStatusFilterChange('CASI_TABLAS');
    expect(batchService.getPortfolioMetrics).toHaveBeenLastCalledWith({
      investment_round_id: 'rnd-1',
      financial_status: 'CASI_TABLAS'
    });

    component.clearFilters();
    expect(batchService.getPortfolioMetrics).toHaveBeenLastCalledWith({});
  });

  it('should navigate back to batches list', () => {
    const navSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);
    component.goBack();
    expect(navSpy).toHaveBeenCalledWith(['/commerce/batches']);
  });

  it('should open financial guide drawer on openGuide() and open targeted block on openGuideBlock()', () => {
    fixture.detectChanges();
    expect(component.guideVisible()).toBe(false);

    component.openGuide();
    fixture.detectChanges();

    expect(component.guideVisible()).toBe(true);
    expect(component.guideSection()).toBe('all');
    expect(component.guideBlockId()).toBe('all');

    component.openGuideBlock('realizado');
    fixture.detectChanges();

    expect(component.guideSection()).toBe('columns');
    expect(component.guideBlockId()).toBe('realizado');
  });

  it('should render enhanced KPI hints and executive diagnostic banner', () => {
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Faltan 300.00 Bs. para empate');
    expect(text).toContain('Piso:');
    expect(text).toContain('Pub:');
    expect(text).toContain('2 merma · 2 cort.');
    expect(text).toContain('Faltan 300.00 Bs. para empate en caja');

    const slowInsights = buildPortfolioInsights(
      { ...sampleReport.summary, cash_balance: -500, pending_amount: 100, committed_balance: -400, remaining_to_breakeven: 500 },
      [{ ...sampleItem, code: 'LENTA-01', days_in_inventory: 75, recovery_progress_percent: 45, available_items: 12, sold_items: 20 }]
    );
    expect(slowInsights?.tone).toBe('warn');
    expect(slowInsights?.slowBatchesCount).toBe(1);
    expect(slowInsights?.slowBatchesLabel).toContain('LENTA-01');
    expect(slowInsights?.inconsistentBatchesCount).toBe(1);
    expect(slowInsights?.inconsistentBatchesLabel).toContain('Sobran 2 u.');
  });

  it('should resolve derived summary totals and build valid UTF-8 BOM CSV', () => {
    const resolved = resolvePortfolioSummary(sampleReport);
    expect(resolved?.cash_balance).toBe(-300);
    expect(resolved?.projected_published_net_profit).toBe(1500);
    expect(resolved?.courtesy_items).toBe(2);
    expect(resolved?.realized_gross_margin_percent).toBeCloseTo((900 / 2700) * 100, 4);

    const csv = buildPortfolioCsvContent([sampleItem], resolved);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"Caja Amazon ""Mixto"""');
    expect(csv).toContain('TOTALES,PORTAFOLIO (1 cajas)');
  });
});
