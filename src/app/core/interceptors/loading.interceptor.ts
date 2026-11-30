import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';

import { finalize, timeout } from 'rxjs';

import { READ_REQUEST_TIMEOUT_MS } from '@core/models/loading.model';
import { LoaderPolicyService } from '@core/services/loader-policy.service';
import { LoadingService } from '@core/services/loading.service';

import { SKIP_GLOBAL_LOADER } from './http-context.tokens';

/**
 * Encabezado legado para excluir una petición de los indicadores globales.
 * @deprecated Preferir `skipGlobalLoader()` sobre `HttpContext`.
 */
export const SKIP_LOADER_HEADER = 'X-Skip-Loader';

/**
 * Adaptador delgado entre HTTP y el estado de carga.
 * La clasificación de peticiones vive en `LoaderPolicyService`.
 */
export const loadingInterceptor: HttpInterceptorFn = (request, next) => {
  const policy = inject(LoaderPolicyService);
  const loadingService = inject(LoadingService);

  const normalizedRequest = normalizeSkipHeader(request);
  const kind = policy.resolve(normalizedRequest);

  if (!kind) {
    return next(normalizedRequest);
  }

  const release = loadingService.trackRequest(kind);
  const response$ = next(normalizedRequest);
  const guarded$ = kind === 'read'
    ? response$.pipe(timeout({ each: READ_REQUEST_TIMEOUT_MS }))
    : response$;

  return guarded$.pipe(finalize(release));
};

function normalizeSkipHeader(request: HttpRequest<unknown>): HttpRequest<unknown> {
  const hasSkipHeader =
    request.headers.has(SKIP_LOADER_HEADER) || request.headers.has('x-skip-loader');

  if (!hasSkipHeader) {
    return request;
  }

  return request.clone({
    headers: request.headers.delete(SKIP_LOADER_HEADER).delete('x-skip-loader'),
    context: request.context.set(SKIP_GLOBAL_LOADER, true)
  });
}
