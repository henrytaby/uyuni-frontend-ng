import { computed, inject, Injectable, signal } from '@angular/core';

import { ProductWhatsAppShareData } from '@shared/utils/video-embed.utils';

import {
  ProductImage,
  ProductMaster,
  ProductMasterCreatePayload,
  ProductMasterExternalLink,
  ProductMasterUpdatePayload
} from '../models/product-master.model';
import { ProductMasterService } from './product-master.service';

/**
 * Scoped Form Store para la Ficha Maestra.
 * Gestiona de forma centralizada y reactiva el estado, validaciones y cálculos
 * derivados de todos los formularios de la ficha, sirviendo a los componentes de pestañas.
 * Debe proveerse a nivel de componente (`providers: [ProductMasterFormStore]` en ProductMasterDrawerComponent).
 */
@Injectable()
export class ProductMasterFormStore {
  readonly productMasterService = inject(ProductMasterService);

  // Modo del formulario y productos base
  readonly mode = signal<'create' | 'edit'>('create');
  readonly rawProduct = signal<ProductMaster | null>(null);
  readonly freshProduct = signal<ProductMaster | null>(null);
  readonly isLoadingDetails = signal<boolean>(false);
  readonly isSubmitting = signal<boolean>(false);

  readonly currentProduct = computed<ProductMaster | null>(() => {
    return this.freshProduct() || this.rawProduct();
  });

  // Datos Comerciales
  readonly itemNumber = signal<number | null>(null);
  readonly code = signal<string>('');
  readonly name = signal<string>('');
  readonly description = signal<string>('');
  readonly categoryId = signal<string | null>(null);
  readonly storageLocationId = signal<string | null>(null);
  readonly brand = signal<string>('');
  readonly modelName = signal<string>('');

  // Precios
  readonly officialPrice = signal<number>(0);
  readonly minimumPrice = signal<number>(0);
  readonly publishedPrice = signal<number>(0);
  readonly currency = signal<string>('BOB');

  // Multimedia & Marketing
  readonly coverImageUrl = signal<string>('');
  readonly marketplaceUrl = signal<string>('');
  readonly externalInfoUrl = signal<string>('');
  readonly features = signal<string>('');
  readonly marketingDetails = signal<string>('');
  readonly isReviewed = signal<boolean>(false);
  readonly isFbVerified = signal<boolean>(false);
  readonly hasVideo = signal<boolean>(false);
  readonly isPublishedMarketplace = signal<boolean>(false);
  readonly isWhatsappPublished = signal<boolean>(false);
  readonly isActive = signal<boolean>(true);

  // Imágenes (sincronizadas con app-product-master-gallery-tab)
  readonly images = signal<ProductImage[]>([]);

  // Enlaces externos (sincronizados con app-product-master-links)
  readonly referenceLinks = signal<ProductMasterExternalLink[]>([]);
  readonly marketplaceLinks = signal<ProductMasterExternalLink[]>([]);
  readonly videoLinks = signal<ProductMasterExternalLink[]>([]);

  readonly primaryVideoLink = computed<ProductMasterExternalLink | null>(() => {
    const videos = this.videoLinks();
    if (videos.length === 0) return null;
    return (
      videos.find(v => v.is_primary && v.is_public) ??
      videos.find(v => v.is_primary) ??
      videos.find(v => v.is_public) ??
      videos[0]
    );
  });

  readonly shareSummary = computed<ProductWhatsAppShareData>(() => {
    const current = this.currentProduct();
    return {
      name: this.name().trim() || current?.name || 'Producto',
      published_price: this.publishedPrice() || current?.published_price || 0,
      currency: this.currency() || current?.currency || 'BOB',
      description: this.description().trim() || current?.description || null
    };
  });

  // Snapshot para detección de modificaciones sin guardar
  readonly initialFormSnapshot = signal<string>('');

  readonly isDirty = computed<boolean>(() => {
    const init = this.initialFormSnapshot();
    if (!init) return false;
    return init !== this.getFormSnapshotString();
  });

  // Validaciones
  readonly itemNumberValidation = computed<{ isValid: boolean; error: string | null }>(() => {
    // En creación es auto-generado por el backend y en edición es inmutable
    return { isValid: true, error: null };
  });

