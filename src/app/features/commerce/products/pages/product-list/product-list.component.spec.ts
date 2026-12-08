import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { ProductFilterService } from '../../services/product-filter.service';
import { ProductListComponent } from './product-list.component';

describe('ProductListComponent', () => {
  let component: ProductListComponent;
  let fixture: ComponentFixture<ProductListComponent>;
  let productService: jest.Mocked<ProductService>;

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

  const sampleProducts: Product[] = [
    {
      id: 'p-1',
      master_product_id: 'mp-1',
      batch_id: 'b-1',
      batch_name: 'Ataúd 1',
      sheet_row_id: 42,
      name: 'TP360 Smart Projector',
      variant_name: 'Estándar',
      cost_price: 402.39,
      official_price: 1200,
      minimum_price: 800,
      published_price: 1200,
      initial_quantity: 1,
      available_quantity: 0,
      sold_quantity: 1,
      merma_quantity: 0,
      status: 'AVAILABLE',
      is_reviewed: true
    }
  ];

  beforeEach(async () => {
    const productServiceMock = {
      getProducts: jest.fn().mockReturnValue(of(sampleProducts)),
      getProductsCount: jest.fn().mockReturnValue(of(1)),
      loadProductPage: jest.fn().mockReturnValue(of({ data: sampleProducts, total: 1 })),
      getProductCatalogs: jest.fn().mockReturnValue(of({
        masterProducts: [{ value: 'mp-1', label: 'TP360 Smart Projector' }],
        batches: [{ value: 'b-1', label: 'Ataúd 1' }],
        statuses: [{ value: 'AVAILABLE', label: 'Disponible' }],
        categories: [{ value: 'cat-1', label: 'Hogar' }],
        storageLocations: [{ value: 'loc-1', label: 'Estante A' }]
      }))
    };

    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        ProductFilterService,
        { provide: ProductService, useValue: productServiceMock },
        { provide: LoggerService, useValue: mockLogger }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductListComponent);
    component = fixture.componentInstance;
    productService = TestBed.inject(ProductService) as jest.Mocked<ProductService>;
  });

  it('should initialize and load products and catalogs', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(productService.getProductCatalogs).toHaveBeenCalled();
  });

  it('should toggle viewMode between table and cards', () => {
    fixture.detectChanges();
    expect(component.viewMode()).toBe('table');

    component.setViewMode('cards');
    expect(component.viewMode()).toBe('cards');
    expect(component.rows()).toBe(12);

    component.setViewMode('table');
    expect(component.viewMode()).toBe('table');
    expect(component.rows()).toBe(15);
  });

  it('should compute activeFilterCount dynamically', () => {
    expect(component.activeFilterCount()).toBe(0);

    component.selectedBatch.set('b-1');
    expect(component.activeFilterCount()).toBe(1);

    component.selectedCategory.set('cat-1');
    expect(component.activeFilterCount()).toBe(2);

    component.selectedStorageLocation.set('loc-1');
    expect(component.activeFilterCount()).toBe(3);

    component.selectedStockStatus.set('in_stock');
    expect(component.activeFilterCount()).toBe(4);

    component.selectedIsReviewed.set(false);
    expect(component.activeFilterCount()).toBe(5);

    component.clearFilters();
    expect(component.activeFilterCount()).toBe(0);
    expect(component.selectedBatch()).toBeNull();
    expect(component.selectedCategory()).toBeNull();
    expect(component.selectedStorageLocation()).toBeNull();
    expect(component.selectedStockStatus()).toBeNull();
    expect(component.selectedIsReviewed()).toBeNull();
  });

  it('should handle onFilterApplied correctly', () => {
    component.onFilterApplied({
      selectedBatch: 'b-1',
      selectedCategory: 'cat-1',
      selectedStorageLocation: 'loc-1',
      selectedStockStatus: 'out_of_stock',
      selectedIsReviewed: true
    });

    expect(component.selectedBatch()).toBe('b-1');
    expect(component.selectedCategory()).toBe('cat-1');
    expect(component.selectedStorageLocation()).toBe('loc-1');
    expect(component.selectedStockStatus()).toBe('out_of_stock');
    expect(component.selectedIsReviewed()).toBe(true);
    expect(component.activeFilterCount()).toBe(5);
  });

  it('should format labels correctly from catalogs', () => {
    component.batches.set([{ value: 'b-1', label: 'Ataúd 1' }]);
    component.categories.set([{ value: 'cat-1', label: 'Hogar' }]);
    component.storageLocations.set([{ value: 'loc-1', label: 'Estante A' }]);
    component.statuses.set([{ value: 'AVAILABLE', label: 'Disponible' }]);

    expect(component.getBatchLabel('b-1')).toBe('Ataúd 1');
    expect(component.getCategoryLabel('cat-1')).toBe('Hogar');
    expect(component.getStorageLocationLabel('loc-1')).toBe('Estante A');
    expect(component.getStatusLabel('AVAILABLE')).toBe('Disponible');
  });

  it('should default sort to created_at descending', () => {
    fixture.detectChanges();
    component.loadData({ first: 0, rows: 15 });

    expect(component.sortField()).toBe('created_at');
    expect(component.sortOrder()).toBe(-1);
    expect(productService.loadProductPage).toHaveBeenCalledWith(
      expect.objectContaining({ sort_by: 'created_at', sort_order: 'desc' })
    );
  });

  it('should handle paginator changes in cards view', () => {
    const loadSpy = jest.spyOn(component, 'loadData');
    component.onPaginatorChange({ first: 12, rows: 12 });

    expect(component.first()).toBe(12);
    expect(component.rows()).toBe(12);
    expect(loadSpy).toHaveBeenCalledWith({ first: 12, rows: 12 });
  });

  it('should calculate estimated margin and discount margin correctly', () => {
    const testProd = {
      ...sampleProducts[0],
      published_price: 150,
      cost_price: 66.22,
      minimum_price: 120,
      estimated_margin: null,
      discount_margin: null
    };

    expect(component.getEstimatedMargin(testProd)).toBeCloseTo(83.78, 2);
    expect(component.getDiscountMargin(testProd)).toBe(30);

    const explicitProd = {
      ...testProd,
      estimated_margin: 85,
      discount_margin: 25
    };
    expect(component.getEstimatedMargin(explicitProd)).toBe(85);
    expect(component.getDiscountMargin(explicitProd)).toBe(25);
  });

  it('should return correct severity for statuses', () => {
    expect(component.getStatusSeverity('AVAILABLE')).toBe('success');
    expect(component.getStatusSeverity('SOLD_OUT')).toBe('secondary');
    expect(component.getStatusSeverity('SCRAPPED')).toBe('danger');
    expect(component.getStatusSeverity('RESERVED')).toBe('warn');
    expect(component.getStatusSeverity('UNKNOWN')).toBe('secondary');
  });

  it('should detect distinct batch name correctly and avoid duplicates', () => {
    const duplicateProd = {
      ...sampleProducts[0],
      batch_code: 'ATAUD-1',
      batch_name: 'Ataud 1'
    };
    expect(component.hasDistinctBatchName(duplicateProd)).toBe(false);

    const identicalProd = {
      ...sampleProducts[0],
      batch_code: 'DIGITAL',
      batch_name: 'Digital'
    };
    expect(component.hasDistinctBatchName(identicalProd)).toBe(false);

    const distinctProd = {
      ...sampleProducts[0],
      batch_code: 'ATAUD-1',
      batch_name: 'Liquidación Amazon Electrónicos'
    };
    expect(component.hasDistinctBatchName(distinctProd)).toBe(true);
  });
});
