import { CommonModule, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { InputNumber } from 'primeng/inputnumber';
import { Tooltip } from 'primeng/tooltip';
import {
  LucideCircleAlert,
  LucideDollarSign,
  LucideInfo,
  LucideLayers,
  LucidePackage
} from '@lucide/angular';

import { ProductMasterFormStore } from '../../services/product-master-form.store';

@Component({
  selector: 'app-product-master-pricing-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DecimalPipe,
    InputNumber,
    Tooltip,
    LucidePackage,
    LucideDollarSign,
    LucideInfo,
    LucideCircleAlert,
    LucideLayers
  ],
  templateUrl: './product-master-pricing-tab.component.html',
  styleUrls: ['./product-master-pricing-tab.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductMasterPricingTabComponent {
  readonly store = inject(ProductMasterFormStore);
}
