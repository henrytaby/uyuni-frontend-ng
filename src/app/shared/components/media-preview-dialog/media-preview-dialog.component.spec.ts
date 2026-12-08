import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MediaGalleryItem } from '@shared/models/media-gallery.model';

import { MediaPreviewDialogComponent } from './media-preview-dialog.component';

describe('MediaPreviewDialogComponent', () => {
  let component: MediaPreviewDialogComponent<MediaGalleryItem>;
  let fixture: ComponentFixture<MediaPreviewDialogComponent<MediaGalleryItem>>;

  const mockItems: MediaGalleryItem[] = [
    {
      id: 'img-1',
      url: 'https://res.cloudinary.com/demo/image/upload/sample1.webp',
      title: 'Foto 1',
      sort_order: 1,
      width: 800,
      height: 800,
      file_size_bytes: 102400,
      format: 'webp'
    },
    {
      id: 'img-2',
      url: 'https://res.cloudinary.com/demo/image/upload/sample2.webp',
      title: 'Foto 2',
      sort_order: 2,
      width: 1200,
      height: 1200,
      file_size_bytes: 204800,
      format: 'webp'
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MediaPreviewDialogComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(MediaPreviewDialogComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('items', mockItems);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('debe navegar adelante, atrás y responder a las flechas del teclado', () => {
    component.openPreview(mockItems[0]);
    expect(component.previewIndex()).toBe(0);
    expect(component.hasPreviousPreview()).toBe(false);
    expect(component.hasNextPreview()).toBe(true);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true }));
    expect(component.previewItem()?.id).toBe('img-2');
    expect(component.hasPreviousPreview()).toBe(true);
    expect(component.hasNextPreview()).toBe(false);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true }));
    expect(component.previewItem()?.id).toBe('img-1');

    component.closePreview();
    expect(component.previewItem()).toBeNull();
  });
});
