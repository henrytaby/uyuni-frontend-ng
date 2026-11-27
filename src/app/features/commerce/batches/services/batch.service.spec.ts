import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { of } from 'rxjs';

import { ConfigService } from '@core/config/config.service';
import { CatalogService } from '@core/services/catalog.service';
import { LoggerService } from '@core/services/logger.service';

import {
  Batch,
  BatchCreatePayload,
  BatchMetrics,
  BatchPortfolioReport,
  BatchUpdatePayload
} from '../models/batch.model';
import { BatchService } from './batch.service';

describe('BatchService', () => {
  let service: BatchService;
  let httpMock: HttpTestingController;

  const mockConfigService = {
    apiUrl: 'http://localhost:8000/api'
  };

  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  const mockCatalogService = {
    getBulkCatalogs: jest.fn()
  };

  const sampleBatch: Batch = {
    id: '01a1b8dc-ddb0-71f4-bbec-6966db6633ef',
    code: 'ATAUD-02',
    name: 'Caja Ataúd 2 - Mixto',
    investment_round_id: '01a1a7b5-02b3-7641-bb12-9988aa112233',
    provider: 'Amazon Liquidation',
    batch_type: 'Liquidación Electrónicos',
    purchase_date: '2026-03-15',
    purchase_price: 3200.0,
    freight_cost: 600.0,
    total_cost: 3800.0,
    currency: 'BOB',
    initial_items_count: 50,
    merma_items_count: 5,
    sellable_items_count: 45,
    unit_cost: 84.44,
    status: 'active',
    financial_status: 'EN_RECUPERACION',
    observations: 'Revisión inicial completada'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        BatchService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ConfigService, useValue: mockConfigService },
        { provide: LoggerService, useValue: mockLogger },
        { provide: CatalogService, useValue: mockCatalogService }
      ]
    });

    service = TestBed.inject(BatchService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should fetch batches with query params including round and status filters', () => {
    service
      .getBatches({
        offset: 0,
        limit: 15,
        search: 'ATAUD',
        sort_by: 'code',
        sort_order: 'asc',
        investment_round_id: 'rnd-2',
        status: 'active',
        financial_status: 'EN_RECUPERACION'
      })
      .subscribe(res => {
        expect(res).toEqual([sampleBatch]);
      });

    const req = httpMock.expectOne(
      'http://localhost:8000/api/commerce/batches/?offset=0&limit=15&search=ATAUD&sort_by=code&sort_order=asc&investment_round_id=rnd-2&status=active&financial_status=EN_RECUPERACION'
    );
    expect(req.request.method).toBe('GET');
    req.flush([sampleBatch]);
  });

  it('should fetch batches count with search and filter parameters without pagination parameters', () => {
    service
      .getBatchesCount({
        search: 'ATAUD',
        investment_round_id: 'rnd-2',
        status: 'active',
        financial_status: 'EN_RECUPERACION'
      })
      .subscribe(total => {
        expect(total).toBe(10);
      });

    const req = httpMock.expectOne(
      'http://localhost:8000/api/commerce/batches/count?search=ATAUD&investment_round_id=rnd-2&status=active&financial_status=EN_RECUPERACION'
    );
    expect(req.request.method).toBe('GET');
    req.flush({ total: 10 });
  });

  it('should load batch page (data and count in parallel)', () => {
    service.loadBatchPage({ offset: 0, limit: 10 }).subscribe(res => {
      expect(res.data).toEqual([sampleBatch]);
      expect(res.total).toBe(1);
    });

    const reqData = httpMock.expectOne('http://localhost:8000/api/commerce/batches/?offset=0&limit=10');
    expect(reqData.request.method).toBe('GET');
    reqData.flush([sampleBatch]);

    const reqCount = httpMock.expectOne('http://localhost:8000/api/commerce/batches/count');
    expect(reqCount.request.method).toBe('GET');
    reqCount.flush({ total: 1 });
  });

  it('should get batch by ID', () => {
    service.getBatchById('01a1b8dc-ddb0-71f4-bbec-6966db6633ef').subscribe(res => {
      expect(res).toEqual(sampleBatch);
    });

    const req = httpMock.expectOne('http://localhost:8000/api/commerce/batches/01a1b8dc-ddb0-71f4-bbec-6966db6633ef');
    expect(req.request.method).toBe('GET');
    req.flush(sampleBatch);
  });

  it('should create batch', () => {
    const payload: BatchCreatePayload = {
      code: 'ATAUD-03',
      name: 'Caja Ataúd 3',
      purchase_price: 2500,
      freight_cost: 500
    };

    service.createBatch(payload).subscribe(res => {
      expect(res).toEqual(sampleBatch);
    });

    const req = httpMock.expectOne('http://localhost:8000/api/commerce/batches/');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(sampleBatch);
  });

  it('should update batch', () => {
    const payload: BatchUpdatePayload = {
      name: 'Nombre Actualizado'
    };

    service.updateBatch('01a1b8dc-ddb0-71f4-bbec-6966db6633ef', payload).subscribe(res => {
      expect(res.name).toBe('Nombre Actualizado');
    });

    const req = httpMock.expectOne('http://localhost:8000/api/commerce/batches/01a1b8dc-ddb0-71f4-bbec-6966db6633ef');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    req.flush({ ...sampleBatch, name: 'Nombre Actualizado' });
  });

  it('should delete batch', () => {
    service.deleteBatch('01a1b8dc-ddb0-71f4-bbec-6966db6633ef').subscribe(res => {
      expect(res.message).toBe('Batch deleted successfully');
    });

    const req = httpMock.expectOne('http://localhost:8000/api/commerce/batches/01a1b8dc-ddb0-71f4-bbec-6966db6633ef');
    expect(req.request.method).toBe('DELETE');
    req.flush({ message: 'Batch deleted successfully' });
  });

  it('should recalculate batch from products', () => {
    service.recalculateBatch('01a1b8dc-ddb0-71f4-bbec-6966db6633ef', true, false).subscribe(res => {
      expect(res).toEqual(sampleBatch);
    });

    const req = httpMock.expectOne(
      'http://localhost:8000/api/commerce/batches/01a1b8dc-ddb0-71f4-bbec-6966db6633ef/recalculate?revalue_sales=true&force_product_counts=false'
    );
    expect(req.request.method).toBe('POST');
    req.flush(sampleBatch);
  });

  it('should allocate relative costs', () => {
    service.allocateRelativeCosts('01a1b8dc-ddb0-71f4-bbec-6966db6633ef', 'published_price', true).subscribe(res => {
      expect(res).toEqual(sampleBatch);
    });

    const req = httpMock.expectOne(
      'http://localhost:8000/api/commerce/batches/01a1b8dc-ddb0-71f4-bbec-6966db6633ef/allocate-relative-costs?basis=published_price&revalue_sales=true'
    );
    expect(req.request.method).toBe('POST');
    req.flush(sampleBatch);
  });

  it('should get batch catalogs via bulk endpoint', () => {
    mockCatalogService.getBulkCatalogs.mockReturnValue(
      of({
        commerce_investment_rounds: [{ value: 'round-1', label: 'Ronda Inicial' }]
      })
    );

    service.getBatchCatalogs().subscribe(catalogs => {
      expect(catalogs.investmentRounds.length).toBe(1);
      expect(catalogs.statuses.length).toBe(3);
      expect(catalogs.financialStatuses.length).toBe(3);
    });

    expect(mockCatalogService.getBulkCatalogs).toHaveBeenCalledWith({
      commerce_investment_rounds: {}
    });
  });

  it('should fetch batch metrics by ID', () => {
    const mockMetrics: BatchMetrics = {
      id: '01a1b8dc-ddb0-71f4-bbec-6966db6633ef',
      code: 'ATAUD-02',
      name: 'Caja Ataúd 2 - Mixto',
      round_code: 'RONDA-01',
      round_name: 'Ronda Inicial',
      days_in_inventory: 24,
      total_cost: 3800,
      unit_cost: 84.44,
      financial_status: 'EN_RECUPERACION',
      currency: 'BOB',
      collected_amount: 2100,
      pending_amount: 300,
      committed_sales_amount: 2400,
      cash_balance: -1700,
      committed_balance: -1400,
      recovery_progress_percent: 55.26,
      remaining_to_breakeven: 1700,
      realized_cogs: 1200,
      realized_gross_profit: 900,
      realized_gross_margin_percent: 42.86,
      initial_items_count: 50,
      merma_items_count: 5,
      sellable_items_count: 45,
      available_items: 28,
      sold_items: 15,
      courtesy_items: 2,
      courtesy_cost: 168.88,
      remaining_stock_min_value: 2800,
      projected_total_min_revenue: 5200,
      projected_min_net_profit: 1400,
      projected_min_roi_percent: 36.84,
      remaining_stock_published_value: 3500,
      projected_total_published_revenue: 5900,
      projected_published_net_profit: 2100,
      projected_published_roi_percent: 55.26
    };

    service.getBatchMetrics('01a1b8dc-ddb0-71f4-bbec-6966db6633ef').subscribe(res => {
      expect(res).toEqual(mockMetrics);
    });

    const req = httpMock.expectOne(
      'http://localhost:8000/api/commerce/batches/01a1b8dc-ddb0-71f4-bbec-6966db6633ef/metrics'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockMetrics);
  });

  it('should fetch portfolio metrics with optional filters', () => {
    const mockReport: BatchPortfolioReport = {
      summary: {
        total_batches: 1,
        recovered_batches: 0,
        near_breakeven_batches: 0,
        in_recovery_batches: 1,
        total_cost: 3800,
        collected_amount: 2100,
        pending_amount: 300,
        recovery_progress_percent: 55.26,
        available_items: 28,
        remaining_stock_min_value: 2800,
        remaining_stock_published_value: 3500
      },
      items: []
    };

    service
      .getPortfolioMetrics({
        investment_round_id: 'rnd-1',
        status: 'active',
        financial_status: 'EN_RECUPERACION',
        search: 'ATAUD',
        sort_by: 'code',
        sort_order: 'asc'
      })
      .subscribe(res => {
        expect(res).toEqual(mockReport);
      });

    const req = httpMock.expectOne(
      'http://localhost:8000/api/commerce/batches/portfolio-metrics?investment_round_id=rnd-1&status=active&financial_status=EN_RECUPERACION&search=ATAUD&sort_by=code&sort_order=asc'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockReport);
  });
});

