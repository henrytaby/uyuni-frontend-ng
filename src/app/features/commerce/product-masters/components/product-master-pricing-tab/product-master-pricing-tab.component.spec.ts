import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductMasterService } from '../../services/product-master.service';
import { ProductMasterFormStore } from '../../services/product-master-form.store';
import { ProductMasterPricingTabComponent } from './product-master-pricing-tab.component';

describe('ProductMasterPricingTabComponent', () => {
  let component: ProductMasterPricingTabComponent;
  let fixture: ComponentFixture<ProductMasterPricingTabComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductMasterPricingTabComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ProductMasterFormStore,
        { provide: ProductMasterService, useValue: {} }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterPricingTabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and inject ProductMasterFormStore', () => {
    expect(component).toBeTruthy();
    expect(component.store).toBeTruthy();
  });
});
