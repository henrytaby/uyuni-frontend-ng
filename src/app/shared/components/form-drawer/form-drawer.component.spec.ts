import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';

import { LoggerService } from '@core/services/logger.service';

import { FormDrawerComponent } from './form-drawer.component';

describe('FormDrawerComponent', () => {
  let component: FormDrawerComponent;
  let fixture: ComponentFixture<FormDrawerComponent>;
  let confirmationService: ConfirmationService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormDrawerComponent],
      providers: [
        ConfirmationService,
        MessageService,
        {
          provide: LoggerService,
          useValue: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(FormDrawerComponent);
    component = fixture.componentInstance;
    confirmationService = TestBed.inject(ConfirmationService);
    fixture.componentRef.setInput('title', 'Detalle de Prueba');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should close immediately when not dirty and emit discardChanges', () => {
    component.visible.set(true);
    fixture.componentRef.setInput('isDirty', false);
    const discardSpy = jest.spyOn(component.discardChanges, 'emit');

    component.requestClose();

    expect(component.visible()).toBe(false);
    expect(discardSpy).toHaveBeenCalled();
  });

  it('should prompt confirmation when dirty and close only on accept', () => {
    component.visible.set(true);
    fixture.componentRef.setInput('isDirty', true);

    const confirmSpy = jest.spyOn(confirmationService, 'confirm').mockImplementation(config => {
      if (config.accept) {
        (config.accept as () => void)();
      }
      return confirmationService;
    });

    component.requestClose();

    expect(confirmSpy).toHaveBeenCalled();
    expect(component.visible()).toBe(false);
  });

  it('should keep drawer open when dirty confirmation is rejected', () => {
    component.visible.set(true);
    fixture.componentRef.setInput('isDirty', true);

    jest.spyOn(confirmationService, 'confirm').mockImplementation(() => confirmationService);

    component.requestClose();

    expect(component.visible()).toBe(true);
  });

  it('should emit deleteConfirmed after confirmation', () => {
    const deleteSpy = jest.spyOn(component.deleteConfirmed, 'emit');
    jest.spyOn(confirmationService, 'confirm').mockImplementation(config => {
      if (config.accept) {
        (config.accept as () => void)();
      }
      return confirmationService;
    });

    component.confirmDelete();

    expect(deleteSpy).toHaveBeenCalled();
  });

  it('should toggle maximize state', () => {
    expect(component.isMaximized()).toBe(false);
    component.toggleMaximize();
    expect(component.isMaximized()).toBe(true);
  });

  it('should NOT close drawer on Escape when a p-dialog is open above it', () => {
    component.visible.set(true);
    fixture.detectChanges();

    const dialogEl = document.createElement('div');
    dialogEl.className = 'p-dialog';
    document.body.appendChild(dialogEl);

    const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    document.dispatchEvent(escapeEvent);

    expect(component.visible()).toBe(true);
    expect(escapeEvent.defaultPrevented).toBe(false);

    document.body.removeChild(dialogEl);

    // Una vez cerrado el p-dialog, Escape sí debe cerrar el drawer
    const secondEscape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    document.dispatchEvent(secondEscape);

    expect(component.visible()).toBe(false);
    expect(secondEscape.defaultPrevented).toBe(true);
  });
});
