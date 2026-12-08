import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  model,
  OnDestroy,
  signal
} from '@angular/core';

import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { Tooltip } from 'primeng/tooltip';
import {
  LucideBookOpen,
  LucideCheck,
  LucideCircleCheck,
  LucideCopy,
  LucideDownload,
  LucideExternalLink,
  LucideImages,
  LucideLightbulb,
  LucideSparkles,
  LucideStar,
  LucideX
} from '@lucide/angular';

export interface GalleryAiToolLink {
  id: string;
  label: string;
  url: string;
  tooltip: string;
}

export type GalleryCopyKey = 'prompt' | 'amz-url' | 'imageye-url';

export interface GalleryChromeExtension {
  id: Exclude<GalleryCopyKey, 'prompt'>;
  name: string;
  scopeBadge: string;
  description: string;
  url: string;
}

export const AMZ_DOWNLOADER_EXTENSION_URL =
  'https://chromewebstore.google.com/detail/amz-downloader-amazon-vid/ppoekdaclagjhfdjckangfblildnahka';

export const IMAGEYE_EXTENSION_URL =
  'https://chromewebstore.google.com/detail/agionbommeaifngbhincahgmoflcikhm?utm_source=item-share-cb';

export const GALLERY_CHROME_EXTENSIONS: GalleryChromeExtension[] = [
  {
    id: 'amz-url',
    name: 'AMZ Downloader',
    scopeBadge: 'Amazon',
    description:
      'Descarga en un clic todas las fotografías (y videos) en alta resolución de cualquier publicación de Amazon.',
    url: AMZ_DOWNLOADER_EXTENSION_URL
  },
  {
    id: 'imageye-url',
    name: 'Imageye · Image Downloader',
    scopeBadge: 'Cualquier Web',
    description:
      'Detecta, filtra por tamaño y descarga en lote imágenes de cualquier página (AliExpress, Alibaba, fabricantes, tiendas).',
    url: IMAGEYE_EXTENSION_URL
  }
];

export const GALLERY_AI_TOOLS: GalleryAiToolLink[] = [
  {
    id: 'gemini',
    label: 'Gemini',
    url: 'https://gemini.google.com/app',
    tooltip: 'Abrir Gemini (muy rápido para pasar foto de celular a estudio #FFFFFF)'
  },
  {
    id: 'chatgpt',
    label: 'ChatGPT',
    url: 'https://chatgpt.com/',
    tooltip: 'Abrir ChatGPT (alta fidelidad conservando etiquetas, logos y textos)'
  },
  {
    id: 'google-flow',
    label: 'Google Flow',
    url: 'https://flow.google',
    tooltip: 'Abrir Google Flow (estudio creativo de Google Labs con referencia visual)'
  },
  {
    id: 'google-whisk',
    label: 'Google Whisk',
    url: 'https://labs.google/fx/tools/whisk',
    tooltip: 'Abrir Google Whisk (mezcla de producto + estilo de estudio limpio)'
  }
];

export const GEMINI_CHAT_URL = GALLERY_AI_TOOLS[0].url;

