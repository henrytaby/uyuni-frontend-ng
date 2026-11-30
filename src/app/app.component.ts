import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';

import { ConfirmDialog } from 'primeng/confirmdialog';
import { Toast } from 'primeng/toast';

import { IconRegistryService } from '@shared/services/icon-registry.service';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterModule,
    Toast,
    ConfirmDialog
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
