import { HttpClient, HttpParams } from '@angular/common/http';
import { computed, inject, Injectable, InjectionToken, isDevMode, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import { catchError, map, Observable, of, tap, throwError } from 'rxjs';

import { ConfigService } from '@core/config/config.service';
import { MenuGroup } from '@core/models/menu.models';
import { LoadingService } from '@core/services/loading.service';
import { LoggerService } from '@core/services/logger.service';
import { TokenRefreshService } from '@core/services/token-refresh.service';

import { TokenResponse, User, UserRole } from '@features/auth/models/auth.models';

import { isJwtExpired } from './jwt.utils';

/**
 * Permite sustituir la detección de modo desarrollo en pruebas.
 * Por defecto delega en `isDevMode()` de Angular.
 */
export const DEV_MODE_CHECK = new InjectionToken<() => boolean>('DEV_MODE_CHECK', {
  providedIn: 'root',
  factory: () => isDevMode
});

/**
 * AuthService manages user authentication state and operations.
 * 
 * Responsibilities:
 * - User login/logout
 * - Token management
 * - User profile and roles
 * - Menu navigation based on roles
 * 
 * Uses Signals for reactive state management.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private configService = inject(ConfigService);
  private router = inject(Router);
  private loadingService = inject(LoadingService);
  private logger = inject(LoggerService);
  private tokenRefreshService = inject(TokenRefreshService);
  private devModeCheck = inject(DEV_MODE_CHECK);

  // State Signals
  private userSignal = signal<User | null>(null);
  private rolesSignal = signal<UserRole[]>([]);
  private tokenSignal = signal<string | null>(null);
  private activeRoleSignal = signal<UserRole | null>(null);
  
  // Computed signals
  readonly currentUser = this.userSignal.asReadonly();
  readonly currentRoles = this.rolesSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.tokenSignal() && !isJwtExpired(this.tokenSignal()));
  readonly activeRole = this.activeRoleSignal.asReadonly();
  
  private menuSignal = signal<MenuGroup[]>([]);
  readonly currentMenu = this.menuSignal.asReadonly();

  private loadingRolesSignal = signal<boolean>(false);
  readonly isLoadingRoles = this.loadingRolesSignal.asReadonly();

  constructor() {
    this.tokenSignal.set(this.initToken());

    // Keep in-memory tokenSignal synchronized whenever TokenRefreshService refreshes a token
    this.tokenRefreshService.tokenRefreshed$
      ?.pipe(takeUntilDestroyed())
      .subscribe(newToken => {
        this.tokenSignal.set(newToken);
      });

    // Attempt to restore session if token exists and is valid.
    // ConfigService is guaranteed to be ready because it uses HttpBackend and is loaded via APP_INITIALIZER
    if (this.tokenSignal() && !isJwtExpired(this.tokenSignal())) {
      // Defer execution to allow AuthService to fully construct before AuthInterceptor tries to inject it
      setTimeout(() => this.refreshProfile(), 0);
    }
  }

  /**
   * Inicializa el token de acceso verificando expiración previa para prevenir renders no autenticados.
   */
  private initToken(): string | null {
    const accessToken = localStorage.getItem('access_token');
    const refreshToken = localStorage.getItem('refresh_token');

    if (!accessToken && !refreshToken) {
      return null;
    }

    // Si el refresh token expiró, la sesión está totalmente muerta
    if (refreshToken && isJwtExpired(refreshToken)) {
      this.clearSession(false);
      return null;
    }

    // Si no hay refresh token y el access token expiró
    if (!refreshToken && isJwtExpired(accessToken)) {
      this.clearSession(false);
      return null;
    }

    // Si el access token expiró pero hay refresh token válido, no inicializamos tokenSignal hasta refrescarlo
    if (accessToken && isJwtExpired(accessToken)) {
      return null;
    }

    return accessToken;
  }

  /**
   * Verifica si existe una sesión activa con token no expirado
   */
  hasValidSession(): boolean {
    const token = this.tokenSignal() || localStorage.getItem('access_token');
    if (!token) {
      return false;
    }
    return !isJwtExpired(token);
  }

  /**
   * Verifica si es posible restaurar la sesión mediante refresh_token
   */
  canRestoreSession(): boolean {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      return false;
    }
    return !isJwtExpired(refreshToken);
  }

  /**
   * Restaura la sesión mediante el servicio de refresh token sin renderizar interfaces intermedias
   */
  restoreSession(): Observable<boolean> {
    return this.tokenRefreshService.refreshToken().pipe(
      tap(newToken => {
        this.setAccessToken(newToken);
        this.refreshProfile();
      }),
      map(() => true),
      catchError(err => {
        this.logger.warn('No se pudo restaurar la sesión con el refresh token', err, 'AuthService');
        this.clearSession(false);
        return of(false);
      })
    );
  }

  /**
   * Authenticate user with credentials
   */
  login(credentials: { username: string; password: string }): Observable<TokenResponse> {
    const config = this.configService.config();
    const mockAuthRequested = !!config?.featureFlags?.mockAuth;
    // Fail-closed: el modo mock solo se permite en builds de desarrollo.
    // Evita que un config.json desplegado con mockAuth:true omita la autenticación real.
    const allowMockAuth = mockAuthRequested && this.devModeCheck();

    if (mockAuthRequested && !allowMockAuth) {
      this.logger.error(
        'mockAuth está habilitado fuera de un build de desarrollo; se ignora y se usa autenticación real',
        { mockAuth: true },
        'AuthService'
      );
    }

    // Mock Auth for development if enabled
    if (allowMockAuth) {
      this.setSession('mock-access-token', 'mock-refresh-token');
      this.userSignal.set({ 
        id: 1, 
        username: credentials.username, 
        email: 'admin@example.com', 
        is_verified: true, 
        first_name: 'Mock', 
        last_name: 'Admin' 
      });
      this.logger.info('Mock login successful', { username: credentials.username }, 'AuthService');
      return of({ access_token: 'mock-access-token', refresh_token: 'mock-refresh-token', token_type: 'bearer' });
    }

    const url = `${this.configService.apiUrl}/auth/login`;
    const body = new URLSearchParams();
    body.set('username', credentials.username);
    body.set('password', credentials.password);

    return this.http.post<TokenResponse>(url, body.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }).pipe(
      tap(response => {
        this.setSession(response.access_token, response.refresh_token);
        this.logger.info('User logged in successfully', { username: credentials.username }, 'AuthService');
        // Immediately fetch profile and roles to populate UI state signals
        this.refreshProfile();
      })
    );
  }

  /**
   * Logout user and clear session
   */
  logout(): void {
    const refreshToken = localStorage.getItem('refresh_token');
    const url = `${this.configService.apiUrl}/auth/logout`;

    if (refreshToken) {
      this.loadingService.forceReset();
      this.http.post(url, { refresh_token: refreshToken }).subscribe({
        next: () => {
          this.logger.info('User logged out successfully', undefined, 'AuthService');
          this.clearSession();
        },
        error: () => {
          this.logger.warn('Logout request failed, clearing session anyway', undefined, 'AuthService');
          this.clearSession();
        }
      });
    } else {
      this.clearSession();
    }
  }

  /**
   * Refresh the access token
   * Delegates to TokenRefreshService for separation of concerns
   */
  refreshToken(): Observable<TokenResponse> {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      this.logger.warn('No refresh token available', undefined, 'AuthService');
      return throwError(() => new Error('No refresh token available'));
    }

    const url = `${this.configService.apiUrl}/auth/refresh`;
    const params = new HttpParams().set('refresh_token', refreshToken);

    return this.http.post<TokenResponse>(url, {}, { params }).pipe(
      tap(response => {
        this.setSession(response.access_token, response.refresh_token);
        this.logger.debug('Token refreshed successfully', undefined, 'AuthService');
      }),
      catchError(err => {
        this.logger.error('Token refresh failed', err, 'AuthService');
        this.clearSession();
        return throwError(() => err);
      })
    );
  }

  /**
   * Fetch user roles from backend
   */
  fetchRoles(): void {
    this.loadingRolesSignal.set(true);
    this.http.get<UserRole[]>(`${this.configService.apiUrl}/auth/me/roles`).subscribe({
      next: (roles) => {
        this.rolesSignal.set(roles);
        this.logger.debug('Roles fetched successfully', { count: roles.length }, 'AuthService');
        
        // Handle Active Role Persistence
        if (roles.length > 0) {
          const storedSlug = localStorage.getItem('active_role_slug');
          const matchedRole = roles.find(r => r.slug === storedSlug);

          if (matchedRole) {
            this.setActiveRole(matchedRole, false);
          } else {
            // Default to first role if no stored slug or mismatch
            this.setActiveRole(roles[0], false);
          }
        } else {
          this.activeRoleSignal.set(null);
        }
        this.loadingRolesSignal.set(false);
      },
      error: (err) => {
        this.logger.error('Error fetching roles', err, 'AuthService');
        this.loadingRolesSignal.set(false);
      }
    });
  }

  /**
   * Set the active role for the current session
   */
  setActiveRole(role: UserRole, navigate = true): void {
    this.activeRoleSignal.set(role);
    localStorage.setItem('active_role_slug', role.slug);
    this.fetchMenu(role.slug);
    this.logger.info('Active role changed', { role: role.name }, 'AuthService');
    
    if (navigate) {
      this.router.navigate(['/']);
    }
  }

  /**
   * Refresh user profile from backend
   */
  refreshProfile(): void {
    this.http.get<User>(`${this.configService.apiUrl}/auth/me`).subscribe({
      next: (user) => {
        this.userSignal.set(user);
        this.logger.debug('User profile refreshed', { username: user.username }, 'AuthService');
      },
      error: (err) => {
        this.logger.error('Error fetching profile', err, 'AuthService');
        if (err.status === 401 || err.status === 403) {
          this.logout();
        }
      }
    });

    this.fetchRoles();
  }

  /**
   * Store tokens in localStorage and update signal
   */
  private setSession(accessToken: string, refreshToken: string): void {
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
    this.tokenSignal.set(accessToken);
  }

  /**
   * Clear all session data
   */
  clearSession(navigate = true): void {
    this.loadingService.forceReset();
    this.tokenRefreshService.reset();
    
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('active_role_slug');
    
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    this.rolesSignal.set([]);
    this.activeRoleSignal.set(null);
    this.menuSignal.set([]);
    
    this.logger.info('Session cleared', undefined, 'AuthService');
    if (navigate) {
      this.router.navigate(['/signin']);
    }
  }

  /**
   * Fetch menu items for a specific role
   */
  fetchMenu(roleSlug: string): void {
    this.http.get<MenuGroup[]>(`${this.configService.apiUrl}/auth/me/menu/${roleSlug}`).subscribe({
      next: (menu) => {
        this.menuSignal.set(menu);
        this.logger.debug('Menu fetched successfully', { roleSlug, items: menu.length }, 'AuthService');
      },
      error: (err) => {
        this.logger.error('Error fetching menu', err, 'AuthService');
        this.menuSignal.set([]);
      }
    });
  }

  /**
   * Store refreshed access token in storage and sync in-memory signal
   */
  setAccessToken(accessToken: string): void {
    localStorage.setItem('access_token', accessToken);
    this.tokenSignal.set(accessToken);
  }

  /**
   * Get the current access token
   */
  getToken(): string | null {
    return this.tokenSignal();
  }
}
