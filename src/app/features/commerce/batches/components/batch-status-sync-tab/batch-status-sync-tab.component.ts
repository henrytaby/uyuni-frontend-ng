import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Button } from 'primeng/button';
import { Select } from 'primeng/select';
import { Tag } from 'primeng/tag';
import { Textarea } from 'primeng/textarea';

import { BatchDrawerStore } from '../batch-drawer/batch-drawer.store';

@Component({
  selector: 'app-batch-status-sync-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Button,
    Select,
    Tag,
    Textarea
  ],
  templateUrl: './batch-status-sync-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BatchStatusSyncTabComponent {
  readonly store = inject(BatchDrawerStore);
}
