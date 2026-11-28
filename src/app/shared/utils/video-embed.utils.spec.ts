import {
  buildWhatsAppProductMessage,
  isAllowedVideoEmbedUrl,
  isSafeExternalUrl,
  isVerticalVideoFormat,
  resolveVideoPlaybackMode,
  shareOnWhatsApp,
  shareProductWithVideo
} from './video-embed.utils';

describe('video-embed.utils', () => {
  describe('isAllowedVideoEmbedUrl (strict HTTPS allow-list)', () => {
    it('should allow valid URLs from the 5 trusted HTTPS embed prefixes', () => {
      expect(isAllowedVideoEmbedUrl('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toBe(true);
      expect(isAllowedVideoEmbedUrl('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0')).toBe(true);
      expect(isAllowedVideoEmbedUrl('https://www.tiktok.com/embed/v2/7321456789012345678')).toBe(true);
      expect(isAllowedVideoEmbedUrl('https://www.instagram.com/reel/CxYz12345/embed')).toBe(true);
      expect(isAllowedVideoEmbedUrl('https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Fvideo')).toBe(true);
      expect(isAllowedVideoEmbedUrl('https://player.vimeo.com/video/123456789')).toBe(true);
    });

    it('should reject non-HTTPS, XSS schemes, untrusted domains and bypass attempts', () => {
      expect(isAllowedVideoEmbedUrl(null)).toBe(false);
      expect(isAllowedVideoEmbedUrl(undefined)).toBe(false);
      expect(isAllowedVideoEmbedUrl('')).toBe(false);
      expect(isAllowedVideoEmbedUrl('   ')).toBe(false);
      expect(isAllowedVideoEmbedUrl('javascript:alert(1)')).toBe(false);
      expect(isAllowedVideoEmbedUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
      expect(isAllowedVideoEmbedUrl('http://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toBe(false);
      expect(isAllowedVideoEmbedUrl('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe(false);
      expect(isAllowedVideoEmbedUrl('https://evil.com/https://www.youtube-nocookie.com/embed/123')).toBe(false);
      expect(isAllowedVideoEmbedUrl('https://www.facebook.com/plugins/video.php.evil/123')).toBe(false);
      expect(isAllowedVideoEmbedUrl('https://www.youtube-nocookie.com/embed/../watch?v=1')).toBe(false);
      expect(isAllowedVideoEmbedUrl('https://www.youtube-nocookie.com/embed/%2e%2e/watch')).toBe(false);
      expect(isAllowedVideoEmbedUrl('https://user:pass@www.youtube-nocookie.com/embed/abc')).toBe(false);
      expect(isAllowedVideoEmbedUrl('https://www.youtube-nocookie.com:8443/embed/abc')).toBe(false);
      expect(isAllowedVideoEmbedUrl('https://www.youtube-nocookie.com/embed/')).toBe(false);
      expect(isAllowedVideoEmbedUrl('https://www.instagram.com/')).toBe(false);
      expect(isAllowedVideoEmbedUrl('https://player.vimeo.com/video/')).toBe(false);
      expect(isAllowedVideoEmbedUrl('https://www.youtube-nocookie.com/embed/abc\nmalicious')).toBe(false);
    });
  });

  describe('isSafeExternalUrl', () => {
    it('should allow http and https URLs without credentials', () => {
      expect(isSafeExternalUrl('https://www.youtube.com/watch?v=abc')).toBe(true);
      expect(isSafeExternalUrl('http://localhost:8000/video.mp4')).toBe(true);
    });

    it('should reject javascript, data, file schemes and malformed URLs', () => {
      expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false);
      expect(isSafeExternalUrl('data:text/html;base64,abc')).toBe(false);
      expect(isSafeExternalUrl('https://user:secret@example.com/v.mp4')).toBe(false);
      expect(isSafeExternalUrl('not-a-url')).toBe(false);
      expect(isSafeExternalUrl('')).toBe(false);
    });
  });

  describe('resolveVideoPlaybackMode', () => {
    it('should resolve HTML5_VIDEO when embed_url is a safe media URL', () => {
      expect(
        resolveVideoPlaybackMode({
          url: 'https://cdn.example.com/demo.mp4',
          embed_url: 'https://cdn.example.com/demo.mp4',
          player_type: 'HTML5_VIDEO'
        })
      ).toBe('HTML5_VIDEO');
    });

    it('should resolve EMBED_IFRAME only when embed_url passes strict allow-list', () => {
      expect(
        resolveVideoPlaybackMode({
          url: 'https://youtu.be/abc',
          embed_url: 'https://www.youtube-nocookie.com/embed/abc',
          player_type: 'EMBED_IFRAME'
        })
      ).toBe('EMBED_IFRAME');
    });

    it('should downgrade EMBED_IFRAME to EXTERNAL_ONLY if embed_url fails allow-list', () => {
      expect(
        resolveVideoPlaybackMode({
          url: 'https://example.com/video',
          embed_url: 'https://evil.example.com/embed/123',
          player_type: 'EMBED_IFRAME'
        })
      ).toBe('EXTERNAL_ONLY');
    });

    it('should downgrade HTML5_VIDEO to EXTERNAL_ONLY if embed_url is unsafe', () => {
      expect(
        resolveVideoPlaybackMode({
          url: 'https://example.com/video',
          embed_url: 'javascript:alert(1)',
          player_type: 'HTML5_VIDEO'
        })
      ).toBe('EXTERNAL_ONLY');
    });
  });

  describe('isVerticalVideoFormat', () => {
    it('should detect vertical formats for TikTok, Instagram and YouTube Shorts', () => {
      expect(isVerticalVideoFormat({ url: 'https://tiktok.com/@user/video/1', portal: 'TIKTOK' })).toBe(true);
      expect(isVerticalVideoFormat({ url: 'https://instagram.com/reel/abc', portal: 'INSTAGRAM' })).toBe(true);
      expect(isVerticalVideoFormat({ url: 'https://youtube.com/shorts/abc', portal: 'YOUTUBE' })).toBe(true);
      expect(isVerticalVideoFormat({ url: 'https://youtube.com/watch?v=abc', portal: 'YOUTUBE' })).toBe(false);
    });
  });

  describe('WhatsApp & PWA Web Share helpers', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should format WhatsApp product message with price, truncated description (180 chars) and video URL', () => {
      const longDescription = 'A'.repeat(210);
      const msg = buildWhatsAppProductMessage(
        {
          name: 'Proyector Smart 4K',
          published_price: 599,
          currency: 'BOB',
          description: longDescription
        },
        'https://youtu.be/dQw4w9WgXcQ',
        'https://catalogo.novabox.bo/p/240'
      );

      expect(msg).toBe(
        `*Proyector Smart 4K*\n\nPrecio: BOB 599\n\n${'A'.repeat(180)}\n\nVideo: https://youtu.be/dQw4w9WgXcQ\n\nCatálogo: https://catalogo.novabox.bo/p/240`
      );
    });

    it('should open wa.me in a new tab with noopener,noreferrer and reject unsafe video URLs', () => {
      const openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);

      shareOnWhatsApp(
        { name: 'Proyector', published_price: 450, currency: 'BOB' },
        'javascript:alert(1)'
      );
      expect(openSpy).not.toHaveBeenCalled();

      shareOnWhatsApp(
        { name: 'Proyector', published_price: 450, currency: 'BOB', description: 'HD portátil' },
        'https://youtu.be/abc123'
      );
      expect(openSpy).toHaveBeenCalledTimes(1);
      const [urlArg, targetArg, featuresArg] = openSpy.mock.calls[0];
      expect(urlArg).toContain('https://wa.me/?text=');
      expect(decodeURIComponent(String(urlArg))).toContain('*Proyector*');
      expect(decodeURIComponent(String(urlArg))).toContain('Precio: BOB 450');
      expect(decodeURIComponent(String(urlArg))).toContain('Video: https://youtu.be/abc123');
      expect(targetArg).toBe('_blank');
      expect(featuresArg).toBe('noopener,noreferrer');
    });

    it('should use navigator.share when available and fallback to wa.me on desktop', async () => {
      const openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);
      const originalShare = (navigator as unknown as { share?: unknown }).share;

      const shareMock = jest.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: shareMock
      });

      await shareProductWithVideo(
        { name: 'Audífonos BT', published_price: 150 },
        'https://youtu.be/xyz789',
        'https://catalogo.ejemplo.com/p/1'
      );
      expect(shareMock).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Audífonos BT',
          url: 'https://catalogo.ejemplo.com/p/1'
        })
      );
      expect(openSpy).not.toHaveBeenCalled();

      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: undefined
      });

      await shareProductWithVideo({ name: 'Audífonos BT', published_price: 150 }, 'https://youtu.be/xyz789');
      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(openSpy.mock.calls[0][0]).toContain('https://wa.me/?text=');

      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: originalShare
      });
    });
  });
});