  readonly nameValidation = computed<{ isValid: boolean; error: string | null }>(() => {
    const val = this.name();
    if (!val || val.trim().length === 0) {
      return { isValid: false, error: 'El nombre comercial es obligatorio' };
    }
    if (val.trim().length < 3) {
      return { isValid: false, error: 'El nombre debe tener al menos 3 caracteres' };
    }
    return { isValid: true, error: null };
  });

  readonly categoryValidation = computed<{ isValid: boolean; error: string | null }>(() => {
    const val = this.categoryId();
    if (!val || val.trim().length === 0) {
      return { isValid: false, error: 'La categoría es obligatoria' };
    }
    return { isValid: true, error: null };
  });

  readonly descriptionValidation = computed<{ isValid: boolean; error: string | null }>(() => {
    const val = this.description();
    if (!val || val.trim().length === 0) {
      return { isValid: false, error: 'La descripción corta es obligatoria' };
    }
    if (val.trim().length > 1000) {
      return { isValid: false, error: 'La descripción corta no puede superar los 1000 caracteres' };
    }
    return { isValid: true, error: null };
  });

  readonly minimumPriceValidation = computed<{ isValid: boolean; error: string | null }>(() => {
    const min = this.minimumPrice() ?? 0;
    if (min < 0) {
      return { isValid: false, error: 'El precio mínimo no puede ser negativo' };
    }
    return { isValid: true, error: null };
  });

  readonly publishedPriceValidation = computed<{ isValid: boolean; error: string | null }>(() => {
    const published = this.publishedPrice() ?? 0;
    const min = this.minimumPrice() ?? 0;

    if (published <= 0) {
      return { isValid: false, error: 'El precio publicado es obligatorio y debe ser mayor a 0' };
    }
    if (min > 0 && published < min) {
      return {
        isValid: false,
        error: `El precio publicado no puede ser menor al precio mínimo protegido (${min} ${this.currency()})`
      };
    }
    return { isValid: true, error: null };
  });

  readonly officialPriceValidation = computed<{ isValid: boolean; error: string | null }>(() => {
    const official = this.officialPrice() ?? 0;
    const min = this.minimumPrice() ?? 0;

    if (official < 0) {
      return { isValid: false, error: 'El precio oficial no puede ser negativo' };
    }
    if (official > 0 && min > 0 && official < min) {
      return {
        isValid: false,
        error: `El precio oficial no puede ser menor al precio mínimo protegido (${min} ${this.currency()})`
      };
    }
    return { isValid: true, error: null };
  });

  readonly priceValidation = computed<{ isValid: boolean; error: string | null; warning: string | null }>(() => {
    const minVal = this.minimumPriceValidation();
    if (!minVal.isValid) {
      return { isValid: false, error: minVal.error, warning: null };
    }

    const pubVal = this.publishedPriceValidation();
    if (!pubVal.isValid) {
      return { isValid: false, error: pubVal.error, warning: null };
    }

    const offVal = this.officialPriceValidation();
    if (!offVal.isValid) {
      return { isValid: false, error: offVal.error, warning: null };
    }

    return { isValid: true, error: null, warning: null };
  });

  readonly isFormValid = computed<boolean>(() => {
    return (
      this.nameValidation().isValid &&
      this.categoryValidation().isValid &&
      this.descriptionValidation().isValid &&
      this.priceValidation().isValid
    );
  });

  // Métricas de Stock Físico Consolidado
  readonly totalAvailableStock = computed(() => this.currentProduct()?.total_available_stock ?? 0);
  readonly totalSoldStock = computed(() => this.currentProduct()?.total_sold_stock ?? 0);
  readonly totalMermaStock = computed(() => this.currentProduct()?.total_merma_stock ?? 0);
  readonly totalHistoricalStock = computed(() => {
    return this.totalAvailableStock() + this.totalSoldStock() + this.totalMermaStock();
  });

