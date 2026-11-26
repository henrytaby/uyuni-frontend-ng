import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Button } from 'primeng/button';
import { Drawer } from 'primeng/drawer';
import { Select } from 'primeng/select';
import {
  LucideCreditCard,
  LucideSlidersHorizontal,
  LucideSparkles,
  LucideStore,
  LucideTruck,
  LucideX
} from '@lucide/angular';

import { CatalogItem } from '@core/models/catalog.model';

import { SaleFilterState } from '../../services/sale-filter.service';

@Component({
  selector: 'app-sale-filter-drawer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Drawer,
    Button,
    Select,
    LucideSlidersHorizontal,
    LucideStore,
    LucideCreditCard,
    LucideTruck,
    LucideSparkles,
    LucideX
  ],
  templateUrl: './sale-filter-drawer.component.html',
  styleUrls: ['./sale-filter-drawer.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SaleFilterDrawerComponent {
  // Two-way visibility
  readonly visible = model<boolean>(false);

  // Inputs
  readonly salesChannels = input<CatalogItem[]>([]);
  readonly paymentStatuses = input<CatalogItem[]>([]);
  readonly deliveryStatuses = input<CatalogItem[]>([]);
  readonly filterState = input<SaleFilterState>({
    selectedChannel: null,
    selectedPaymentStatus: null,
    selectedDeliveryStatus: null
  });

  // Outputs
  readonly filterApplied = output<SaleFilterState>();
  readonly filterCleared = output<void>();

  // Internal draft signals (applied only when clicking 'Aplicar Filtros')
  readonly draftChannel = signal<string | null>(null);
  readonly draftPaymentStatus = signal<string | null>(null);
  readonly draftDeliveryStatus = signal<string | null>(null);

  readonly activeDraftCount = computed<number>(() => {
    let count = 0;
    if (this.draftChannel()) count++;
    if (this.draftPaymentStatus()) count++;
    if (this.draftDeliveryStatus()) count++;
    return count;
  });

  constructor() {
    effect(() => {
      // Sincronizar estado actual cuando se abre el drawer
      if (this.visible()) {
        const current = this.filterState();
        this.draftChannel.set(current.selectedChannel ?? null);
        this.draftPaymentStatus.set(current.selectedPaymentStatus ?? null);
        this.draftDeliveryStatus.set(current.selectedDeliveryStatus ?? null);
      }
    });
  }

  resetDraft(): void {
    this.draftChannel.set(null);
    this.draftPaymentStatus.set(null);
    this.draftDeliveryStatus.set(null);
  }

  applyFilters(): void {
    this.filterApplied.emit({
      selectedChannel: this.draftChannel(),
      selectedPaymentStatus: this.draftPaymentStatus(),
      selectedDeliveryStatus: this.draftDeliveryStatus()
    });
    this.visible.set(false);
  }

  clearAll(): void {
    this.resetDraft();
    this.filterCleared.emit();
    this.visible.set(false);
  }
}
