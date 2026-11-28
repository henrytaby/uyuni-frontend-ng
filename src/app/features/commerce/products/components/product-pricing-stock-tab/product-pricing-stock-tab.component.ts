import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { InputNumber } from 'primeng/inputnumber';
import { Textarea } from 'primeng/textarea';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { Tooltip } from 'primeng/tooltip';
import {
  LucideCircleAlert,
  LucideCircleCheck,
  LucideDollarSign,
  LucideInfo,
  LucidePackage,
  LucideShieldCheck,
  LucideTrendingUp
} from '@lucide/angular';

@Component({
  selector: 'app-product-pricing-stock-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InputNumber,
    Textarea,
    ToggleSwitch,
    Tooltip,
    LucideDollarSign,
    LucideCircleAlert,
    LucideCircleCheck,
    LucideShieldCheck,
    LucideTrendingUp,
    LucideInfo,
    LucidePackage
  ],
  templateUrl: './product-pricing-stock-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductPricingStockTabComponent {
  // Read-only & Computed Inputs
  readonly soldQuantity = input<number>(0);
  readonly isCostPriceDisabled = input<boolean>(false);
  readonly discountMargin = input<number>(0);
  readonly estimatedMargin = input<number | null>(null);
  readonly calculatedAvailableQuantity = input<number>(0);

  // Validation Inputs
  readonly pricingValidation = input<{ isValid: boolean; error: string | null }>({
    isValid: true,
    error: null
  });
  readonly costPriceValidation = input<{ isValid: boolean; error: string | null }>({
    isValid: true,
    error: null
  });
  readonly quantityValidation = input<{ isValid: boolean; error: string | null }>({
    isValid: true,
    error: null
  });

  // Two-way Models (Precios)
  readonly publishedPrice = model<number>(0);
  readonly minimumPrice = model<number>(0);
  readonly costPrice = model<number | null>(null);

  // Two-way Models (Inspección Técnica y Observaciones)
  readonly isReviewed = model<boolean>(false);
  readonly defectDetail = model<string>('');

  // Quantity Inputs & Outputs
  readonly initialQuantity = input<number>(1);
  readonly mermaQuantity = input<number>(0);
  readonly initialQuantityChange = output<number | null>();
  readonly mermaQuantityChange = output<number | null>();
}
