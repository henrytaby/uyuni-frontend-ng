import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';

import { PrimeTemplate } from 'primeng/api';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Toast } from 'primeng/toast';
import { LucideCircleCheck, LucideCircleX, LucideInfo, LucideTriangleAlert } from '@lucide/angular';

import { IconRegistryService } from '@shared/services/icon-registry.service';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterModule,
    Toast,
    PrimeTemplate,
    ConfirmDialog,
    LucideCircleCheck,
    LucideCircleX,
    LucideTriangleAlert,
    LucideInfo
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  private readonly iconRegistry = inject(IconRegistryService);

  title = 'UyuniAdmin';

  constructor() {
    if (typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>)['iconRegistry'] = this.iconRegistry;
    }
  }
}