  // Simulador de Margen de Regateo (Base: Precio Publicado de Venta Real)
  readonly negotiationMargin = computed<{ amount: number; percentage: number; hasMargin: boolean }>(() => {
    const published = this.publishedPrice() ?? 0;
    const official = this.officialPrice() ?? 0;
    const min = this.minimumPrice() ?? 0;

    const base = published > 0 ? published : official;
    const amount = base > min ? base - min : 0;
    const percentage = base > 0 && amount > 0 ? (amount / base) * 100 : 0;

    return {
      amount,
      percentage,
      hasMargin: amount > 0
    };
  });

  getFormSnapshotString(): string {
    return JSON.stringify({
      code: (this.code() || '').trim(),
      name: (this.name() || '').trim(),
      description: (this.description() || '').trim(),
      categoryId: this.categoryId(),
      storageLocationId: this.storageLocationId(),
      brand: (this.brand() || '').trim(),
      modelName: (this.modelName() || '').trim(),
      officialPrice: Number(this.officialPrice() || 0),
      minimumPrice: Number(this.minimumPrice() || 0),
      publishedPrice: Number(this.publishedPrice() || 0),
      currency: this.currency(),
      features: (this.features() || '').trim(),
      marketingDetails: (this.marketingDetails() || '').trim(),
      isReviewed: Boolean(this.isReviewed()),
      isWhatsappPublished: Boolean(this.isWhatsappPublished()),
      isActive: Boolean(this.isActive())
    });
  }

  initForm(prod: ProductMaster | null, mode: 'create' | 'edit'): void {
    this.mode.set(mode);
    this.rawProduct.set(prod);
    this.freshProduct.set(null);

    if (prod) {
      this.itemNumber.set(prod.item_number);
      this.code.set(prod.code || '');
      this.name.set(prod.name || '');
      this.description.set(prod.description || '');
      this.categoryId.set(prod.category_id || null);
      this.storageLocationId.set(prod.storage_location_id || null);
      this.brand.set(prod.brand || '');
      this.modelName.set(prod.model || '');
      this.officialPrice.set(prod.official_price || 0);
      this.minimumPrice.set(prod.minimum_price || 0);
      this.publishedPrice.set(prod.published_price || 0);
      this.currency.set(prod.currency || 'BOB');
      this.coverImageUrl.set(prod.cover_image_url || '');
      this.marketplaceUrl.set(prod.marketplace_url || '');
      this.externalInfoUrl.set(prod.external_info_url || '');
      this.features.set(prod.features || '');
      this.marketingDetails.set(prod.marketing_details || '');
      this.isReviewed.set(prod.is_reviewed ?? false);
      this.isFbVerified.set(prod.is_fb_verified ?? false);
      this.hasVideo.set(Boolean(prod.has_video) || (prod.video_links?.length ?? 0) > 0);
      this.isPublishedMarketplace.set(prod.is_published_marketplace ?? false);
      this.isWhatsappPublished.set(prod.is_whatsapp_published ?? false);
      this.isActive.set(prod.is_active ?? true);

      // Filtrar para que la ficha maestra únicamente contenga fotografías de catálogo (CATALOG),
      // excluyendo fotos reales de almacén vinculadas a productos físicos específicos
      const catalogImages = (prod.images || []).filter(
        img => img.image_type !== 'REAL' && !img.product_id
      );
      this.images.set(catalogImages);
      this.referenceLinks.set(prod.reference_links || []);
      this.marketplaceLinks.set(prod.marketplace_links || []);
      this.videoLinks.set(prod.video_links || []);
    } else {
      this.itemNumber.set(null);
      this.code.set('');
      this.name.set('');
      this.description.set('');
      this.categoryId.set(null);
      this.storageLocationId.set(null);
      this.brand.set('');
      this.modelName.set('');
      this.officialPrice.set(0);
      this.minimumPrice.set(0);
      this.publishedPrice.set(0);
      this.currency.set('BOB');
      this.coverImageUrl.set('');
      this.marketplaceUrl.set('');
      this.externalInfoUrl.set('');
      this.features.set('');
      this.marketingDetails.set('');
      this.isReviewed.set(false);
      this.isFbVerified.set(false);
      this.hasVideo.set(false);
      this.isPublishedMarketplace.set(false);
      this.isWhatsappPublished.set(false);
      this.isActive.set(true);

      this.images.set([]);
      this.referenceLinks.set([]);
      this.marketplaceLinks.set([]);
      this.videoLinks.set([]);
    }

    this.initialFormSnapshot.set(this.getFormSnapshotString());
  }

