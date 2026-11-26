import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { InputNumber } from 'primeng/inputnumber';
import { Select } from 'primeng/select';

import { BatchDrawerStore } from '../batch-drawer/batch-drawer.store';

@Component({
  selector: 'app-batch-costs-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InputNumber,
    Select
  ],
  templateUrl: './batch-costs-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BatchCostsTabComponent {
  readonly store = inject(BatchDrawerStore);
}
