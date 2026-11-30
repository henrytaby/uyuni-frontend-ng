import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { SkeletonModule } from 'primeng/skeleton';

export type DataSkeletonVariant = 'table' | 'cards' | 'list';

/**
 * Esqueleto de datos reutilizable para carga local.
 *
 * Reemplaza el contenido del panel que espera datos mientras la estructura de la
 * aplicación (sidebar, header, filtros) permanece visible e interactiva.
 */
@Component({
  selector: 'app-data-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SkeletonModule],
  templateUrl: './data-skeleton.component.html'
})
export class DataSkeletonComponent {
  readonly variant = input<DataSkeletonVariant>('table');
  readonly rows = input(8);
  readonly columns = input(5);

  readonly rowIndexes = computed(() => Array.from({ length: this.rows() }, (_, index) => index));
  readonly columnIndexes = computed(() => Array.from({ length: this.columns() }, (_, index) => index));
}
