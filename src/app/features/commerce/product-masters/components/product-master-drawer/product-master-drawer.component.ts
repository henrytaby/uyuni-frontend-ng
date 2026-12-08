import { CdkScrollable } from '@angular/cdk/scrolling';
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal
} from '@angular/core';

import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { Tooltip } from 'primeng/tooltip';
import {
  LucideDollarSign,
  LucideImages,
  LucideShare2,
  LucideSparkles,
  LucideTag
} from '@lucide/angular';

import { ConfigService } from '@core/config/config.service';
import { CatalogItem } from '@core/models/catalog.model';
import { LoggerService } from '@core/services/logger.service';

import { FormDrawerComponent } from '@shared/components/form-drawer/form-drawer.component';
import { CloudinaryUrlPipe } from '@shared/pipe/cloudinary-url.pipe';
import { extractApiErrorMessage } from '@shared/utils/api-error.utils';
import { buildWhatsAppProductMessage, shareOnWhatsApp } from '@shared/utils/video-embed.utils';

import { ProductMaster, ProductMasterExternalLink } from '../../models/product-master.model';
import { ProductMasterService } from '../../services/product-master.service';
import { ProductMasterFormStore } from '../../services/product-master-form.store';
import { ProductMasterCommercialTabComponent } from '../product-master-commercial-tab/product-master-commercial-tab.component';
import { ProductMasterGalleryTabComponent } from '../product-master-gallery-tab/product-master-gallery-tab.component';
import { ProductMasterMarketingTabComponent } from '../product-master-marketing-tab/product-master-marketing-tab.component';
import { ProductMasterPricingTabComponent } from '../product-master-pricing-tab/product-master-pricing-tab.component';
import { ProductMasterResearchGuideDialogComponent } from '../product-master-research-guide-dialog/product-master-research-guide-dialog.component';

/**
 * Orquestador principal (Shell) de la Ficha Maestra.
 * Envuelve `<app-form-drawer>`, gestiona la carga inicial, la navegación entre pestañas
 * y las acciones globales de persistencia (Guardar / Eliminar).
 * Provee localmente el ProductMasterFormStore para sus subcomponentes de pestaña.
 */
