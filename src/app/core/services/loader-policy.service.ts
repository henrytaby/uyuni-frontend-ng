import { HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';

import { LOADER_KIND, SKIP_GLOBAL_LOADER } from '@core/interceptors/http-context.tokens';
import { LoaderKind } from '@core/models/loading.model';

const ASSET_PATTERN = /\.(svg|png|jpg|jpeg|gif|ico|webp|mp4|webm|css|js|json|woff2?|map|manifest)(\?.*|#.*)?$/i;

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Decide si una petición HTTP participa en el sistema de carga y con qué categoría.
 *
 * Concentra la política en un único lugar (SRP): el interceptor solo traduce la
 * decisión en llamadas al estado. Las reglas se expresan de forma declarativa
 * mediante `HttpContextToken` en lugar de heurísticas dispersas por URL.
 */
@Injectable({ providedIn: 'root' })
export class LoaderPolicyService {
  /**
   * @returns la categoría a registrar, o `null` si la petición no debe afectar
   *          ningún indicador global.
   */
  resolve(request: HttpRequest<unknown>): LoaderKind | null {
    if (request.context.get(SKIP_GLOBAL_LOADER)) {
      return null;
    }

    if (this.isAsset(request.url)) {
      return null;
    }

    const forcedKind = request.context.get(LOADER_KIND);
    if (forcedKind) {
      return forcedKind;
    }

    return MUTATION_METHODS.has(request.method.toUpperCase()) ? 'write' : 'read';
  }

  private isAsset(url: string): boolean {
    return url.includes('/assets/') || ASSET_PATTERN.test(url);
  }
}
