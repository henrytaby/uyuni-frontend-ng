import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  input,
  output
} from '@angular/core';

import { Button } from 'primeng/button';
import { Tooltip } from 'primeng/tooltip';
import { LucideCoins, LucideShieldCheck } from '@lucide/angular';

import { RoundStatusInfo } from '../../models/round.model';

@Component({
  selector: 'app-round-breakeven-tab',
  standalone: true,
  imports: [
    CommonModule,
    Button,
    Tooltip,
    LucideCoins,
    LucideShieldCheck
  ],
  templateUrl: './round-breakeven-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RoundBreakevenTabComponent {
  readonly mode = input<'create' | 'edit'>('create');
  readonly roundId = input<string | null>(null);
  readonly status = input<string>('ACTIVE');
  readonly statusInfo = input.required<RoundStatusInfo>();
  readonly capitalInvested = input<number>(0);
  readonly isRecalculating = input<boolean>(false);

  readonly recalculate = output<void>();
}
