import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
  output
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { DatePicker } from 'primeng/datepicker';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Textarea } from 'primeng/textarea';
import {
  LucideCreditCard,
  LucideDollarSign,
  LucideTruck,
  LucideUser
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';

import { ValidationResult } from '@shared/models/validation.model';
import { ValidationVisibility } from '@shared/utils/validation-visibility';

@Component({
  selector: 'app-sale-customer-logistics-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InputText,
    InputNumber,
    Select,
    DatePicker,
    Textarea,
    LucideUser,
    LucideCreditCard,
    LucideDollarSign,
    LucideTruck
  ],
  templateUrl: './sale-customer-logistics-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SaleCustomerLogisticsTabComponent {
  // Catalogs & computed read-only context
  readonly salesChannels = input<CatalogItem[]>([]);
  readonly paymentMethods = input<CatalogItem[]>([]);
  readonly paymentStatuses = input<CatalogItem[]>([]);
  readonly deliveryModalities = input<CatalogItem[]>([]);
  readonly deliveryStatuses = input<CatalogItem[]>([]);
  readonly deliveryPaidBy = input<CatalogItem[]>([]);
  readonly effectiveTotalCollected = input<number>(0);
  readonly calculatedChange = input<number>(0);
  readonly customerValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly channelValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly saleDateValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly paymentMethodValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly paymentStatusValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly deliveryModalityValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly deliveryStatusValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly deliveryCostValidation = input<ValidationResult>({ isValid: true, error: null });
  readonly isDeliveryCostDisabled = input<boolean>(false);
  readonly formSubmitted = input<boolean>(false);

  // Two-way bound form fields
  readonly customerName = model<string>('Cliente Casual');
  readonly customerPhone = model<string>('');
  readonly channelId = model<string | null>(null);
  readonly saleDate = model<Date | null>(new Date());
  readonly paymentMethod = model<string>('QR');
  readonly paymentStatus = model<string>('COLLECTED');
  readonly amountTendered = model<number | null>(null);
  readonly deliveryModality = model<string>('FREE_MEETING_POINT');
  readonly deliveryStatus = model<string>('DELIVERED');
  readonly deliveryAddress = model<string>('');
  readonly deliveryCost = model<number>(0);
  readonly deliveryCostPaidBy = model<string>('FREE');
  readonly observations = model<string>('');

  // Dirty notification
  readonly dirtyChange = output<void>();

  readonly visibility = new ValidationVisibility();

  protected emitDirty(): void {
    this.dirtyChange.emit();
  }

  touch(field: string): void {
    this.visibility.touch(field);
  }

  showError(field: string, validation: ValidationResult): boolean {
    return this.visibility.shouldShow(field, validation, this.formSubmitted());
  }
}
