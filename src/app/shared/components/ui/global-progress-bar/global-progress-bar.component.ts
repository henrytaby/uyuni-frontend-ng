import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { ProgressBarModule } from 'primeng/progressbar';

import { LoadingService } from '@core/services/loading.service';

/**
 * Indicador global de progreso **no bloqueante**.
 *
 * Sustituye a la máscara modal: muestra una barra fina en el borde superior
 * mientras hay navegación o consultas en curso, sin interceptar la interacción.
 */
@Component({
  selector: 'app-global-progress-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProgressBarModule],
  template: `
    @if (isVisible()) {
      <div
        class="pointer-events-none fixed inset-x-0 top-0 z-999999"
        role="status"
        aria-live="polite">
        <span class="sr-only">
          {{ isStalled() ? 'La carga está tardando más de lo esperado' : 'Cargando contenido' }}
        </span>
        <p-progressBar mode="indeterminate" [style]="{ height: '2px', borderRadius: '0' }" />
        @if (isStalled()) {
          <div
            class="absolute right-3 top-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 shadow-sm dark:bg-amber-950 dark:text-amber-200">
            Carga lenta
          </div>
        }
      </div>
    }
  `
})
export class GlobalProgressBarComponent {
  private readonly loadingService = inject(LoadingService);

  readonly isVisible = computed(
    () => this.loadingService.isNavigating() || this.loadingService.isFetching()
  );

  readonly isStalled = this.loadingService.isStalled;
}
