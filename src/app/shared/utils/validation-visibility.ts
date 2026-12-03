import { signal } from '@angular/core';

import { ValidationResult } from '@shared/models/validation.model';

/**
 * Controla cuándo debe mostrarse el error de un campo.
 * Un error se muestra solo si el campo fue tocado o el formulario fue enviado,
 * evitando mensajes en rojo al abrir el drawer.
 */
export class ValidationVisibility {
  private readonly touchedFields = signal<ReadonlySet<string>>(new Set());

  touch(field: string): void {
    this.touchedFields.update(current => {
      if (current.has(field)) {
        return current;
      }
      const next = new Set(current);
      next.add(field);
      return next;
    });
  }

  isTouched(field: string): boolean {
    return this.touchedFields().has(field);
  }

  shouldShow(field: string, validation: ValidationResult, submitted = false): boolean {
    return (submitted || this.isTouched(field)) && !validation.isValid;
  }
}
