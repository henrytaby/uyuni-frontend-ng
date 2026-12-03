import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Textarea } from 'primeng/textarea';
import { ToggleSwitch } from 'primeng/toggleswitch';

import { CatalogItem } from '@core/models/catalog.model';
import { LoggerService } from '@core/services/logger.service';

import { extractApiErrorMessage } from '@shared/utils/api-error.utils';

import {
  DEFAULT_STORAGE_LOCATION_TYPE_OPTIONS,
  StorageLocation,
  StorageLocationCreatePayload,
  StorageLocationType,
  StorageLocationUpdatePayload
} from '../../models/commerce-catalog.model';
import { CommerceCatalogService } from '../../services/commerce-catalog.service';

@Component({
  selector: 'app-storage-location-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Dialog,
    Button,
    InputText,
    Select,
    Textarea,
    ToggleSwitch
  ],
  templateUrl: './storage-location-dialog.component.html',
  styleUrls: ['./storage-location-dialog.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StorageLocationDialogComponent {
  private readonly catalogService = inject(CommerceCatalogService);
  private readonly logger = inject(LoggerService);
  private readonly messageService = inject(MessageService);

  readonly visible = model<boolean>(false);
  readonly location = input<StorageLocation | null>(null);
  readonly mode = input<'create' | 'edit'>('create');
  readonly locationTypes = input<CatalogItem[]>(DEFAULT_STORAGE_LOCATION_TYPE_OPTIONS);

  readonly saved = output<StorageLocation>();

  // State
  readonly isSubmitting = signal<boolean>(false);
  readonly code = signal<string>('');
  readonly name = signal<string>('');
  readonly label = signal<string>('');
  readonly locationType = signal<StorageLocationType>('OTHER');
  readonly description = signal<string>('');
  readonly isActive = signal<boolean>(true);

  readonly effectiveLocationTypes = computed<CatalogItem[]>(() => {
    const items = this.locationTypes();
    return items.length > 0 ? items : DEFAULT_STORAGE_LOCATION_TYPE_OPTIONS;
  });

  // Validations
  readonly isFormValid = computed<boolean>(() => {
    return (
      this.code().trim().length > 0 &&
      this.name().trim().length > 0 &&
      this.label().trim().length > 0
    );
  });

  constructor() {
    effect(() => {
      const isVis = this.visible();
      const current = this.location();

      if (isVis) {
        if (current) {
          this.code.set(current.code || '');
          this.name.set(current.name || '');
          this.label.set(current.label || '');
          this.locationType.set(current.location_type || 'OTHER');
          this.description.set(current.description || '');
          this.isActive.set(current.is_active ?? true);
        } else {
          this.code.set('');
          this.name.set('');
          this.label.set('');
          this.locationType.set('OTHER');
          this.description.set('');
          this.isActive.set(true);
        }
      }
    });
  }

  saveLocation(): void {
    if (!this.isFormValid()) return;

    this.isSubmitting.set(true);

    if (this.mode() === 'create') {
      const payload: StorageLocationCreatePayload = {
        code: this.code().trim().toUpperCase(),
        name: this.name().trim(),
        label: this.label().trim(),
        location_type: this.locationType(),
        description: this.description().trim() || null,
        is_active: this.isActive()
      };

      this.catalogService.createStorageLocation(payload).subscribe({
        next: created => {
          this.isSubmitting.set(false);
          this.messageService.add({
            severity: 'success',
            summary: 'Ubicación Creada',
            detail: `Ubicación "${created.label}" registrada exitosamente.`
          });
          this.saved.emit(created);
          this.visible.set(false);
        },
        error: err => {
          this.isSubmitting.set(false);
          this.logger.error('Error creating storage location', err, 'StorageLocationDialogComponent');
          this.messageService.add({
            severity: 'error',
            summary: 'Error al Crear',
            detail: extractApiErrorMessage(err, 'No se pudo crear la ubicación física.')
          });
        }
      });
    } else {
      const current = this.location();
      if (!current?.id) {
        this.isSubmitting.set(false);
        return;
      }

      const payload: StorageLocationUpdatePayload = {
        code: this.code().trim().toUpperCase(),
        name: this.name().trim(),
        label: this.label().trim(),
        location_type: this.locationType(),
        description: this.description().trim() || null,
        is_active: this.isActive()
      };

      this.catalogService.updateStorageLocation(current.id, payload).subscribe({
        next: updated => {
          this.isSubmitting.set(false);
          this.messageService.add({
            severity: 'success',
            summary: 'Ubicación Actualizada',
            detail: `Ubicación "${updated.label}" actualizada.`
          });
          this.saved.emit(updated);
          this.visible.set(false);
        },
        error: err => {
          this.isSubmitting.set(false);
          this.logger.error('Error updating storage location', err, 'StorageLocationDialogComponent');
          this.messageService.add({
            severity: 'error',
            summary: 'Error al Actualizar',
            detail: extractApiErrorMessage(err, 'No se pudo actualizar la ubicación física.')
          });
        }
      });
    }
  }
}