  applyFreshDetails(fresh: ProductMaster): void {
    this.freshProduct.set(fresh);
    this.initForm(fresh, 'edit');
  }

  buildCreatePayload(): ProductMasterCreatePayload {
    const codeValue = this.code().trim() ? this.code().trim() : null;

    return {
      code: codeValue,
      name: this.name().trim(),
      description: this.description().trim() || null,
      category_id: this.categoryId(),
      storage_location_id: this.storageLocationId(),
      brand: this.brand().trim() || null,
      model: this.modelName().trim() || null,
      official_price: this.officialPrice(),
      minimum_price: this.minimumPrice(),
      published_price: this.publishedPrice(),
      currency: this.currency(),
      cover_image_url: this.coverImageUrl().trim() || null,
      marketplace_url: this.marketplaceUrl().trim() || null,
      external_info_url: this.externalInfoUrl().trim() || null,
      features: this.features().trim() || null,
      marketing_details: this.marketingDetails().trim() || null,
      is_reviewed: this.isReviewed(),
      is_fb_verified: this.isFbVerified(),
      is_published_marketplace: this.isPublishedMarketplace(),
      is_whatsapp_published: this.isWhatsappPublished(),
      is_active: this.isActive()
    };
  }

  buildUpdatePayload(): ProductMasterUpdatePayload {
    const codeValue = this.code().trim() ? this.code().trim() : null;

    return {
      code: codeValue,
      name: this.name().trim(),
      description: this.description().trim() || null,
      category_id: this.categoryId(),
      storage_location_id: this.storageLocationId(),
      brand: this.brand().trim() || null,
      model: this.modelName().trim() || null,
      official_price: this.officialPrice(),
      minimum_price: this.minimumPrice(),
      published_price: this.publishedPrice(),
      currency: this.currency(),
      cover_image_url: this.coverImageUrl().trim() || null,
      marketplace_url: this.marketplaceUrl().trim() || null,
      external_info_url: this.externalInfoUrl().trim() || null,
      features: this.features().trim() || null,
      marketing_details: this.marketingDetails().trim() || null,
      is_reviewed: this.isReviewed(),
      is_fb_verified: this.isFbVerified(),
      is_published_marketplace: this.isPublishedMarketplace(),
      is_whatsapp_published: this.isWhatsappPublished(),
      is_active: this.isActive()
    };
  }

  onCoverImageChanged(coverUrl: string | null): void {
    this.coverImageUrl.set(coverUrl || '');
    if (this.freshProduct()) {
      this.freshProduct.update(p => (p ? { ...p, cover_image_url: coverUrl } : null));
    }
  }

  onVideoLinksChanged(links: ProductMasterExternalLink[]): void {
    this.videoLinks.set(links);
    const hasVid = links.length > 0;
    this.hasVideo.set(hasVid);
    if (this.freshProduct()) {
      this.freshProduct.update(p =>
        p ? { ...p, video_links: links, video_links_count: links.length, has_video: hasVid } : null
      );
    }
    if (this.rawProduct()) {
      this.rawProduct.update(p =>
        p ? { ...p, video_links: links, video_links_count: links.length, has_video: hasVid } : null
      );
    }
  }

  onLinkPrimaryChanged(event: { masterId: string; linkId: string; url: string; linkType: string }): void {
    if (event.linkType === 'REFERENCE') {
      this.externalInfoUrl.set(event.url);
      if (this.freshProduct()) {
        this.freshProduct.update(p => (p ? { ...p, external_info_url: event.url } : null));
      }
    } else if (event.linkType === 'MARKETPLACE') {
      this.marketplaceUrl.set(event.url);
      if (event.url) {
        this.isPublishedMarketplace.set(true);
      }
      if (this.freshProduct()) {
        this.freshProduct.update(p =>
          p ? { ...p, marketplace_url: event.url, is_published_marketplace: true } : null
        );
      }
    }
  }

  markClean(): void {
    this.initialFormSnapshot.set(this.getFormSnapshotString());
  }

  resetSnapshot(): void {
    this.initialFormSnapshot.set('');
  }
}
