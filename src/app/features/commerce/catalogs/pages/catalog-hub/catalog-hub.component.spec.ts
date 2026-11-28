import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { StorageLocation } from '../../models/commerce-catalog.model';
import { CommerceCatalogService } from '../../services/commerce-catalog.service';
import { CatalogHubComponent } from './catalog-hub.component';

describe('CatalogHubComponent', () => {
  let component: CatalogHubComponent;
  let fixture: ComponentFixture<CatalogHubComponent>;
  let catalogServiceMock: {
    loadCategoriesPage: jest.Mock;
    loadChannelsPage: jest.Mock;
    loadStorageLocationsPage: jest.Mock;
    getStorageLocationTypes: jest.Mock;
    deleteCategory: jest.Mock;
    deleteChannel: jest.Mock;
    deleteStorageLocation: jest.Mock;
  };

  const sampleLocation: StorageLocation = {
    id: 'sl-1',
    code: 'EST-A',
    name: 'Estante A',
    label: 'Estante A - Hogar',
    location_type: 'SHELF',
    description: 'Pasillo 2',
    is_active: true
  };

  beforeAll(() => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class ResizeObserver {
        observe = jest.fn();
        unobserve = jest.fn();
        disconnect = jest.fn();
      };
    }
  });

  beforeEach(async () => {
    catalogServiceMock = {
      loadCategoriesPage: jest.fn(() => of({ data: [], total: 0 })),
      loadChannelsPage: jest.fn(() => of({ data: [], total: 0 })),
      loadStorageLocationsPage: jest.fn(() => of({ data: [sampleLocation], total: 1 })),
      getStorageLocationTypes: jest.fn(() =>
        of([
          { value: 'SHELF', label: 'Estante' },
          { value: 'OTHER', label: 'Otro' }
        ])
      ),
      deleteCategory: jest.fn(),
      deleteChannel: jest.fn(),
      deleteStorageLocation: jest.fn(() => of({ message: 'Deleted' }))
    };

    await TestBed.configureTestingModule({
      imports: [CatalogHubComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ConfirmationService,
        MessageService,
        { provide: CommerceCatalogService, useValue: catalogServiceMock },
        {
          provide: LoggerService,
          useValue: { info: jest.fn(), debug: jest.fn(), warn: jest.fn(), error: jest.fn() }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CatalogHubComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load storage locations and render Ubicaciones Físicas tab', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Ubicaciones Físicas');
    expect(text).toContain('ubicaciones físicas');
    expect(component.storageLocations()).toEqual([sampleLocation]);
    expect(component.getLocationTypeLabel('SHELF')).toBe('Estante');
  });

  it('should filter storage locations when locationType filter changes', () => {
    catalogServiceMock.loadStorageLocationsPage.mockClear();

    component.onLocationTypeFilterChange('SHELF');

    expect(catalogServiceMock.loadStorageLocationsPage).toHaveBeenCalledWith({
      offset: 0,
      limit: 100,
      sort_by: 'code',
      sort_order: 'asc',
      search: '',
      location_type: 'SHELF'
    });
  });
});
