import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { Sale } from '../../models/sale.model';
import { SaleService } from '../../services/sale.service';
import { SaleFilterService } from '../../services/sale-filter.service';
import { SaleListComponent } from './sale-list.component';

describe('SaleListComponent', () => {
  let component: SaleListComponent;
  let fixture: ComponentFixture<SaleListComponent>;
  let saleService: jest.Mocked<SaleService>;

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

  const sampleSales: Sale[] = [
    {
      id: '01a1b8dc-ddb0-71f4-bbec-6966db664401',
      sale_number: 1,
      customer_name: 'Juan Perez',
      customer_phone: '71234567',
      channel_id: 'channel-1',
      channel: 'Marketplace',
      channel_name: 'Marketplace',
      sale_date: '2026-11-20T10:00:00',
      delivery_cost: 20,
      delivery_cost_paid_by: 'CLIENT',
      total_collected: 270,
      total_cost: 150,
      net_profit: 120,
      payment_method: 'QR',
      payment_status: 'COLLECTED',
      delivery_modality: 'DELIVERY_TO_DOOR',
      delivery_address: 'Av. Siempre Viva 123',
      delivery_status: 'DELIVERED',
      currency: 'BOB',
      observations: null,
      items: []
    }
  ];

  beforeEach(async () => {
    const saleServiceMock = {
      getSaleCatalogs: jest.fn().mockReturnValue(
        of({
          salesChannels: [{ value: 'MARKETPLACE', label: 'Facebook Marketplace' }],
          paymentStatuses: [{ value: 'COLLECTED', label: 'Cobrado' }],
          paymentMethods: [{ value: 'QR', label: 'Pago QR' }],
          deliveryModalities: [{ value: 'FREE_MEETING_POINT', label: 'Punto de Encuentro' }],
          deliveryPaidBy: [{ value: 'FREE', label: 'Gratis' }],
          deliveryStatuses: [{ value: 'DELIVERED', label: 'Entregado' }],
          batches: [{ value: 'b-1', label: 'Bazar Reventa (BAZ-01)' }]
        })
      ),
      loadSalePage: jest.fn().mockReturnValue(
        of({
          data: sampleSales,
          total: 1
        })
      ),
      getSaleById: jest.fn().mockReturnValue(of(sampleSales[0])),
      getAvailableProducts: jest.fn().mockReturnValue(of([])),
      createSale: jest.fn().mockReturnValue(of(sampleSales[0])),
      updateSale: jest.fn().mockReturnValue(of(sampleSales[0])),
      deleteSale: jest.fn().mockReturnValue(of({ message: 'Deleted' }))
    };

    await TestBed.configureTestingModule({
      imports: [SaleListComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        { provide: SaleService, useValue: saleServiceMock },
        { provide: LoggerService, useValue: mockLogger },
        SaleFilterService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SaleListComponent);
    component = fixture.componentInstance;
    saleService = TestBed.inject(SaleService) as jest.Mocked<SaleService>;
    fixture.detectChanges();
  });

  it('should create and load initial catalogs and sales', () => {
    expect(component).toBeTruthy();
    expect(saleService.getSaleCatalogs).toHaveBeenCalled();
    expect(component.salesList().length).toBe(1);
    expect(component.totalRecords()).toBe(1);
  });

  it('should switch view mode between table and cards', () => {
    expect(component.viewMode()).toBe('table');
    expect(component.rows()).toBe(15);

    component.setViewMode('cards');

    expect(component.viewMode()).toBe('cards');
    expect(component.rows()).toBe(12);

    component.setViewMode('table');
    expect(component.viewMode()).toBe('table');
    expect(component.rows()).toBe(15);
  });

  it('should open and handle filter drawer interactions', () => {
    component.openFilterDrawer();
    expect(component.filterDrawerVisible()).toBe(true);

    component.onFilterApplied({
      selectedChannel: 'MARKETPLACE',
      selectedPaymentStatus: 'COLLECTED',
      selectedDeliveryStatus: null,
      selectedBatchId: 'b-1',
      selectedCostingMethod: 'SPECIFIC_ITEM'
    });

    expect(component.selectedChannel()).toBe('MARKETPLACE');
    expect(component.selectedPaymentStatus()).toBe('COLLECTED');
    expect(component.selectedBatchId()).toBe('b-1');
    expect(component.selectedCostingMethod()).toBe('SPECIFIC_ITEM');
    expect(component.activeFilterCount()).toBe(4);

    component.clearChannelFilter();
    expect(component.selectedChannel()).toBeNull();
    expect(component.activeFilterCount()).toBe(3);

    component.clearBatchFilter();
    expect(component.selectedBatchId()).toBeNull();
    expect(component.activeFilterCount()).toBe(2);

    component.clearAllFilters();
    expect(component.activeFilterCount()).toBe(0);
    expect(component.searchValue()).toBe('');

    component.toggleRowExpansion(sampleSales[0].id);
    expect(component.isRowExpanded(sampleSales[0].id)).toBe(true);
    component.toggleRowExpansion(sampleSales[0].id);
    expect(component.isRowExpanded(sampleSales[0].id)).toBe(false);
  });

  it('should open drawer in create mode and edit mode', () => {
    component.openCreate();
    expect(component.drawerMode()).toBe('create');
    expect(component.selectedSale()).toBeNull();
    expect(component.drawerVisible()).toBe(true);

    component.openEdit(sampleSales[0]);
    expect(component.drawerMode()).toBe('edit');
    expect(component.selectedSale()).toBe(sampleSales[0]);
    expect(component.drawerVisible()).toBe(true);
  });

  it('should map status labels and severities accurately', () => {
    expect(component.getPaymentStatusSeverity('COLLECTED')).toBe('success');
    expect(component.getPaymentStatusSeverity('PENDING')).toBe('warn');
    expect(component.getDeliveryStatusSeverity('DELIVERED')).toBe('success');
    expect(component.getDeliveryStatusSeverity('PENDING')).toBe('warn');
  });

  it('should default sort by sale_number desc when PrimeNG emits lazy load without sortField', () => {
    saleService.loadSalePage.mockClear();

    component.onLazyLoad({ first: 0, rows: 15, sortField: undefined, sortOrder: 1 });

    expect(saleService.loadSalePage).toHaveBeenCalledWith(
      expect.objectContaining({
        sort_by: 'sale_number',
        sort_order: 'desc'
      })
    );
  });
});
