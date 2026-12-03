import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { AvailableProductForSale } from '../../models/sale.model';
import { SaleService } from '../../services/sale.service';
import { SaleItemsTabComponent } from './sale-items-tab.component';

describe('SaleItemsTabComponent', () => {
  let component: SaleItemsTabComponent;
  let fixture: ComponentFixture<SaleItemsTabComponent>;
  let saleService: jest.Mocked<SaleService>;
  let messageService: MessageService;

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

  beforeEach(async () => {
    const saleServiceMock = {
      getAvailableProducts: jest.fn().mockReturnValue(of(sampleProducts))
    };

    await TestBed.configureTestingModule({
      imports: [SaleItemsTabComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        { provide: SaleService, useValue: saleServiceMock },
        {
          provide: LoggerService,
          useValue: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SaleItemsTabComponent);
    component = fixture.componentInstance;
    saleService = TestBed.inject(SaleService) as jest.Mocked<SaleService>;
    messageService = TestBed.inject(MessageService);
  });

  it('should treat delivery paid by customer case-insensitively', () => {
    fixture.componentRef.setInput('deliveryCostPaidBy', ' customer ');
    expect(component.isCustomerPaidDelivery()).toBe(true);

    fixture.componentRef.setInput('deliveryCostPaidBy', 'STORE');
    expect(component.isCustomerPaidDelivery()).toBe(false);
  });

  it('should add product to sale items and emit itemsChanged', () => {
    const itemsChangedSpy = jest.spyOn(component.itemsChanged, 'emit');
    fixture.componentRef.setInput('availableProductsInput', sampleProducts);
    fixture.detectChanges();

    component.onProductSelectedForAdd('prod-1');
    expect(component.itemPriceToAdd()).toBe(250);

    component.itemQuantityToAdd.set(2);
    component.addItemToSale();

    expect(component.selectedProductDetails()).toBeNull();
    expect(component.saleItems().length).toBe(1);
    expect(component.saleItems()[0].quantity).toBe(2);
    expect(component.saleItems()[0].total_price).toBe(500);
    expect(itemsChangedSpy).toHaveBeenCalled();
  });

  it('should warn if adding quantity exceeds available stock', () => {
    const messageSpy = jest.spyOn(messageService, 'add');
    fixture.componentRef.setInput('availableProductsInput', sampleProducts);
    fixture.detectChanges();

    component.onProductSelectedForAdd('prod-1');
    component.itemQuantityToAdd.set(10);
    component.addItemToSale();

    expect(messageSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'warn',
        summary: 'Stock Insuficiente'
      })
    );
    expect(component.saleItems().length).toBe(0);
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

  it('should reset product adder state on onProductCleared', () => {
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
