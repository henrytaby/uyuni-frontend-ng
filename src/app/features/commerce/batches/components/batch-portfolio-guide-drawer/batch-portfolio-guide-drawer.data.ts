export type GuideSectionId = 'all' | 'kpis' | 'columns' | 'concepts' | 'decisions';

export interface GuideTabItem {
  id: GuideSectionId;
  label: string;
  count?: number;
}

export interface GuideKpiItem {
  title: string;
  accentClass: string;
  badgeClass: string;
  badgeLabel: string;
  formula: string;
  explanation: string;
  howToRead: string;
}

export interface GuideColumnField {
  name: string;
  label: string;
  formula?: string;
  meaning: string;
  tip: string;
}

export interface GuideColumnGroup {
  id: string;
  badge: string;
  title: string;
  purpose: string;
  headerClass: string;
  badgeClass: string;
  fields: GuideColumnField[];
}

export interface GuideConceptItem {
  id: string;
  tag: string;
  title: string;
  formula?: string;
  explanation: string;
  example: string;
  keyTakeaway: string;
}

export interface GuideDecisionRule {
  scenario: string;
  signal: string;
  action: string;
  containerClass: string;
  badgeClass: string;
  badgeText: string;
}

export const GUIDE_TABS: GuideTabItem[] = [
  { id: 'all', label: 'Todo el Manual' },
  { id: 'kpis', label: 'KPIs', count: 4 },
  { id: 'columns', label: 'Columnas', count: 31 },
  { id: 'concepts', label: 'Finanzas y ROI', count: 4 },
  { id: 'decisions', label: 'Decisiones', count: 5 }
];

export const GUIDE_KPIS: GuideKpiItem[] = [
  {
    title: 'Capital Invertido',
    accentClass: 'border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-amber-950/20',
    badgeClass: 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200',
    badgeLabel: 'Tu Inversión Total',
    formula: 'Suma de (Precio de Compra + Flete) de todas las cajas visibles',
    explanation:
      'Representa todo el dinero que pusiste en riesgo para comprar y traer la mercadería. Debajo muestra cuántas cajas ya están recuperadas (rec.), cuántas están cerca del empate (tablas) y cuántas siguen en recuperación (en rec.).',
    howToRead:
      'Es tu línea base (el 100% que debes recuperar). Si aplicas filtros por ronda o búsqueda, este monto se recalcula solo para ese grupo.'
  },
  {
    title: 'Cobrado / Recuperación',
    accentClass: 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20',
    badgeClass: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200',
    badgeLabel: 'Dinero Real en Cuenta',
    formula: '% Recuperación = (Cobrado Real ÷ Capital Invertido) × 100',
    explanation:
      'Es el efectivo/QR que realmente ya ingresó a tus cuentas por ventas liquidadas. La barra cambia de color según avance: azul (< 80%), ámbar (80–99.9%) y verde sólido (100%).',
    howToRead:
      'Cuando superas el 100%, la barra muestra dos tramos: verde esmeralda para el 100% (capital a salvo) y verde lima para el excedente (ej. 100% +58.2% de ganancia real sobre el capital).'
  },
  {
    title: 'Balance Real en Cuenta',
    accentClass: 'border-sky-200 dark:border-sky-800/70 bg-sky-50/40 dark:bg-sky-950/20',
    badgeClass: 'bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200',
    badgeLabel: 'Flujo Neto de Caja',
    formula: 'Balance Real = Cobrado Real - Capital Invertido',
    explanation:
      'Mide si ya recuperaste tu dinero en mano. Si está negativo en rojo (-1,010.00 Bs.), aún falta cobrar esa cantidad para recuperar el 100% invertido. Si está positivo en verde (+960.00 Bs.), ya pagaste toda la inversión y ese excedente es ganancia libre.',
    howToRead:
      'El dato "Por cobrar" debajo muestra cuánto dinero falta cobrar de ventas ya cerradas (créditos/saldos pendientes).'
  },
  {
    title: 'Ganancia Neta Proy. (Piso / Pub.)',
    accentClass: 'border-teal-200 dark:border-teal-800/70 bg-teal-50/40 dark:bg-teal-950/20',
    badgeClass: 'bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200',
    badgeLabel: 'Banda de Cierre + ROI',
    formula: 'Ganancia Proy. = (Comprometido + Stock Restante a Piso o Pub.) - Capital Invertido',
    explanation:
      'Te da el rango realista de ganancia final al terminar de vender el stock disponible (Disp.). El número izquierdo (ámbar) es vendiendo lo restante al precio mínimo (Piso); el derecho (verde) es vendiéndolo al precio Publicado.',
    howToRead:
      'Debajo aparece el ROI proyectado en ambos escenarios (ej. ROI: 78.9% → 91.1%). Te permite ver el retorno final completo antes de liquidar.'
  }
];

