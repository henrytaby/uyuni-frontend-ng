import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductPricingStockTabComponent } from './product-pricing-stock-tab.component';

describe('ProductPricingStockTabComponent', () => {
  let component: ProductPricingStockTabComponent;
  let fixture: ComponentFixture<ProductPricingStockTabComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductPricingStockTabComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductPricingStockTabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component with default values', () => {
    expect(component).toBeTruthy();
    expect(component.publishedPrice()).toBe(0);
    expect(component.minimumPrice()).toBe(0);
    expect(component.costPrice()).toBeNull();
    expect(component.initialQuantity()).toBe(1);
    expect(component.mermaQuantity()).toBe(0);
    expect(component.isReviewed()).toBe(false);
    expect(component.defectDetail()).toBe('');
  });

  it('should update isReviewed and defectDetail models', () => {
    component.isReviewed.set(true);
    component.defectDetail.set('Raspón en caja');
    expect(component.isReviewed()).toBe(true);
    expect(component.defectDetail()).toBe('Raspón en caja');
  });

  it('should emit initialQuantityChange and mermaQuantityChange when invoked', () => {
    const initSpy = jest.fn();
    const mermaSpy = jest.fn();
    component.initialQuantityChange.subscribe(initSpy);
    component.mermaQuantityChange.subscribe(mermaSpy);

    component.initialQuantityChange.emit(10);
    component.mermaQuantityChange.emit(2);

    expect(initSpy).toHaveBeenCalledWith(10);
    expect(mermaSpy).toHaveBeenCalledWith(2);
  });
});
