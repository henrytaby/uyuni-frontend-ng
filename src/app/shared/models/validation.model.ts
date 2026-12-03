/**
 * Resultado estándar de una regla de validación de formulario.
 * Centraliza la forma `{ isValid, error }` usada por los drawers.
 */
export interface ValidationResult {
  isValid: boolean;
  error: string | null;
}
