import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { ConfigService } from '@core/config/config.service';
import { LoggerService } from '@core/services/logger.service';

import { CommerceAssistantService } from '../../../assistant/services/assistant.service';
import { ProductMaster } from '../../models/product-master.model';
import { ProductMasterService } from '../../services/product-master.service';
import { ProductMasterFilterService } from '../../services/product-master-filter.service';
import { ProductMasterListComponent } from './product-master-list.component';

describe('ProductMasterListComponent', () => {
  let component: ProductMasterListComponent;
  let fixture: ComponentFixture<ProductMasterListComponent>;
  let productMasterServiceMock: {
    loadProductMasterPage: jest.Mock;
    getCommerceCatalogs: jest.Mock;
    getProductMasterByNumber: jest.Mock;
    getImages: jest.Mock;
    uploadProductImage: jest.Mock;
    updateProductMaster: jest.Mock;
    createProductMaster: jest.Mock;
    deleteProductMaster: jest.Mock;
  };
  let filterServiceMock: {
    buildParams: jest.Mock;
  };

  const sampleProducts: ProductMaster[] = [
    {
      id: 'pm-240',
      item_number: 240,
      code: 'PRD-240',
      name: 'Proyector Smart 4K',
      brand: 'Magcubic',
      model: 'HY320',
      description: 'Proyector portátil Full HD.',
      marketing_details: 'Ideal cine en casa',
      category_id: 'cat-1',
      storage_location_id: 'loc-1',
      official_price: 650,
      published_price: 600,
      minimum_price: 520,
      currency: 'BOB',
      is_active: true,
      has_video: true,
      is_published_marketplace: true,
      is_reviewed: true,
      is_whatsapp_published: true,
      marketplace_url: 'https://facebook.com/marketplace/item/240',
      cover_image_url: null,
      image_urls: [],
      tags: ['tech'],
      specs: {},
      created_at: '2026-11-27T10:00:00Z',
      updated_at: '2026-11-27T10:00:00Z',
      total_available_stock: 4,
      total_sold_stock: 1,
      total_courtesy_stock: 0,
      total_merma_stock: 0
    },
    {
      id: 'pm-1',
      item_number: 1,
      code: 'PRD-001',
      name: 'Reloj de Pared Vinilo LED',
      brand: 'Tema Musical',
      model: null,
      description: 'Decorativo RGB.',
      marketing_details: null,
      category_id: 'cat-2',
      storage_location_id: null,
      official_price: 100,
      published_price: 100,
      minimum_price: 90,
      is_active: true,
      has_video: false,
      is_published_marketplace: true,
      is_reviewed: true,
      is_whatsapp_published: false,
      marketplace_url: null,
      cover_image_url: null,
      image_urls: [],
      tags: [],
      specs: {},
      created_at: '2026-08-01T10:00:00Z',
      updated_at: '2026-08-01T10:00:00Z',
      total_available_stock: 0,
      total_sold_stock: 1,
      total_courtesy_stock: 0,
      total_merma_stock: 0
    }
  ];

  beforeAll(() => {
    global.ResizeObserver = class {
      observe = jest.fn();
      unobserve = jest.fn();
      disconnect = jest.fn();
    } as unknown as typeof ResizeObserver;
  });

  beforeEach(async () => {
    localStorage.clear();

    productMasterServiceMock = {
      loadProductMasterPage: jest.fn(() => of({ data: sampleProducts, total: 2 })),
      getCommerceCatalogs: jest.fn(() =>
        of({
          categories: [
            { label: 'Tecnología', value: 'cat-1' },
            { label: 'Hogar', value: 'cat-2' }
          ],
          storageLocations: [{ label: 'Estante A', value: 'loc-1' }]
        })
      ),
      getProductMasterByNumber: jest.fn(() => of(sampleProducts[0])),
      getImages: jest.fn(() => of([])),
      uploadProductImage: jest.fn(),
      updateProductMaster: jest.fn(),
      createProductMaster: jest.fn(),
      deleteProductMaster: jest.fn()
    };

    filterServiceMock = {
      buildParams: jest.fn((_state, search, first, rows, sortField, sortOrder) => ({
        offset: first,
        limit: rows,
        search: search || undefined,
        sort_by: sortField,
        sort_order: sortOrder === 1 ? 'asc' : 'desc'
      }))
    };

    await TestBed.configureTestingModule({
      imports: [ProductMasterListComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        { provide: ProductMasterService, useValue: productMasterServiceMock },
        { provide: ProductMasterFilterService, useValue: filterServiceMock },
        {
          provide: CommerceAssistantService,
          useValue: {
            getProviders: jest.fn(() =>
              of({ default_provider: 'groq', configured_providers: ['groq'], provider_models: {} })
            )
          }
        },
        { provide: ConfigService, useValue: { apiUrl: 'http://localhost:8000/api' } },
        {
          provide: LoggerService,
          useValue: { info: jest.fn(), debug: jest.fn(), warn: jest.fn(), error: jest.fn() }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should default to item_number descending sort and display Precios (Bs.) in table view', () => {
    expect(component.sortField()).toBe('item_number');
    expect(component.sortOrder()).toBe(-1);
    expect(component.selectedSortKey()).toBe('item_number:desc');
    expect(filterServiceMock.buildParams).toHaveBeenCalledWith(
      expect.anything(),
      '',
      0,
      15,
      'item_number',
      -1
    );

    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';
    expect(text).toContain('Precios (Bs.)');
    expect(text).not.toContain('Precios (BOB)');
    expect(text).toContain('4 disp.');
    expect(text).toContain('Agotado');
    expect(text).toContain('4/4');
    expect(text).toContain('2/4');
    expect(host.querySelector('.pi-facebook')).toBeTruthy();
    expect(host.querySelector('.pi-whatsapp')).toBeTruthy();
  });

  it('should clear search input and trigger reload with empty search', () => {
    component.searchInput.set('Proyector');
    component.searchValue.set('Proyector');
    filterServiceMock.buildParams.mockClear();

    component.clearSearch();

    expect(component.searchInput()).toBe('');
    expect(component.searchValue()).toBe('');
    expect(filterServiceMock.buildParams).toHaveBeenCalledWith(
      expect.anything(),
      '',
      0,
      15,
      'item_number',
      -1
    );
  });

  it('should open edit drawer on requested tab when clicking marketing progress', () => {
    component.openEditProduct(sampleProducts[1], '3');

    expect(component.selectedProduct()).toEqual(sampleProducts[1]);
    expect(component.drawerMode()).toBe('edit');
    expect(component.drawerInitialTab()).toBe('3');
    expect(component.drawerVisible()).toBe(true);

    component.openEditProduct(sampleProducts[0]);
    expect(component.drawerInitialTab()).toBe('0');
  });

  it('should switch to cards view and sort via card sort selector', () => {
    component.setViewMode('cards');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.pi-whatsapp')).toBeTruthy();

    filterServiceMock.buildParams.mockClear();
    component.onCardSortChange('published_price:desc');
    fixture.detectChanges();

    expect(component.sortField()).toBe('published_price');
    expect(component.sortOrder()).toBe(-1);
    expect(filterServiceMock.buildParams).toHaveBeenCalledWith(
      expect.anything(),
      '',
      0,
      12,
      'published_price',
      -1
    );
  });

  it('should open guide drawer when openGuide is called', () => {
    expect(component.guideVisible()).toBe(false);
    component.openGuide();
    expect(component.guideVisible()).toBe(true);
  });

  it('should apply stock, video, WhatsApp and reviewed filters, render chips and allow individual clearing', () => {
    filterServiceMock.buildParams.mockClear();

    component.onFilterApplied({
      selectedCategory: null,
      selectedStorageLocation: 'loc-1',
      selectedActivo: null,
      selectedStockStatus: 'out_of_stock',
      selectedHasVideo: true,
      selectedWhatsappPublished: false,
      selectedReviewed: true
    });
    fixture.detectChanges();

    expect(component.activeFilterCount()).toBe(5);
    expect(filterServiceMock.buildParams).toHaveBeenCalledWith(
      expect.objectContaining({
        selectedStorageLocation: 'loc-1',
        selectedStockStatus: 'out_of_stock',
        selectedHasVideo: true,
        selectedWhatsappPublished: false,
        selectedReviewed: true
      }),
      '',
      0,
      15,
      'item_number',
      -1
    );

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Estante A');
    expect(text).toContain('Stock: Agotados');
    expect(text).toContain('Video: Con video');
    expect(text).toContain('WhatsApp: Sin publicar');
    expect(text).toContain('Ficha: Revisadas');

    component.clearStorageLocationFilter();
    component.clearStockStatusFilter();
    component.clearHasVideoFilter();
    component.clearWhatsappPublishedFilter();
    component.clearReviewedFilter();
    fixture.detectChanges();

    expect(component.activeFilterCount()).toBe(0);
  });

  it('should update productList has_video and video_links_count reactively on videoLinksChanged', () => {
    component.onVideoLinksChanged({
      masterId: 'pm-1',
      hasVideo: true,
      videoLinks: [
        {
          id: 'vid-1',
          product_master_id: 'pm-1',
          url: 'https://youtu.be/abc',
          portal: 'YOUTUBE',
          link_type: 'VIDEO',
          label: 'Demo',
          is_primary: true,
          is_public: true,
          sort_order: 1
        }
      ]
    });

    const updated = component.productList().find(p => p.id === 'pm-1');
    expect(updated?.has_video).toBe(true);
    expect(updated?.video_links_count).toBe(1);
  });

  it('should open image preview immediately with cover and load full catalog gallery for navigation', () => {
    const productWithCover: ProductMaster = {
      ...sampleProducts[0],
      cover_image_url: 'https://res.cloudinary.com/demo/image/upload/cover.webp',
      images_count: 2
    };
    const fullImages = [
      {
        id: 'img-1',
        product_master_id: productWithCover.id,
        url: 'https://res.cloudinary.com/demo/image/upload/cover.webp',
        public_id: 'cover',
        image_type: 'CATALOG',
        is_cover: true,
        sort_order: 1
      },
      {
        id: 'img-2',
        product_master_id: productWithCover.id,
        url: 'https://res.cloudinary.com/demo/image/upload/angle2.webp',
        public_id: 'angle2',
        image_type: 'CATALOG',
        is_cover: false,
        sort_order: 2
      }
    ];
    productMasterServiceMock.getImages.mockReturnValueOnce(of(fullImages));

    component.openImagePreview(productWithCover);

    expect(productMasterServiceMock.getImages).toHaveBeenCalledWith(productWithCover.id, 'CATALOG');
    expect(component.previewProduct()?.id).toBe(productWithCover.id);
    expect(component.previewImages()).toEqual(fullImages);
    expect(component.activePreviewImage()?.id).toBe('img-1');
    expect(component.previewSubtitle()).toBe('#240 · Proyector Smart 4K');

    // Abrir galería desde la vista previa cierra el modal y abre el tab '2' del drawer
    component.openPreviewProductGallery();
    expect(component.activePreviewImage()).toBeNull();
    expect(component.drawerVisible()).toBe(true);
    expect(component.drawerInitialTab()).toBe('2');
  });

  it('should not open image preview for products without photos', () => {
    expect(component.hasProductPhotos(sampleProducts[1])).toBe(false);

    component.openImagePreview(sampleProducts[1]);

    expect(productMasterServiceMock.getImages).not.toHaveBeenCalled();
    expect(component.activePreviewImage()).toBeNull();
  });
});
