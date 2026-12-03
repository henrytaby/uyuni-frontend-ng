function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function formatValidationItem(item: unknown): string {
  if (!isRecord(item)) {
    return typeof item === 'string' && item.trim() ? item : 'Valor inválido.';
  }

  const rawMsg = item['msg'];
  const msg = typeof rawMsg === 'string' && rawMsg.trim() ? rawMsg : 'Valor inválido.';
  const rawLoc = item['loc'];
  const loc = Array.isArray(rawLoc) ? rawLoc : [];
  const field = loc
    .filter(part => typeof part === 'string' || typeof part === 'number')
    .map(String)
    .filter(part => part !== 'body')
    .pop();

  return field ? `${field}: ${msg}` : msg;
}

/**
 * Extrae un mensaje legible de un error HTTP del backend.
 * Soporta `detail` como string (errores de negocio, 400) y como arreglo
 * de validación de Pydantic (errores de payload, 422).
 *
 * Por seguridad, solo se expone el `detail` de errores de negocio
 * (4xx). Para errores de servidor (5xx) o de red (status 0) se devuelve
 * el `fallback`, evitando filtrar detalles internos del backend al usuario.
 */
export function extractApiErrorMessage(error: unknown, fallback: string): string {
  if (!isRecord(error)) {
    return fallback;
  }

  const status = typeof error['status'] === 'number' ? error['status'] : undefined;
  if (status === 0 || (status !== undefined && status >= 500)) {
    return fallback;
  }

  const errorBody = error['error'];
  if (!isRecord(errorBody)) {
    return fallback;
  }

  const detail = errorBody['detail'];

  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map(formatValidationItem).join('; ');
  }

  return fallback;
}