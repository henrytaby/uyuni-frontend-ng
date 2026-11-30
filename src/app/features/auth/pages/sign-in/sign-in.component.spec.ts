import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { of, throwError } from 'rxjs';

import { AuthService } from '@core/auth/auth.service';
import { AuthErrorHandlerService } from '@core/services/auth-error-handler.service';
import { LoggerService } from '@core/services/logger.service';

import { TokenResponse } from '@features/auth/models/auth.models';

import { SignInComponent } from './sign-in.component';

describe('SignInComponent', () => {
  let component: SignInComponent;
  let fixture: ComponentFixture<SignInComponent>;
  let authServiceMock: { login: jest.Mock };
  let routerMock: { navigate: jest.Mock };
  let authErrorHandlerMock: { handleLoginError: jest.Mock };
  let loggerMock: { info: jest.Mock; warn: jest.Mock; error: jest.Mock; debug: jest.Mock };

  const mockTokenResponse: TokenResponse = {
    access_token: 'fake-access-token',
    refresh_token: 'fake-refresh-token',
    token_type: 'bearer',
    expires_in: 3600
  };

  beforeEach(async () => {
    authServiceMock = {
      login: jest.fn().mockReturnValue(of(mockTokenResponse))
    };
    routerMock = {
      navigate: jest.fn().mockResolvedValue(true)
    };
    authErrorHandlerMock = {
      handleLoginError: jest.fn().mockReturnValue({
        code: 'INVALID_CREDENTIALS',
        message: 'Usuario o contraseña incorrectos'
      })
    };
    loggerMock = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      debug: jest.fn()
    };

    await TestBed.configureTestingModule({
      imports: [SignInComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: AuthErrorHandlerService, useValue: authErrorHandlerMock },
        { provide: LoggerService, useValue: loggerMock }
      ]
    }).compileComponents();

    routerMock = TestBed.inject(Router) as unknown as { navigate: jest.Mock };
    jest.spyOn(routerMock, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(SignInComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
    expect(component.isBusy()).toBe(false);
    expect(component.errorMessage()).toBeNull();
  });

  it('should handle successful login and navigate to dashboard', async () => {
    const credentials = { username: 'admin', password: 'password123' };

    component.handleSignIn(credentials);
    expect(component.isBusy()).toBe(true);

    // Permitir resolución de microtasks / promesas de router.navigate
    await fixture.whenStable();

    expect(authServiceMock.login).toHaveBeenCalledWith(credentials);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/']);
    expect(component.isBusy()).toBe(false);
    expect(component.errorMessage()).toBeNull();
  });

  it('should handle navigation cancellation by guard', async () => {
    jest.spyOn(routerMock, 'navigate').mockResolvedValue(false);
    const credentials = { username: 'admin', password: 'password123' };

    component.handleSignIn(credentials);
    await fixture.whenStable();

    expect(loggerMock.warn).toHaveBeenCalledWith(
      'La navegación al panel fue cancelada por un guard',
      { username: 'admin' },
      'SignInComponent'
    );
    expect(component.errorMessage()).toBe('Sesión iniciada, pero no se pudo abrir el panel. Recargue la página.');
    expect(component.isBusy()).toBe(false);
  });

  it('should handle navigation error after successful login', async () => {
    const navError = new Error('Chunk load failed');
    jest.spyOn(routerMock, 'navigate').mockRejectedValue(navError);
    const credentials = { username: 'admin', password: 'password123' };

    component.handleSignIn(credentials);
    await fixture.whenStable();

    expect(loggerMock.error).toHaveBeenCalledWith(
      'La navegación al panel falló tras el login',
      navError,
      'SignInComponent'
    );
    expect(component.errorMessage()).toBe('Sesión iniciada, pero no se pudo abrir el panel. Recargue la página.');
    expect(component.isBusy()).toBe(false);
  });

  it('should handle login error and set error message from AuthErrorHandlerService', fakeAsync(() => {
    const errorResponse = { status: 401, error: { message: 'Unauthorized' } };
    authServiceMock.login.mockReturnValue(throwError(() => errorResponse));
    const credentials = { username: 'wrong', password: 'bad' };

    component.handleSignIn(credentials);
    tick();

    expect(authErrorHandlerMock.handleLoginError).toHaveBeenCalledWith(errorResponse);
    expect(loggerMock.warn).toHaveBeenCalledWith(
      'Login failed',
      { code: 'INVALID_CREDENTIALS' },
      'SignInComponent'
    );
    expect(component.errorMessage()).toBe('Usuario o contraseña incorrectos');
    expect(component.isBusy()).toBe(false);
    expect(routerMock.navigate).not.toHaveBeenCalled();
  }));

  it('should ignore duplicate handleSignIn if already busy', fakeAsync(() => {
    const credentials = { username: 'admin', password: 'password123' };

    component.handleSignIn(credentials);
    // Submit again while first login is in flight
    component.handleSignIn(credentials);

    tick();

    expect(authServiceMock.login).toHaveBeenCalledTimes(1);
  }));

  it('should clear error message on clearErrorMessage()', () => {
    // Trigger error first
    authServiceMock.login.mockReturnValue(throwError(() => new Error('err')));
    component.handleSignIn({ username: 'u', password: 'p' });
    expect(component.errorMessage()).toBe('Usuario o contraseña incorrectos');

    component.clearErrorMessage();
    expect(component.errorMessage()).toBeNull();
  });
});
