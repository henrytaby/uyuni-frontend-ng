import { TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';

import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [MessageService, ConfirmationService]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have the 'UyuniAdmin' title`, () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.title).toEqual('UyuniAdmin');
  });

  it('should render enterprise toast template with semantic icon badges', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    const messageService = TestBed.inject(MessageService);
    messageService.addAll([
      { severity: 'success', summary: 'Ronda Actualizada', detail: 'Guardado ok', sticky: true },
      { severity: 'error', summary: 'Error al Guardar', detail: 'Fallo de red', sticky: true },
      { severity: 'warn', summary: 'Advertencia', detail: 'Revisar campos', sticky: true },
      { severity: 'info', summary: 'Información', detail: 'Proceso completado', sticky: true }
    ]);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const badges = el.querySelectorAll('.uy-toast-icon-badge svg');
    const summaries = Array.from(el.querySelectorAll('.p-toast-summary')).map((n) => n.textContent?.trim());

    expect(badges.length).toBe(4);
    expect(summaries).toEqual(['Ronda Actualizada', 'Error al Guardar', 'Advertencia', 'Información']);
  });
});

