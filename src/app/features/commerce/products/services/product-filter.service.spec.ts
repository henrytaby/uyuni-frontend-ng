import { TestBed } from '@angular/core/testing';

import { LoggerService } from '@core/services/logger.service';

import {
  ProductFilterService,
  ProductFilterState
} from './product-filter.service';

describe('ProductFilterService', () => {
  let service: ProductFilterService;

  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ProductFilterService,
        { provide: LoggerService, useValue: mockLogger }
      ]
    });

    service = TestBed.inject(ProductFilterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should build params with full filter state', () => {
    const filterState: ProductFilterState = {
      selectedBatch: 'batch-uuid-1',
      selectedCategory: 'cat-uuid-2',
      selectedStorageLocation: 'loc-uuid-3',
      selectedStockStatus: 'in_stock',
      selectedIsReviewed: true
    };

    const params = service.buildParams(filterState, 'almohadilla', 0, 15, 'cost_price', 1);

    expect(params).toEqual({
      offset: 0,
      limit: 15,
      search: 'almohadilla',
      sort_by: 'cost_price',
      sort_order: 'asc',
      batch_id: 'batch-uuid-1',
      category_id: 'cat-uuid-2',
      storage_location_id: 'loc-uuid-3',
      stock_status: 'in_stock',
      is_reviewed: true
    });
  });

  it('should build params with empty filter state and desc sort order', () => {
    const filterState: ProductFilterState = {
      selectedBatch: null,
      selectedCategory: null,
      selectedStorageLocation: null,
      selectedStockStatus: null,
      selectedIsReviewed: null
    };

    const params = service.buildParams(filterState, '', 30, 15, 'initial_quantity', -1);

    expect(params).toEqual({
      offset: 30,
      limit: 15,
      search: undefined,
      sort_by: 'initial_quantity',
      sort_order: 'desc',
      batch_id: undefined,
      category_id: undefined,
      storage_location_id: undefined,
      stock_status: undefined,
      is_reviewed: undefined
    });
  });
});

