import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { ProductService } from '@features/commerce/products/services/product.service';

import { BatchService } from '../../services/batch.service';
import { BatchDrawerStore } from '../batch-drawer/batch-drawer.store';
import { BatchIdentificationTabComponent } from './batch-identification-tab.component';

describe('BatchIdentificationTabComponent', () => {
  let component: BatchIdentificationTabComponent;
  let fixture: ComponentFixture<BatchIdentificationTabComponent>;
  let store: BatchDrawerStore;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BatchIdentificationTabComponent],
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

    fixture = TestBed.createComponent(BatchIdentificationTabComponent);
    component = fixture.componentInstance;
    store = TestBed.inject(BatchDrawerStore);
    fixture.detectChanges();
  });

  it('should create and expose BatchDrawerStore', () => {
    expect(component).toBeTruthy();
    expect(component.store).toBe(store);
  });

  it('should reflect validation error when name is empty', () => {
    store.name.set('');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('El nombre descriptivo de la caja es obligatorio.');
  });
});
