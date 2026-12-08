import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { Batch } from '@features/commerce/batches/models/batch.model';
import { BatchService } from '@features/commerce/batches/services/batch.service';
import { ProductMaster } from '@features/commerce/product-masters/models/product-master.model';
import { ProductMasterService } from '@features/commerce/product-masters/services/product-master.service';

import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { ProductDrawerComponent } from './product-drawer.component';

describe('ProductDrawerComponent', () => {
  let component: ProductDrawerComponent;
  let fixture: ComponentFixture<ProductDrawerComponent>;
  let productService: jest.Mocked<ProductService>;
  let productMasterService: jest.Mocked<ProductMasterService>;
  let batchService: jest.Mocked<BatchService>;
  let messageService: MessageService;

  beforeAll(() => {
    global.ResizeObserver = class {
      observe = jest.fn();
      unobserve = jest.fn();
      disconnect = jest.fn();
    } as unknown as typeof ResizeObserver;
  });

  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  const sampleBatchAmazon: Batch = {
    id: 'batch-amazon',
    code: 'ATAUD-1',
    name: 'Ataud 1 Amazon',
    costing_method: 'WEIGHTED_RETAIL',
    purchase_price: 2000,
    freight_cost: 300,
    total_cost: 2300,
    currency: 'BOB',
    initial_items_count: 50,
    merma_items_count: 2,
    sellable_items_count: 48,
    unit_cost: 46,
    status: 'active',
    financial_status: 'EN_RECUPERACION'
  };

  const sampleBatchBazar: Batch = {
    id: 'batch-bazar',
    code: 'BAZAR-1',
    name: 'Bazar Central',
    costing_method: 'SPECIFIC_ITEM',
    purchase_price: 500,
    freight_cost: 50,
    total_cost: 550,
    currency: 'BOB',
    initial_items_count: 10,
    merma_items_count: 0,
    sellable_items_count: 10,
    unit_cost: 55,
    status: 'active',
    financial_status: 'EN_RECUPERACION'
  };

  const sampleMaster: ProductMaster = {
    id: 'master-001',
    item_number: 14,
    name: 'Audífonos Bluetooth Inalámbricos',
    code: 'AUD-014',
    official_price: 180,
    published_price: 150,
    minimum_price: 120,
    currency: 'BOB',
    cover_image_url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
    is_reviewed: true,
    is_fb_verified: false,
    has_video: false,
    is_published_marketplace: true,
    is_whatsapp_published: false,
    is_active: true,
    total_available_stock: 5,
    total_sold_stock: 4,
    total_merma_stock: 1
  };

  const sampleProduct: Product = {
    id: 'prod-001',
    name: 'Audífonos Bluetooth Inalámbricos',
    variant_name: 'Color Negro',
    item_number: 14,
    master_code: 'AUD-014',
    image_url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
    category_name: 'Audio & Sonido',
    batch_id: 'batch-amazon',
    batch_code: 'ATAUD-1',
    batch_name: 'Ataud 1',
    currency: 'BOB',
    official_price: 180,
    published_price: 150,
    minimum_price: 120,
    cost_price: 60,
    estimated_margin: 90,
    discount_margin: 30,
    initial_quantity: 10,
    sold_quantity: 4,
    merma_quantity: 1,
    available_quantity: 5,
    status: 'AVAILABLE',
    defect_detail: null,
    is_reviewed: true,
    master_product_id: 'master-001',
    sheet_row_id: 14
  };

  beforeEach(async () => {
    const productServiceMock = {
      getProductById: jest.fn().mockReturnValue(of(sampleProduct)),
      createProduct: jest.fn().mockReturnValue(of(sampleProduct)),
      updateProduct: jest.fn().mockReturnValue(of(sampleProduct)),
      deleteProduct: jest.fn().mockReturnValue(of({ message: 'Deleted' })),
      getImages: jest.fn().mockReturnValue(of([])),
      uploadImagesWithProgress: jest.fn().mockReturnValue(of([])),
      reorderImages: jest.fn().mockReturnValue(of([])),
      togglePublic: jest.fn().mockReturnValue(of({})),
      deleteImage: jest.fn().mockReturnValue(of({ message: 'Deleted' }))
    };

    const productMasterServiceMock = {
      getProductMasterById: jest.fn().mockReturnValue(of(sampleMaster))
    };

    const batchServiceMock = {
      getBatchById: jest.fn().mockImplementation((id: string) => {
        if (id === 'batch-bazar') return of(sampleBatchBazar);
        return of(sampleBatchAmazon);
      })
    };

    await TestBed.configureTestingModule({
      imports: [ProductDrawerComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        { provide: ProductService, useValue: productServiceMock },
        { provide: ProductMasterService, useValue: productMasterServiceMock },
        { provide: BatchService, useValue: batchServiceMock },
        { provide: LoggerService, useValue: mockLogger }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductDrawerComponent);
    component = fixture.componentInstance;
    productService = TestBed.inject(ProductService) as unknown as jest.Mocked<ProductService>;
    productMasterService = TestBed.inject(ProductMasterService) as unknown as jest.Mocked<ProductMasterService>;
    batchService = TestBed.inject(BatchService) as unknown as jest.Mocked<BatchService>;
    messageService = TestBed.inject(MessageService);
  });

  it('should create the component with initial defaults', () => {
    expect(component).toBeTruthy();
    expect(component.visible()).toBe(false);
    expect(component.activeTab()).toBe('0');
    expect(component.isMaximized()).toBe(false);
    expect(component.isDirty()).toBe(false);
  });

  describe('Dynamic Rule 1: Costing Method & Cost Price Behavior', () => {
    it('should disable costPrice if batch has WEIGHTED_RETAIL costing method (Amazon)', () => {
      component.onBatchChange('batch-amazon');
      expect(batchService.getBatchById).toHaveBeenCalledWith('batch-amazon');
      expect(component.costingMethod()).toBe('WEIGHTED_RETAIL');
      expect(component.isCostPriceDisabled()).toBe(true);
      expect(component.costPriceValidation().isValid).toBe(true);
    });

    it('should enable and require costPrice if batch has SPECIFIC_ITEM costing method (Bazar)', () => {
      component.onBatchChange('batch-bazar');
      expect(batchService.getBatchById).toHaveBeenCalledWith('batch-bazar');
      expect(component.costingMethod()).toBe('SPECIFIC_ITEM');
      expect(component.isCostPriceDisabled()).toBe(false);

      component.costPrice.set(null);
      expect(component.costPriceValidation().isValid).toBe(false);

      component.costPrice.set(45.5);
      expect(component.costPriceValidation().isValid).toBe(true);
    });

    it('should show direct purchase fields and default purchaseDate only for SPECIFIC_ITEM batches', () => {
      fixture.componentRef.setInput('mode', 'create');

      component.onBatchChange('batch-amazon');
      expect(component.showDirectPurchaseFields()).toBe(false);
      expect(component.purchaseDate()).toBeNull();

      component.onBatchChange('batch-bazar');
      expect(component.showDirectPurchaseFields()).toBe(true);
      expect(component.purchaseDate()).toBeInstanceOf(Date);
    });
  });

  describe('Dynamic Rule 2: Automatic 100% Status Calculation', () => {
    it('should calculate AVAILABLE when stock is remaining', () => {
      component.initialQuantity.set(10);
      component.soldQuantity.set(2);
      component.mermaQuantity.set(1);

      expect(component.calculatedAvailableQuantity()).toBe(7);
      expect(component.calculatedProductStatus()).toEqual({
        value: 'AVAILABLE',
        label: 'Disponible',
        severity: 'success'
      });
    });

    it('should calculate SOLD_OUT when available is 0 and sold > 0', () => {
      component.initialQuantity.set(5);
      component.soldQuantity.set(5);
      component.mermaQuantity.set(0);

      expect(component.calculatedAvailableQuantity()).toBe(0);
      expect(component.calculatedProductStatus()).toEqual({
        value: 'SOLD_OUT',
        label: 'Agotado',
        severity: 'secondary'
      });
    });

    it('should calculate SCRAPPED when all items are declared as merma', () => {
      component.initialQuantity.set(4);
      component.soldQuantity.set(0);
      component.mermaQuantity.set(4);

      expect(component.calculatedAvailableQuantity()).toBe(0);
      expect(component.calculatedProductStatus()).toEqual({
        value: 'SCRAPPED',
        label: 'Merma Total (Baja)',
        severity: 'danger'
      });
    });
  });

  describe('Dynamic Rule 3: Intelligent Prefilling from Master Product', () => {
    it('should prefill publishedPrice and minimumPrice when master product is selected in create mode', () => {
      fixture.componentRef.setInput('mode', 'create');
      component.onMasterProductChange('master-001');

      expect(productMasterService.getProductMasterById).toHaveBeenCalledWith('master-001');
      expect(component.publishedPrice()).toBe(150);
      expect(component.minimumPrice()).toBe(120);
      expect(component.selectedMasterProduct()).toEqual(sampleMaster);
    });
  });

  describe('Dynamic Rule 4: Real-time Margin Calculations', () => {
    it('should compute estimated margin and discount margin in real time', () => {
      component.publishedPrice.set(200);
      component.minimumPrice.set(160);
      component.costPrice.set(80);

      expect(component.estimatedMargin()).toBe(120);
      expect(component.discountMargin()).toBe(40);
    });

    it('should return 0 discountMargin when publishedPrice equals minimumPrice', () => {
      component.publishedPrice.set(150);
      component.minimumPrice.set(150);
      expect(component.discountMargin()).toBe(0);
    });
  });

  describe('Validations and Auto-Scrap Rule', () => {
    it('should require batchId (Caja o Lote Asociado)', () => {
      component.masterProductId.set(sampleMaster.id);
      component.batchId.set(null);
      component.publishedPrice.set(150);
      component.minimumPrice.set(120);
      component.costPrice.set(50);

      expect(component.batchValidation().isValid).toBe(false);
      expect(component.batchValidation().error).toBe(
        'Debe asociar este producto físico a una Caja o Lote.'
      );
      expect(component.isFormValid()).toBe(false);

      const msgSpy = jest.spyOn(messageService, 'add');
      component.saveProduct(true);

      expect(productService.createProduct).not.toHaveBeenCalled();
      expect(msgSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'warn',
          summary: 'Formulario Inválido',
          detail: 'Debe asociar este producto físico a una Caja o Lote.'
        })
      );

      component.batchId.set(sampleBatchAmazon.id);
      expect(component.batchValidation().isValid).toBe(true);
      expect(component.isFormValid()).toBe(true);
    });

    it('should invalidate if publishedPrice < minimumPrice', () => {
      component.publishedPrice.set(100);
      component.minimumPrice.set(120);
      expect(component.pricingValidation().isValid).toBe(false);
    });

    it('should invalidate if initialQuantity < soldQuantity in edit mode', () => {
      fixture.componentRef.setInput('mode', 'edit');
      component.soldQuantity.set(6);
      component.initialQuantity.set(4);
      expect(component.quantityValidation().isValid).toBe(false);
    });
  });

  describe('Save and Delete operations', () => {
    it('should save product and send calculated status in payload', () => {
      const msgSpy = jest.spyOn(messageService, 'add');
      fixture.componentRef.setInput('mode', 'edit');
      fixture.componentRef.setInput('product', sampleProduct);
      fixture.componentRef.setInput('visible', true);
      fixture.detectChanges();

      component.publishedPrice.set(160);
      component.minimumPrice.set(130);
      component.saveProduct(true);

      expect(productService.updateProduct).toHaveBeenCalledWith(
        sampleProduct.id,
        expect.objectContaining({
          published_price: 160,
          minimum_price: 130,
          status: 'AVAILABLE'
        })
      );
      expect(msgSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'success',
          summary: 'Producto Actualizado'
        })
      );
      expect(component.visible()).toBe(false);
    });

    it('should create product, switch to edit mode, and subsequent save should call updateProduct and not createProduct', () => {
      productService.createProduct.mockReturnValue(of(sampleProduct));
      productService.updateProduct.mockReturnValue(of(sampleProduct));

      fixture.componentRef.setInput('mode', 'create');
      fixture.componentRef.setInput('visible', true);
      fixture.detectChanges();

      component.masterProductId.set(sampleMaster.id);
      component.selectedMasterProduct.set(sampleMaster);
      component.batchId.set(sampleBatchAmazon.id);
      component.selectedBatch.set(sampleBatchAmazon);
      component.costPrice.set(46);
      component.publishedPrice.set(150);
      component.minimumPrice.set(120);
      component.initialQuantity.set(5);

      // Primer guardado sin cerrar
      component.saveProduct(false);

      expect(productService.createProduct).toHaveBeenCalledTimes(1);
      expect(component.visible()).toBe(true);
      expect(component.mode()).toBe('edit');
      expect(component.product()).toEqual(sampleProduct);

      // Segundo guardado sin cerrar: debe actualizar y NO volver a crear
      component.publishedPrice.set(155);
      component.saveProduct(false);

      expect(productService.createProduct).toHaveBeenCalledTimes(1); // No incrementa llamadas de creación
      expect(productService.updateProduct).toHaveBeenCalledWith(
        sampleProduct.id,
        expect.objectContaining({ published_price: 155 })
      );
    });

    it('should include supplier_name, supplier_phone, and purchase_date when saving a SPECIFIC_ITEM product', () => {
      productService.createProduct.mockReturnValue(of(sampleProduct));

      fixture.componentRef.setInput('mode', 'create');
      fixture.componentRef.setInput('visible', true);
      fixture.detectChanges();

      component.masterProductId.set(sampleMaster.id);
      component.selectedMasterProduct.set(sampleMaster);
      component.onBatchChange('batch-bazar');
      component.purchaseDate.set(new Date(2026, 10, 18));
      component.supplierName.set('  Juan Pérez  ');
      component.supplierPhone.set(' 71234567 ');
      component.costPrice.set(55);
      component.publishedPrice.set(110);
      component.minimumPrice.set(90);

      component.saveProduct(true);

      expect(productService.createProduct).toHaveBeenCalledWith(
        expect.objectContaining({
          batch_id: 'batch-bazar',
          purchase_date: '2026-11-18',
          supplier_name: 'Juan Pérez',
          supplier_phone: '71234567'
        })
      );
    });

    it('should delete product on executeDelete', () => {
      const deletedSpy = jest.fn();
      component.productDeleted.subscribe(deletedSpy);

      fixture.componentRef.setInput('mode', 'edit');
      fixture.componentRef.setInput('product', sampleProduct);
      fixture.componentRef.setInput('visible', true);
      fixture.detectChanges();

      component.executeDelete();
      expect(productService.deleteProduct).toHaveBeenCalledWith(sampleProduct.id);
      expect(deletedSpy).toHaveBeenCalledWith(sampleProduct.id);
      expect(component.visible()).toBe(false);
    });
  });
});
