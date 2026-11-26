import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';

import { ProductMasterService } from '../../services/product-master.service';
import { ProductMasterFormStore } from '../../services/product-master-form.store';
import { ProductMasterMarketingTabComponent } from './product-master-marketing-tab.component';

describe('ProductMasterMarketingTabComponent', () => {
  let component: ProductMasterMarketingTabComponent;
  let fixture: ComponentFixture<ProductMasterMarketingTabComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductMasterMarketingTabComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ConfirmationService,
        MessageService,
        ProductMasterFormStore,
        { provide: ProductMasterService, useValue: {} }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterMarketingTabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and inject ProductMasterFormStore', () => {
    expect(component).toBeTruthy();
    expect(component.store).toBeTruthy();
  });
});
