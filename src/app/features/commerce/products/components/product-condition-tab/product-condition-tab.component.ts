import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Select } from 'primeng/select';
import { Tag } from 'primeng/tag';
import { Textarea } from 'primeng/textarea';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { LucideCircleAlert, LucideCircleCheck } from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';

@Component({
  selector: 'app-product-condition-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Tag,
    Select,
    ToggleSwitch,
    Textarea,
    LucideCircleCheck,
    LucideCircleAlert
  ],
  templateUrl: './product-condition-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductConditionTabComponent {
  // Context & Read-only Inputs
  readonly physicalConditions = input<CatalogItem[]>([]);
  readonly calculatedProductStatus = input<{
    value: 'AVAILABLE' | 'SOLD_OUT' | 'SCRAPPED';
    label: string;
    severity: 'success' | 'secondary' | 'danger';
  }>({ value: 'AVAILABLE', label: 'Disponible', severity: 'success' });
  readonly initialQuantity = input<number>(1);
  readonly mermaQuantity = input<number>(0);

  // Two-way Models
  readonly physicalCondition = model<string>('OPERATIONAL');
  readonly isReviewed = model<boolean>(false);
  readonly defectDetail = model<string>('');
}
