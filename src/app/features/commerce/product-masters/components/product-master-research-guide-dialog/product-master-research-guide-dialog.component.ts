import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  OnDestroy,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Tooltip } from 'primeng/tooltip';
import {
  LucideBookOpen,
  LucideCamera,
  LucideCheck,
  LucideCircleCheck,
  LucideCopy,
  LucideDollarSign,
  LucideExternalLink,
  LucideLightbulb,
  LucideLink,
  LucideSparkles,
  LucideX
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';

export type ResearchGuideTab = 'all' | 'guide' | 'prompt';

export const GEMINI_CHAT_URL = 'https://gemini.google.com/app';

export interface ProductResearchPromptParams {
  productName?: string;
  brand?: string;
  modelName?: string;
  code?: string;
  categories?: string[];
  referenceUrls?: string[];
  includePhotoAnalysis?: boolean;
  extraNotes?: string;
}

/**
 * Construye dinámicamente el prompt maestro de investigación comercial y precios
 * adaptado a la coyuntura económica de Bolivia, sin sesgar con precios previos del formulario.
 */
export function buildProductResearchPrompt(params: ProductResearchPromptParams): string {
  const name = (params.productName || '').trim();
  const brand = (params.brand || '').trim();
  const modelName = (params.modelName || '').trim();
  const code = (params.code || '').trim();
  const urls = Array.from(
    new Set((params.referenceUrls || []).map(u => u.trim()).filter(Boolean))
  );
  const categories = Array.from(
    new Set((params.categories || []).map(c => c.trim()).filter(Boolean))
  );
  const extraNotes = (params.extraNotes || '').trim();
  const includePhotos = params.includePhotoAnalysis ?? true;

  const lines: string[] = [
    'Rol: Actúa como especialista senior en investigación de productos de e-commerce, análisis técnico y estrategia comercial/precios para el mercado de Bolivia.',
    '',
    'Objetivo: Investigar el producto indicado abajo (usando los enlaces, búsqueda web y/o las fotografías/etiquetas que te adjunte) y devolverme los datos exactos y listos para copiar y pegar en la Ficha Maestra de nuestro catálogo.',
    '',
    '=== 1. DATOS INICIALES DISPONIBLES EN FICHA (PRELIMINARES / A VERIFICAR) ==='
  ];

  if (name) {
    lines.push(`- Nombre preliminar: ${name}`);
  } else {
    lines.push('- Nombre preliminar: [No definido aún — identifícalo desde las fotos/etiquetas o URLs]');
  }

  if (brand) {
    lines.push(`- Marca preliminar (verificar si es correcta): ${brand}`);
  }
  if (modelName) {
    lines.push(`- Modelo preliminar (verificar si es correcto): ${modelName}`);
  }
  if (code) {
    lines.push(`- Código / SKU / Código de barras: ${code}`);
  }

  lines.push('');
  lines.push('=== 2. ENLACES DE REFERENCIA DEL PRODUCTO ===');
  if (urls.length > 0) {
    urls.forEach((url, index) => {
      lines.push(`${index + 1}. ${url}`);
    });
    lines.push('Instrucción: Visita o analiza estos enlaces para extraer especificaciones reales, contenido del paquete y precio de referencia internacional/mayorista. Verifica que correspondan exactamente al mismo producto y versión.');
  } else {
    lines.push('No se han agregado URLs de referencia todavía.');
    lines.push('Instrucción: Basa tu investigación en el nombre preliminar, las fotografías/etiquetas adjuntas y búsqueda web verificada.');
  }

  if (includePhotos) {
    lines.push('');
    lines.push('=== 3. ANÁLISIS VISUAL DE FOTOS Y ETIQUETAS ADJUNTAS (CRÍTICO) ===');
    lines.push('- Si adjunto fotografías del producto, de su caja o de su etiqueta trasera/técnica, léelas cuidadosamente (OCR y observación directa) ANTES de buscar en internet.');
    lines.push('- Extrae de las fotos cualquier dato impreso verificable: marca real/OEM, código o número de modelo exacto, voltaje/amperaje/potencia, capacidad, dimensiones, código de barras y accesorios visibles en la caja o set.');
    lines.push('- Si solo cuento con nombre y fotos/etiqueta (sin URL), identifica primero el producto exacto por sus rasgos visuales y textos de etiqueta para investigar sus especificaciones y precios reales.');
  }

  if (extraNotes) {
    lines.push('');
    lines.push('=== CONTEXTO ADICIONAL DEL OPERADOR ===');
    lines.push(extraNotes);
  }

  lines.push('');
  lines.push('=== 4. REGLAS ESTRICTAS DE INVESTIGACIÓN Y CALIDAD ===');
  lines.push('- REGLA ANTI-ALUCINACIÓN: NO inventes especificaciones técnicas, certificaciones, compatibilidades ni accesorios que no estén confirmados en los enlaces o visibles en las fotos. Si un dato técnico no es verificable, omítelo o indícalo explícitamente como "[Por confirmar]".');
  lines.push('- SEPARACIÓN DE MARCA Y MODELO:');
  lines.push('  * Marca del Fabricante: Usa la marca oficial u OEM visible/confirmada. Si el producto no tiene marca visible ni fabricante identificable, responde exactamente: Genérico');
  lines.push('  * Modelo Comercial: Usa el código alfanumérico o modelo exacto confirmado. Si no existe o no es verificable, déjalo vacío ("").');
  lines.push('- ESTRATEGIA DE PRECIOS PARA BOLIVIA (ESTIMACIÓN DE MERCADO DESDE CERO):');
  lines.push('  * Calcula y sugiere los precios en Bolivianos (Bs. / BOB) tomando en cuenta la coyuntura económica actual en Bolivia (tipo de cambio paralelo del dólar, costos reales de importación/logística y competencia actual en Facebook Marketplace Bolivia, TikTok, MercadoLibre y tiendas locales).');
  lines.push('  * Sugiere 3 precios coherentes (Precio Oficial >= Precio Publicado >= Precio Mínimo):');
  lines.push('    1) Precio Oficial (Bs.): Precio de lista / ancla comparativa frente a retail o tiendas formales en Bolivia.');
  lines.push('    2) Precio Publicado (Bs.): Precio competitivo y atractivo para publicar en Facebook Marketplace, Catálogo Web y WhatsApp.');
  lines.push('    3) Precio Mínimo (Bs.): Piso mínimo de regateo en WhatsApp o Live para cuidar el margen.');
  lines.push('  * Incluye en 2-3 líneas el sustento del cálculo (precio internacional USD hallado, referencia local en Bolivia y margen de regateo sugerido).');

  lines.push('');
  lines.push('=== 5. CATEGORÍAS OFICIALES DISPONIBLES EN NUESTRO SISTEMA ===');
  if (categories.length > 0) {
    lines.push('Elige ÚNICAMENTE una de las siguientes categorías exactas:');
    categories.forEach(cat => {
      lines.push(`- ${cat}`);
    });
  } else {
    lines.push('Sugiere la categoría comercial estándar más precisa para e-commerce.');
  }

  lines.push('');
  lines.push('=== 6. FORMATO DE SALIDA OBLIGATORIO (LISTO PARA COPIAR Y PEGAR) ===');
  lines.push('Responde en español, de forma limpia y ordenada exactamente con estos bloques para copiarlos uno por uno al formulario:');
  lines.push('');
  lines.push('1. Nombre Comercial Oficial:');
  lines.push('[Nombre claro, comercial y descriptivo en español; incluye cantidad/set o capacidad clave si aplica]');
  lines.push('');
  lines.push('2. Categoría:');
  lines.push('[Exactamente una categoría de la lista oficial]');
  lines.push('');
  lines.push('3. Marca del Fabricante:');
  lines.push('[Marca oficial o "Genérico"]');
  lines.push('');
  lines.push('4. Modelo Comercial:');
  lines.push('[Código/modelo exacto o dejar vacío si no aplica]');
  lines.push('');
  lines.push('5. Descripción Corta (Catálogo Web / PWA) [MÁXIMO 1000 CARACTERES]:');
  lines.push('[Párrafo comercial conciso entre 450 y 850 caracteres —NUNCA exceder 1000 caracteres—, ideal para tarjeta de catálogo web, PWA móvil y vista previa de WhatsApp. Explica qué es, beneficio principal, qué incluye y para quién/qué uso sirve. Indica al final el total aproximado de caracteres.]');
  lines.push('');
  lines.push('6. Características Técnicas (copiar y pegar en vista Markdown):');
  lines.push('```markdown');
  lines.push('• **Atributo principal:** Detalle técnico confirmado');
  lines.push('• **Material / Construcción:** Detalle confirmado');
  lines.push('• **Contenido del paquete:** Lo que incluye exactamente');
  lines.push('• **Uso / Compatibilidad:** Aplicación principal');
  lines.push('```');
  lines.push('');
  lines.push('7. Precios Sugeridos en Bolivia (BOB):');
  lines.push('- Precio Oficial (Bs.): [monto numérico entero o .00]');
  lines.push('- Precio Publicado (Bs.): [monto numérico entero o .00]');
  lines.push('- Precio Mínimo (Bs.): [monto numérico entero o .00]');
  lines.push('- Sustento de mercado (Bolivia): [breve explicación de referencia USD/local y coyuntura económica]');
  lines.push('');
  lines.push('8. Alertas Rápidas (Compliance Meta/TikTok & Datos por Confirmar):');
  lines.push('[Indica brevemente si tiene riesgo de rechazo en anuncios (ej. claims médicos, espionaje, marca registrada) o si faltó algún dato técnico en las fotos/enlaces].');

  return lines.join('\n');
}

@Component({
  selector: 'app-product-master-research-guide-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Dialog,
    Button,
    InputText,
    Tooltip,
    LucideBookOpen,
    LucideCamera,
    LucideCheck,
    LucideCircleCheck,
    LucideCopy,
    LucideDollarSign,
    LucideExternalLink,
    LucideLightbulb,
    LucideLink,
    LucideSparkles,
    LucideX
  ],
  templateUrl: './product-master-research-guide-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown.escape)': 'onEscape($event)'
  }
})
export class ProductMasterResearchGuideDialogComponent implements OnDestroy {
  private readonly messageService = inject(MessageService);

