import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray
} from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ConfirmationService, MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Tooltip } from 'primeng/tooltip';
import {
  LucideArrowDown,
  LucideArrowUp,
  LucideCheck,
  LucideCircleQuestionMark,
  LucideCopy,
  LucideExternalLink,
  LucideEye,
  LucideGlobe,
  LucideGripVertical,
  LucideInfo,
  LucideLink,
  LucideLock,
  LucidePencil,
  LucidePlay,
  LucideStar,
  LucideStore,
  LucideTrash2,
  LucideVideo,
  LucideX
} from '@lucide/angular';

import { LoggerService } from '@core/services/logger.service';

import { VideoPreviewDialogComponent } from '@shared/components/video-preview-dialog/video-preview-dialog.component';
import { extractApiErrorMessage } from '@shared/utils/api-error.utils';
import { isSafeExternalUrl, ProductWhatsAppShareData, VideoEmbedLink } from '@shared/utils/video-embed.utils';

import {
  ExternalLinkType,
  ProductLinkPortal,
  ProductMasterExternalLink
} from '../../models/product-master.model';
import { ProductMasterService } from '../../services/product-master.service';

interface PortalBadgeInfo {
  name: string;
  badgeClass: string;
  iconClass?: string;
}

@Component({
  selector: 'app-product-master-links',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    Button,
    InputText,
    Tooltip,
    VideoPreviewDialogComponent,
    LucideArrowDown,
    LucideArrowUp,
    LucideCheck,
    LucideCircleQuestionMark,
    LucideCopy,
    LucideExternalLink,
    LucideEye,
    LucideGlobe,
    LucideGripVertical,
    LucideInfo,
    LucideLink,
    LucideLock,
    LucidePencil,
    LucidePlay,
    LucideStar,
    LucideStore,
    LucideTrash2,
    LucideVideo,
    LucideX
  ],
  templateUrl: './product-master-links.component.html',
  styleUrl: './product-master-links.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductMasterLinksComponent {
  private readonly productMasterService = inject(ProductMasterService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);
  private readonly logger = inject(LoggerService);

  // Inputs
  readonly masterId = input<string | null>(null);
  readonly linkType = input<ExternalLinkType>('REFERENCE');
  readonly title = input<string>('Fuentes de Referencia & Proveedores');
  readonly subtitle = input<string>('Especificaciones técnicas, catálogos del fabricante y proveedores mayoristas');
  readonly mode = input<'create' | 'edit'>('edit');
  readonly productInfo = input<ProductWhatsAppShareData | null>(null);
  readonly catalogUrl = input<string | null>(null);

  // Two-way bindings
  readonly links = model<ProductMasterExternalLink[]>([]);
  readonly initialUrl = model<string>('');

  // Outputs
  readonly primaryChanged = output<{ masterId: string; linkId: string; url: string; linkType: string }>();
  readonly linkAdded = output<ProductMasterExternalLink>();
  readonly linkDeleted = output<string>();

  // State
  readonly newUrl = signal<string>('');
  readonly newLabel = signal<string>('');
  readonly newIsPublic = signal<boolean>(true);
  readonly isSubmitting = signal<boolean>(false);
  readonly isReordering = signal<boolean>(false);
  readonly copiedLinkId = signal<string | null>(null);
  readonly previewVideoLink = signal<VideoEmbedLink | null>(null);
  readonly showVideoGuide = signal<boolean>(false);

  // Edición en línea
  readonly editingLinkId = signal<string | null>(null);
  readonly editUrl = signal<string>('');
  readonly editLabel = signal<string>('');
  readonly editIsPublic = signal<boolean>(true);
  readonly isSubmittingEdit = signal<boolean>(false);

  readonly isReference = computed(() => this.linkType() === 'REFERENCE');
  readonly isMarketplace = computed(() => this.linkType() === 'MARKETPLACE');
  readonly isVideo = computed(() => this.linkType() === 'VIDEO');
  readonly supportsPublicToggle = computed(() => this.isReference() || this.isVideo());

  readonly sortedLinks = computed(() => {
    return [...this.links()].sort((a, b) => {
      const orderDiff = (a.sort_order ?? 0) - (b.sort_order ?? 0);
      if (orderDiff !== 0) return orderDiff;
      if (a.is_primary && !b.is_primary) return -1;
      if (!a.is_primary && b.is_primary) return 1;
      return 0;
    });
  });

  readonly canReorder = computed(
    () => this.mode() === 'edit' && Boolean(this.masterId()) && this.sortedLinks().length > 1 && !this.editingLinkId()
  );

  /**
   * Agrega un nuevo enlace, publicación o video
   */
  addLink(): void {
    const rawUrl = this.newUrl().trim();
    if (!rawUrl) return;

    const prodId = this.masterId();
    if (!prodId) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Ficha No Guardada',
        detail: 'Debe guardar la ficha maestra antes de registrar múltiples enlaces.'
      });
      return;
    }

    this.isSubmitting.set(true);

    this.productMasterService
      .addExternalLink(prodId, {
        url: rawUrl,
        link_type: this.linkType(),
        label: this.newLabel().trim() || null,
        is_public: this.supportsPublicToggle() ? this.newIsPublic() : true
      })
      .subscribe({
        next: createdLink => {
          this.logger.info('External link added successfully', { id: createdLink.id }, 'ProductMasterLinksComponent');

          const current = this.links();
          if (createdLink.is_primary) {
            this.links.set([
              createdLink,
              ...current.map(l => ({ ...l, is_primary: false }))
            ]);
            this.primaryChanged.emit({
              masterId: prodId,
              linkId: createdLink.id,
              url: createdLink.url,
              linkType: this.linkType()
            });
          } else {
            this.links.set([...current, createdLink]);
          }

          this.linkAdded.emit(createdLink);

          this.messageService.add({
            severity: 'success',
            summary: this.isVideo()
              ? 'Video Registrado'
              : this.isMarketplace()
                ? 'Publicación Registrada'
                : 'Enlace Registrado',
            detail: `${createdLink.label || (this.isVideo() ? 'Video' : 'Enlace')} agregado exitosamente.`
          });

          this.newUrl.set('');
          this.newLabel.set('');
          this.newIsPublic.set(true);
          this.isSubmitting.set(false);
        },
        error: err => {
          this.logger.error('Error adding external link', err, 'ProductMasterLinksComponent');
          this.messageService.add({
            severity: 'error',
            summary: 'Error al Registrar',
            detail: extractApiErrorMessage(err, 'No se pudo registrar el enlace.')
          });
          this.isSubmitting.set(false);
        }
      });
  }

  /**
   * Abre el visor embebido seguro para previsualizar el video seleccionado
   */
  openVideoPreview(link: ProductMasterExternalLink): void {
    this.previewVideoLink.set(link);
  }

  /**
   * Muestra u oculta la mini-guía de formatos y prioridad para agregar videos
   */
  toggleVideoGuide(): void {
    this.showVideoGuide.update(v => !v);
  }

  /**
   * Reordena elementos mediante Drag & Drop de CDK
   */
  onLinkDrop(event: CdkDragDrop<ProductMasterExternalLink[]>): void {
    if (!this.canReorder() || event.previousIndex === event.currentIndex) return;
    this.reorderLinks(event.previousIndex, event.currentIndex);
  }

  /**
   * Mueve un enlace hacia arriba (-1) o hacia abajo (+1) y persiste el nuevo orden
   */
  moveLink(index: number, direction: -1 | 1): void {
    if (!this.canReorder()) return;
    const targetIndex = index + direction;
    this.reorderLinks(index, targetIndex);
  }

  private reorderLinks(fromIndex: number, toIndex: number): void {
    const prodId = this.masterId();
    const list = this.sortedLinks();
    if (
      !prodId ||
      this.isReordering() ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= list.length ||
      toIndex >= list.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    const previousLinks = [...this.links()];
    const reorderedList = [...list];
    moveItemInArray(reorderedList, fromIndex, toIndex);

    const updatedItems = reorderedList.map((item, idx) => ({
      ...item,
      sort_order: idx + 1
    }));

    const payload = updatedItems.map(item => ({
      id: item.id,
      sort_order: item.sort_order
    }));

    this.links.set(updatedItems);
    this.isReordering.set(true);

    this.productMasterService.reorderExternalLinks(prodId, payload).subscribe({
      next: confirmedLinks => {
        const currentType = this.linkType();
        const matching = (confirmedLinks || []).filter(item => item.link_type === currentType);
        if (matching.length > 0) {
          this.links.set(matching);
        }
        this.isReordering.set(false);
        this.messageService.add({
          severity: 'info',
          summary: 'Orden Actualizado',
          detail: 'Se guardó el nuevo orden de la lista.',
          life: 2000
        });
      },
      error: err => {
        this.links.set(previousLinks);
        this.isReordering.set(false);
        this.logger.error('Error reordering external links', err, 'ProductMasterLinksComponent');
        this.messageService.add({
          severity: 'error',
          summary: 'Error al Reordenar',
          detail: extractApiErrorMessage(err, 'No se pudo guardar el nuevo orden.')
        });
      }
    });
  }

  /**
   * Inicia la edición en línea de un enlace, publicación o video existente
   */
  startEdit(link: ProductMasterExternalLink): void {
    this.editingLinkId.set(link.id);
    this.editUrl.set(link.url);
    this.editLabel.set(link.label || '');
    this.editIsPublic.set(link.is_public);
  }

  /**
   * Cancela la edición en línea y descarta cambios no guardados
   */
  cancelEdit(): void {
    this.editingLinkId.set(null);
    this.editUrl.set('');
    this.editLabel.set('');
    this.editIsPublic.set(true);
  }

  /**
   * Guarda las modificaciones de URL, etiqueta o visibilidad de un enlace
   */
  saveEdit(link: ProductMasterExternalLink): void {
    const rawUrl = this.editUrl().trim();
    if (!rawUrl) {
      this.messageService.add({
        severity: 'warn',
        summary: 'URL requerida',
        detail: 'La dirección URL no puede estar vacía.'
      });
      return;
    }

    const trimmedLabel = this.editLabel().trim() || null;
    const isPub = this.supportsPublicToggle() ? this.editIsPublic() : true;
    const prodId = this.masterId();

    // Modo creación (sin guardar en base de datos aún): actualización en memoria
    if (!prodId) {
      const updatedList = this.links().map(item => {
        if (item.id === link.id) {
          return {
            ...item,
            url: rawUrl,
            label: trimmedLabel,
            is_public: isPub
          };
        }
        return item;
      });

      this.links.set(updatedList);
      if (link.is_primary) {
        this.primaryChanged.emit({
          masterId: '',
          linkId: link.id,
          url: rawUrl,
          linkType: this.linkType()
        });
      }

      this.cancelEdit();
      this.messageService.add({
        severity: 'success',
        summary: this.isVideo()
          ? 'Video Modificado'
          : this.isMarketplace()
            ? 'Publicación Modificada'
            : 'Enlace Modificado',
        detail: 'Los datos fueron actualizados en la lista.'
      });
      return;
    }

    // Modo edición (registro persistido en BD)
    this.isSubmittingEdit.set(true);
    this.productMasterService
      .updateExternalLink(prodId, link.id, {
        url: rawUrl,
        label: trimmedLabel,
        is_public: isPub
      })
      .subscribe({
        next: updated => {
          this.logger.info('External link updated successfully', { id: updated.id }, 'ProductMasterLinksComponent');

          const updatedList = this.links().map(item => (item.id === updated.id ? updated : item));
          this.links.set(updatedList);

          if (updated.is_primary) {
            this.primaryChanged.emit({
              masterId: prodId,
              linkId: updated.id,
              url: updated.url,
              linkType: this.linkType()
            });
          }

          this.cancelEdit();
          this.isSubmittingEdit.set(false);

          this.messageService.add({
            severity: 'success',
            summary: this.isVideo()
              ? 'Video Actualizado'
              : this.isMarketplace()
                ? 'Publicación Actualizada'
                : 'Enlace Actualizado',
            detail: 'Los cambios fueron guardados exitosamente.'
          });
        },
        error: err => {
          this.logger.error('Error updating external link', err, 'ProductMasterLinksComponent');
          this.isSubmittingEdit.set(false);
          this.messageService.add({
            severity: 'error',
            summary: 'Error al Modificar',
            detail: extractApiErrorMessage(
              err,
              'No se pudieron guardar las modificaciones del enlace.'
            )
          });
        }
      });
  }

  /**
   * Designa un enlace como principal de su categoría
   */
  setAsPrimary(link: ProductMasterExternalLink): void {
    const prodId = this.masterId();
    if (!prodId || link.is_primary) return;

    this.productMasterService.setPrimaryExternalLink(prodId, link.id).subscribe({
      next: updated => {
        this.logger.info('Primary external link set', { id: link.id }, 'ProductMasterLinksComponent');

        this.links.set(
          this.links().map(item => ({
            ...item,
            is_primary: item.id === updated.id
          }))
        );

        this.primaryChanged.emit({
          masterId: prodId,
          linkId: updated.id,
          url: updated.url,
          linkType: this.linkType()
        });

        this.messageService.add({
          severity: 'success',
          summary: this.isVideo()
            ? 'Video Principal'
            : this.isMarketplace()
              ? 'Publicación Principal'
              : 'Referencia Principal',
          detail: 'El registro se estableció como principal exitosamente.'
        });
      },
      error: err => {
        this.logger.error('Error setting primary link', err, 'ProductMasterLinksComponent');
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo actualizar el enlace principal.'
        });
      }
    });
  }

  /**
   * Cambia la visibilidad pública de un enlace o video
   */
  togglePublicVisibility(link: ProductMasterExternalLink): void {
    const prodId = this.masterId();
    if (!prodId) return;

    const newPublic = !link.is_public;

    this.productMasterService
      .updateExternalLink(prodId, link.id, { is_public: newPublic })
      .subscribe({
        next: updated => {
          this.logger.info(
            'Link public visibility updated',
            { id: link.id, is_public: newPublic },
            'ProductMasterLinksComponent'
          );

          this.links.set(
            this.links().map(item => (item.id === updated.id ? { ...item, is_public: updated.is_public } : item))
          );

          this.messageService.add({
            severity: 'info',
            summary: 'Visibilidad Actualizada',
            detail: newPublic
              ? `${this.isVideo() ? 'El video' : 'El enlace'} ahora es visible en el catálogo público.`
              : `${this.isVideo() ? 'El video' : 'El enlace'} quedó como privado (oculto en catálogo web).`
          });
        },
        error: err => {
          this.logger.error('Error toggling link visibility', err, 'ProductMasterLinksComponent');
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No se pudo actualizar la visibilidad.'
          });
        }
      });
  }

  /**
   * Confirma y elimina un enlace externo (previene borrados accidentales)
   */
  confirmDelete(link: ProductMasterExternalLink): void {
    const prodId = this.masterId();
    const deleteHeader = this.isVideo()
      ? 'Eliminar Video'
      : this.isMarketplace()
        ? 'Eliminar Publicación'
        : 'Eliminar Enlace de Referencia';

    // Modo creación (sin ID persistido aún): confirma y remueve de la lista en memoria
    if (!prodId) {
      this.confirmationService.confirm({
        header: deleteHeader,
        message: `¿Estás seguro de que deseas eliminar este registro (${link.label || link.url})?`,
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Eliminar',
        rejectLabel: 'Cancelar',
        acceptButtonProps: {
          severity: 'danger'
        },
        rejectButtonProps: {
          severity: 'secondary',
          outlined: true
        },
        accept: () => {
          const remaining = this.links().filter(item => item.id !== link.id);
          this.links.set(remaining);
          this.messageService.add({
            severity: 'info',
            summary: 'Registro Removido',
            detail: 'El registro fue quitado de la lista.'
          });
        }
      });
      return;
    }

    // Modo edición (enlace persistido en BD): confirmación modal con protección de primario
    this.confirmationService.confirm({
      header: deleteHeader,
      message: `¿Estás seguro de que deseas eliminar "${link.label || link.url}"? Esta acción no se puede deshacer.${
        link.is_primary
          ? ` Si era el ${this.isVideo() ? 'video' : 'enlace'} principal, el sistema designará automáticamente el siguiente disponible.`
          : ''
      }`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonProps: {
        severity: 'danger'
      },
      rejectButtonProps: {
        severity: 'secondary',
        outlined: true
      },
      accept: () => {
        this.productMasterService.deleteExternalLink(prodId, link.id).subscribe({
          next: () => {
            this.logger.info('External link deleted', { id: link.id }, 'ProductMasterLinksComponent');

            const remaining = this.links().filter(item => item.id !== link.id);
            if (link.is_primary && remaining.length > 0) {
              remaining[0] = { ...remaining[0], is_primary: true };
              this.primaryChanged.emit({
                masterId: prodId,
                linkId: remaining[0].id,
                url: remaining[0].url,
                linkType: this.linkType()
              });
            } else if (remaining.length === 0) {
              this.primaryChanged.emit({
                masterId: prodId,
                linkId: '',
                url: '',
                linkType: this.linkType()
              });
            }

            this.links.set(remaining);
            this.linkDeleted.emit(link.id);

            this.messageService.add({
              severity: 'success',
              summary: this.isVideo() ? 'Video Eliminado' : 'Enlace Eliminado',
              detail: 'El registro fue removido exitosamente.'
            });
          },
          error: err => {
            this.logger.error('Error deleting external link', err, 'ProductMasterLinksComponent');
            this.messageService.add({
              severity: 'error',
              summary: 'Error al Eliminar',
              detail: 'No se pudo eliminar el registro.'
            });
          }
        });
      }
    });
  }

  /**
   * Copia la URL al portapapeles con feedback temporal
   */
  copyUrl(url: string, id: string): void {
    if (!navigator?.clipboard) return;

    navigator.clipboard.writeText(url).then(() => {
      this.copiedLinkId.set(id);
      setTimeout(() => {
        if (this.copiedLinkId() === id) {
          this.copiedLinkId.set(null);
        }
      }, 2000);
    });
  }

  isSafeUrl(url: string | null | undefined): boolean {
    return isSafeExternalUrl(url);
  }

  getVideoPlayerBadge(link: ProductMasterExternalLink): { label: string; badgeClass: string } | null {
    if (!this.isVideo()) return null;
    switch (link.player_type) {
      case 'HTML5_VIDEO':
        return {
          label: 'Video HTML5',
          badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
        };
      case 'EMBED_IFRAME':
        return {
          label: 'Embebido',
          badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200 dark:border-sky-800'
        };
      case 'EXTERNAL_ONLY':
        return {
          label: 'Solo externo',
          badgeClass: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border-gray-200 dark:border-gray-700'
        };
      default:
        return null;
    }
  }

  /**
   * Obtiene la configuración visual (badge y nombre) según el portal detectado
   */
  getPortalInfo(portal: ProductLinkPortal): PortalBadgeInfo {
    const p = (portal || '').toUpperCase();
    switch (p) {
      case 'FACEBOOK':
        return {
          name: 'Facebook',
          badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
          iconClass: 'pi pi-facebook'
        };
      case 'AMAZON':
        return {
          name: 'Amazon',
          badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
          iconClass: 'pi pi-shopping-bag'
        };
      case 'EBAY':
        return {
          name: 'eBay',
          badgeClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
          iconClass: 'pi pi-shopping-bag'
        };
      case 'ALIEXPRESS':
        return {
          name: 'AliExpress',
          badgeClass: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
          iconClass: 'pi pi-shopping-bag'
        };
      case 'ALIBABA':
        return {
          name: 'Alibaba',
          badgeClass: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
          iconClass: 'pi pi-shopping-bag'
        };
      case 'MERCADOLIBRE':
        return {
          name: 'MercadoLibre',
          badgeClass: 'bg-yellow-500/10 text-yellow-800 dark:text-yellow-400 border-yellow-500/20',
          iconClass: 'pi pi-shopping-bag'
        };
      case 'YOUTUBE':
        return {
          name: 'YouTube',
          badgeClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
          iconClass: 'pi pi-youtube'
        };
      case 'TIKTOK':
        return {
          name: 'TikTok',
          badgeClass: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/20',
          iconClass: 'pi pi-tiktok'
        };
      case 'INSTAGRAM':
        return {
          name: 'Instagram',
          badgeClass: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20',
          iconClass: 'pi pi-instagram'
        };
      case 'VIMEO':
        return {
          name: 'Vimeo',
          badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/20',
          iconClass: 'pi pi-video'
        };
      case 'WHATSAPP':
        return {
          name: 'WhatsApp',
          badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
          iconClass: 'pi pi-whatsapp'
        };
      case 'SHEIN':
        return {
          name: 'SHEIN',
          badgeClass: 'bg-zinc-800/10 text-zinc-800 dark:text-zinc-200 border-zinc-800/20',
          iconClass: 'pi pi-shopping-bag'
        };
      case 'TEMU':
        return {
          name: 'Temu',
          badgeClass: 'bg-orange-600/10 text-orange-600 dark:text-orange-400 border-orange-600/20',
          iconClass: 'pi pi-shopping-bag'
        };
      default:
        return {
          name: portal || (this.isVideo() ? 'Video' : 'Web'),
          badgeClass: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/20',
          iconClass: this.isVideo() ? 'pi pi-video' : 'pi pi-globe'
        };
    }
  }
}
