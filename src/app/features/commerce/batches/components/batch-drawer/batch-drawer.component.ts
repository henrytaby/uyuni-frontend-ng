import { CdkScrollable } from '@angular/cdk/scrolling';
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  model,
  output
} from '@angular/core';

import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import {
  LucideBoxes,
  LucideChartBar,
  LucideDollarSign,
  LucidePackage,
  LucideShieldCheck,
  LucideTag
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';

import { FormDrawerComponent } from '@shared/components/form-drawer/form-drawer.component';

import { Batch } from '../../models/batch.model';
import { BatchCostsTabComponent } from '../batch-costs-tab/batch-costs-tab.component';
import { BatchIdentificationTabComponent } from '../batch-identification-tab/batch-identification-tab.component';
import { BatchProductsTabComponent } from '../batch-products-tab/batch-products-tab.component';
import { BatchProfitabilityTabComponent } from '../batch-profitability-tab/batch-profitability-tab.component';
import { BatchStatusSyncTabComponent } from '../batch-status-sync-tab/batch-status-sync-tab.component';
import { BatchDrawerStore } from './batch-drawer.store';

@Component({
  selector: 'app-batch-drawer',
  standalone: true,
  imports: [
    CommonModule,
    FormDrawerComponent,
    BatchIdentificationTabComponent,
    BatchCostsTabComponent,
    BatchStatusSyncTabComponent,
    BatchProductsTabComponent,
    BatchProfitabilityTabComponent,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
    CdkScrollable,
    LucideBoxes,
    LucideTag,
    LucideDollarSign,
    LucideShieldCheck,
    LucidePackage,
    LucideChartBar
  ],
  providers: [BatchDrawerStore],
  templateUrl: './batch-drawer.component.html',
  styleUrls: ['./batch-drawer.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BatchDrawerComponent {
  readonly store = inject(BatchDrawerStore);

  // Two-way and inputs
  readonly visible = model<boolean>(false);
  readonly batch = model<Batch | null>(null);
  readonly mode = model<'create' | 'edit'>('create');
  readonly investmentRounds = input<CatalogItem[]>([]);
  readonly statuses = input<CatalogItem[]>([]);
  readonly financialStatuses = input<CatalogItem[]>([]);

  // Outputs
  readonly batchSaved = output<Batch>();
  readonly batchDeleted = output<string>();
  readonly batchRecalculated = output<Batch>();

  private lastOpenedBatchId: string | null = null;
  private lastVisibleState = false;

  constructor() {
    this.store.registerCallbacks({
      onSaved: (savedBatch, closeAfterSave) => {
        if (closeAfterSave) {
          this.batchSaved.emit(savedBatch);
          this.visible.set(false);
        } else {
          this.lastVisibleState = true;
          this.lastOpenedBatchId = savedBatch.id;
          this.mode.set('edit');
          this.batch.set(savedBatch);
          this.batchSaved.emit(savedBatch);
        }
      },
      onDeleted: batchId => {
        this.batchDeleted.emit(batchId);
      },
      onRecalculated: updated => {
        this.batchRecalculated.emit(updated);
      },
      onRequestCloseDrawer: () => {
        this.visible.set(false);
      }
    });

    effect(() => {
      this.store.mode.set(this.mode());
      this.store.batchInput.set(this.batch());
      this.store.investmentRounds.set(this.investmentRounds());
      this.store.statuses.set(this.statuses());
      this.store.financialStatuses.set(this.financialStatuses());
    });

    effect(() => {
      const isVisible = this.visible();
      const currentBatch = this.batch();
      const currentMode = this.mode();

      if (!isVisible) {
        this.lastVisibleState = false;
        this.lastOpenedBatchId = null;
        this.store.resetClosedState();
        return;
      }

      const bId = currentBatch?.id ?? null;
      const isNewOpen = !this.lastVisibleState || this.lastOpenedBatchId !== bId;
      this.lastVisibleState = true;
      this.lastOpenedBatchId = bId;

      if (isNewOpen) {
        this.store.openForBatch(currentMode, currentBatch);
      }
    });
  }
}
