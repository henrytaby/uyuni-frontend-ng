import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MessageService } from 'primeng/api';

import { CatalogItem } from '@core/models/catalog.model';

import {
  AI_RESEARCH_TOOLS,
  buildProductResearchPrompt,
  DEFAULT_BOLIVIA_EXCHANGE_RATE_BS,
  GEMINI_CHAT_URL,
  ProductMasterResearchGuideDialogComponent
} from './product-master-research-guide-dialog.component';

describe('ProductMasterResearchGuideDialogComponent', () => {
  let component: ProductMasterResearchGuideDialogComponent;
  let fixture: ComponentFixture<ProductMasterResearchGuideDialogComponent>;
  let messageService: jest.Mocked<MessageService>;

  const mockCategories: CatalogItem[] = [
    { value: 'cat-1', label: 'Salud & Bienestar' },
    { value: 'cat-2', label: 'Tecnología & Computación' }
  ];

  beforeEach(async () => {
    messageService = {
      add: jest.fn()
    } as unknown as jest.Mocked<MessageService>;

    await TestBed.configureTestingModule({
      imports: [ProductMasterResearchGuideDialogComponent],
      providers: [{ provide: MessageService, useValue: messageService }]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterResearchGuideDialogComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('visible', true);
    fixture.componentRef.setInput('productName', 'Set x3 Lentes de Lectura JM');
    fixture.componentRef.setInput('categories', mockCategories);
    fixture.componentRef.setInput('referenceUrls', [
      'https://www.amazon.co.uk/dp/B0CFPTYVH8',
      'https://www.amazon.co.uk/dp/B0CFPTYVH8'
    ]);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('debe crearse correctamente e inyectar URLs deduplicadas, categorías y tipo de cambio', () => {
    expect(component).toBeTruthy();
    expect(component.geminiChatUrl).toBe(GEMINI_CHAT_URL);
    expect(component.exchangeRateBs()).toBe(DEFAULT_BOLIVIA_EXCHANGE_RATE_BS);
    expect(component.pricingMode()).toBe('opportunity');
    expect(component.cleanReferenceUrls()).toEqual(['https://www.amazon.co.uk/dp/B0CFPTYVH8']);
    expect(component.categoryLabels()).toEqual([
      'Salud & Bienestar',
      'Tecnología & Computación'
    ]);

    const prompt = component.generatedPrompt();
    expect(prompt).toContain('Set x3 Lentes de Lectura JM');
    expect(prompt).toContain('1. https://www.amazon.co.uk/dp/B0CFPTYVH8');
    expect(prompt).toContain('- Salud & Bienestar');
    expect(prompt).toContain('- Tecnología & Computación');
    expect(prompt).toContain('AliExpress / Temu / Alibaba');
    expect(prompt).toContain('amazon.com.au está en AUD');
    expect(prompt).toContain(`Usa ${DEFAULT_BOLIVIA_EXCHANGE_RATE_BS} Bs. por 1 USD`);
    expect(prompt).toContain('MODO OPORTUNIDAD / ROTACIÓN RÁPIDA');
    expect(prompt).toContain('Precio Oficial (Bs.)');
    expect(prompt).toContain('Precio Publicado (Bs.)');
    expect(prompt).toContain('Precio Mínimo (Bs.)');
    expect(prompt).toContain('MÁXIMO 1000 CARACTERES');
  });

  it('debe cambiar a modo Retail Tienda y permitir tipo de cambio automático', () => {
    component.selectPricingMode('retail');
    component.exchangeRateBs.set('');

    const prompt = component.generatedPrompt();
    expect(prompt).toContain('MODO RETAIL / MARGEN ESTÁNDAR');
    expect(prompt).toContain('Investiga el tipo de cambio paralelo / USDT P2P actual en Bolivia');
  });

  it('debe construir el prompt sin URLs indicando investigación por nombre y fotos/etiqueta', () => {
    const prompt = buildProductResearchPrompt({
      productName: 'Taladro Inalámbrico 20V',
      referenceUrls: [],
      categories: ['Herramientas & Medición'],
      includePhotoAnalysis: true,
      extraNotes: 'Costo aprox. 180 Bs'
    });

    expect(prompt).toContain('No se han agregado URLs de referencia todavía.');
    expect(prompt).toContain('ANÁLISIS VISUAL DE FOTOS Y ETIQUETAS ADJUNTAS');
    expect(prompt).toContain('Costo aprox. 180 Bs');
    expect(prompt).toContain('- Herramientas & Medición');
  });

  it('no debe incluir bloque de fotos si includePhotoAnalysis se desactiva', () => {
    expect(component.includePhotoAnalysis()).toBe(true);
    component.togglePhotoAnalysis();
    expect(component.includePhotoAnalysis()).toBe(false);
    expect(component.generatedPrompt()).not.toContain('ANÁLISIS VISUAL DE FOTOS Y ETIQUETAS ADJUNTAS');
  });

  it('debe exponer accesos directos a Gemini, ChatGPT y Perplexity', () => {
    expect(component.aiTools).toEqual(AI_RESEARCH_TOOLS);
    expect(component.aiTools.map(t => t.id)).toEqual(['gemini', 'chatgpt', 'perplexity']);
  });

  it('debe copiar el prompt generado al portapapeles y mostrar notificación', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    });

    component.copyPrompt();
    await Promise.resolve();

    expect(writeText).toHaveBeenCalledWith(component.generatedPrompt());
    expect(component.copied()).toBe(true);
    expect(messageService.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'success',
        summary: 'Prompt Research IA Copiado'
      })
    );
  });

  it('debe cerrar el diálogo al presionar Escape cuando está visible', () => {
    expect(component.visible()).toBe(true);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(component.visible()).toBe(false);
  });
});