export const GUIDE_COLUMN_GROUPS: GuideColumnGroup[] = [
  {
    id: 'identificacion',
    badge: 'Bloque 1 · Identificación y Contexto',
    title: 'Identificación, Antigüedad y Estado (4 columnas)',
    purpose: 'Ubica cada caja, a qué ronda pertenece, cuánto tiempo lleva en tienda y en qué etapa financiera está.',
    headerClass: 'bg-gray-100/80 dark:bg-gray-800/70 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100',
    badgeClass: 'bg-gray-200/80 dark:bg-gray-700 text-gray-700 dark:text-gray-200',
    fields: [
      {
        name: 'Caja / Lote',
        label: 'Nombre y código de caja (columna fija)',
        meaning: 'Identifica la caja y muestra su etiqueta de código debajo. Al hacer clic se abre su detalle y la pestaña Rentabilidad.',
        tip: 'Se queda congelada a la izquierda al desplazarte por toda la tabla.'
      },
      {
        name: 'Ronda',
        label: 'Ronda de inversión',
        meaning: 'Código de la ronda de capital con la que se compró el lote (pasa el mouse para ver el nombre completo).',
        tip: 'Usa el filtro de ronda arriba para medir si una ronda de inversión ya se pagó por completo.'
      },
      {
        name: 'Días Inv.',
        label: 'Días en inventario',
        formula: 'Fecha actual - Fecha de compra',
        meaning: 'Días calendario transcurridos desde que se compró la caja.',
        tip: 'Mide velocidad de rotación: muchos días con % Recup. bajo alerta capital estancado.'
      },
      {
        name: 'Estado Fin.',
        label: 'Semáforo financiero',
        meaning: 'Clasifica la caja en En Recuperación (< 80% recuperado), Casi Tablas (cerca al 100%) o Recuperado / Ganancia (>= 100%).',
        tip: 'Te deja ver al instante cuántas cajas ya salieron de riesgo.'
      }
    ]
  },
  {
    id: 'payback',
    badge: 'Bloque 2 · Caja y Payback',
    title: 'Flujo de Caja y Recuperación de Capital (9 columnas)',
    purpose: 'Responde la pregunta más importante de liquidez: "¿Cuánto dinero real ha entrado vs. lo que costó la caja?"',
    headerClass: 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-100',
    badgeClass: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200',
    fields: [
      {
        name: 'Costo Total',
        label: 'Inversión total de la caja',
        formula: 'Precio de Compra + Flete / Adicionales',
        meaning: 'Costo total desembolsado para poner la caja en tienda.',
        tip: 'Es la meta a recuperar para no perder dinero.'
      },
      {
        name: 'C. Unit.',
        label: 'Costo unitario promedio',
        formula: 'Costo Total ÷ Vendible',
        meaning: 'Cuánto cuesta en promedio cada unidad vendible (las unidades buenas ya absorben el costo de la merma).',
        tip: 'Nunca pongas un precio Piso por debajo de tu C. Unit. sin estar consciente de que subsidiarías esa venta.'
      },
      {
        name: 'Cobrado',
        label: 'Ingreso efectivo cobrado',
        meaning: 'Suma real de pagos recibidos (efectivo/QR/transferencias confirmadas) de productos de esta caja.',
        tip: 'Dinero real disponible para reinvertir.'
      },
      {
        name: 'Por Cobrar',
        label: 'Saldo pendiente por cobrar',
        formula: 'Comprom. - Cobrado',
        meaning: 'Dinero de ventas ya registradas que el cliente todavía adeuda (créditos o cuotas).',
        tip: 'Si este valor es alto, enfócate en cobranza antes de asumir que falta demanda.'
      },
      {
        name: 'Comprom.',
        label: 'Ventas comprometidas totales',
        formula: 'Cobrado + Por Cobrar',
        meaning: 'Valor total vendido a clientes (hayan pagado el 100% o falte cobrar una parte).',
        tip: 'Sirve para medir demanda real cerrada del lote.'
      },
      {
        name: 'Bal. Real',
        label: 'Balance real en caja',
        formula: 'Cobrado - Costo Total',
        meaning: 'Diferencia entre dinero cobrado y costo de toda la caja. En rojo (-) falta recuperar; en verde (+) ya es ganancia en cuenta.',
        tip: 'Es el indicador más estricto de riesgo de liquidez.'
      },
      {
        name: 'Bal. Comp.',
        label: 'Balance si se cobra todo lo pendiente',
        formula: 'Comprom. - Costo Total',
        meaning: 'Balance que alcanzarías apenas cobres toda la columna Por Cobrar.',
        tip: 'Si Bal. Real es negativo pero Bal. Comp. ya es positivo, tu caja está cubierta en ventas y solo requiere cobranza.'
      },
      {
        name: '% Recup.',
        label: 'Porcentaje de recuperación (Payback)',
        formula: '(Cobrado ÷ Costo Total) × 100',
        meaning: 'Avance de recuperación de la inversión. Sobre 100% aparece 100% en verde + excedente en lima (+X.X%).',
        tip: 'Ordena por esta columna para ver qué cajas lideran el retorno de efectivo.'
      },
      {
        name: 'Falta Emp.',
        label: 'Faltante para punto de empate (Breakeven)',
        formula: 'máx(0, Costo Total - Cobrado)',
        meaning: 'Cuántos bolivianos en efectivo te faltan por cobrar para recuperar exactamente el 100% de la caja.',
        tip: 'Cuando llega a 0.00, tu capital invertido está totalmente recuperado.'
      }
    ]
  },
  {
    id: 'realizado',
    badge: 'Bloque 3 · Realizado',
    title: 'Rentabilidad Contable de lo Ya Vendido (3 columnas)',
    purpose: 'Responde: "Solo de las unidades que YA salieron vendidas (sin contar lo que sigue en estante), ¿estoy ganando buen margen?"',
    headerClass: 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/60 text-sky-950 dark:text-sky-100',
    badgeClass: 'bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200',
    fields: [
      {
        name: 'COGS',
        label: 'Costo de la Mercadería Vendida',
        formula: 'Suma del costo unitario asignado a los ítems ya vendidos',
        meaning: 'Porción del Costo Total que corresponde únicamente a lo que ya vendiste (el resto sigue invertido en el stock Disponible).',
        tip: 'Permite evaluar rentabilidad justa sin castigar las primeras ventas con el costo de toda la caja.'
      },
      {
        name: 'Gan. Bruta',
        label: 'Ganancia Bruta Realizada',
        formula: 'Cobrado - COGS',
        meaning: 'Utilidad bruta obtenida sobre la mercadería ya vendida y cobrada.',
        tip: 'Puede ser positiva aunque Bal. Real sea negativo porque el resto del capital sigue respaldado en stock Disp.'
      },
      {
        name: 'Margen %',
        label: 'Margen Bruto Realizado (%)',
        formula: '(Gan. Bruta ÷ Cobrado) × 100',
        meaning: 'Porcentaje de lo cobrado que queda como ganancia bruta después de descontar el costo de esas unidades vendidas.',
        tip: 'Ej. 45.1% significa que de cada 100 Bs. cobrados, 45.10 Bs. son utilidad bruta y 54.90 Bs. cubren el costo del producto vendido.'
      }
    ]
  },
  {
    id: 'inventario',
    badge: 'Bloque 4 · Inventario y Cortesías',
    title: 'Control Físico de Unidades y Mermas (7 columnas)',
    purpose: 'Verifica que todas las unidades de la caja cuadren físicamente y visibiliza pérdidas o entregas gratuitas.',
    headerClass: 'bg-purple-50/70 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800/60 text-purple-950 dark:text-purple-100',
    badgeClass: 'bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-200',
    fields: [
      {
        name: 'Inic.',
        label: 'Unidades iniciales recibidas',
        formula: 'Vendible + Merma',
        meaning: 'Cantidad física total registrada originalmente al abrir o dar de alta la caja.',
        tip: 'Sirve para comparar el tamaño original entre lotes.'
      },
      {
        name: 'Merma',
        label: 'Unidades dañadas / perdidas',
        meaning: 'Productos rotos, incompletos o invendibles descontados del inventario comercial.',
        tip: 'Un % alto de merma respecto a Inic. es alerta para renegociar o cambiar ese proveedor.'
      },
      {
        name: 'Vendible',
        label: 'Unidades aptas para comercializar',
        formula: 'Inic. - Merma = Disp. + Vend. (Salidas)',
        meaning: 'Total real de productos en buen estado disponibles para venta o cortesía.',
        tip: 'Si Disponibles + Salidas (Vend.) no iguala a Vendible, revisa ventas con stock excedido o productos pendientes.'
      },
      {
        name: 'Vend.',
        label: 'Salidas totales registradas',
        meaning: 'Total de unidades que salieron del lote (incluye ventas con cobro y cortesías detalladas en Cort.).',
        tip: 'Comparado contra Vendible indica el % de rotación física.'
      },
      {
        name: 'Disp.',
        label: 'Unidades disponibles en stock',
        meaning: 'Productos listos para vender que aún permanecen en inventario.',
        tip: 'Es exactamente el stock sobre el que se calculan Stock Piso y Stock Pub.'
      },
      {
        name: 'Cort.',
        label: 'Unidades entregadas en cortesía',
        meaning: 'Productos entregados a 0.00 Bs. (muestras, garantías sin reposición o regalos promocionales).',
        tip: 'No suman ingresos, pero sí consumen unidades del lote.'
      },
      {
        name: 'Costo Cort.',
        label: 'Costo asumido en cortesías',
        formula: 'Suma del costo de los ítems entregados en cortesía',
        meaning: 'Cuánto dinero te costó la mercadería regalada como cortesía.',
        tip: 'Úsalo para controlar que los gastos promocionales no erosionen la ganancia del lote.'
      }
    ]
  },
  {
    id: 'piso',
    badge: 'Bloque 5 · Conservador (Piso)',
    title: 'Proyección Conservadora de Cierre (4 columnas)',
    purpose: 'Escenario prudente: "¿Cuánto ganaré como MÍNIMO si liquido todo lo disponible (Disp.) al precio mínimo?"',
    headerClass: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 text-amber-950 dark:text-amber-100',
    badgeClass: 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200',
    fields: [
      {
        name: 'Stock Piso',
        label: 'Valor del stock restante a precio mínimo',
        formula: 'Suma de (Precio Mínimo) de todas las unidades Disp.',
        meaning: 'Efectivo adicional que entraría si liquidaras todas las unidades aún disponibles a su precio piso.',
        tip: 'Permite evaluar hasta dónde puedes hacer descuentos sin comprometer utilidades.'
      },
      {
        name: 'Ingr. Piso',
        label: 'Ingreso total proyectado (Piso)',
        formula: 'Comprom. (ya vendido real) + Stock Piso',
        meaning: 'Facturación acumulada al cerrar la caja combinando lo ya vendido real más el stock restante a precio piso.',
        tip: 'Incluye lo ya vendido a su precio real y excluye mermas/cortesías.'
      },
      {
        name: 'Gan. Piso',
        label: 'Ganancia neta mínima proyectada',
        formula: 'Ingr. Piso - Costo Total',
        meaning: 'Utilidad neta que obtendrías incluso rematando lo restante a precio piso (ya absorbe el costo de mermas y cortesías).',
        tip: 'Si Gan. Piso es ampliamente positivo, es un lote muy seguro para activar ofertas rápidas.'
      },
      {
        name: 'ROI Piso',
        label: 'Retorno mínimo sobre la inversión (%)',
        formula: '(Gan. Piso ÷ Costo Total) × 100',
        meaning: 'Rendimiento porcentual mínimo que habrá generado tu capital al terminar la caja.',
        tip: 'Sirve para comparar cajas frente a alternativas de inversión con mínimo riesgo.'
      }
    ]
  },
  {
    id: 'publicado',
    badge: 'Bloque 6 · Objetivo (Publicado)',
    title: 'Proyección Objetivo al Precio Publicado (4 columnas)',
    purpose: 'Escenario meta: "¿Cuál será mi ganancia y ROI si vendo lo disponible (Disp.) al precio de catálogo?"',
    headerClass: 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800/60 text-teal-950 dark:text-teal-100',
    badgeClass: 'bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200',
    fields: [
      {
        name: 'Stock Pub.',
        label: 'Valor del stock restante a precio publicado',
        formula: 'Suma de (Precio Publicado) de todas las unidades Disp.',
        meaning: 'Ingreso potencial del inventario restante si se vende al precio lleno publicado.',
        tip: 'La brecha entre Stock Pub. y Stock Piso muestra tu margen de negociación comercial.'
      },
      {
        name: 'Ingr. Pub.',
        label: 'Ingreso total proyectado (Publicado)',
        formula: 'Comprom. + Stock Pub.',
        meaning: 'Venta total acumulada estimada al terminar todo el lote a precio publicado para lo restante.',
        tip: 'Es tu techo realista de ingresos sin inflación ni suposiciones irreales.'
      },
      {
        name: 'Gan. Pub.',
        label: 'Ganancia neta objetivo proyectada',
        formula: 'Ingr. Pub. - Costo Total',
        meaning: 'Ganancia neta esperada al cierre si respetas tus precios publicados en el saldo restante.',
        tip: 'Compara Gan. Piso vs Gan. Pub. para definir metas al equipo de ventas.'
      },
      {
        name: 'ROI Pub.',
        label: 'Retorno objetivo sobre la inversión (%)',
        formula: '(Gan. Pub. ÷ Costo Total) × 100',
        meaning: 'Porcentaje total de retorno sobre el Costo Total al alcanzar las ventas publicadas.',
        tip: 'Es la métrica estrella para decidir en qué tipo de lotes/proveedores volver a invertir.'
      }
    ]
  }
];

