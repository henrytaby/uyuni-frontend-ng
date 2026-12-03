import { ValidationResult } from '@shared/models/validation.model';

/**
 * Valida que un valor de selección (ID, enum de catálogo) no sea nulo ni vacío.
 */
export function requiredValue(
  value: string | null | undefined,
  error: string
): ValidationResult {
  if (value === null || value === undefined || value === '') {
    return { isValid: false, error };
  }
  return { isValid: true, error: null };
}

/**
 * Valida que un texto no sea nulo ni esté compuesto solo por espacios.
 */
export function requiredText(
  value: string | null | undefined,
  error: string
): ValidationResult {
  if (!value || !value.trim()) {
    return { isValid: false, error };
  }
  return { isValid: true, error: null };
}

/**
 * Valida que una fecha exista y sea válida.
 */
export function requiredDate(
  value: Date | null | undefined,
  error: string
): ValidationResult {
  if (!value || isNaN(value.getTime())) {
    return { isValid: false, error };
  }
  return { isValid: true, error: null };
}

/**
 * Retorna el mensaje de la primera validación inválida, en orden de evaluación,
 * o `null` si todas son válidas. Evita las cadenas `a.error || b.error || ...`.
 */
export function firstError(...validations: ValidationResult[]): string | null {
  for (const validation of validations) {
    if (!validation.isValid) {
      return validation.error;
    }
  }
  return null;
}

/**
 * Indica si todas las validaciones son válidas.
 */
export function allValid(validations: readonly ValidationResult[]): boolean {
  return validations.every(validation => validation.isValid);
}
