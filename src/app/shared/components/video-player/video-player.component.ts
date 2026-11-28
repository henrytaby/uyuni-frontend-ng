import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

import { LucideExternalLink, LucideShieldAlert, LucideVideo } from '@lucide/angular';

import {
  isAllowedVideoEmbedUrl,
  isSafeExternalUrl,
  isVerticalVideoFormat,
  resolveVideoPlaybackMode,
  VideoEmbedLink,
  VideoEmbedPlayerType
} from '@shared/utils/video-embed.utils';

@Component({
  selector: 'app-video-player',
  standalone: true,
  imports: [CommonModule, LucideExternalLink, LucideShieldAlert, LucideVideo],
  templateUrl: './video-player.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VideoPlayerComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly link = input.required<VideoEmbedLink>();

  readonly playbackMode = computed<VideoEmbedPlayerType>(() => {
    return resolveVideoPlaybackMode(this.link());
  });

  readonly isVertical = computed<boolean>(() => {
    return isVerticalVideoFormat(this.link());
  });

  readonly videoSrc = computed<string | null>(() => {
    const current = this.link();
    if (this.playbackMode() !== 'HTML5_VIDEO') return null;
    return isSafeExternalUrl(current.embed_url) ? current.embed_url!.trim() : null;
  });

  readonly safeEmbedUrl = computed<SafeResourceUrl | null>(() => {
    const current = this.link();
    if (this.playbackMode() !== 'EMBED_IFRAME') return null;
    const rawEmbed = current.embed_url?.trim();
    if (!isAllowedVideoEmbedUrl(rawEmbed)) {
      return null;
    }
    return this.sanitizer.bypassSecurityTrustResourceUrl(rawEmbed!);
  });

  readonly safeExternalHref = computed<string | null>(() => {
    const rawUrl = this.link().url?.trim();
    return isSafeExternalUrl(rawUrl) ? rawUrl! : null;
  });

  readonly iframeTitle = computed<string>(() => {
    const current = this.link();
    return current.label?.trim() || `Video de producto (${current.portal || 'Externo'})`;
  });
}
