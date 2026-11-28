import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Textarea } from 'primeng/textarea';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { LucideVideo } from '@lucide/angular';

import { ConfigService } from '@core/config/config.service';

import { ProductMasterExternalLink } from '../../models/product-master.model';
import { ProductMasterFormStore } from '../../services/product-master-form.store';
import { ProductMasterLinksComponent } from '../product-master-links/product-master-links.component';

@Component({
  selector: 'app-product-master-marketing-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Textarea,
    ToggleSwitch,
    LucideVideo,
    ProductMasterLinksComponent
  ],
  templateUrl: './product-master-marketing-tab.component.html',
  styleUrls: ['./product-master-marketing-tab.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductMasterMarketingTabComponent {
  readonly store = inject(ProductMasterFormStore);
  private readonly configService = inject(ConfigService);

  readonly publicCatalogUrl = computed<string | null>(() => {
    const base = this.configService.publicCatalogUrl;
    return base ? base : null;
  });

  readonly videoLinksChanged = output<{
    masterId: string;
    videoLinks: ProductMasterExternalLink[];
    hasVideo: boolean;
  }>();

  onVideoLinksChanged(links: ProductMasterExternalLink[]): void {
    this.store.onVideoLinksChanged(links);
    const masterId = this.store.currentProduct()?.id;
    if (masterId) {
      this.videoLinksChanged.emit({
        masterId,
        videoLinks: links,
        hasVideo: links.length > 0
      });
    }
  }
}
