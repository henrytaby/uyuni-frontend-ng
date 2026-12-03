import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { LucideCheck, LucideInfo, LucideSearch } from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';

import { ValidationResult } from '@shared/models/validation.model';
import { CloudinaryUrlPipe } from '@shared/pipe/cloudinary-url.pipe';
import { ValidationVisibility } from '@shared/utils/validation-visibility';

import { Batch } from '@features/commerce/batches/models/batch.model';
import { ProductMaster } from '@features/commerce/product-masters/models/product-master.model';

@Component({
  selector: 'app-product-master-batch-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Select,
    InputText,
    CloudinaryUrlPipe,
    LucideSearch,
    LucideCheck,
    LucideInfo
  ],
  templateUrl: './product-master-batch-tab.component.html',
  styleUrls: ['./product-master-batch-tab.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductMasterBatchTabComponent {
  // Catalogs & Context Inputs
  readonly masterProducts = input<CatalogItem[]>([]);
  readonly batches = input<CatalogItem[]>([]);
  readonly selectedMasterProduct = input<ProductMaster | null>(null);
  readonly selectedBatch = input<Batch | null>(null);
  readonly costingMethod = input<string>('SPECIFIC_ITEM');
  readonly masterProductValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly batchValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly formSubmitted = input<boolean>(false);

  // Field Inputs & Models
  readonly masterProductId = input<string | null>(null);
  readonly batchId = input<string | null>(null);
  readonly variantName = model<string>('');

  // Outputs
  readonly masterProductChange = output<string | null>();
  readonly batchChange = output<string | null>();

  readonly visibility = new ValidationVisibility();

  touch(field: string): void {
    this.visibility.touch(field);
  }

  showError(field: string, validation: ValidationResult): boolean {
    return this.visibility.shouldShow(field, validation, this.formSubmitted());
  }

  /**
   * Descompone el label de una ficha maestra en número de catálogo (#xxx) y nombre
   * para renderizar el selector con formato ERP de alta densidad.
   */
  parseMasterItem(optOrValue?: CatalogItem | string | null): { itemNumber: string; name: string } {
    if (!optOrValue) return { itemNumber: '', name: '' };

    let label = '';
    if (typeof optOrValue === 'string') {
      const found = this.masterProducts().find(m => String(m.value) === optOrValue);
      label = found ? found.label : optOrValue;
    } else if (optOrValue && typeof optOrValue === 'object' && 'label' in optOrValue) {
      label = optOrValue.label || '';
    }

    if (!label) return { itemNumber: '', name: '' };

    const trimmed = label.trim();
    const match = trimmed.match(/^([#0-9A-Z\-_]+)\s*-\s*(.+)$/);
    if (match) {
      const rawNumber = match[1].trim();
      const itemNumber = rawNumber.startsWith('#') ? rawNumber : `#${rawNumber}`;
      return { itemNumber, name: match[2].trim() };
    }
    return { itemNumber: '', name: trimmed };
  }
}
