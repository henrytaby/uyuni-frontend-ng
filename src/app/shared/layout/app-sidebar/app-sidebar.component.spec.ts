import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService, DEV_MODE_CHECK } from '@core/auth/auth.service';

import { SidebarService } from '@shared/services/sidebar.service';

import { AppSidebarComponent } from './app-sidebar.component';

describe('AppSidebarComponent', () => {
  const createComponent = async (isDev: boolean) => {
    const authServiceMock = {
      currentMenu: signal([])
    };

    await TestBed.configureTestingModule({
      imports: [AppSidebarComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: DEV_MODE_CHECK, useValue: () => isDev }
      ]
    }).compileComponents();

    const fixture: ComponentFixture<AppSidebarComponent> = TestBed.createComponent(AppSidebarComponent);
    fixture.detectChanges();
    return {
      fixture,
      component: fixture.componentInstance,
      sidebarService: TestBed.inject(SidebarService)
    };
  };

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('debe mostrar el badge ámbar DEV al lado del logo en entorno de desarrollo sin exponer URLs', async () => {
    const { fixture, component } = await createComponent(true);

    expect(component.isDevEnvironment()).toBe(true);
    expect(component.environmentBadgeLabel()).toBe('DEV');
    expect(component.environmentTooltip()).toBe('Entorno de Desarrollo (DEV)');

    const html = (fixture.nativeElement as HTMLElement).innerHTML;
    expect(html).toContain('DEV');
    expect(html).toContain('bg-amber-50');
    expect(html).not.toContain('API:');

    fixture.destroy();
  });

  it('debe mostrar el badge esmeralda PROD al lado del logo en entorno de producción sin exponer URLs', async () => {
    const { fixture, component } = await createComponent(false);

    expect(component.isDevEnvironment()).toBe(false);
    expect(component.environmentBadgeLabel()).toBe('PROD');
    expect(component.environmentTooltip()).toBe('Entorno de Producción (PROD)');

    const html = (fixture.nativeElement as HTMLElement).innerHTML;
    expect(html).toContain('PROD');
    expect(html).toContain('bg-emerald-50');
    expect(html).not.toContain('API:');

    fixture.destroy();
  });

  it('debe mostrar la abreviatura compacta D o P cuando el sidebar está colapsado', async () => {
    const { fixture, sidebarService } = await createComponent(true);
    sidebarService.setExpanded(false);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('D');

    fixture.destroy();
  });
});
