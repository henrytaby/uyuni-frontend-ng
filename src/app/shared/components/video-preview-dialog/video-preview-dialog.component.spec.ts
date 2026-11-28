import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VideoEmbedLink } from '@shared/utils/video-embed.utils';

import { VideoPreviewDialogComponent } from './video-preview-dialog.component';

describe('VideoPreviewDialogComponent', () => {
  let component: VideoPreviewDialogComponent;
  let fixture: ComponentFixture<VideoPreviewDialogComponent>;

  const sampleVideo: VideoEmbedLink = {
    id: 'vid-1',
    url: 'https://www.tiktok.com/@novabox/video/123456',
    portal: 'TIKTOK',
    label: 'Unboxing Proyector',
    is_primary: true,
    is_public: true,
    embed_url: 'https://www.tiktok.com/embed/v2/123456',
    player_type: 'EMBED_IFRAME'
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VideoPreviewDialogComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(VideoPreviewDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should compute title, playback mode label and clear video when closed', () => {
    expect(component.dialogTitle()).toBe('Vista Previa de Video');

    component.video.set(sampleVideo);
    fixture.detectChanges();

    expect(component.dialogTitle()).toBe('Unboxing Proyector');
    expect(component.effectiveModeLabel()).toBe('Reproductor Seguro');
    expect(component.safeExternalHref()).toBe('https://www.tiktok.com/@novabox/video/123456');

    component.onVisibleChange(false);
    expect(component.video()).toBeNull();
  });

  it('should share product and video via WhatsApp from modal footer', () => {
    const openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);
    fixture.componentRef.setInput('product', {
      name: 'Proyector HY320',
      published_price: 600,
      currency: 'BOB',
      description: 'Cine portátil en casa'
    });
    component.video.set(sampleVideo);
    fixture.detectChanges();

    expect(document.body.textContent).toContain('WhatsApp');
    expect(document.body.querySelector('.pi-whatsapp')).toBeTruthy();

    component.shareOnWhatsApp();

    expect(openSpy).toHaveBeenCalledTimes(1);
    const [waUrl, target, features] = openSpy.mock.calls[0];
    expect(String(waUrl)).toContain('https://wa.me/?text=');
    expect(decodeURIComponent(String(waUrl))).toContain('*Proyector HY320*');
    expect(decodeURIComponent(String(waUrl))).toContain('Precio: BOB 600');
    expect(decodeURIComponent(String(waUrl))).toContain(`Video: ${sampleVideo.url}`);
    expect(target).toBe('_blank');
    expect(features).toBe('noopener,noreferrer');

    component.onVisibleChange(false);
    fixture.detectChanges();
    openSpy.mockRestore();
  });
});