export const GUIDE_CONCEPTS: GuideConceptItem[] = [
  {
    id: 'roi',
    tag: 'Indicador Clave #1',
    title: '¿Qué es el ROI (Retorno sobre la Inversión)?',
    formula: 'ROI (%) = (Ganancia Neta ÷ Capital Invertido) × 100',
    explanation:
      'El ROI mide cuánto dinero nuevo ganas por cada boliviano que invertiste al comprar la caja. Un ROI de 0% significa que saliste empatado; un ROI de 50% significa que por cada 100 Bs. invertidos ganaste 50 Bs. netos extras (recuperaste tus 100 Bs. + 50 Bs. de ganancia); un ROI de 100% significa que duplicaste tu capital.',
    example:
      'Si una caja costó 1,000 Bs. y al liquidarla sumaste 1,800 Bs. en ingresos totales, tu Ganancia Neta es +800 Bs. Entonces tu ROI es (800 ÷ 1,000) × 100 = 80.0%.',
    keyTakeaway:
      'Evalúa siempre el ROI junto a "Días Inv.": un ROI de 40% en 25 días suele ser mejor negocio que un ROI de 60% que tarda 180 días en venderse, porque puedes reinvertir el dinero más veces al año.'
  },
  {
    id: 'margin-vs-roi',
    tag: 'No Confundir',
    title: 'Margen % vs. ROI %: ¿por qué son distintos?',
    formula: 'Margen % = Ganancia ÷ Venta (sobre lo cobrado)  |  ROI % = Ganancia ÷ Costo Total (sobre lo invertido)',
    explanation:
      'El Margen % mide qué porción del precio de venta es ganancia y nunca puede superar el 100%. El ROI % mide cuánto multiplicaste tu dinero invertido y SÍ puede superar el 100% (120%, 150%, etc.).',
    example:
      'Compras algo en 40 Bs. y lo vendes en 100 Bs. Tu ganancia es 60 Bs.: tu Margen es 60 ÷ 100 = 60%, mientras que tu ROI sobre lo invertido es 60 ÷ 40 = 150%.',
    keyTakeaway:
      'Usa Margen % para vigilar descuentos en cada venta; usa ROI Piso / ROI Pub. para comparar qué caja o proveedor multiplica mejor tu capital.'
  },
  {
    id: 'payback-vs-realized',
    tag: 'Contabilidad vs. Liquidez',
    title: '¿Por qué "Gan. Bruta" puede ser positiva mientras "Bal. Real" es negativo?',
    formula: 'Bal. Real mira la caja completa  |  Gan. Bruta (Realizado) mira solo lo ya vendido',
    explanation:
      'Cuando compras una caja de 6,470 Bs. y recién vendes la mitad en 4,650 Bs. (con COGS de 2,703.12 Bs.), en contabilidad ya ganaste +1,946.88 Bs. sobre lo vendido (Excelente margen del 41.9%). Sin embargo, en tu cuenta bancaria todavía faltan 1,820 Bs. para recuperar los 6,470 Bs. completos que pagaste al inicio.',
    example:
      'Tu ganancia aún "vive convertida en mercadería" en la columna Disp. (stock por vender). Apenas vendas parte de ese stock disponible, el Bal. Real pasará a verde positivo.',
    keyTakeaway:
      'Si Gan. Bruta es positiva y Margen % es sano, el negocio es rentable; si Bal. Real sigue rojo, simplemente falta rotar el stock restante o cobrar "Por Cobrar".'
  },
  {
    id: 'merma-courtesy',
    tag: 'Costos Ocultos',
    title: '¿Cómo afectan las Mermas y Cortesías a tu ganancia?',
    formula: 'C. Unit. = Costo Total ÷ (Inic. - Merma)  |  Cortesías ingresan 0.00 Bs.',
    explanation:
      'Tanto la merma (productos dañados) como las cortesías (productos regalados) salieron del dinero que ya pagaste en "Costo Total", pero aportan 0 Bs. de ingreso. La merma eleva el C. Unit. de cada producto bueno; las cortesías mantienen su costo visible en "Costo Cort." y reducen directamente tu Ganancia Neta final.',
    example:
      'En una caja de 46 u. por 1,650 Bs., si hay 1 merma, el costo se reparte entre 45 vendibles; si además regalas 2 cortesías (113.82 Bs. en Costo Cort.), esos 113.82 Bs. los cubren las ventas del resto del lote.',
    keyTakeaway:
      'Si Costo Cort. crece demasiado respecto a Gan. Bruta o si Merma supera el 5–10%, exige descuento al proveedor o ajusta la política de cortesías.'
  }
];

