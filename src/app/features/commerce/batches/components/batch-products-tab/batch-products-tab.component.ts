import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { Tooltip } from 'primeng/tooltip';
import { LucidePackage } from '@lucide/angular';

import { BatchDrawerStore } from '../batch-drawer/batch-drawer.store';

@Component({
  selector: 'app-batch-products-tab',
  standalone: true,
  imports: [
    CommonModule,
    Button,
    TableModule,
    Tooltip,
    LucidePackage
  ],
  templateUrl: './batch-products-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BatchProductsTabComponent {
  readonly store = inject(BatchDrawerStore);
}
