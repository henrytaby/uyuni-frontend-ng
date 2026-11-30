import { computed, inject, Injectable, OnDestroy, signal } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router } from '@angular/router';

import { Subscription } from 'rxjs';

import {
  LOADER_DEBOUNCE_MS,
  LOADER_MIN_VISIBLE_MS,
  LOADER_WATCHDOG_MS,
  LoaderKind
} from '@core/models/loading.model';

import { LoggerService } from './logger.service';

type TimerHandle = ReturnType<typeof setTimeout>;

/**
 * Estado único de carga de la aplicación.
 *
 * Modela la carga por categoría en lugar de un booleano global:
 * - `read`: consultas que alimentan el indicador global **no bloqueante**.
 * - `write`: mutaciones que se reflejan en el control local que las dispara.
 *
 * El servicio no bloquea la interfaz ni decide qué endpoints participan: esa
 * política vive en `LoaderPolicyService`. Aquí solo se agrega estado.
 *
 * @example
 * ```typescript
 * loadingService.trackRequest('read');
 * return next(req).pipe(finalize(() => loadingService.releaseRequest('read')));
 * ```
 */
@Injectable({
  providedIn: 'root'
})
export class LoadingService implements OnDestroy {
  private readonly router = inject(Router);
  private readonly logger = inject(LoggerService);

  private readonly pendingReads = signal(0);
  private readonly pendingWrites = signal(0);

  readonly isNavigating = signal(false);
  readonly isFetching = signal(false);
  readonly isStalled = signal(false);

  readonly isSaving = computed(() => this.pendingWrites() > 0);
  readonly hasPendingRequests = computed(() => this.pendingReads() + this.pendingWrites() > 0);

  private debounceTimer: TimerHandle | null = null;
  private minVisibleTimer: TimerHandle | null = null;
  private watchdogTimer: TimerHandle | null = null;
  private minVisibleElapsed = true;
  private epoch = 0;

  private readonly routerSubscription: Subscription;

  constructor() {
    this.routerSubscription = this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        this.isNavigating.set(true);
      } else if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        this.isNavigating.set(false);
      }
    });
  }

  ngOnDestroy(): void {
    this.routerSubscription?.unsubscribe();
    this.clearTimers();
  }

  /**
   * Registra el inicio de una petición.
   * Las lecturas se agrupan con debounce; las escrituras solo se contabilizan.
   *
   * @returns una función de liberación que ignora el cierre si el estado se
   *          reinició (`forceReset`) después de iniciar la petición.
   */
  trackRequest(kind: LoaderKind = 'read'): () => void {
    const epoch = this.epoch;

    if (kind === 'write') {
      this.pendingWrites.update(count => count + 1);
      return () => this.releaseRequest('write', epoch);
    }

    this.pendingReads.update(count => count + 1);
    this.logger.debug(`trackRequest(read): count=${this.pendingReads()}`, undefined, 'LoadingService');
    this.scheduleShow();

    return () => this.releaseRequest('read', epoch);
  }

  /**
   * Registra el fin de una petición. Las liberaciones de peticiones anteriores
   * a un `forceReset` se descartan para no cancelar peticiones nuevas.
   */
  releaseRequest(kind: LoaderKind = 'read', epoch: number = this.epoch): void {
    if (epoch !== this.epoch) {
      this.logger.debug('Ignoring stale releaseRequest after reset', undefined, 'LoadingService');
      return;
    }

    if (kind === 'write') {
      this.pendingWrites.update(count => Math.max(0, count - 1));
      return;
    }

    this.pendingReads.update(count => Math.max(0, count - 1));
    this.logger.debug(`releaseRequest(read): count=${this.pendingReads()}`, undefined, 'LoadingService');

    if (this.pendingReads() === 0) {
      this.scheduleHide();
    }
  }

  /**
   * Reinicia por completo el estado de carga. Se reserva para flujos de sesión
   * (login/logout) donde las peticiones en vuelo ya no son relevantes.
   */
  forceReset(): void {
    this.logger.debug('forceReset called', undefined, 'LoadingService');
    this.epoch++;
    this.pendingReads.set(0);
    this.pendingWrites.set(0);
    this.isFetching.set(false);
    this.isStalled.set(false);
    this.minVisibleElapsed = true;
    this.clearTimers();
  }

  private scheduleShow(): void {
    if (this.isFetching() || this.debounceTimer) {
      return;
    }

    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;

      if (this.pendingReads() === 0) {
        return;
      }

      this.isFetching.set(true);
      this.minVisibleElapsed = false;
      this.minVisibleTimer = setTimeout(() => {
        this.minVisibleTimer = null;
        this.minVisibleElapsed = true;

        if (this.pendingReads() === 0) {
          this.finishFetching();
        }
      }, LOADER_MIN_VISIBLE_MS);
      this.startWatchdog();
    }, LOADER_DEBOUNCE_MS);
  }

  private scheduleHide(): void {
    this.clearDebounce();

    if (!this.isFetching()) {
      return;
    }

    if (this.minVisibleElapsed) {
      this.finishFetching();
    }
  }

  private finishFetching(): void {
    this.isFetching.set(false);
    this.isStalled.set(false);
    this.clearWatchdog();
  }

  private startWatchdog(): void {
    this.clearWatchdog();
    this.watchdogTimer = setTimeout(() => {
      this.watchdogTimer = null;
      if (!this.isFetching()) {
        return;
      }

      this.isStalled.set(true);
      this.logger.warn(
        'Carga activa por más de 20s. El indicador permanece visible; no se oculta el estado real.',
        undefined,
        'LoadingService'
      );
    }, LOADER_WATCHDOG_MS);
  }

  private clearDebounce(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  private clearWatchdog(): void {
    if (this.watchdogTimer) {
      clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  private clearTimers(): void {
    this.clearDebounce();
    this.clearWatchdog();
    if (this.minVisibleTimer) {
      clearTimeout(this.minVisibleTimer);
      this.minVisibleTimer = null;
    }
  }
}
