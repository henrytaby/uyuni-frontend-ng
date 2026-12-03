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

  it('should hide validation errors before the fields are touched', () => {
    store.name.set('');
    store.investmentRoundId.set(null);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('El nombre descriptivo de la caja es obligatorio.');
    expect(compiled.textContent).not.toContain('La ronda de inversión es obligatoria.');
  });

  it('should reflect validation errors when required fields are submitted', () => {
    store.name.set('');
    store.investmentRoundId.set(null);
    store.formSubmitted.set(true);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('El nombre descriptivo de la caja es obligatorio.');
    expect(compiled.textContent).toContain('La ronda de inversión es obligatoria.');
  });

  it('should not block editing a legacy batch without round', () => {
    store.mode.set('edit');
    store.name.set('Caja Legacy');
    store.investmentRoundId.set(null);
    fixture.detectChanges();

    expect(store.investmentRoundValidation().isValid).toBe(true);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('La ronda de inversión es obligatoria.');
  });

  it('should require a round when creating a batch', () => {
    store.mode.set('create');
    store.investmentRoundId.set(null);

    expect(store.requiresInvestmentRound()).toBe(true);
    expect(store.investmentRoundValidation().isValid).toBe(false);
  });

  it('should clear validation errors when required fields are filled', () => {
    store.name.set('Caja Completa');
    store.investmentRoundId.set('round-1');
    store.formSubmitted.set(true);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('El nombre descriptivo de la caja es obligatorio.');
    expect(compiled.textContent).not.toContain('La ronda de inversión es obligatoria.');
  });
});
