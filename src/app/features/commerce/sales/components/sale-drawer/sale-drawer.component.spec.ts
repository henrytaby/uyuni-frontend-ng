import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { AvailableProductForSale, LocalSaleItemRow, Sale } from '../../models/sale.model';
import { SaleService } from '../../services/sale.service';
import { SaleDrawerComponent } from './sale-drawer.component';

describe('SaleDrawerComponent', () => {
  let component: SaleDrawerComponent;
  let fixture: ComponentFixture<SaleDrawerComponent>;
  let saleService: jest.Mocked<SaleService>;

  beforeAll(() => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class ResizeObserver {
        observe = jest.fn();
        unobserve = jest.fn();
        disconnect = jest.fn();
      };
    }
  });

  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  const sampleSale: Sale = {
    id: 'sale-1',
    sale_number: 1001,
    sale_date: '2026-05-01T12:00:00Z',
    customer_name: 'Carlos Sanchez',
    customer_phone: '79712345',
    channel: 'Marketplace',
    payment_method: 'QR',
    payment_status: 'COLLECTED',
    delivery_modality: 'FREE_MEETING_POINT',
    delivery_cost: 0,
    delivery_cost_paid_by: 'FREE',
    delivery_status: 'DELIVERED',
    total_collected: 250,
    total_cost: 150,
    net_profit: 100,
    currency: 'BOB',
    items: []
  };

  const sampleProducts: AvailableProductForSale[] = [
    {
      id: 'prod-1',
      master_product_id: 'mp-1',
      item_number: 101,
      code: 'P-101',
      name: 'Proyector LED',
      variant_name: 'Blanco',
      batch_code: 'BATCH-1',
      available_quantity: 4,
      published_price: 250,
      minimum_price: 200,
      official_price: 300,
      discount_margin: 50,
      currency: 'BOB'
    }
  ];

  const sampleRow: LocalSaleItemRow = {
    product_id: 'prod-1',
    item_number: 101,
    code: 'P-101',
    product_name: 'Proyector LED',
    quantity: 2,
    unit_price: 250,
    minimum_price: 200,
    total_price: 500
  };

  beforeEach(async () => {
    const saleServiceMock = {
      getSaleById: jest.fn().mockReturnValue(of(sampleSale)),
      createSale: jest.fn().mockReturnValue(of(sampleSale)),
      updateSale: jest.fn().mockReturnValue(of(sampleSale)),
      deleteSale: jest.fn().mockReturnValue(of({ message: 'Deleted' })),
      getAvailableProducts: jest.fn().mockReturnValue(of(sampleProducts))
    };

    await TestBed.configureTestingModule({
      imports: [SaleDrawerComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        { provide: SaleService, useValue: saleServiceMock },
        { provide: LoggerService, useValue: mockLogger }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SaleDrawerComponent);
    component = fixture.componentInstance;
    saleService = TestBed.inject(SaleService) as jest.Mocked<SaleService>;
  });

  it('should initialize with default values', () => {
    expect(component).toBeTruthy();
    expect(component.isDirty()).toBe(false);
    expect(component.activeTab()).toBe('0');
    expect(component.customerName()).toBe('Cliente Casual');
  });

  it('should mark form dirty and reset on discardChanges', () => {
    component.customerName.set('Carlos Sanchez');
    component.markAsDirty();

    expect(component.isDirty()).toBe(true);

    component.onDiscardChanges();
    expect(component.isDirty()).toBe(false);
  });

  it('should compute totalItemsPrice and effectiveTotalCollected from saleItems', () => {
    component.saleItems.set([sampleRow]);

    expect(component.totalItemsPrice()).toBe(500);
    expect(component.effectiveTotalCollected()).toBe(500);
  });

  it('should require authorization when an item price is below minimum', () => {
    component.saleItems.set([
      { ...sampleRow, unit_price: 150, minimum_price: 200, total_price: 300 }
    ]);

    expect(component.hasBelowMinimumItem()).toBe(true);
    expect(component.itemsValidation().isValid).toBe(false);

    component.allowBelowMinimum.set(true);
    expect(component.itemsValidation().isValid).toBe(true);
  });

  it('should save and close when saveSale(true) is called', () => {
    component.visible.set(true);
    fixture.detectChanges();
    component.channelId.set('channel-1');
    component.saleItems.set([sampleRow]);

    component.saveSale(true);

    expect(saleService.createSale).toHaveBeenCalled();
    expect(component.visible()).toBe(false);
  });

  it('should save, stay open, switch to edit mode, and update on subsequent save when saveSale(false) is called', () => {
    const createdWithItems: Sale = {
      ...sampleSale,
      channel_id: 'channel-1',
      items: [
        {
          id: 'item-1',
          sale_id: 'sale-1',
          product_id: 'prod-1',
          item_number: 101,
          code: 'P-101',
          product_name: 'Proyector LED',
          quantity: 2,
          unit_price: 250,
          unit_cost: 150,
          total_price: 500,
          net_margin: 200
        }
      ]
    };
    saleService.createSale.mockReturnValueOnce(of(createdWithItems));
    saleService.updateSale.mockReturnValueOnce(of({ ...createdWithItems, customer_name: 'Cliente Editado' }));

    component.visible.set(true);
    fixture.detectChanges();
    component.channelId.set('channel-1');
    component.saleItems.set([sampleRow]);

    component.saveSale(false);

    expect(saleService.createSale).toHaveBeenCalledTimes(1);
    expect(saleService.getSaleById).toHaveBeenCalledTimes(0);
    expect(component.visible()).toBe(true);
    expect(component.mode()).toBe('edit');
    expect(component.sale()).toEqual(createdWithItems);
    expect(component.freshSale()).toEqual(createdWithItems);
    expect(component.customerName()).toBe('Carlos Sanchez');
    expect(component.originalSaleItemQuantities()).toEqual({ 'prod-1': 2 });
    expect(component.originalSaleProducts().length).toBe(1);
    expect(component.saleItems().length).toBe(1);
    expect(component.isDirty()).toBe(false);

    // Segundo guardado consecutivo debe actualizar y NO volver a crear
    component.customerName.set('Cliente Editado');
    component.saveSale(false);

    expect(saleService.createSale).toHaveBeenCalledTimes(1);
    expect(saleService.updateSale).toHaveBeenCalledWith(
      createdWithItems.id,
      expect.objectContaining({ customer_name: 'Cliente Editado' })
    );
  });

  it('should calculate cash change correctly and include amount_tendered and change_given in payload when paymentMethod is CASH', () => {
    component.visible.set(true);
    component.channelId.set('channel-1');
    component.saleItems.set([{ ...sampleRow, quantity: 1, total_price: 250 }]);

    component.paymentMethod.set('CASH');
    component.amountTendered.set(300);

    expect(component.calculatedChange()).toBe(50);

    component.saveSale(true);

    expect(saleService.createSale).toHaveBeenCalledWith(
      expect.objectContaining({
        payment_method: 'CASH',
        amount_tendered: 300,
        change_given: 50
      })
    );
  });

  it('should disable and zero delivery cost when paid by FREE', () => {
    component.deliveryCostPaidBy.set('CUSTOMER');
    component.deliveryCost.set(25);

    component.onDeliveryCostPaidByChange('FREE');

    expect(component.isDeliveryCostDisabled()).toBe(true);
    expect(component.deliveryCost()).toBe(0);
    expect(component.deliveryCostValidation().isValid).toBe(true);
  });

  it('should require delivery cost greater than 0 when paid by CUSTOMER or STORE', () => {
    component.onDeliveryCostPaidByChange('CUSTOMER');
    component.deliveryCost.set(0);

    expect(component.isDeliveryCostDisabled()).toBe(false);
    expect(component.deliveryCostValidation().isValid).toBe(false);

    component.deliveryCost.set(15);
    expect(component.deliveryCostValidation().isValid).toBe(true);

    component.onDeliveryCostPaidByChange('STORE');
    expect(component.isDeliveryCostDisabled()).toBe(false);
    expect(component.deliveryCost()).toBe(15);
    expect(component.deliveryCostValidation().isValid).toBe(true);
  });

  it('should delete sale and emit saleDeleted on executeDelete', () => {
    component.freshSale.set(sampleSale);
    const deletedSpy = jest.spyOn(component.saleDeleted, 'emit');

    component.executeDelete();

    expect(saleService.deleteSale).toHaveBeenCalledWith(sampleSale.id);
    expect(deletedSpy).toHaveBeenCalledWith(sampleSale.id);
  });
});
