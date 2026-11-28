import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { StorageLocation } from '../../models/commerce-catalog.model';
import { CommerceCatalogService } from '../../services/commerce-catalog.service';
import { StorageLocationDialogComponent } from './storage-location-dialog.component';

describe('StorageLocationDialogComponent', () => {
  let component: StorageLocationDialogComponent;
  let fixture: ComponentFixture<StorageLocationDialogComponent>;
  let catalogServiceMock: {
    createStorageLocation: jest.Mock;
    updateStorageLocation: jest.Mock;
  };

  const sampleLocation: StorageLocation = {
    id: 'sl-1',
    code: 'EST-A',
    name: 'Estante A',
    label: 'Estante A - Tecnología',
    location_type: 'SHELF',
    description: 'Zona norte',
    is_active: true
  };

  beforeEach(async () => {
    catalogServiceMock = {
      createStorageLocation: jest.fn(() => of(sampleLocation)),
      updateStorageLocation: jest.fn(() => of(sampleLocation))
    };

    await TestBed.configureTestingModule({
      imports: [StorageLocationDialogComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        { provide: CommerceCatalogService, useValue: catalogServiceMock },
        { provide: LoggerService, useValue: { info: jest.fn(), debug: jest.fn(), warn: jest.fn(), error: jest.fn() } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(StorageLocationDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should default locationType to OTHER and isActive to true on create open', () => {
    component.visible.set(true);
    fixture.detectChanges();

    expect(component.locationType()).toBe('OTHER');
    expect(component.isActive()).toBe(true);
    expect(component.isFormValid()).toBe(false);
  });

  it('should submit createStorageLocation with cleaned payload fields', () => {
    const savedSpy = jest.spyOn(component.saved, 'emit');
    component.visible.set(true);
    fixture.detectChanges();

    component.code.set('est-a');
    component.name.set('Estante A');
    component.label.set('Estante A - Tecnología');
    component.locationType.set('SHELF');
    component.isActive.set(true);
    component.saveLocation();

    expect(catalogServiceMock.createStorageLocation).toHaveBeenCalledWith({
      code: 'EST-A',
      name: 'Estante A',
      label: 'Estante A - Tecnología',
      location_type: 'SHELF',
      description: null,
      is_active: true
    });
    expect(savedSpy).toHaveBeenCalledWith(sampleLocation);
    expect(component.visible()).toBe(false);
  });

  it('should populate form on edit mode and submit updateStorageLocation', () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('location', sampleLocation);
    component.visible.set(true);
    fixture.detectChanges();

    expect(component.code()).toBe('EST-A');
    expect(component.locationType()).toBe('SHELF');

    component.name.set('Estante A Renovado');
    component.saveLocation();

    expect(catalogServiceMock.updateStorageLocation).toHaveBeenCalledWith('sl-1', {
      code: 'EST-A',
      name: 'Estante A Renovado',
      label: 'Estante A - Tecnología',
      location_type: 'SHELF',
      description: 'Zona norte',
      is_active: true
    });
  });
});
