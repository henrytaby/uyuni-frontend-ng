import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';

import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { Tooltip } from 'primeng/tooltip';
import {
  LucideCheck,
  LucideCopy,
  LucideExternalLink,
  LucideEye,
  LucideLock,
  LucideVideo
} from '@lucide/angular';

import { VideoPlayerComponent } from '@shared/components/video-player/video-player.component';
import {
  isSafeExternalUrl,
  ProductWhatsAppShareData,
  resolveVideoPlaybackMode,
  shareOnWhatsApp as shareVideoOnWhatsApp,
  VideoEmbedLink
} from '@shared/utils/video-embed.utils';

@Component({
  selector: 'app-video-preview-dialog',
  standalone: true,
  imports: [
    CommonModule,
    Button,
    Dialog,
    Tooltip,
    VideoPlayerComponent,
    LucideVideo,
    LucideExternalLink,
    LucideCopy,
    LucideCheck,
    LucideEye,
    LucideLock
  ],
  templateUrl: './video-preview-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VideoPreviewDialogComponent {
  readonly video = model<VideoEmbedLink | null>(null);
  readonly product = input<ProductWhatsAppShareData | null>(null);
  readonly catalogUrl = input<string | null>(null);
  readonly copied = signal<boolean>(false);

  readonly dialogTitle = computed<string>(() => {
    const v = this.video();
    if (!v) return 'Vista Previa de Video';
    return v.label?.trim() || `Video (${v.portal || 'Externo'})`;
  });

  readonly effectiveModeLabel = computed<string>(() => {
    const mode = resolveVideoPlaybackMode(this.video());
    switch (mode) {
      case 'HTML5_VIDEO':
        return 'Video HTML5';
      case 'EMBED_IFRAME':
        return 'Reproductor Seguro';
      default:
        return 'Enlace Externo';
    }
  });

  readonly safeExternalHref = computed<string | null>(() => {
    const url = this.video()?.url?.trim();
    return isSafeExternalUrl(url) ? url! : null;
  });

  onVisibleChange(isVisible: boolean): void {
    if (!isVisible) {
      this.copied.set(false);
      this.video.set(null);
    }
  }

  copyVideoUrl(url: string): void {
    if (!navigator?.clipboard) return;
    navigator.clipboard.writeText(url).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    });
  }

  shareOnWhatsApp(): void {
    const currentVideo = this.video();
    const videoUrl = this.safeExternalHref();
    if (!currentVideo || !videoUrl) return;

    const shareMaster: ProductWhatsAppShareData = this.product() ?? {
      name: currentVideo.label?.trim() || 'Video del Producto'
    };

    shareVideoOnWhatsApp(shareMaster, videoUrl, this.catalogUrl());
  }
}
