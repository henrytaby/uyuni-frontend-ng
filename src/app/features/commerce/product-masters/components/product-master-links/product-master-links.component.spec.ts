import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { ProductMasterExternalLink } from '../../models/product-master.model';
import { ProductMasterService } from '../../services/product-master.service';
import { ProductMasterLinksComponent } from './product-master-links.component';

describe('ProductMasterLinksComponent', () => {
  let component: ProductMasterLinksComponent;
  let componentRef: ComponentRef<ProductMasterLinksComponent>;
  let fixture: ComponentFixture<ProductMasterLinksComponent>;
  let productMasterService: jest.Mocked<ProductMasterService>;
  let confirmationService: ConfirmationService;
  let messageService: MessageService;

  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  const sampleLink: ProductMasterExternalLink = {
    id: 'link-1',
    product_master_id: 'master-1',
    url: 'https://www.facebook.com/marketplace/item/112233/',
    portal: 'FACEBOOK',
    link_type: 'MARKETPLACE',
    label: 'Marketplace Liz',
    is_primary: true,
    is_public: true,
    sort_order: 1,
    created_at: '2026-11-14T00:00:00Z',
    updated_at: '2026-11-14T00:00:00Z'
  };

  beforeEach(async () => {
    const serviceMock = {
      addExternalLink: jest.fn(),
      updateExternalLink: jest.fn(),
      setPrimaryExternalLink: jest.fn(),
      reorderExternalLinks: jest.fn(),
      deleteExternalLink: jest.fn()
    };

    await TestBed.configureTestingModule({
      imports: [ProductMasterLinksComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ConfirmationService,
        MessageService,
        { provide: ProductMasterService, useValue: serviceMock },
        { provide: LoggerService, useValue: mockLogger }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterLinksComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    productMasterService = TestBed.inject(ProductMasterService) as unknown as jest.Mocked<ProductMasterService>;
    confirmationService = TestBed.inject(ConfirmationService);
    messageService = TestBed.inject(MessageService);
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('Portal badge configuration', () => {
    it('should return correct badge and brand icon for FACEBOOK', () => {
      const info = component.getPortalInfo('FACEBOOK');
      expect(info.name).toBe('Facebook');
      expect(info.badgeClass).toContain('text-blue-600');
      expect(info.iconClass).toBe('pi pi-facebook');
    });

    it('should return WhatsApp brand icon for WHATSAPP', () => {
      const info = component.getPortalInfo('WHATSAPP');
      expect(info.name).toBe('WhatsApp');
      expect(info.iconClass).toBe('pi pi-whatsapp');
    });

    it('should return correct badge for AMAZON', () => {
      const info = component.getPortalInfo('AMAZON');
      expect(info.name).toBe('Amazon');
      expect(info.badgeClass).toContain('text-amber-700');
      expect(info.iconClass).toBe('pi pi-shopping-bag');
    });

    it('should return fallback badge for unknown portal', () => {
      const info = component.getPortalInfo('CUSTOM_SITE');
      expect(info.name).toBe('CUSTOM_SITE');
      expect(info.badgeClass).toContain('text-gray-600');
    });
  });

  describe('addLink', () => {
    it('should show warning if masterId is missing', () => {
      jest.spyOn(messageService, 'add');
      componentRef.setInput('masterId', null);
      component.newUrl.set('https://amazon.es/item');

      component.addLink();

      expect(messageService.add).toHaveBeenCalledWith(
        expect.objectContaining({ severity: 'warn', summary: 'Ficha No Guardada' })
      );
      expect(productMasterService.addExternalLink).not.toHaveBeenCalled();
    });

    it('should add a new link successfully and update state', () => {
      componentRef.setInput('masterId', 'master-1');
      componentRef.setInput('linkType', 'MARKETPLACE');
      component.newUrl.set('https://www.facebook.com/marketplace/item/112233/');
      component.newLabel.set('Marketplace Liz');

      productMasterService.addExternalLink.mockReturnValue(of(sampleLink));

      component.addLink();

      expect(productMasterService.addExternalLink).toHaveBeenCalledWith('master-1', {
        url: 'https://www.facebook.com/marketplace/item/112233/',
        link_type: 'MARKETPLACE',
        label: 'Marketplace Liz',
        is_public: true
      });
      expect(component.links()).toContainEqual(sampleLink);
      expect(component.newUrl()).toBe('');
      expect(component.newLabel()).toBe('');
    });
  });

  describe('setAsPrimary', () => {
    it('should set an existing link as primary', () => {
      componentRef.setInput('masterId', 'master-1');
      const nonPrimaryLink: ProductMasterExternalLink = {
        ...sampleLink,
        id: 'link-2',
        is_primary: false
      };
      component.links.set([sampleLink, nonPrimaryLink]);

      productMasterService.setPrimaryExternalLink.mockReturnValue(
        of({ ...nonPrimaryLink, is_primary: true })
      );

      component.setAsPrimary(nonPrimaryLink);

      expect(productMasterService.setPrimaryExternalLink).toHaveBeenCalledWith('master-1', 'link-2');
      const updated = component.links().find(l => l.id === 'link-2');
      expect(updated?.is_primary).toBe(true);
      const previous = component.links().find(l => l.id === 'link-1');
      expect(previous?.is_primary).toBe(false);
    });
  });

  describe('togglePublicVisibility', () => {
    it('should toggle is_public from true to false', () => {
      componentRef.setInput('masterId', 'master-1');
      component.links.set([sampleLink]);

      productMasterService.updateExternalLink.mockReturnValue(
        of({ ...sampleLink, is_public: false })
      );

      component.togglePublicVisibility(sampleLink);

      expect(productMasterService.updateExternalLink).toHaveBeenCalledWith('master-1', 'link-1', {
        is_public: false
      });
      expect(component.links()[0].is_public).toBe(false);
    });
  });

  describe('confirmDelete', () => {
    it('should delete a link when confirmed', () => {
      componentRef.setInput('masterId', 'master-1');
      component.links.set([sampleLink]);

      jest.spyOn(confirmationService, 'confirm').mockImplementation(opts => {
        if (opts.accept) {
          opts.accept();
        }
        return confirmationService;
      });

      productMasterService.deleteExternalLink.mockReturnValue(
        of({ message: 'Enlace eliminado exitosamente' })
      );

      component.confirmDelete(sampleLink);

      expect(productMasterService.deleteExternalLink).toHaveBeenCalledWith('master-1', 'link-1');
      expect(component.links()).toEqual([]);
    });

    it('should remove link from local state in create mode when confirmed', () => {
      componentRef.setInput('masterId', null);
      component.links.set([sampleLink]);

      jest.spyOn(confirmationService, 'confirm').mockImplementation(opts => {
        if (opts.accept) {
          opts.accept();
        }
        return confirmationService;
      });

      component.confirmDelete(sampleLink);

      expect(productMasterService.deleteExternalLink).not.toHaveBeenCalled();
      expect(component.links()).toEqual([]);
    });
  });

  describe('copyUrl', () => {
    it('should write URL to clipboard and update copiedLinkId', async () => {
      const writeTextMock = jest.fn().mockResolvedValue(undefined);
      Object.assign(navigator, {
        clipboard: {
          writeText: writeTextMock
        }
      });

      component.copyUrl('https://amazon.com', 'link-1');

      expect(writeTextMock).toHaveBeenCalledWith('https://amazon.com');
      await Promise.resolve();
      expect(component.copiedLinkId()).toBe('link-1');
    });
  });

  describe('Inline link editing (startEdit, cancelEdit, saveEdit)', () => {
    it('should initialize edit state with link data on startEdit', () => {
      component.startEdit(sampleLink);

      expect(component.editingLinkId()).toBe('link-1');
      expect(component.editUrl()).toBe(sampleLink.url);
      expect(component.editLabel()).toBe(sampleLink.label);
      expect(component.editIsPublic()).toBe(sampleLink.is_public);
    });

    it('should reset edit state on cancelEdit', () => {
      component.startEdit(sampleLink);
      component.cancelEdit();

      expect(component.editingLinkId()).toBeNull();
      expect(component.editUrl()).toBe('');
      expect(component.editLabel()).toBe('');
      expect(component.editIsPublic()).toBe(true);
    });

    it('should warn when attempting to save with empty url', () => {
      jest.spyOn(messageService, 'add');
      component.startEdit(sampleLink);
      component.editUrl.set('   ');

      component.saveEdit(sampleLink);

      expect(messageService.add).toHaveBeenCalledWith(
        expect.objectContaining({ severity: 'warn', summary: 'URL requerida' })
      );
      expect(productMasterService.updateExternalLink).not.toHaveBeenCalled();
    });

    it('should update link in memory when masterId is null (create mode)', () => {
      componentRef.setInput('masterId', null);
      component.links.set([sampleLink]);
      component.startEdit(sampleLink);
      component.editUrl.set('https://www.facebook.com/marketplace/item/999999/');
      component.editLabel.set('Marketplace Juan Actualizado');

      component.saveEdit(sampleLink);

      expect(productMasterService.updateExternalLink).not.toHaveBeenCalled();
      const updated = component.links().find(l => l.id === 'link-1');
      expect(updated?.url).toBe('https://www.facebook.com/marketplace/item/999999/');
      expect(updated?.label).toBe('Marketplace Juan Actualizado');
      expect(component.editingLinkId()).toBeNull();
    });

    it('should call updateExternalLink and persist changes when masterId exists', () => {
      componentRef.setInput('masterId', 'master-1');
      component.links.set([sampleLink]);
      component.startEdit(sampleLink);
      component.editUrl.set('https://www.facebook.com/marketplace/item/888888/');
      component.editLabel.set('Marketplace Editado');

      const serverUpdated: ProductMasterExternalLink = {
        ...sampleLink,
        url: 'https://www.facebook.com/marketplace/item/888888/',
        label: 'Marketplace Editado'
      };

      productMasterService.updateExternalLink.mockReturnValue(of(serverUpdated));

      component.saveEdit(sampleLink);

      expect(productMasterService.updateExternalLink).toHaveBeenCalledWith('master-1', 'link-1', {
        url: 'https://www.facebook.com/marketplace/item/888888/',
        label: 'Marketplace Editado',
        is_public: true
      });
      const updated = component.links().find(l => l.id === 'link-1');
      expect(updated?.url).toBe('https://www.facebook.com/marketplace/item/888888/');
      expect(component.editingLinkId()).toBeNull();
    });
  });

  describe('VIDEO linkType support, reordering and modal preview', () => {
    const sampleVideo1: ProductMasterExternalLink = {
      id: 'vid-1',
      product_master_id: 'master-1',
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      portal: 'YOUTUBE',
      link_type: 'VIDEO',
      label: 'Demo Uso',
      is_primary: true,
      is_public: true,
      sort_order: 1,
      embed_url: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
      player_type: 'EMBED_IFRAME'
    };

    const sampleVideo2: ProductMasterExternalLink = {
      id: 'vid-2',
      product_master_id: 'master-1',
      url: 'https://cdn.example.com/unboxing.mp4',
      portal: 'OTHER',
      link_type: 'VIDEO',
      label: 'Unboxing',
      is_primary: false,
      is_public: false,
      sort_order: 2,
      embed_url: 'https://cdn.example.com/unboxing.mp4',
      player_type: 'HTML5_VIDEO'
    };

    it('should add a VIDEO link with is_public flag and link_type=VIDEO', () => {
      componentRef.setInput('masterId', 'master-1');
      componentRef.setInput('linkType', 'VIDEO');
      component.newUrl.set('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
      component.newLabel.set('Demo Uso');
      component.newIsPublic.set(false);

      productMasterService.addExternalLink.mockReturnValue(of({ ...sampleVideo1, is_public: false }));

      component.addLink();

      expect(productMasterService.addExternalLink).toHaveBeenCalledWith('master-1', {
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        link_type: 'VIDEO',
        label: 'Demo Uso',
        is_public: false
      });
      expect(component.newIsPublic()).toBe(true);
      expect(component.links().length).toBe(1);
    });

    it('should reorder videos via moveLink, filter server response by linkType, and rollback on error', () => {
      componentRef.setInput('masterId', 'master-1');
      componentRef.setInput('linkType', 'VIDEO');
      component.links.set([sampleVideo1, sampleVideo2]);

      const reorderedVideo2 = { ...sampleVideo2, sort_order: 1 };
      const reorderedVideo1 = { ...sampleVideo1, sort_order: 2 };
      const unrelatedMarketplaceLink: ProductMasterExternalLink = {
        ...sampleLink,
        id: 'mkt-99',
        link_type: 'MARKETPLACE',
        sort_order: 1
      };

      productMasterService.reorderExternalLinks.mockReturnValue(
        of([reorderedVideo2, reorderedVideo1, unrelatedMarketplaceLink])
      );

      component.moveLink(1, -1);

      expect(productMasterService.reorderExternalLinks).toHaveBeenCalledWith('master-1', [
        { id: 'vid-2', sort_order: 1 },
        { id: 'vid-1', sort_order: 2 }
      ]);
      expect(component.sortedLinks().map(v => v.id)).toEqual(['vid-2', 'vid-1']);

      // Rollback on error
      productMasterService.reorderExternalLinks.mockReturnValueOnce(
        throwError(() => ({ error: { detail: 'Error de red' } }))
      );
      component.moveLink(0, 1);
      expect(component.sortedLinks().map(v => v.id)).toEqual(['vid-2', 'vid-1']);
    });

    it('should open video preview dialog when openVideoPreview is called', () => {
      componentRef.setInput('linkType', 'VIDEO');
      component.openVideoPreview(sampleVideo1);
      expect(component.previewVideoLink()).toEqual(sampleVideo1);
    });

    it('should render compact single-line empty state for VIDEO, MARKETPLACE and REFERENCE', () => {
      componentRef.setInput('masterId', 'master-1');
      component.links.set([]);

      componentRef.setInput('linkType', 'VIDEO');
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('No hay videos registrados aún.');

      componentRef.setInput('linkType', 'MARKETPLACE');
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('No hay publicaciones registradas aún.');

      componentRef.setInput('linkType', 'REFERENCE');
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('No hay enlaces de referencia registrados aún.');
    });

    it('should toggle the inline video link guide when toggleVideoGuide is called', () => {
      componentRef.setInput('masterId', 'master-1');
      componentRef.setInput('linkType', 'VIDEO');
      fixture.detectChanges();

      expect(component.showVideoGuide()).toBe(false);
      expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Guía rápida: cómo y dónde subir videos');

      component.toggleVideoGuide();
      fixture.detectChanges();

      expect(component.showVideoGuide()).toBe(true);
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('1° YouTube / Shorts (Recomendado)');
    });
  });
});
