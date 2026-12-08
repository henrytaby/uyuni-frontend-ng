import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  signal,
  TemplateRef
} from '@angular/core';

import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { Tooltip } from 'primeng/tooltip';
import {
  LucideChevronLeft,
  LucideChevronRight,
  LucideExternalLink,
  LucideImageOff,
  LucideLoaderCircle
} from '@lucide/angular';

import { MediaGalleryItem } from '@shared/models/media-gallery.model';
import { CloudinaryUrlPipe } from '@shared/pipe/cloudinary-url.pipe';

@Component({
  selector: 'app-media-preview-dialog',
  standalone: true,
  imports: [
    CommonModule,
    Dialog,
    Button,
    Tooltip,
    CloudinaryUrlPipe,
    LucideChevronLeft,
    LucideChevronRight,
    LucideExternalLink,
    LucideLoaderCircle,
    LucideImageOff
  ],
  templateUrl: './media-preview-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'onWindowKeydown($event)'
  }
})
export class MediaPreviewDialogComponent<T extends MediaGalleryItem = MediaGalleryItem> {
  readonly items = input<T[]>([]);
  readonly previewItem = model<T | null>(null);
  readonly title = input<string>('Vista Previa de Fotografía');
  readonly subtitle = input<string | null>(null);
  readonly entityName = input<string>('');
  readonly defaultBaseName = input<string>('fotografia');
  readonly isLoadingList = input<boolean>(false);
  readonly handleKeyboard = input<boolean>(true);
  readonly actionsTemplate = input<TemplateRef<{ $implicit: T }> | null>(null);

  readonly isImageLoading = model<boolean>(true);
  readonly hasImageError = model<boolean>(false);
  readonly isDownloadingImage = signal<boolean>(false);

  readonly previewIndex = computed(() => {
    const current = this.previewItem();
    if (!current) return -1;
    const list = this.items();
    const byId = list.findIndex(item => item.id === current.id);
    if (byId >= 0) return byId;
    return list.findIndex(item => item.url === current.url);
  });

  readonly hasPreviousPreview = computed(() => this.previewIndex() > 0);
  readonly hasNextPreview = computed(() => {
    const idx = this.previewIndex();
    return idx >= 0 && idx < this.items().length - 1;
  });
  readonly isFirstPreview = computed(() => this.previewIndex() === 0);
  readonly isLastPreview = computed(() => {
    const idx = this.previewIndex();
    const total = this.items().length;
    return total > 0 && idx === total - 1;
  });

  openPreview(item: T): void {
    const currentUrl = this.previewItem()?.url;
    this.isImageLoading.set(currentUrl !== item.url);
    this.hasImageError.set(false);
    this.previewItem.set(item);
  }

  showPreviousPreview(): void {
    if (!this.hasPreviousPreview()) return;
    const prevItem = this.items()[this.previewIndex() - 1];
    if (prevItem) {
      this.openPreview(prevItem);
    }
  }

  showNextPreview(): void {
    if (!this.hasNextPreview()) return;
    const nextItem = this.items()[this.previewIndex() + 1];
    if (nextItem) {
      this.openPreview(nextItem);
    }
  }

  closePreview(): void {
    this.previewItem.set(null);
    this.isImageLoading.set(true);
    this.hasImageError.set(false);
  }

  onModalImageLoaded(): void {
    this.isImageLoading.set(false);
    this.hasImageError.set(false);
  }

  onModalImageError(): void {
    this.isImageLoading.set(false);
    this.hasImageError.set(true);
  }

  onPreviewVisibleChange(isVisible: boolean): void {
    if (!isVisible) {
      this.closePreview();
    }
  }

  onWindowKeydown(event: KeyboardEvent): void {
    if (!this.handleKeyboard() || this.previewItem() === null) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.showPreviousPreview();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.showNextPreview();
    }
  }

  formatBytes(bytes: number | null | undefined): string {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  async downloadSingleImage(item: T): Promise<void> {
    if (!item?.url) return;

    const name = this.entityName() || this.defaultBaseName();
    const cleanTitle = (item.title || name)
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const extension = (item.format || 'jpg').toLowerCase().replace(/^\./, '');
    const targetFilename = `${cleanTitle || 'fotografia'}.${extension}`;

    this.isDownloadingImage.set(true);

    try {
      const response = await fetch(item.url);
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = targetFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    } catch {
      let downloadUrl = item.url;
      if (downloadUrl.includes('res.cloudinary.com') && downloadUrl.includes('/upload/')) {
        downloadUrl = downloadUrl.replace('/upload/', `/upload/fl_attachment:${cleanTitle}/`);
      }
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = targetFilename;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      this.isDownloadingImage.set(false);
    }
  }
}
