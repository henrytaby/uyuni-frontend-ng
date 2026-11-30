import { HttpContext, HttpContextToken } from '@angular/common/http';

import { LoaderKind } from '@core/models/loading.model';

/**
 * Excluye la petición de cualquier indicador global de carga.
 * Uso: `http.get(url, { context: skipGlobalLoader() })`
 */
export const SKIP_GLOBAL_LOADER = new HttpContextToken<boolean>(() => false);

/**
 * Fuerza la categoría del loader cuando la heurística por método HTTP no aplica.
 * Uso: `http.post(url, body, { context: withLoaderKind('write') })`
 */
export const LOADER_KIND = new HttpContextToken<LoaderKind | null>(() => null);

export function skipGlobalLoader(context: HttpContext = new HttpContext()): HttpContext {
  return context.set(SKIP_GLOBAL_LOADER, true);
}

export function withLoaderKind(kind: LoaderKind, context: HttpContext = new HttpContext()): HttpContext {
  return context.set(LOADER_KIND, kind);
}
