import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductMasterService } from '../../services/product-master.service';
import { ProductMasterFormStore } from '../../services/product-master-form.store';
import { ProductMasterTabPricingComponent } from './product-master-tab-pricing.component';

describe('ProductMasterTabPricingComponent', () => {
  let component: ProductMasterTabPricingComponent;
  let fixture: ComponentFixture<ProductMasterTabPricingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductMasterTabPricingComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ProductMasterFormStore,
        { provide: ProductMasterService, useValue: {} }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterTabPricingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and inject ProductMasterFormStore', () => {
    expect(component).toBeTruthy();
    expect(component.store).toBeTruthy();
  });
});
