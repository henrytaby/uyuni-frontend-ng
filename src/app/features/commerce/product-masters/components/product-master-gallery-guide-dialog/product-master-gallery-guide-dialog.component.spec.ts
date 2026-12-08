import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MessageService } from 'primeng/api';

import {
  AMZ_DOWNLOADER_EXTENSION_URL,
  GALLERY_AI_TOOLS,
  MASTER_PRODUCT_PHOTO_PROMPT,
  ProductMasterGalleryGuideDialogComponent
} from './product-master-gallery-guide-dialog.component';

describe('ProductMasterGalleryGuideDialogComponent', () => {
  let component: ProductMasterGalleryGuideDialogComponent;
  let fixture: ComponentFixture<ProductMasterGalleryGuideDialogComponent>;
  let messageService: jest.Mocked<MessageService>;

  beforeEach(async () => {
    messageService = {
      add: jest.fn()
    } as unknown as jest.Mocked<MessageService>;

    await TestBed.configureTestingModule({
      imports: [ProductMasterGalleryGuideDialogComponent],
      providers: [
        { provide: MessageService, useValue: messageService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterGalleryGuideDialogComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('visible', true);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('debe crearse correctamente y exponer los recursos de ayuda', () => {
    expect(component).toBeTruthy();
    expect(component.amzExtensionUrl).toBe(AMZ_DOWNLOADER_EXTENSION_URL);
    expect(component.masterPrompt).toContain('#FFFFFF');
    expect(component.masterPrompt).toContain('PROPORCIÓN 1:1');
  });

  it('debe exponer accesos directos a Gemini, ChatGPT, Google Flow y Google Whisk', () => {
    expect(component.aiTools).toEqual(GALLERY_AI_TOOLS);
    expect(component.aiTools.map(t => t.id)).toEqual([
      'gemini',
      'chatgpt',
      'google-flow',
      'google-whisk'
    ]);
  });

  it('debe copiar el Prompt Maestro al portapapeles y mostrar notificación', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    });

    component.copyText(MASTER_PRODUCT_PHOTO_PROMPT, 'prompt');
    await Promise.resolve();

    expect(writeText).toHaveBeenCalledWith(MASTER_PRODUCT_PHOTO_PROMPT);
    expect(component.copiedKey()).toBe('prompt');
    expect(messageService.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'success',
        summary: 'Prompt Maestro Copiado'
      })
    );
  });

  it('debe copiar el enlace de AMZ Downloader al portapapeles', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    });

    component.copyText(AMZ_DOWNLOADER_EXTENSION_URL, 'amz-url');
    await Promise.resolve();

    expect(writeText).toHaveBeenCalledWith(AMZ_DOWNLOADER_EXTENSION_URL);
    expect(component.copiedKey()).toBe('amz-url');
  });

  it('debe cerrar el diálogo al presionar Escape cuando está visible', () => {
    expect(component.visible()).toBe(true);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(component.visible()).toBe(false);
  });
});