@Component({
  selector: 'app-product-master-drawer',
  standalone: true,
  providers: [ProductMasterFormStore],
  imports: [
    CommonModule,
    Button,
    Tooltip,
    FormDrawerComponent,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
    LucideTag,
    LucideDollarSign,
    LucideImages,
    LucideShare2,
    LucideSparkles,
    CdkScrollable,
    CloudinaryUrlPipe,
    ProductMasterCommercialTabComponent,
    ProductMasterPricingTabComponent,
    ProductMasterGalleryTabComponent,
    ProductMasterMarketingTabComponent,
    ProductMasterResearchGuideDialogComponent
  ],
  templateUrl: './product-master-drawer.component.html',
  styleUrls: ['./product-master-drawer.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductMasterDrawerComponent {
  readonly store = inject(ProductMasterFormStore);
  private readonly productMasterService = inject(ProductMasterService);
  private readonly configService = inject(ConfigService);
  private readonly logger = inject(LoggerService);
  private readonly messageService = inject(MessageService);

  // Two-way e Inputs
  readonly visible = model<boolean>(false);
  readonly product = model<ProductMaster | null>(null);
  readonly mode = model<'create' | 'edit'>('create');
  readonly initialTab = input<string>('0');
  readonly categories = input<CatalogItem[]>([]);
  readonly storageLocations = input<CatalogItem[]>([]);

  // Outputs
  readonly productSaved = output<ProductMaster>();
  readonly productDeleted = output<string>();
  readonly coverImageChanged = output<{ masterId: string; coverUrl: string | null }>();
  readonly videoLinksChanged = output<{
    masterId: string;
    videoLinks: ProductMasterExternalLink[];
    hasVideo: boolean;
  }>();

  // Estado del Shell
  readonly activeTab = signal<string>('0');
  readonly savingAction = signal<'save' | 'saveAndClose' | null>(null);
  readonly showResearchGuideDialog = signal<boolean>(false);

  readonly researchReferenceUrls = computed<string[]>(() => {
    const urls = this.store
      .referenceLinks()
      .map(link => (link.url || '').trim())
      .filter(Boolean);
    const initialUrl = (this.store.externalInfoUrl() || '').trim();
    if (initialUrl && !urls.includes(initialUrl)) {
      urls.unshift(initialUrl);
    }
    return Array.from(new Set(urls));
  });

  private lastOpenedProductId: string | null = null;
  private lastVisibleState = false;

  constructor() {
    effect(() => {
      const isVisible = this.visible();
      const currentProd = this.product();
      const currentMode = this.mode();

      if (!isVisible) {
        this.lastVisibleState = false;
        this.lastOpenedProductId = null;
        this.store.resetSnapshot();
        return;
      }

      const prodId = currentProd?.id ?? null;
      const isNewOpen = !this.lastVisibleState || this.lastOpenedProductId !== prodId;
      this.lastVisibleState = true;
      this.lastOpenedProductId = prodId;

      if (isNewOpen) {
        this.activeTab.set(this.initialTab() || '0');

        if (currentMode === 'edit' && prodId) {
          this.store.initForm(currentProd, 'edit');

          this.store.isLoadingDetails.set(true);
          this.productMasterService.getProductMasterById(prodId).subscribe({
            next: fresh => {
              this.store.applyFreshDetails(fresh);
              this.store.isLoadingDetails.set(false);
            },
            error: err => {
              this.logger.error('Error fetching authoritative product master detail', err, 'ProductMasterDrawerComponent');
              this.store.isLoadingDetails.set(false);
            }
          });
        } else {
          this.store.initForm(null, 'create');
        }
      }
    });
  }

  onTabChange(tab: string | number | undefined): void {
    if (tab !== undefined) {
      this.activeTab.set(String(tab));
    }
  }

  onDiscardChanges(): void {
    this.store.resetSnapshot();
  }

  handleCoverImageChanged(event: { masterId: string; coverUrl: string | null }): void {
    this.store.onCoverImageChanged(event.coverUrl);
    this.coverImageChanged.emit(event);
  }

  handleVideoLinksChanged(event: {
    masterId: string;
    videoLinks: ProductMasterExternalLink[];
    hasVideo: boolean;
  }): void {
    this.videoLinksChanged.emit(event);
  }

  shareMasterOnWhatsApp(): void {
    const master = this.store.shareSummary();
    const videoUrl = this.store.primaryVideoLink()?.url ?? null;
    const catalogUrl = this.configService.publicCatalogUrl || null;

    if (videoUrl && /^https?:\/\//i.test(videoUrl)) {
      shareOnWhatsApp(master, videoUrl, catalogUrl);
      return;
    }

    const message = buildWhatsAppProductMessage(master, null, catalogUrl);
    if (!message) return;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }

  saveProduct(closeAfterSave = false): void {
    if (this.store.isSubmitting()) {
      return;
    }

    if (!this.store.isFormValid()) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Formulario Incompleto',
        detail: 'Por favor, revise los campos obligatorios antes de continuar.'
      });
      return;
    }

    this.savingAction.set(closeAfterSave ? 'saveAndClose' : 'save');
    this.store.isSubmitting.set(true);

    if (this.store.mode() === 'create') {
      const payload = this.store.buildCreatePayload();

      this.productMasterService.createProductMaster(payload).subscribe({
        next: created => {
          this.store.isSubmitting.set(false);
          this.savingAction.set(null);
          this.messageService.add({
            severity: 'success',
            summary: 'Ficha Creada',
            detail: `Ficha maestra #${created.item_number} "${created.name}" creada exitosamente.`
          });

          if (closeAfterSave) {
            this.store.resetSnapshot();
            this.visible.set(false);
            this.productSaved.emit(created);
          } else {
            // Permanece abierto y pasa automáticamente a modo edición para continuar o subir fotos
            this.lastVisibleState = true;
            this.lastOpenedProductId = created.id;
            this.store.initForm(created, 'edit');
            this.store.markClean();
            this.mode.set('edit');
            this.product.set(created);
            this.productSaved.emit(created);
          }
        },
        error: err => {
          this.store.isSubmitting.set(false);
          this.savingAction.set(null);
          this.logger.error('Error creating product master', err, 'ProductMasterDrawerComponent');
          const detail = extractApiErrorMessage(err, 'No se pudo crear la ficha maestra.');
          this.messageService.add({
            severity: 'error',
            summary: 'Error al Crear',
            detail
          });
        }
      });
    } else {
      const id = this.store.currentProduct()?.id;
      if (!id) {
        this.store.isSubmitting.set(false);
        this.savingAction.set(null);
        return;
      }

      const payload = this.store.buildUpdatePayload();

      this.productMasterService.updateProductMaster(id, payload).subscribe({
        next: updated => {
          this.store.isSubmitting.set(false);
          this.savingAction.set(null);
          this.messageService.add({
            severity: 'success',
            summary: 'Ficha Actualizada',
            detail: `Los cambios en la ficha maestra #${updated.item_number} se guardaron exitosamente.`
          });
          this.productSaved.emit(updated);
          this.store.markClean();

          if (closeAfterSave) {
            this.visible.set(false);
          } else {
            // Actualiza el producto actual conservando la vista activa y mostrando "Todo guardado"
            this.lastVisibleState = true;
            this.lastOpenedProductId = updated.id;
            this.product.set(updated);
            if (this.store.freshProduct()) {
              this.store.freshProduct.set(updated);
            } else {
              this.store.rawProduct.set(updated);
            }
          }
        },
        error: err => {
          this.store.isSubmitting.set(false);
          this.savingAction.set(null);
          this.logger.error('Error updating product master', err, 'ProductMasterDrawerComponent');
          const detail = extractApiErrorMessage(
            err,
            'Ocurrió un error al actualizar la ficha maestra.'
          );
          this.messageService.add({
            severity: 'error',
            summary: 'Error al Guardar',
            detail
          });
        }
      });
    }
  }

  executeDelete(): void {
    const prod = this.store.currentProduct();
    if (!prod) return;

    this.store.isSubmitting.set(true);
    this.productMasterService.deleteProductMaster(prod.id).subscribe({
      next: () => {
        this.store.isSubmitting.set(false);
        this.messageService.add({
          severity: 'success',
          summary: 'Ficha Eliminada',
          detail: `La ficha maestra #${prod.item_number} fue eliminada exitosamente.`
        });
        this.productDeleted.emit(prod.id);
        this.visible.set(false);
      },
      error: err => {
        this.store.isSubmitting.set(false);
        this.logger.error('Error deleting product master', err, 'ProductMasterDrawerComponent');
        const detail = extractApiErrorMessage(err, 'No se pudo eliminar la ficha maestra.');
        this.messageService.add({
          severity: 'error',
          summary: 'Error al Eliminar',
          detail
        });
      }
    });
  }
}
