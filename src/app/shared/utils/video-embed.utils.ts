export type VideoEmbedPlayerType = 'EMBED_IFRAME' | 'HTML5_VIDEO' | 'EXTERNAL_ONLY';

export interface VideoEmbedLink {
  id?: string;
  url: string;
  portal?: string | null;
  label?: string | null;
  is_primary?: boolean;
  is_public?: boolean;
  embed_url?: string | null;
  player_type?: VideoEmbedPlayerType | null;
}

/**
 * Allow-list estricta de prefijos HTTPS permitidos para iframe embebido.
 * Previene inyección XSS mediante esquemas peligrosos (javascript:, data:) u orígenes arbitrarios.
 */
export const ALLOWED_VIDEO_EMBED_PREFIXES = [
  'https://www.youtube-nocookie.com/embed/',
  'https://www.tiktok.com/embed/v2/',
  'https://www.instagram.com/',
  'https://www.facebook.com/plugins/video.php',
  'https://player.vimeo.com/video/'
] as const;

const WHITESPACE_REGEX = /\s/;
const PATH_TRAVERSAL_REGEX = /(\.\.|%2e%2e)/i;

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

/**
 * Valida estrictamente que `embed_url` pertenezca a la allow-list de prefijos HTTPS seguros
 * antes de autorizarlo con DomSanitizer.bypassSecurityTrustResourceUrl.
 */
export function isAllowedVideoEmbedUrl(url: string | null | undefined): boolean {
  if (typeof url !== 'string') return false;
  const candidate = url.trim();
  if (!candidate || WHITESPACE_REGEX.test(candidate) || hasControlChars(candidate)) return false;

  if (!ALLOWED_VIDEO_EMBED_PREFIXES.some(prefix => candidate.startsWith(prefix))) {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) {
    return false;
  }

  if (PATH_TRAVERSAL_REGEX.test(parsed.pathname)) {
    return false;
  }

  switch (parsed.origin) {
    case 'https://www.youtube-nocookie.com':
      return parsed.pathname.startsWith('/embed/') && parsed.pathname.length > '/embed/'.length;
    case 'https://www.tiktok.com':
      return parsed.pathname.startsWith('/embed/v2/') && parsed.pathname.length > '/embed/v2/'.length;
    case 'https://www.instagram.com':
      return parsed.pathname.startsWith('/') && parsed.pathname.length > 1;
    case 'https://www.facebook.com':
      return parsed.pathname === '/plugins/video.php';
    case 'https://player.vimeo.com':
      return parsed.pathname.startsWith('/video/') && parsed.pathname.length > '/video/'.length;
    default:
      return false;
  }
}

/**
 * Valida que una URL externa o de video HTML5 use exclusivamente HTTP/HTTPS válido.
 */
export function isSafeExternalUrl(url: string | null | undefined): boolean {
  if (typeof url !== 'string') return false;
  const candidate = url.trim();
  if (!candidate || hasControlChars(candidate)) return false;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    return !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

/**
 * Resuelve el modo efectivo de reproducción aplicando degradación segura a EXTERNAL_ONLY
 * si `embed_url` no cumple las validaciones de seguridad.
 */
export function resolveVideoPlaybackMode(link: VideoEmbedLink | null | undefined): VideoEmbedPlayerType {
  if (!link) return 'EXTERNAL_ONLY';

  if (link.player_type === 'HTML5_VIDEO' && isSafeExternalUrl(link.embed_url)) {
    return 'HTML5_VIDEO';
  }

  if (link.player_type === 'EMBED_IFRAME' && isAllowedVideoEmbedUrl(link.embed_url)) {
    return 'EMBED_IFRAME';
  }

  return 'EXTERNAL_ONLY';
}

export interface ProductWhatsAppShareData {
  name: string;
  published_price?: number | null;
  currency?: string | null;
  description?: string | null;
}

/**
 * Construye el texto comercial para compartir producto y video por WhatsApp o Web Share API.
 */
export function buildWhatsAppProductMessage(
  master: ProductWhatsAppShareData,
  videoUrl?: string | null,
  catalogUrl?: string | null
): string | null {
  const cleanVideoUrl = typeof videoUrl === 'string' ? videoUrl.trim() : '';
  if (cleanVideoUrl && (!/^https?:\/\//i.test(cleanVideoUrl) || !isSafeExternalUrl(cleanVideoUrl))) {
    return null;
  }

  const cleanCatalogUrl = typeof catalogUrl === 'string' ? catalogUrl.trim() : '';
  const safeCatalogUrl =
    cleanCatalogUrl && /^https?:\/\//i.test(cleanCatalogUrl) && isSafeExternalUrl(cleanCatalogUrl)
      ? cleanCatalogUrl
      : '';

  const lines = [`*${master.name}*`];
  if ((master.published_price ?? 0) > 0) {
    lines.push(`Precio: ${master.currency ?? 'BOB'} ${master.published_price}`);
  }
  if (master.description) {
    lines.push(master.description.slice(0, 180));
  }
  if (cleanVideoUrl) {
    lines.push(`Video: ${cleanVideoUrl}`);
  }
  if (safeCatalogUrl) {
    lines.push(`Catálogo: ${safeCatalogUrl}`);
  }
  return lines.join('\n\n');
}

/**
 * Abre WhatsApp Web/App con el resumen del producto y el enlace del video validado.
 */
export function shareOnWhatsApp(
  master: ProductWhatsAppShareData,
  videoUrl: string,
  catalogUrl?: string | null
): void {
  if (!/^https?:\/\//i.test(videoUrl) || !isSafeExternalUrl(videoUrl)) return;
  const message = buildWhatsAppProductMessage(master, videoUrl, catalogUrl);
  if (!message) return;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
}

/**
 * Helper para Catálogo Público móvil (PWA): usa Web Share API cuando está disponible
 * y cae a WhatsApp (`wa.me/?text=...`) como fallback en escritorio.
 */
export async function shareProductWithVideo(
  master: ProductWhatsAppShareData,
  videoUrl: string,
  catalogUrl?: string | null
): Promise<void> {
  if (!/^https?:\/\//i.test(videoUrl) || !isSafeExternalUrl(videoUrl)) return;
  const message = buildWhatsAppProductMessage(master, videoUrl, catalogUrl);
  if (!message) return;

  const safeCatalog =
    catalogUrl && /^https?:\/\//i.test(catalogUrl) && isSafeExternalUrl(catalogUrl)
      ? catalogUrl.trim()
      : null;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: master.name,
        text: message,
        url: safeCatalog ?? videoUrl.trim()
      });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
    }
  }

  const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
}

/**
 * Detecta si el video corresponde a formato vertical (TikTok, Instagram Reel o YouTube Shorts)
 * para adaptar la proporción del visor.
 */
export function isVerticalVideoFormat(link: VideoEmbedLink | null | undefined): boolean {
  if (!link) return false;
  const portal = (link.portal || '').toUpperCase();
  if (portal === 'TIKTOK' || portal === 'INSTAGRAM') {
    return true;
  }
  const combined = `${link.url || ''} ${link.embed_url || ''}`.toLowerCase();
  return combined.includes('/shorts/') || combined.includes('tiktok.com') || combined.includes('instagram.com/reel');
}
