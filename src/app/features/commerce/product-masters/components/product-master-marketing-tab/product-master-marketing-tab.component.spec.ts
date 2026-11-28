import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';

import { ConfigService } from '@core/config/config.service';

import { ProductMasterService } from '../../services/product-master.service';
import { ProductMasterFormStore } from '../../services/product-master-form.store';
import { ProductMasterMarketingTabComponent } from './product-master-marketing-tab.component';

describe('ProductMasterMarketingTabComponent', () => {
  let component: ProductMasterMarketingTabComponent;
  let fixture: ComponentFixture<ProductMasterMarketingTabComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductMasterMarketingTabComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ConfirmationService,
        MessageService,
        ProductMasterFormStore,
        { provide: ProductMasterService, useValue: {} },
        { provide: ConfigService, useValue: { apiUrl: 'http://localhost:8000/api', publicCatalogUrl: 'https://catalogo.ejemplo.com' } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterMarketingTabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and inject ProductMasterFormStore', () => {
    expect(component).toBeTruthy();
    expect(component.store).toBeTruthy();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Videos del Producto');
  });

  it('should sync video links in store and emit videoLinksChanged when masterId exists', () => {
    const emitSpy = jest.spyOn(component.videoLinksChanged, 'emit');
    component.store.initForm(
      {
        id: 'pm-1',
        item_number: 10,
        name: 'Producto Test',
        official_price: 100,
        minimum_price: 80,
        published_price: 90,
        currency: 'BOB',
        is_reviewed: true,
        is_fb_verified: false,
        has_video: false,
        is_published_marketplace: false,
        is_whatsapp_published: false,
        is_active: true,
        total_available_stock: 1,
        total_sold_stock: 0,
        total_merma_stock: 0
      },
      'edit'
    );

    const newVideos = [
      {
        id: 'vid-1',
        product_master_id: 'pm-1',
        url: 'https://youtu.be/abc',
        portal: 'YOUTUBE',
        link_type: 'VIDEO' as const,
        label: 'Demo',
        is_primary: true,
        is_public: true,
        sort_order: 1,
        embed_url: 'https://www.youtube-nocookie.com/embed/abc',
        player_type: 'EMBED_IFRAME' as const
      }
    ];

    component.onVideoLinksChanged(newVideos);

    expect(component.store.videoLinks()).toEqual(newVideos);
    expect(component.store.hasVideo()).toBe(true);
    expect(emitSpy).toHaveBeenCalledWith({
      masterId: 'pm-1',
      videoLinks: newVideos,
      hasVideo: true
    });
  });
});
