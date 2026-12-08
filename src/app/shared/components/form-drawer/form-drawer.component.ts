import { CommonModule, DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  model,
  output,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ConfirmationService, MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Drawer } from 'primeng/drawer';
import { Tooltip } from 'primeng/tooltip';
import { fromEvent } from 'rxjs';
import {
  LucideCheck,
  LucideCopy,
  LucideMaximize2,
  LucideMinimize2,
  LucideX
} from '@lucide/angular';

import { LoggerService } from '@core/services/logger.service';

@Component({
  selector: 'app-form-drawer',
  standalone: true,
  imports: [
    CommonModule,
    Drawer,
    Button,
    Tooltip,
    LucideCheck,
    LucideCopy,
    LucideMaximize2,
    LucideMinimize2,
    LucideX
  ],
  templateUrl: './form-drawer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FormDrawerComponent {
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);
  private readonly logger = inject(LoggerService);
  private readonly document = inject(DOCUMENT);

  // Two-way visibility
  readonly visible = model<boolean>(false);

  // Configuration inputs
  readonly mode = input<'create' | 'edit'>('create');
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly badgeText = input<string | null>(null);
  readonly entityId = input<string | null>(null);
  readonly copyLabel = input<string>('ID');
  readonly maxWidth = input<string>('780px');
  readonly iconBgClass = input<string>(
    'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
  );

  // Form state inputs
  readonly isDirty = input<boolean>(false);
  readonly isValid = input<boolean>(true);
  readonly isSubmitting = input<boolean>(false);
  readonly savingAction = input<'save' | 'saveAndClose' | null>(null);

  // Action visibility & labels
  readonly showDelete = input<boolean>(false);
  readonly deleteLabel = input<string>('Eliminar');
  readonly deleteConfirmHeader = input<string>('Confirmar Eliminación');
  readonly deleteConfirmMessage = input<string>(
    '¿Está seguro de eliminar este registro? Esta acción no se puede deshacer.'
  );
  readonly showSaveAndStay = input<boolean>(true);
  readonly saveTooltip = input<string>('Guardar modificaciones y continuar editando');
  readonly saveAndCloseTooltip = input<string>('Guardar modificaciones y salir');

  // Domain action outputs
  readonly save = output<void>();
  readonly saveAndClose = output<void>();
  readonly deleteConfirmed = output<void>();
  readonly discardChanges = output<void>();

  // Internal UI state
  readonly isMaximized = signal<boolean>(false);

  constructor() {
    // Interceptar Escape en fase de captura antes de que PrimeNG Drawer ejecute hide() y quite el fondo oscuro
    fromEvent<KeyboardEvent>(this.document, 'keydown', { capture: true })
      .pipe(takeUntilDestroyed())
      .subscribe(event => {
        if (event.key !== 'Escape' || !this.visible()) return;
        if (
          this.document.querySelector('.p-confirmdialog') ||
          this.document.querySelector('.p-dialog') ||
          this.document.querySelector('.p-dialog-mask') ||
          this.document.querySelector('.p-popover') ||
          this.document.querySelector('.p-select-overlay') ||
          this.document.querySelector('.p-autocomplete-overlay') ||
          this.document.querySelector('.p-multiselect-overlay') ||
          this.document.querySelector('.p-datepicker-panel') ||
          this.document.querySelectorAll('.p-drawer').length > 1
        ) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        this.requestClose();
      });
  }

  toggleMaximize(): void {
    this.isMaximized.update(v => !v);
  }

  onVisibleChange(isVisible: boolean): void {
    if (!isVisible) {
      this.requestClose();
    } else {
      this.visible.set(true);
    }
  }

  requestClose(): void {
    if (this.isDirty()) {
      this.confirmationService.confirm({
        header: 'Cambios sin Guardar',
        message: 'Tiene modificaciones sin guardar. ¿Está seguro de cerrar y descartar los cambios?',
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Descartar y Salir',
        rejectLabel: 'Continuar Editando',
        acceptButtonProps: { severity: 'danger', size: 'small' },
        rejectButtonProps: { severity: 'secondary', size: 'small', outlined: true },
        accept: () => {
          this.isMaximized.set(false);
          this.discardChanges.emit();
          this.visible.set(false);
        }
      });
    } else {
      this.isMaximized.set(false);
      this.discardChanges.emit();
      this.visible.set(false);
    }
  }

  confirmDelete(): void {
    this.confirmationService.confirm({
      header: this.deleteConfirmHeader(),
      message: this.deleteConfirmMessage(),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonProps: { severity: 'danger', size: 'small' },
      rejectButtonProps: { severity: 'secondary', size: 'small', outlined: true },
      accept: () => {
        this.deleteConfirmed.emit();
      }
    });
  }

  copyEntityId(): void {
    const id = this.entityId();
    if (!id || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(id).then(() => {
      this.messageService.add({
        severity: 'info',
        summary: `${this.copyLabel()} copiado`,
        detail: `${id} copiado al portapapeles`,
        life: 2500
      });
    }).catch(err => {
      this.logger.warn('Clipboard copy failed', err, 'FormDrawerComponent');
    });
  }
}