export const MASTER_PRODUCT_PHOTO_PROMPT = `Rol: Actúa como un retocador fotográfico comercial experto y especialista en fotografía de producto para e-commerce.

Tarea: Analiza la imagen de referencia adjunta (foto tomada con celular), corrige los defectos técnicos de cámara (desenfoque, ruido digital, reflejos duros, sombras indeseadas, distorsión de color o mala iluminación) y genera una fotografía de estudio profesional, fotorrealista y de alta definición del producto principal.

Contexto y Estilo de Salida:
- Fondo: Recorte perfecto del producto (silueta limpia) aislado sobre un fondo blanco sólido y puro (Hex #FFFFFF), sin viñetas, degradados, escenarios ni objetos ajenos (elimina manos, mesas, superficies o elementos del entorno).
- Encuadre y Proporción: Formato cuadrado obligatorio en PROPORCIÓN 1:1, con el producto perfectamente centrado y un margen blanco uniforme alrededor (~10-15%), listo para catálogo virtual.
- Iluminación y Óptica: Iluminación difusa de estudio comercial (softbox balanceado), simulando una cámara profesional con lente macro de 100mm y apertura f/8 para lograr enfoque nítido de borde a borde (Crystal Clear Focus), sin desenfoque bokeh.
- Detalle: Realza fielmente las microtexturas, costuras, acabados y materiales que se perdieron por la baja resolución del celular.

Restricciones Estrictas (Fidelidad Absoluta):
- Conserva con absoluta precisión geométrica la forma, proporciones, colores reales, logotipos, tipografías, etiquetas y estructura del producto original.
- PROHIBIDO inventar características nuevas, alterar o reescribir textos/letras/números, deformar piezas, añadir accesorios o marcas inexistentes, ni generar artefactos digitales.
- Que se vea únicamente el producto principal.

Formato de Salida: Fotografía hiperrealista de e-commerce en resolución Ultra HD (4K/8K), lista para publicación en tienda virtual.`;

@Component({
  selector: 'app-product-master-gallery-guide-dialog',
  standalone: true,
  imports: [
    CommonModule,
    Dialog,
    Button,
    Tooltip,
    LucideBookOpen,
    LucideCheck,
    LucideCircleCheck,
    LucideCopy,
    LucideDownload,
    LucideExternalLink,
    LucideImages,
    LucideLightbulb,
    LucideSparkles,
    LucideStar,
    LucideX
  ],
  templateUrl: './product-master-gallery-guide-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown.escape)': 'onEscape($event)'
  }
})
export class ProductMasterGalleryGuideDialogComponent implements OnDestroy {
  private readonly messageService = inject(MessageService);

  readonly visible = model<boolean>(false);
  readonly copiedKey = signal<GalleryCopyKey | null>(null);

  readonly amzExtensionUrl = AMZ_DOWNLOADER_EXTENSION_URL;
  readonly imageyeExtensionUrl = IMAGEYE_EXTENSION_URL;
  readonly chromeExtensions = GALLERY_CHROME_EXTENSIONS;
  readonly aiTools = GALLERY_AI_TOOLS;
  readonly geminiChatUrl = GEMINI_CHAT_URL;
  readonly masterPrompt = MASTER_PRODUCT_PHOTO_PROMPT;

  private copyResetTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnDestroy(): void {
    if (this.copyResetTimer) {
      clearTimeout(this.copyResetTimer);
      this.copyResetTimer = null;
    }
  }

  onVisibleChange(isVisible: boolean): void {
    this.visible.set(isVisible);
  }

  onEscape(event: Event): void {
    if (!this.visible()) return;
    event.stopPropagation();
    this.onVisibleChange(false);
  }

  copyText(text: string, key: GalleryCopyKey): void {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Portapapeles no disponible',
        detail: 'Copia el texto manualmente desde el recuadro.'
      });
      return;
    }

    navigator.clipboard.writeText(text).then(() => {
      this.copiedKey.set(key);
      if (this.copyResetTimer) {
        clearTimeout(this.copyResetTimer);
      }
      this.copyResetTimer = setTimeout(() => {
        if (this.copiedKey() === key) {
          this.copiedKey.set(null);
        }
      }, 2500);

      const extensionName = this.chromeExtensions.find(ext => ext.id === key)?.name;

      this.messageService.add({
        severity: 'success',
        summary: key === 'prompt' ? 'Prompt Maestro Copiado' : 'Enlace Copiado',
        detail:
          key === 'prompt'
            ? 'Pégalo en Gemini, ChatGPT o Google Flow junto con la foto de tu celular.'
            : `Enlace de ${extensionName || 'la extensión'} copiado al portapapeles.`,
        life: 2500
      });
    }).catch(() => {
      this.messageService.add({
        severity: 'error',
        summary: 'Error al copiar',
        detail: 'No se pudo acceder al portapapeles del navegador.'
      });
    });
  }
}