  readonly visible = model<boolean>(false);
  readonly productName = input<string>('');
  readonly brand = input<string>('');
  readonly modelName = input<string>('');
  readonly code = input<string>('');
  readonly categories = input<CatalogItem[]>([]);
  readonly referenceUrls = input<string[]>([]);
  readonly imagesCount = input<number>(0);

  readonly activeTab = signal<ResearchGuideTab>('all');
  readonly includePhotoAnalysis = signal<boolean>(true);
  readonly extraNotes = signal<string>('');
  readonly copied = signal<boolean>(false);

  readonly geminiChatUrl = GEMINI_CHAT_URL;

  readonly cleanReferenceUrls = computed<string[]>(() => {
    return Array.from(
      new Set((this.referenceUrls() || []).map(url => url.trim()).filter(Boolean))
    );
  });

  readonly categoryLabels = computed<string[]>(() => {
    return Array.from(
      new Set(
        (this.categories() || [])
          .map(item => (item.label || '').trim())
          .filter(Boolean)
      )
    );
  });

  readonly generatedPrompt = computed<string>(() => {
    return buildProductResearchPrompt({
      productName: this.productName(),
      brand: this.brand(),
      modelName: this.modelName(),
      code: this.code(),
      categories: this.categoryLabels(),
      referenceUrls: this.cleanReferenceUrls(),
      includePhotoAnalysis: this.includePhotoAnalysis(),
      extraNotes: this.extraNotes()
    });
  });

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

  selectTab(tab: ResearchGuideTab): void {
    this.activeTab.set(tab);
  }

  togglePhotoAnalysis(): void {
    this.includePhotoAnalysis.update(current => !current);
  }

  copyPrompt(): void {
    const text = this.generatedPrompt();
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Portapapeles no disponible',
        detail: 'Copia el prompt manualmente desde el recuadro.'
      });
      return;
    }

    navigator.clipboard
      .writeText(text)
      .then(() => {
        this.copied.set(true);
        if (this.copyResetTimer) {
          clearTimeout(this.copyResetTimer);
        }
        this.copyResetTimer = setTimeout(() => {
          this.copied.set(false);
        }, 2500);

        this.messageService.add({
          severity: 'success',
          summary: 'Prompt Research IA Copiado',
          detail: 'Pégalo en Gemini o tu IA preferida y adjunta fotos/etiqueta si tienes.',
          life: 3000
        });
      })
      .catch(() => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error al copiar',
          detail: 'No se pudo acceder al portapapeles del navegador.'
        });
      });
  }
}
