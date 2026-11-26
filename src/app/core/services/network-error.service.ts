import { HttpClient } from '@angular/common/http';
import { inject, Injectable, NgZone, OnDestroy, signal } from '@angular/core';

import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { LoggerService } from './logger.service';

export type ConnectionErrorReason = 'offline' | 'chunk-error' | 'backend-unreachable' | null;

/**
 * NetworkErrorService handles network connectivity detection and error display.
 *
 * Features:
 * - Tracks browser online/offline state via window events
 * - Detects network chunk loading failures and stale deployments
 * - Separates non-blocking backend API unavailability from blocking chunk errors
 * - Provides cache-busted connection check functionality
 */
@Injectable({
  providedIn: 'root'
})
export class NetworkErrorService implements OnDestroy {
  private zone = inject(NgZone);
  private http = inject(HttpClient);
  private logger = inject(LoggerService);

  readonly isOnline = signal<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  readonly showConnectionError = signal(false);
  readonly errorReason = signal<ConnectionErrorReason>(null);
  readonly showBackendWarning = signal(false);

  private readonly handleOnline = (): void => {
    this.zone.run(() => {
      this.logger.info('Browser back online', undefined, 'NetworkErrorService');
      this.isOnline.set(true);
      if (this.errorReason() === 'offline') {
        this.resetError();
      }
    });
  };

  private readonly handleOffline = (): void => {
    this.zone.run(() => {
      this.logger.warn('Browser went offline', undefined, 'NetworkErrorService');
      this.isOnline.set(false);
    });
  };

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('offline', this.handleOffline);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline);
      window.removeEventListener('offline', this.handleOffline);
    }
  }

  /**
   * Trigger the blocking connection error dialog (e.g., chunk load failure)
   */
  triggerConnectionError(reason?: Exclude<ConnectionErrorReason, null>): void {
    const resolvedReason: Exclude<ConnectionErrorReason, null> =
      reason ?? (this.isOnline() ? 'chunk-error' : 'offline');

    this.logger.warn('Connection error triggered', reason ? { reason: resolvedReason } : undefined, 'NetworkErrorService');

    this.zone.run(() => {
      this.errorReason.set(resolvedReason);
      this.showConnectionError.set(true);
    });
  }

  /**
   * Trigger a non-blocking warning when the backend API is unreachable
   */
  triggerBackendError(): void {
    this.logger.warn('Backend unreachable warning triggered', undefined, 'NetworkErrorService');

    this.zone.run(() => {
      if (!this.isOnline()) {
        return;
      }
      this.showBackendWarning.set(true);
    });
  }

  /**
   * Dismiss the non-blocking backend warning banner
   */
  dismissBackendWarning(): void {
    this.showBackendWarning.set(false);
  }

  /**
   * Reset the connection error state
   */
  resetError(): void {
    this.logger.debug('Connection error reset', undefined, 'NetworkErrorService');
    this.showConnectionError.set(false);
    this.errorReason.set(null);
  }

  /**
   * Check if the application has connectivity to the frontend origin (cache-busted)
   *
   * @returns Observable<boolean> - true if connected, false otherwise
   */
  checkConnection(): Observable<boolean> {
    this.logger.debug('Checking connection...', undefined, 'NetworkErrorService');

    return this.http.head('/favicon.ico', {
      params: { t: String(Date.now()) },
      headers: {
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache'
      },
      responseType: 'blob'
    }).pipe(
      map(() => {
        this.logger.debug('Connection check successful', undefined, 'NetworkErrorService');
        this.isOnline.set(true);
        this.showBackendWarning.set(false);
        return true;
      }),
      catchError((error) => {
        this.logger.warn('Connection check failed', error, 'NetworkErrorService');
        return of(false);
      })
    );
  }
}
