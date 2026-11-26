import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { ProductService } from '@features/commerce/products/services/product.service';

import { BatchService } from '../../services/batch.service';
import { BatchDrawerStore } from '../batch-drawer/batch-drawer.store';
import { BatchCostsTabComponent } from './batch-costs-tab.component';

describe('BatchCostsTabComponent', () => {
  let component: BatchCostsTabComponent;
  let fixture: ComponentFixture<BatchCostsTabComponent>;
  let store: BatchDrawerStore;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BatchCostsTabComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        BatchDrawerStore,
        { provide: BatchService, useValue: { getBatchById: jest.fn().mockReturnValue(of(null)) } },
        { provide: ProductService, useValue: { getProducts: jest.fn().mockReturnValue(of([])) } },
        { provide: LoggerService, useValue: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BatchCostsTabComponent);
    component = fixture.componentInstance;
    store = TestBed.inject(BatchDrawerStore);
    fixture.detectChanges();
  });

  it('should create and display calculated total cost', () => {
    expect(component).toBeTruthy();
    store.purchasePrice.set(800);
    store.freightCost.set(200);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('1,000.00 BOB');
  });
});
