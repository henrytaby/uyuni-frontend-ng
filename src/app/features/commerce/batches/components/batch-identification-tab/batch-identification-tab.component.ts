import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { DatePicker } from 'primeng/datepicker';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { LucideInfo } from '@lucide/angular';

import { BatchDrawerStore } from '../batch-drawer/batch-drawer.store';

@Component({
  selector: 'app-batch-identification-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DatePicker,
    InputText,
    Select,
    LucideInfo
  ],
  templateUrl: './batch-identification-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BatchIdentificationTabComponent {
  readonly store = inject(BatchDrawerStore);
}
