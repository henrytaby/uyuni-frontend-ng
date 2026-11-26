import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { AvailableProductForSale, Sale } from '../../models/sale.model';
import { SaleService } from '../../services/sale.service';
import { SaleDrawerComponent } from './sale-drawer.component';

describe('SaleDrawerComponent', () => {
  let component: SaleDrawerComponent;
  let fixture: ComponentFixture<SaleDrawerComponent>;
  let saleService: jest.Mocked<SaleService>;
  let messageService: MessageService;
  let confirmationService: ConfirmationService;

  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  const sampleSale: Sale = {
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
    observations: 'Sin novedades',
    items: [
      {
        id: 'item-1',
        sale_id: '01a1b8dc-ddb0-71f4-bbec-6966db664401',
        product_id: 'prod-1',
        product_name: 'Proyector Android',
        quantity: 1,
        unit_price: 250,
        unit_cost: 150,
        total_price: 250,
        net_margin: 100
      }
    ]
  };

  const sampleProducts: AvailableProductForSale[] = [
    {
      id: 'prod-1',
      master_product_id: 'master-1',
      item_number: 101,
      code: 'SKU-001',
      name: 'Proyector Android',
      display_name: '#101 · Proyector Android',
      variant_name: 'Blanco',
      batch_code: 'LOTE-001',
      available_quantity: 4,
      published_price: 250,
      minimum_price: 200,
      official_price: 280,
      discount_margin: 50,
      currency: 'BOB'
    }
  ];

  beforeEach(async () => {
    const saleServiceMock = {
      getSaleById: jest.fn().mockReturnValue(of(sampleSale)),
      getAvailableProducts: jest.fn().mockReturnValue(of(sampleProducts)),
      createSale: jest.fn().mockReturnValue(of(sampleSale)),
      updateSale: jest.fn().mockReturnValue(of(sampleSale)),
      deleteSale: jest.fn().mockReturnValue(of({ message: 'Deleted' }))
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
    messageService = TestBed.inject(MessageService);
    confirmationService = TestBed.inject(ConfirmationService);
  });

  it('should initialize with default values', () => {
    expect(component).toBeTruthy();
    expect(component.isMaximized()).toBe(false);
    expect(component.isDirty()).toBe(false);
    expect(component.activeTab()).toBe('0');
    expect(component.customerName()).toBe('Cliente Casual');
  });

  it('should toggle maximize state', () => {
    expect(component.isMaximized()).toBe(false);
    component.toggleMaximize();
    expect(component.isMaximized()).toBe(true);
    component.toggleMaximize();
    expect(component.isMaximized()).toBe(false);
  });

  it('should mark form dirty and prompt discard on requestClose', () => {
    component.visible.set(true);
    component.customerName.set('Carlos Sanchez');
    component.markAsDirty();

    expect(component.isDirty()).toBe(true);

    const confirmSpy = jest.spyOn(confirmationService, 'confirm');
    component.requestClose();

    expect(confirmSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        header: 'Cambios sin Guardar'
      })
    );
  });

  it('should close immediately on requestClose if not dirty', () => {
    component.visible.set(true);
    expect(component.isDirty()).toBe(false);

    component.requestClose();
    expect(component.visible()).toBe(false);
  });

  it('should add product to sale items and calculate total correctly', () => {
    fixture.componentRef.setInput('availableProducts', sampleProducts);
    component.onProductSelectedForAdd('prod-1');

    expect(component.itemPriceToAdd()).toBe(250);
    expect(component.selectedProductDetails()).toEqual(sampleProducts[0]);

    component.itemQuantityToAdd.set(2);
    component.addItemToSale();

    expect(component.selectedProductDetails()).toBeNull();
    expect(component.saleItems().length).toBe(1);
    expect(component.saleItems()[0].quantity).toBe(2);
    expect(component.saleItems()[0].total_price).toBe(500);
    expect(component.totalItemsPrice()).toBe(500);
    expect(component.isDirty()).toBe(true);
  });

  it('should warn if adding quantity exceeds available stock', () => {
    const messageSpy = jest.spyOn(messageService, 'add');
    fixture.componentRef.setInput('availableProducts', sampleProducts);
    component.onProductSelectedForAdd('prod-1');

    component.itemQuantityToAdd.set(10); // Exceeds available 4
    component.addItemToSale();

    expect(messageSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'warn',
        summary: 'Stock Insuficiente'
      })
    );
    expect(component.saleItems().length).toBe(0);
  });

  it('should save and close when saveSale(true) is called', () => {
    component.visible.set(true);
    fixture.componentRef.setInput('availableProducts', sampleProducts);
    component.onProductSelectedForAdd('prod-1');
    component.addItemToSale();

    component.saveSale(true);

    expect(saleService.createSale).toHaveBeenCalled();
    expect(component.visible()).toBe(false);
  });

  it('should save and stay when saveSale(false) is called', () => {
    component.visible.set(true);
    fixture.componentRef.setInput('availableProducts', sampleProducts);
    component.onProductSelectedForAdd('prod-1');
    component.addItemToSale();

    component.saveSale(false);

    expect(saleService.createSale).toHaveBeenCalled();
    expect(component.visible()).toBe(true);
    expect(component.isDirty()).toBe(false);
  });

  it('should calculate cash change correctly and include amount_tendered and change_given in payload when paymentMethod is CASH', () => {
    component.visible.set(true);
    fixture.componentRef.setInput('availableProducts', sampleProducts);
    component.onProductSelectedForAdd('prod-1');
    component.addItemToSale(); // effectiveTotalCollected = 250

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

  it('should prompt confirmation on delete and emit saleDeleted', () => {
    component.freshSale.set(sampleSale);
    jest.spyOn(confirmationService, 'confirm').mockImplementation(config => {
      if (config.accept) {
        (config.accept as () => void)();
      }
      return confirmationService;
    });

    const deletedSpy = jest.spyOn(component.saleDeleted, 'emit');
    component.confirmDelete();

    expect(saleService.deleteSale).toHaveBeenCalledWith(sampleSale.id);
    expect(deletedSpy).toHaveBeenCalledWith(sampleSale.id);
  });

  it('should filter products reactively when onProductFilter is called', done => {
    component.initialProducts.set(sampleProducts);
    component.onProductFilter({ filter: 'Proyector' });

    setTimeout(() => {
      expect(saleService.getAvailableProducts).toHaveBeenCalledWith('Proyector', 30);
      done();
    }, 350);
  });

  it('should restore initial products when onProductFilter has empty string', done => {
    component.initialProducts.set(sampleProducts);
    component.displayProducts.set([]);

    component.onProductFilter({ filter: '' });

    setTimeout(() => {
      expect(component.displayProducts()).toEqual(sampleProducts);
      done();
    }, 350);
  });

  it('should reset product adder state on onProductCleared and clearSearchFilter', () => {
    component.initialProducts.set(sampleProducts);
    component.selectedProductIdToAdd.set('prod-1');
    component.selectedProductDetails.set(sampleProducts[0]);
    component.itemPriceToAdd.set(250);
    component.itemQuantityToAdd.set(3);

    component.onProductCleared();

    expect(component.selectedProductIdToAdd()).toBeNull();
    expect(component.selectedProductDetails()).toBeNull();
    expect(component.itemPriceToAdd()).toBe(0);
    expect(component.itemQuantityToAdd()).toBe(1);
    expect(component.displayProducts()).toEqual(sampleProducts);
  });
});
