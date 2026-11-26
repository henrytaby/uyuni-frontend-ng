import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { Product } from '@features/commerce/products/models/product.model';
import { ProductService } from '@features/commerce/products/services/product.service';

import { Batch } from '../../models/batch.model';
import { BatchService } from '../../services/batch.service';
import { BatchDrawerStore } from '../batch-drawer/batch-drawer.store';
import { BatchProductsTabComponent } from './batch-products-tab.component';

describe('BatchProductsTabComponent', () => {
  let component: BatchProductsTabComponent;
  let fixture: ComponentFixture<BatchProductsTabComponent>;
  let store: BatchDrawerStore;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BatchProductsTabComponent],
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

    fixture = TestBed.createComponent(BatchProductsTabComponent);
    component = fixture.componentInstance;
    store = TestBed.inject(BatchDrawerStore);
    store.freshBatch.set({ id: 'b-1', code: 'CAJA-01', name: 'Caja 1' } as Batch);
    fixture.detectChanges();
  });

  it('should show empty state when no products are linked', () => {
    expect(component).toBeTruthy();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('No hay productos físicos registrados aún');
  });

  it('should render products table when batchProducts has items', () => {
    store.batchProducts.set([
      {
        id: 'p1',
        name: 'Audífonos Bluetooth',
        available_quantity: 3,
        initial_quantity: 4,
        merma_quantity: 1,
        cost_price: 50,
        published_price: 120,
        status: 'active'
      } as unknown as Product
    ]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Audífonos Bluetooth');
    expect(compiled.textContent).toContain('1 productos');
  });
});
