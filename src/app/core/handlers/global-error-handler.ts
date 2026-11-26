import { ErrorHandler, inject, Injectable, Injector } from '@angular/core';

import { LoggerService } from '@core/services/logger.service';
import { NetworkErrorService } from '@core/services/network-error.service';

const CHUNK_LOAD_ERROR_PATTERNS: RegExp[] = [
  /Loading chunk [\d]+ failed/i,
  /ChunkLoadError/i,
  /Failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /Importing a module script failed/i,
  /Unable to preload CSS/i
];

/**
 * Global Error Handler
 *
 * Catches unhandled errors and network-related chunk / dynamic module loading failures
 * across Chrome/Edge (esbuild), Firefox, Safari, and Webpack.
 * Uses LoggerService for consistent logging.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private injector = inject(Injector);
  private logger?: LoggerService;

  /**
   * Handle application-wide errors
   */
  handleError(error: unknown): void {
    const errorMessage = this.extractErrorMessage(error);

    if (this.isChunkLoadError(errorMessage)) {
      this.handleChunkLoadError(errorMessage);
    } else {
      this.logError(error);
    }
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return `${error.name}: ${error.message}`;
    }
    if (typeof error === 'object' && error !== null && 'rejection' in error) {
      const rejection = (error as { rejection: unknown }).rejection;
      if (rejection instanceof Error) {
        return `${rejection.name}: ${rejection.message}`;
      }
      return String(rejection);
    }
    return String(error);
  }

  private isChunkLoadError(message: string): boolean {
    return CHUNK_LOAD_ERROR_PATTERNS.some((pattern) => pattern.test(message));
  }

  /**
   * Handle chunk loading failures (network issues, frontend down, or stale deployment)
   */
  private handleChunkLoadError(errorMessage: string): void {
    this.getLogger().error('Network chunk error detected', errorMessage, 'GlobalErrorHandler');

    const networkService = this.injector.get(NetworkErrorService);
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    networkService.triggerConnectionError(isOffline ? 'offline' : 'chunk-error');
  }

  /**
   * Log general errors
   */
  private logError(error: unknown): void {
    this.getLogger().error('Unhandled error', error, 'GlobalErrorHandler');
  }

  /**
   * Get LoggerService lazily to avoid circular dependency
   */
  private getLogger(): LoggerService {
    if (!this.logger) {
      this.logger = this.injector.get(LoggerService);
    }
    return this.logger;
  }
}
