import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { of } from 'rxjs';

import { ConfigService } from '@core/config/config.service';
import { CatalogService } from '@core/services/catalog.service';
import { LoggerService } from '@core/services/logger.service';

import {
  CategoryCreatePayload,
  CategoryUpdatePayload,
  ChannelCreatePayload,
  CommerceCategory,
  CommerceChannel,
  StorageLocation,
  StorageLocationCreatePayload
} from '../models/commerce-catalog.model';
import { CommerceCatalogService } from './commerce-catalog.service';

describe('CommerceCatalogService', () => {
  let service: CommerceCatalogService;
  let httpMock: HttpTestingController;

  const mockConfigService = {
    apiUrl: 'http://localhost:8000/api'
  };

  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  const mockCatalogService = {
    getBulkCatalogs: jest.fn()
  };

  beforeEach(() => {
    mockCatalogService.getBulkCatalogs.mockReset();

    TestBed.configureTestingModule({
      providers: [
        CommerceCatalogService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ConfigService, useValue: mockConfigService },
        { provide: CatalogService, useValue: mockCatalogService },
        { provide: LoggerService, useValue: mockLogger }
      ]
    });

    service = TestBed.inject(CommerceCatalogService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // 1. Categories
  describe('Categories', () => {
    const sampleCategory: CommerceCategory = {
      id: 'cat-1',
      code: 'ELEC',
      name: 'Electrónica',
      icon: '🎧',
      description: 'Auriculares y audio',
      typical_products: 'Audífonos'
    };

    it('should fetch categories with params', () => {
      service.getCategories({ offset: 0, limit: 10, search: 'ELEC' }).subscribe(res => {
        expect(res).toEqual([sampleCategory]);
      });

      const req = httpMock.expectOne('http://localhost:8000/api/commerce/categories/?offset=0&limit=10&search=ELEC');
      expect(req.request.method).toBe('GET');
      req.flush([sampleCategory]);
    });

    it('should create a category', () => {
      const payload: CategoryCreatePayload = { code: 'ELEC', name: 'Electrónica' };
      service.createCategory(payload).subscribe(res => {
        expect(res).toEqual(sampleCategory);
      });

      const req = httpMock.expectOne('http://localhost:8000/api/commerce/categories/');
      expect(req.request.method).toBe('POST');
      req.flush(sampleCategory);
    });

    it('should update a category', () => {
      const payload: CategoryUpdatePayload = { name: 'Electrónica Avanzada' };
      service.updateCategory('cat-1', payload).subscribe(res => {
        expect(res.name).toBe('Electrónica Avanzada');
      });

      const req = httpMock.expectOne('http://localhost:8000/api/commerce/categories/cat-1');
      expect(req.request.method).toBe('PUT');
      req.flush({ ...sampleCategory, name: 'Electrónica Avanzada' });
    });

    it('should delete a category', () => {
      service.deleteCategory('cat-1').subscribe(res => {
        expect(res.message).toBe('Deleted');
      });

      const req = httpMock.expectOne('http://localhost:8000/api/commerce/categories/cat-1');
      expect(req.request.method).toBe('DELETE');
      req.flush({ message: 'Deleted' });
    });
  });

  // 2. Channels
  describe('Channels', () => {
    const sampleChannel: CommerceChannel = {
      id: 'ch-1',
      code: 'TIKTOK',
      name: 'TikTok Live',
      description: 'Remates en vivo',
      is_active: true
    };

    it('should fetch channels', () => {
      service.getChannels({ offset: 0, limit: 10 }).subscribe(res => {
        expect(res).toEqual([sampleChannel]);
      });

      const req = httpMock.expectOne('http://localhost:8000/api/commerce/channels/?offset=0&limit=10');
      expect(req.request.method).toBe('GET');
      req.flush([sampleChannel]);
    });

    it('should create a channel', () => {
      const payload: ChannelCreatePayload = { code: 'TIKTOK', name: 'TikTok Live', is_active: true };
      service.createChannel(payload).subscribe(res => {
        expect(res).toEqual(sampleChannel);
      });

      const req = httpMock.expectOne('http://localhost:8000/api/commerce/channels/');
      expect(req.request.method).toBe('POST');
      req.flush(sampleChannel);
    });

    it('should delete a channel', () => {
      service.deleteChannel('ch-1').subscribe(res => {
        expect(res.message).toBe('Deleted');
      });

      const req = httpMock.expectOne('http://localhost:8000/api/commerce/channels/ch-1');
      expect(req.request.method).toBe('DELETE');
      req.flush({ message: 'Deleted' });
    });
  });

  // 3. Storage Locations
  describe('Storage Locations', () => {
    const sampleLocation: StorageLocation = {
      id: 'sl-1',
      code: 'C1',
      name: 'Taller & Auto',
      label: 'Canasta 1 - Taller & Auto',
      location_type: 'BASKET',
      description: 'Herramientas',
      is_active: true
    };

    it('should fetch storage locations with filters and count', () => {
      service
        .loadStorageLocationsPage({
          offset: 0,
          limit: 10,
          location_type: 'BASKET',
          is_active: true
        })
        .subscribe(res => {
          expect(res.data).toEqual([sampleLocation]);
          expect(res.total).toBe(1);
        });

      const reqList = httpMock.expectOne(
        'http://localhost:8000/api/commerce/storage-locations/?offset=0&limit=10&location_type=BASKET&is_active=true'
      );
      expect(reqList.request.method).toBe('GET');
      reqList.flush([sampleLocation]);

      const reqCount = httpMock.expectOne(
        'http://localhost:8000/api/commerce/storage-locations/count?location_type=BASKET&is_active=true'
      );
      expect(reqCount.request.method).toBe('GET');
      reqCount.flush({ total: 1 });
    });

    it('should fetch storage location types from bulk catalogs', () => {
      mockCatalogService.getBulkCatalogs.mockReturnValue(
        of({
          commerce_storage_location_types: [{ value: 'SHELF', label: 'Estante' }]
        })
      );

      service.getStorageLocationTypes().subscribe(res => {
        expect(res).toEqual([{ value: 'SHELF', label: 'Estante' }]);
      });

      expect(mockCatalogService.getBulkCatalogs).toHaveBeenCalledWith({
        commerce_storage_location_types: {}
      });
    });

    it('should create a storage location', () => {
      const payload: StorageLocationCreatePayload = {
        code: 'C1',
        name: 'Taller & Auto',
        label: 'Canasta 1 - Taller & Auto',
        location_type: 'BASKET',
        is_active: true
      };
      service.createStorageLocation(payload).subscribe(res => {
        expect(res).toEqual(sampleLocation);
      });

      const req = httpMock.expectOne('http://localhost:8000/api/commerce/storage-locations/');
      expect(req.request.method).toBe('POST');
      req.flush(sampleLocation);
    });

    it('should delete a storage location', () => {
      service.deleteStorageLocation('sl-1').subscribe(res => {
        expect(res.message).toBe('Deleted');
      });

      const req = httpMock.expectOne('http://localhost:8000/api/commerce/storage-locations/sl-1');
      expect(req.request.method).toBe('DELETE');
      req.flush({ message: 'Deleted' });
    });
  });
});

