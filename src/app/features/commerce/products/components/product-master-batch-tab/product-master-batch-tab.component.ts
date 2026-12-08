import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { FilterService } from 'primeng/api';
import { DatePicker } from 'primeng/datepicker';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { LucideCheck, LucideInfo, LucideSearch, LucideUser } from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';

import { ValidationResult } from '@shared/models/validation.model';
import { CloudinaryUrlPipe } from '@shared/pipe/cloudinary-url.pipe';
import {
  getProductInitials,
  registerAccentInsensitiveContainsFilter
} from '@shared/utils/search.utils';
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
    DatePicker,
    CloudinaryUrlPipe,
    LucideSearch,
    LucideCheck,
    LucideInfo,
    LucideUser
  ],
  templateUrl: './product-master-batch-tab.component.html',
  styleUrls: ['./product-master-batch-tab.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductMasterBatchTabComponent {
  private readonly primeFilterService = inject(FilterService);

  // Catalogs & Context Inputs
  readonly masterProducts = input<CatalogItem[]>([]);
  readonly batches = input<CatalogItem[]>([]);
  readonly selectedMasterProduct = input<ProductMaster | null>(null);
  readonly selectedBatch = input<Batch | null>(null);
  readonly costingMethod = input<string>('SPECIFIC_ITEM');
  readonly showDirectPurchaseFields = input<boolean>(false);
  readonly masterProductValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly batchValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly formSubmitted = input<boolean>(false);

  // Field Inputs & Models
  readonly masterProductId = input<string | null>(null);
  readonly batchId = input<string | null>(null);
  readonly variantName = model<string>('');
  readonly purchaseDate = model<Date | null>(null);
  readonly supplierName = model<string>('');
  readonly supplierPhone = model<string>('');

  // Outputs
  readonly masterProductChange = output<string | null>();
  readonly batchChange = output<string | null>();

  readonly visibility = new ValidationVisibility();

  constructor() {
    registerAccentInsensitiveContainsFilter(this.primeFilterService);
  }

  getInitials(name?: string | null): string {
    return getProductInitials(name);
  }

  touch(field: string): void {
    this.visibility.touch(field);
  }

  showError(field: string, validation: ValidationResult): boolean {
    return this.visibility.shouldShow(field, validation, this.formSubmitted());
  }

  /**
   * Descompone el label de una ficha maestra en número de catálogo (#xxx), nombre
   * y URL de portada (si viene en `extra`) para renderizar el selector ERP.
   */
  parseMasterItem(
    optOrValue?: CatalogItem | string | null
  ): { itemNumber: string; name: string; coverImageUrl: string | null } {
    if (!optOrValue) return { itemNumber: '', name: '', coverImageUrl: null };

    let label = '';
    let resolvedItem: CatalogItem | undefined;
    if (typeof optOrValue === 'string') {
      resolvedItem = this.masterProducts().find(m => String(m.value) === optOrValue);
      label = resolvedItem ? resolvedItem.label : optOrValue;
    } else if (optOrValue && typeof optOrValue === 'object' && 'label' in optOrValue) {
      resolvedItem = optOrValue;
      label = optOrValue.label || '';
    }

    const extra = resolvedItem?.extra as { cover_image_url?: string | null } | null | undefined;
    const coverImageUrl = extra?.cover_image_url ?? null;

    if (!label) return { itemNumber: '', name: '', coverImageUrl };

    const trimmed = label.trim();
    const match = trimmed.match(/^([#0-9A-Z\-_]+)\s*-\s*(.+)$/);
    if (match) {
      const rawNumber = match[1].trim();
      const itemNumber = rawNumber.startsWith('#') ? rawNumber : `#${rawNumber}`;
      return { itemNumber, name: match[2].trim(), coverImageUrl };
    }
    return { itemNumber: '', name: trimmed, coverImageUrl };
  }
}
