import { CommonModule, ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { Event, NavigationEnd, Router, RouterModule } from '@angular/router';

import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { filter } from 'rxjs';
import { LucideServerCrash, LucideWifi, LucideWifiOff, LucideX } from '@lucide/angular';

import { LoadingService } from '@core/services/loading.service';
import { NetworkErrorService } from '@core/services/network-error.service';

import { GlobalProgressBarComponent } from '@shared/components/ui/global-progress-bar/global-progress-bar.component';
import { AppHeaderComponent } from '@shared/layout/app-header/app-header.component';
import { AppSidebarComponent } from '@shared/layout/app-sidebar/app-sidebar.component';
import { BackdropComponent } from '@shared/layout/backdrop/backdrop.component';
import { UiSkeletonPageComponent } from '@shared/layout/skeleton-page/ui-skeleton-page.component';
import { SidebarService } from '@shared/services/sidebar.service';

@Component({
  selector: 'app-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterModule,
    AppHeaderComponent,
    AppSidebarComponent,
    BackdropComponent,
    DialogModule,
    ButtonModule,
    LucideWifi,
    LucideWifiOff,
    LucideServerCrash,
    LucideX,
    UiSkeletonPageComponent,
    GlobalProgressBarComponent
  ],
  templateUrl: './app-layout.component.html',
})
export class AppLayoutComponent {
  private sidebarService = inject(SidebarService);
  private router = inject(Router);
  private viewportScroller = inject(ViewportScroller);
  private loadingService = inject(LoadingService);
  private networkErrorService = inject(NetworkErrorService);

  readonly isExpanded = this.sidebarService.isExpanded;
  readonly isHovered = this.sidebarService.isHovered;
  readonly isMobileOpen = this.sidebarService.isMobileOpen;

  readonly isNavigating = this.loadingService.isNavigating;

  readonly isOnline = this.networkErrorService.isOnline;
  readonly showConnectionError = this.networkErrorService.showConnectionError;
  readonly errorReason = this.networkErrorService.errorReason;
  readonly showBackendWarning = this.networkErrorService.showBackendWarning;
  readonly isCheckingConnection = signal(false);
  readonly connectionCheckFailed = signal(false);

  readonly connectionDialogTitle = computed(() =>
    this.errorReason() === 'offline' ? 'Sin Conexión a Internet' : 'Módulo No Disponible'
  );

  readonly connectionDialogMessage = computed(() =>
    this.errorReason() === 'offline'
      ? 'Perdiste la conexión a Internet y no pudimos cargar este módulo. Verifica tu red y vuelve a intentarlo.'
      : 'No pudimos cargar los recursos de esta sección. Es posible que el servidor se haya actualizado o esté reiniciándose.'
  );

  constructor() {
    this.router.events.pipe(
      filter((event: Event) => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.viewportScroller.scrollToPosition([0, 0]);
    });

    effect(() => {
      if (!this.showConnectionError()) {
        this.isCheckingConnection.set(false);
        this.connectionCheckFailed.set(false);
      }
    });
  }

  dismissBackendWarning(): void {
    this.networkErrorService.dismissBackendWarning();
  }

  reloadPage(): void {
    this.isCheckingConnection.set(true);
    this.connectionCheckFailed.set(false);

    this.networkErrorService.checkConnection().subscribe((isConnected) => {
      if (isConnected) {
        window.location.reload();
      } else {
        this.isCheckingConnection.set(false);
        this.connectionCheckFailed.set(true);
      }
    });
  }
}
