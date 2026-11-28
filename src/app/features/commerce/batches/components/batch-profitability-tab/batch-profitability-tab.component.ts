import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { Tooltip } from 'primeng/tooltip';
import {
  LucideChartBar,
  LucideClock,
  LucideGift,
  LucidePackage,
  LucideRefreshCw,
  LucideShieldCheck,
  LucideTarget,
  LucideTriangleAlert,
  LucideWallet
} from '@lucide/angular';

import {
  auditBatchInventory,
  BatchInventoryAudit,
  formatBatchCurrency,
  getBatchFinancialStatusInfo,
  getClampedRecoveryProgress,
  getRecoveryBaseBarWidth,
  getRecoveryProgressBarClass,
  getRecoverySurplusBarWidth,
  getRecoverySurplusPercent
} from '../../models/batch.model';
import { BatchDrawerStore } from '../batch-drawer/batch-drawer.store';

@Component({
  selector: 'app-batch-profitability-tab',
  standalone: true,
  imports: [
    CommonModule,
    Button,
    Tag,
    Tooltip,
    LucideChartBar,
    LucideClock,
    LucideGift,
    LucidePackage,
    LucideRefreshCw,
    LucideShieldCheck,
    LucideTarget,
    LucideTriangleAlert,
    LucideWallet
  ],
  templateUrl: './batch-profitability-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BatchProfitabilityTabComponent {
  readonly store = inject(BatchDrawerStore);

  readonly metrics = this.store.batchMetrics;
  readonly inventoryAudit = computed<BatchInventoryAudit>(() => auditBatchInventory(this.metrics()));

  readonly financialStatusInfo = computed(() => {
    return getBatchFinancialStatusInfo(this.metrics()?.financial_status);
  });

  readonly clampedRecoveryPercent = computed<number>(() => {
    return getClampedRecoveryProgress(this.metrics()?.recovery_progress_percent);
  });

  readonly baseBarWidth = computed<number>(() => {
    return getRecoveryBaseBarWidth(this.metrics()?.recovery_progress_percent);
  });

  readonly surplusBarWidth = computed<number>(() => {
    return getRecoverySurplusBarWidth(this.metrics()?.recovery_progress_percent);
  });

  readonly surplusPercent = computed<number>(() => {
    return getRecoverySurplusPercent(this.metrics()?.recovery_progress_percent);
  });

  readonly recoveryBarClass = computed<string>(() => {
    return getRecoveryProgressBarClass(this.metrics()?.recovery_progress_percent);
  });

  formatCurrency(currency?: string | null): string {
    return formatBatchCurrency(currency);
  }

  retryLoadMetrics(): void {
    const id = this.store.currentDisplayBatch()?.id;
    if (id) {
      this.store.loadBatchMetrics(id);
    }
  }
}
