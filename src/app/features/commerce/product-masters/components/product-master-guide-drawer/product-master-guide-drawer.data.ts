export type ProductGuideSectionId = 'all' | 'pricing' | 'stock' | 'marketing' | 'workflow';

export interface ProductGuideTabItem {
  id: ProductGuideSectionId;
  label: string;
  count?: number;
}

export interface ProductGuideCard {
  id: string;
  title: string;
  badgeLabel: string;
  accentClass: string;
  badgeClass: string;
  formula?: string;
  explanation: string;
  tip: string;
}

export interface ProductGuideChecklistItem {
  key: string;
  name: string;
  whereConfigured: string;
  whyItMatters: string;
}

export const PRODUCT_GUIDE_TABS: ProductGuideTabItem[] = [
  { id: 'all', label: 'Todo el Manual' },
  { id: 'pricing', label: 'Precios (3)', count: 3 },
  { id: 'stock', label: 'Stock y Ubicaciones', count: 3 },
  { id: 'marketing', label: 'Marketing (4)', count: 4 },
  { id: 'workflow', label: 'Flujo Diario', count: 4 }
];

export const PRODUCT_GUIDE_PRICING_CARDS: ProductGuideCard[] = [
  {
    id: 'official',
    title: 'Precio Oficial (Lista)',
    badgeLabel: 'Referencia Comercial',
    accentClass: 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/40',
    badgeClass: 'bg-gray-200/80 dark:bg-gray-700 text-gray-700 dark:text-gray-200',
    formula: 'Precio base / sugerido del producto en el mercado',
    explanation:
      'Sirve como ancla de valor frente al cliente cuando lanzas promociones o comparas el precio original contra el precio de oferta actual.',
    tip: 'Si vendes sin descuento especial, puede coincidir con el Precio Publicado; en ofertas te ayuda a destacar el ahorro.'
  },
  {
    id: 'published',
    title: 'Precio Publicado (Oferta Público)',
    badgeLabel: 'Precio Venta Normal',
    accentClass: 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20',
    badgeClass: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200',
    formula: 'Precio enviado en Copiar Pitch, WhatsApp, Marketplace y Reporte de Portafolio',
    explanation:
      'Es el precio principal que ven tus clientes en redes, catálogo WhatsApp y subastas Live. También es la base del escenario Objetivo (Publicado) en el Reporte Financiero.',
    tip: 'Mantén este precio competitivo, dejando siempre un pequeño colchón sobre el Precio Piso para poder cerrar ventas por WhatsApp.'
  },
  {
    id: 'minimum',
    title: 'Precio Mínimo Protegido (Piso)',
    badgeLabel: 'Regateo Máximo',
    accentClass: 'border-rose-200 dark:border-rose-800/70 bg-rose-50/40 dark:bg-rose-950/20',
    badgeClass: 'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200',
    formula: 'Margen de regateo = Precio Publicado - Precio Piso',
    explanation:
      'Es el límite mínimo infranqueable configurado para proteger tu rentabilidad: el sistema bloquea ventas rápidas o en Live por debajo de este monto salvo autorización.',
    tip: 'Base del escenario Conservador (Piso) en Lotes y Portafolio. Nunca lo bajes del costo promedio unitario salvo decisión de remate.'
  }
];

