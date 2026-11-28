import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';

import { ProductMasterService } from '../../services/product-master.service';
import { ProductMasterFormStore } from '../../services/product-master-form.store';
import { ProductMasterCommercialTabComponent } from './product-master-commercial-tab.component';

describe('ProductMasterCommercialTabComponent', () => {
  let component: ProductMasterCommercialTabComponent;
  let fixture: ComponentFixture<ProductMasterCommercialTabComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductMasterCommercialTabComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ConfirmationService,
        MessageService,
        ProductMasterFormStore,
        { provide: ProductMasterService, useValue: {} }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterCommercialTabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and inject ProductMasterFormStore', () => {
    expect(component).toBeTruthy();
    expect(component.store).toBeTruthy();
    expect(component.categories()).toEqual([]);
    expect(component.storageLocations()).toEqual([]);
  });
});
