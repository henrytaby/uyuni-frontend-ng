import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Textarea } from 'primeng/textarea';
import { ToggleSwitch } from 'primeng/toggleswitch';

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
    ProductMasterLinksComponent
  ],
  templateUrl: './product-master-marketing-tab.component.html',
  styleUrls: ['./product-master-marketing-tab.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductMasterMarketingTabComponent {
  readonly store = inject(ProductMasterFormStore);
}