export const PRODUCT_GUIDE_STOCK_CARDS: ProductGuideCard[] = [
  {
    id: 'consolidated-stock',
    title: 'Stock Físico Consolidado (Automático)',
    badgeLabel: 'Desde Lotes y Cajas',
    accentClass: 'border-sky-200 dark:border-sky-800/70 bg-sky-50/40 dark:bg-sky-950/20',
    badgeClass: 'bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200',
    formula: 'Histórico = Disponibles + Vendidos + Merma',
    explanation:
      'Un mismo producto puede haber llegado en varias cajas distintas. Aquí ves la suma unificada de unidades disponibles (disp.), vendidas (vend.) y dadas de baja (merma).',
    tip: 'El stock nunca se edita manualmente en la Ficha Maestra: ingresa o ajusta unidades al desempacar en Lotes y Cajas.'
  },
  {
    id: 'master-vs-physical',
    title: 'Ficha Maestra vs. Productos Desempacados',
    badgeLabel: 'Arquitectura del Catálogo',
    accentClass: 'border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/40 dark:bg-indigo-950/20',
    badgeClass: 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200',
    explanation:
      'La Ficha Maestra (#1, #2...) guarda una sola vez fotos limpias, descripción, precios y enlaces comerciales. Cuando llega otra caja con el mismo producto, reutilizas la ficha sin volver a tomar fotos ni reescribir el pitch.',
    tip: 'Si una ficha muestra "Agotado" (0 disponibles), no la borres: conserva historial comercial y se reactivará en cuanto llegue otro lote.'
  },
  {
    id: 'storage-locations',
    title: 'Categoría & Ubicación Física',
    badgeLabel: 'Organización Comercial y Almacén',
    accentClass: 'border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-amber-950/20',
    badgeClass: 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200',
    explanation:
      'La Categoría clasifica el rubro técnico (Audio, Iluminación, Computación), mientras la Ubicación Física identifica dónde se encuentra o exhibe el producto (Canasta 4, Estante A, Vitrina 1, Rack o Depósito).',
    tip: 'Usa el botón Filtros por Ubicación Física para localizar rápidamente productos de una estantería, vitrina o transmisión en vivo.'
  }
];

export const PRODUCT_GUIDE_MARKETING_ITEMS: ProductGuideChecklistItem[] = [
  {
    key: 'has_video',
    name: '1. Video Comercial (Automático)',
    whereConfigured: 'Videos del Producto en Marketing y Redes',
    whyItMatters: 'Se sincroniza automáticamente al agregar o eliminar enlaces en Videos del Producto (YouTube, Shorts, TikTok, Instagram, Facebook o MP4) y habilita el filtro Video Comercial.'
  },
  {
    key: 'is_published_marketplace',
    name: '2. Publicado en Marketplace',
    whereConfigured: 'Pestaña Marketing y Redes + URL Marketplace',
    whyItMatters: 'Marca si ya existe publicación activa en Facebook Marketplace; si agregas la URL, aparece el botón de enlace directo en Tabla y Tarjetas.'
  },
  {
    key: 'is_reviewed',
    name: '3. Ficha Verificada',
    whereConfigured: 'Pestaña Marketing y Redes',
    whyItMatters: 'Confirmación interna de que nombre, fotos, precios protegidos y especificaciones fueron auditados y están listos para equipo de ventas.'
  },
  {
    key: 'is_whatsapp_published',
    name: '4. Catálogo WhatsApp',
    whereConfigured: 'Pestaña Marketing y Redes',
    whyItMatters: 'Confirma que el producto ya fue subido al catálogo de WhatsApp Business para envío ágil desde el botón WhatsApp.'
  }
];

export const PRODUCT_GUIDE_WORKFLOW: { step: string; title: string; detail: string }[] = [
  {
    step: 'Paso 1',
    title: 'Crea o reutiliza la Ficha Maestra al desempacar',
    detail: 'Asigna nombre comercial limpio, Marca/Modelo, Categoría y Ubicación Física en la ceja Ficha Comercial.'
  },
  {
    step: 'Paso 2',
    title: 'Define tus 3 precios en Precios y Stock',
    detail: 'Fija Oficial, Publicado y el Precio Piso Protegido para dar margen al equipo de ventas sin regalar utilidad.'
  },
  {
    step: 'Paso 3',
    title: 'Sube foto de portada y completa el 4/4 de Marketing',
    detail: 'Haz clic directo sobre el indicador 0/4..3/4 en la columna Marketing de la tabla para abrir Marketing y Redes al instante.'
  },
  {
    step: 'Paso 4',
    title: 'Vende rápido desde Tabla, Tarjetas o Copiloto IA',
    detail: 'Usa Copiar Pitch o WhatsApp directo desde cualquier fila, o consulta al Copiloto IA qué fichas con stock y buen margen conviene impulsar hoy.'
  }
];
