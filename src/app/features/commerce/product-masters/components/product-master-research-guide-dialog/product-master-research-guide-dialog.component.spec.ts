import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MessageService } from 'primeng/api';

import { CatalogItem } from '@core/models/catalog.model';

import {
  buildProductResearchPrompt,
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

  it('debe crearse correctamente e inyectar URLs deduplicadas y categorías reales', () => {
    expect(component).toBeTruthy();
    expect(component.geminiChatUrl).toBe(GEMINI_CHAT_URL);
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
    expect(prompt).toContain('Precio Oficial (Bs.)');
    expect(prompt).toContain('Precio Publicado (Bs.)');
    expect(prompt).toContain('Precio Mínimo (Bs.)');
    expect(prompt).toContain('MÁXIMO 1000 CARACTERES');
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

  it('debe alternar entre secciones del diálogo', () => {
    expect(component.activeTab()).toBe('all');
    component.selectTab('guide');
    expect(component.activeTab()).toBe('guide');
    component.selectTab('prompt');
    expect(component.activeTab()).toBe('prompt');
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
