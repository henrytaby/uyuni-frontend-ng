import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '@core/auth/auth.service';
import { AuthErrorHandlerService } from '@core/services/auth-error-handler.service';
import { LoggerService } from '@core/services/logger.service';

import { AuthPageLayoutComponent } from '@features/auth/components/layout/auth-page-layout/auth-page-layout.component';
import { SigninFormComponent } from '@features/auth/components/signin-form/signin-form.component';

/**
 * Sign In Page Component
 * 
 * Smart component that handles user authentication.
 * Uses AuthErrorHandlerService for consistent error handling.
 */
@Component({
  selector: 'app-sign-in',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AuthPageLayoutComponent,
    SigninFormComponent,
  ],
  templateUrl: './sign-in.component.html'
})
export class SignInComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly authErrorHandler = inject(AuthErrorHandlerService);
  private readonly logger = inject(LoggerService);

  private readonly isLoading = signal(false);
  private readonly isRedirecting = signal(false);
  private readonly errorMessageSignal = signal<string | null>(null);

  readonly errorMessage = this.errorMessageSignal.asReadonly();

  /** Bloqueo total del formulario: durante la petición de login y hasta que la navegación al dashboard termine. */
  readonly isBusy = computed(() => this.isLoading() || this.isRedirecting());

  /**
   * Handle sign in form submission
   */
  handleSignIn(credentials: { username: string; password: string }): void {
    if (this.isBusy()) return;

    this.isLoading.set(true);
    this.errorMessageSignal.set(null);

    this.authService.login({
      username: credentials.username,
      password: credentials.password
    }).subscribe({
      next: () => {
        this.isRedirecting.set(true);
        this.isLoading.set(false);
        void this.redirectToDashboard(credentials.username);
      },
      error: (error: unknown) => {
        this.isLoading.set(false);

        // Use AuthErrorHandlerService for consistent error handling
        const authError = this.authErrorHandler.handleLoginError(error);

        this.logger.warn('Login failed', { code: authError.code }, 'SignInComponent');
        this.errorMessageSignal.set(authError.message);
      }
    });
  }

  /**
   * Navega al dashboard manteniendo el formulario bloqueado hasta que la navegación termina.
   * Si un guard cancela la navegación o esta falla, se informa al usuario sin dejarlo en un estado ambiguo.
   */
  private async redirectToDashboard(username: string): Promise<void> {
    try {
      const navigated = await this.router.navigate(['/']);

      if (!navigated) {
        this.logger.warn('La navegación al panel fue cancelada por un guard', { username }, 'SignInComponent');
        this.errorMessageSignal.set('Sesión iniciada, pero no se pudo abrir el panel. Recargue la página.');
      }
    } catch (error: unknown) {
      this.logger.error('La navegación al panel falló tras el login', error, 'SignInComponent');
      this.errorMessageSignal.set('Sesión iniciada, pero no se pudo abrir el panel. Recargue la página.');
    } finally {
      this.isRedirecting.set(false);
    }
  }

  /**
   * Clear the error message
   */
  clearErrorMessage(): void {
    this.errorMessageSignal.set(null);
  }
}
