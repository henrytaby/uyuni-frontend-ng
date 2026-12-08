import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';

import { ConfigService } from '@core/config/config.service';
import { LoggerService } from '@core/services/logger.service';

import { ProductMaster } from '../../models/product-master.model';
import { ProductMasterService } from '../../services/product-master.service';
import { ProductMasterDrawerComponent } from './product-master-drawer.component';

describe('ProductMasterDrawerComponent', () => {
  let component: ProductMasterDrawerComponent;
  let fixture: ComponentFixture<ProductMasterDrawerComponent>;
  let productMasterService: jest.Mocked<ProductMasterService>;

  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  const sampleProduct: ProductMaster = {
    id: 'pm-1',
    item_number: 45,
    code: 'SKU-045',
    name: 'Cámara WiFi 360',
    description: 'Cámara de seguridad para interiores',
    category_id: 'cat-1',
    storage_location_id: 'loc-1',
    brand: 'Anker',
    model: 'Eufy 2K',
    official_price: 320,
    published_price: 270,
    minimum_price: 250,
    currency: 'BOB',
    cover_image_url: 'https://res.cloudinary.com/test.jpg',
    marketplace_url: 'https://facebook.com/share/item1',
    external_info_url: 'https://amazon.com/dp/item1',
    features: '• 2K Resolution',
    marketing_details: 'Ideal para transmisiones en vivo',
    is_reviewed: true,
    is_fb_verified: false,
    has_video: false,
    is_published_marketplace: true,
    is_whatsapp_published: true,
    is_active: true,
    total_available_stock: 5,
    total_sold_stock: 10,
    total_merma_stock: 1,
    images: [],
    reference_links: [],
    marketplace_links: []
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
    const productMasterServiceMock = {
      getProductMasterById: jest.fn().mockReturnValue(of(sampleProduct)),
      createProductMaster: jest.fn().mockReturnValue(of(sampleProduct)),
      updateProductMaster: jest.fn().mockReturnValue(of(sampleProduct)),
      deleteProductMaster: jest.fn().mockReturnValue(of({ message: 'Deleted' }))
    };

    await TestBed.configureTestingModule({
      imports: [ProductMasterDrawerComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        { provide: ProductMasterService, useValue: productMasterServiceMock },
        { provide: ConfigService, useValue: { apiUrl: 'http://localhost:8000/api', publicCatalogUrl: 'https://catalogo.ejemplo.com' } },
        { provide: LoggerService, useValue: mockLogger }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterDrawerComponent);
    component = fixture.componentInstance;
    productMasterService = TestBed.inject(ProductMasterService) as jest.Mocked<ProductMasterService>;
  });

  it('should initialize with default state', () => {
    expect(component).toBeTruthy();
    expect(component.activeTab()).toBe('0');
    expect(component.savingAction()).toBeNull();
    expect(component.store.mode()).toBe('create');
    expect(component.store.isDirty()).toBe(false);
  });

  it('should initialize form in edit mode and fetch authoritative product details when opened', () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('product', sampleProduct);
    component.visible.set(true);
    fixture.detectChanges();

    expect(productMasterService.getProductMasterById).toHaveBeenCalledWith(sampleProduct.id);
    expect(component.store.mode()).toBe('edit');
    expect(component.store.name()).toBe('Cámara WiFi 360');
  });

  it('should reset snapshot on onDiscardChanges', () => {
    component.store.initForm(null, 'create');
    component.store.name.set('Producto modificado');
    expect(component.store.isDirty()).toBe(true);

    component.onDiscardChanges();
    expect(component.store.isDirty()).toBe(false);
  });

  it('should not call createProductMaster when form is invalid', () => {
    component.store.initForm(null, 'create');
    component.store.name.set('');

    component.saveProduct(true);

    expect(productMasterService.createProductMaster).not.toHaveBeenCalled();
  });

  it('should create product and close when saveProduct(true) is called in create mode', () => {
    component.visible.set(true);
    component.store.initForm(null, 'create');
    component.store.name.set('Nuevo Producto');
    component.store.categoryId.set('cat-1');
    component.store.description.set('Descripción corta para catálogo');
    component.store.publishedPrice.set(150);
    component.store.minimumPrice.set(100);
    const savedSpy = jest.spyOn(component.productSaved, 'emit');

    component.saveProduct(true);

    expect(productMasterService.createProductMaster).toHaveBeenCalled();
    expect(savedSpy).toHaveBeenCalledWith(sampleProduct);
    expect(component.visible()).toBe(false);
  });

  it('should create product, stay open and switch to edit mode when saveProduct(false) is called', () => {
    component.visible.set(true);
    component.store.initForm(null, 'create');
    component.store.name.set('Nuevo Producto');
    component.store.categoryId.set('cat-1');
    component.store.description.set('Descripción corta para catálogo');
    component.store.publishedPrice.set(150);
    component.store.minimumPrice.set(100);

    component.saveProduct(false);

    expect(productMasterService.createProductMaster).toHaveBeenCalledTimes(1);
    expect(component.visible()).toBe(true);
    expect(component.store.mode()).toBe('edit');
    expect(component.mode()).toBe('edit');
    expect(component.product()).toEqual(sampleProduct);
    expect(component.store.isDirty()).toBe(false);

    // Si se vuelve a presionar Guardar, debe actualizar (updateProductMaster) y NO volver a crear
    component.store.name.set('Nuevo Producto Modificado');
    component.saveProduct(false);

    expect(productMasterService.createProductMaster).toHaveBeenCalledTimes(1); // No vuelve a crear
    expect(productMasterService.updateProductMaster).toHaveBeenCalledWith(
      sampleProduct.id,
      expect.objectContaining({ name: 'Nuevo Producto Modificado' })
    );
  });

  it('should update product when saveProduct(true) is called in edit mode', () => {
    component.visible.set(true);
    component.store.initForm(sampleProduct, 'edit');
    component.store.name.set('Cámara WiFi 360 Pro');

    component.saveProduct(true);

    expect(productMasterService.updateProductMaster).toHaveBeenCalledWith(
      sampleProduct.id,
      expect.objectContaining({ name: 'Cámara WiFi 360 Pro' })
    );
    expect(component.visible()).toBe(false);
  });

  it('should delete product and emit productDeleted on executeDelete', () => {
    component.visible.set(true);
    component.store.initForm(sampleProduct, 'edit');
    const deletedSpy = jest.spyOn(component.productDeleted, 'emit');

    component.executeDelete();

    expect(productMasterService.deleteProductMaster).toHaveBeenCalledWith(sampleProduct.id);
    expect(deletedSpy).toHaveBeenCalledWith(sampleProduct.id);
    expect(component.visible()).toBe(false);
  });

  it('should handle delete error gracefully without closing', () => {
    productMasterService.deleteProductMaster.mockReturnValueOnce(
      throwError(() => ({ error: { detail: 'Error de servidor' } }))
    );
    component.visible.set(true);
    component.store.initForm(sampleProduct, 'edit');

    component.executeDelete();

    expect(component.store.isSubmitting()).toBe(false);
    expect(component.visible()).toBe(true);
  });

  it('should update store cover image and emit coverImageChanged', () => {
    const coverSpy = jest.spyOn(component.coverImageChanged, 'emit');
    const event = { masterId: 'pm-1', coverUrl: 'https://res.cloudinary.com/new.jpg' };

    component.handleCoverImageChanged(event);

    expect(component.store.coverImageUrl()).toBe(event.coverUrl);
    expect(coverSpy).toHaveBeenCalledWith(event);
  });

  it('should open on initialTab when specified and reset when reopened with default tab', () => {
    fixture.componentRef.setInput('product', sampleProduct);
    fixture.componentRef.setInput('initialTab', '3');
    component.visible.set(true);
    fixture.detectChanges();

    expect(component.activeTab()).toBe('3');

    component.visible.set(false);
    fixture.detectChanges();

    fixture.componentRef.setInput('initialTab', '0');
    component.visible.set(true);
    fixture.detectChanges();

    expect(component.activeTab()).toBe('0');
  });

  it('should share master product with primary video and catalog URL via WhatsApp from drawer header', () => {
    const openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);
    const productWithVideo: ProductMaster = {
      ...sampleProduct,
      video_links: [
        {
          id: 'vid-1',
          product_master_id: 'pm-1',
          url: 'https://youtu.be/cam360',
          portal: 'YOUTUBE',
          link_type: 'VIDEO',
          label: 'Demo',
          is_primary: true,
          is_public: true,
          sort_order: 1
        }
      ]
    };

    component.store.initForm(productWithVideo, 'edit');
    component.shareMasterOnWhatsApp();

    expect(openSpy).toHaveBeenCalledTimes(1);
    const decoded = decodeURIComponent(String(openSpy.mock.calls[0][0]));
    expect(decoded).toContain('*Cámara WiFi 360*');
    expect(decoded).toContain('Precio: BOB 270');
    expect(decoded).toContain('Video: https://youtu.be/cam360');
    expect(decoded).toContain('Catálogo: https://catalogo.ejemplo.com');

    openSpy.mockRestore();
  });

  it('should compute deduplicated researchReferenceUrls from referenceLinks and externalInfoUrl', () => {
    component.store.initForm(
      {
        ...sampleProduct,
        external_info_url: 'https://amazon.com/dp/item1',
        reference_links: [
          {
            id: 'ref-1',
            product_master_id: 'pm-1',
            url: 'https://amazon.com/dp/item1',
            portal: 'AMAZON',
            link_type: 'REFERENCE',
            is_primary: true,
            is_public: true,
            sort_order: 1
          },
          {
            id: 'ref-2',
            product_master_id: 'pm-1',
            url: 'https://aliexpress.com/item/123',
            portal: 'ALIEXPRESS',
            link_type: 'REFERENCE',
            is_primary: false,
            is_public: false,
            sort_order: 2
          }
        ]
      },
      'edit'
    );

    expect(component.researchReferenceUrls()).toEqual([
      'https://amazon.com/dp/item1',
      'https://aliexpress.com/item/123'
    ]);
  });
});