export const GUIDE_DECISIONS: GuideDecisionRule[] = [
  {
    scenario: 'Lote lento: muchos "Días Inv." y "% Recup." menor al 70–80%',
    signal: 'Capital estancado mucho tiempo sin volver a cuenta; baja liquidez para nuevas compras.',
    action:
      'Revisa Gan. Piso: si aun vendiendo a precio mínimo quedas positivo, lanza descuentos agresivos, combos 2×1 o liquida ítems disponibles (Disp.) para liberar efectivo rápido y volver a rotar capital.',
    containerClass: 'border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-amber-950/20',
    badgeClass: 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200',
    badgeText: 'Acelerar Rotación'
  },
  {
    scenario: '"Por Cobrar" alto: "Bal. Real" negativo, pero "Bal. Comp." positivo',
    signal: 'El lote ya se vendió bien, pero el dinero está en manos de clientes y no en tu cuenta.',
    action:
      'Prioriza gestión de cobranza antes de comprar nueva mercadería. Aquí el cuello de botella no es vender más, sino cobrar lo comprometido.',
    containerClass: 'border-sky-200 dark:border-sky-800/70 bg-sky-50/40 dark:bg-sky-950/20',
    badgeClass: 'bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200',
    badgeText: 'Priorizar Cobranza'
  },
  {
    scenario: 'Caja en "Recuperado / Ganancia" (> 100%) que aún tiene stock "Disp."',
    signal: 'Todo el capital invertido ya volvió a cuenta (0 riesgo). Lo que falta por vender es utilidad neta pura.',
    action:
      'Si el producto tiene demanda firme, sostén el precio Publicado para capturar todo el "ROI Pub.". Si necesitas tráfico o atraer clientes nuevos, puedes usar parte de este stock ya pagado en promociones sin arriesgar tu capital inicial.',
    containerClass: 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20',
    badgeClass: 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200',
    badgeText: 'Zona de Ganancia Libre'
  },
  {
    scenario: 'Decidir en qué proveedor / tipo de caja reinvertir en la próxima compra',
    signal: 'Al comparar cajas con varios ciclos, el precio de compra barato engaña si trae mucha merma o bajo margen.',
    action:
      'Ordena por ROI Piso y compara tres datos juntos: bajo % de Merma + buen Margen % (> 40%) + menores Días Inv. para alcanzar 100% de Payback. Ese perfil de lote debe llevar mayor presupuesto en tu siguiente ronda.',
    containerClass: 'border-teal-200 dark:border-teal-800/70 bg-teal-50/40 dark:bg-teal-950/20',
    badgeClass: 'bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-200',
    badgeText: 'Decisión de Reinversión'
  },
  {
    scenario: '"Margen %" bajo o "Costo Cort." alto respecto a "Gan. Bruta"',
    signal: 'Se vende volumen, pero se está regalando margen en descuentos excesivos o demasiadas cortesías.',
    action:
      'Audita los descuentos debajo del precio Publicado, sube el Piso en futuros ingresos si la demanda acompaña y limita las cortesías a acciones con retorno medible.',
    containerClass: 'border-rose-200 dark:border-rose-800/70 bg-rose-50/40 dark:bg-rose-950/20',
    badgeClass: 'bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200',
    badgeText: 'Cuidar Margen'
  }
];
