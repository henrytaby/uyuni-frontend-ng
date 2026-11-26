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
import { Textarea } from 'primeng/textarea';
import { LucideShieldCheck } from '@lucide/angular';

import { RoundStatusInfo } from '../../models/round.model';

@Component({
  selector: 'app-round-commercial-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InputText,
    InputNumber,
    DatePicker,
    Textarea,
    LucideShieldCheck
  ],
  templateUrl: './round-commercial-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RoundCommercialTabComponent {
  // Read-only context
  readonly capitalInvested = input<number>(0);
  readonly statusInfo = input.required<RoundStatusInfo>();

  // Two-way bound form fields
  readonly code = model<string>('');
  readonly disbursementDate = model<Date | null>(null);
  readonly name = model<string>('');
  readonly observations = model<string>('');

  // Dirty notification
  readonly dirtyChange = output<void>();

  onCodeChange(val: string): void {
    this.code.set(val);
    this.dirtyChange.emit();
  }

  onDateChange(val: Date | null): void {
    this.disbursementDate.set(val);
    this.dirtyChange.emit();
  }

  onNameChange(val: string): void {
    this.name.set(val);
    this.dirtyChange.emit();
  }

  onObservationsChange(val: string): void {
    this.observations.set(val);
    this.dirtyChange.emit();
  }
}
