import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationService, MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';

import { LoggerService } from '@core/services/logger.service';

import { CommerceRound } from '../../models/round.model';
import { RoundService } from '../../services/round.service';
import { RoundDrawerComponent } from './round-drawer.component';

describe('RoundDrawerComponent', () => {
  let component: RoundDrawerComponent;
  let fixture: ComponentFixture<RoundDrawerComponent>;
  let roundService: jest.Mocked<RoundService>;

  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  };

  const sampleRound: CommerceRound = {
    id: 'round-1',
    code: 'RONDA-01',
    name: 'Ronda Apertura',
    disbursement_date: '2026-05-01',
    capital_invested: 15000,
    currency: 'BOB',
    status: 'IN_RECOVERY',
    observations: 'Socio A 50%, Socio B 50%'
  };

  beforeAll(() => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class ResizeObserver {
        observe = jest.fn();
        unobserve = jest.fn();
        disconnect = jest.fn();
      };
    }
  });

  beforeEach(async () => {
    const roundServiceMock = {
      createRound: jest.fn().mockReturnValue(of(sampleRound)),
      updateRound: jest.fn().mockReturnValue(of(sampleRound)),
      deleteRound: jest.fn().mockReturnValue(of({ message: 'Deleted' })),
      recalculateRound: jest.fn().mockReturnValue(
        of({ ...sampleRound, capital_invested: 20000, status: 'RECOVERED' })
      )
    };

    await TestBed.configureTestingModule({
      imports: [RoundDrawerComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        ConfirmationService,
        { provide: RoundService, useValue: roundServiceMock },
        { provide: LoggerService, useValue: mockLogger }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RoundDrawerComponent);
    component = fixture.componentInstance;
    roundService = TestBed.inject(RoundService) as jest.Mocked<RoundService>;
  });

  it('should initialize with default values', () => {
    expect(component).toBeTruthy();
    expect(component.isDirty()).toBe(false);
    expect(component.activeTab()).toBe('0');
    expect(component.isFormValid()).toBe(false);
  });

  it('should populate fields when opened in edit mode with a round', () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('round', sampleRound);
    component.visible.set(true);
    fixture.detectChanges();

    expect(component.code()).toBe('RONDA-01');
    expect(component.name()).toBe('Ronda Apertura');
    expect(component.capitalInvested()).toBe(15000);
    expect(component.status()).toBe('IN_RECOVERY');
    expect(component.observations()).toBe('Socio A 50%, Socio B 50%');
    expect(component.isDirty()).toBe(false);
    expect(component.isFormValid()).toBe(true);
  });

  it('should mark form dirty on field change and reset on discardChanges', () => {
    component.visible.set(true);
    fixture.detectChanges();

    component.name.set('Nueva Ronda');
    component.checkDirty();
    expect(component.isDirty()).toBe(true);

    component.onDiscardChanges();
    expect(component.isDirty()).toBe(false);
  });

  it('should create round and close when saveRound(true) is called', () => {
    const savedSpy = jest.spyOn(component.saved, 'emit');
    component.visible.set(true);
    fixture.detectChanges();

    component.name.set('Ronda Apertura');
    component.code.set('ronda-01');

    component.saveRound(true);

    expect(roundService.createRound).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'RONDA-01',
        name: 'Ronda Apertura'
      })
    );
    const createdPayload = roundService.createRound.mock.calls[0][0];
    expect(createdPayload.currency).toBeUndefined();
    expect(savedSpy).toHaveBeenCalledWith(sampleRound);
    expect(component.visible()).toBe(false);
  });

  it('should create round, stay open, switch to edit mode, and update on subsequent save when saveRound(false) is called', () => {
    component.visible.set(true);
    fixture.detectChanges();

    component.name.set('Ronda Apertura');

    component.saveRound(false);

    expect(roundService.createRound).toHaveBeenCalledTimes(1);
    expect(component.visible()).toBe(true);
    expect(component.mode()).toBe('edit');
    expect(component.round()).toEqual(sampleRound);
    expect(component.isDirty()).toBe(false);

    // Segundo guardado consecutivo debe actualizar y NO volver a crear
    component.name.set('Ronda Apertura Editada');
    component.saveRound(false);

    expect(roundService.createRound).toHaveBeenCalledTimes(1);
    expect(roundService.updateRound).toHaveBeenCalledWith(
      sampleRound.id,
      expect.objectContaining({ name: 'Ronda Apertura Editada' })
    );
  });

  it('should update round when in edit mode', () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('round', sampleRound);
    component.visible.set(true);
    fixture.detectChanges();

    component.name.set('Ronda Editada');
    component.saveRound(true);

    expect(roundService.updateRound).toHaveBeenCalledWith(
      'round-1',
      expect.objectContaining({
        name: 'Ronda Editada'
      })
    );
    expect(component.visible()).toBe(false);
  });

  it('should delete round and emit deleted on executeDelete', () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('round', sampleRound);
    component.visible.set(true);
    fixture.detectChanges();

    const deletedSpy = jest.spyOn(component.deleted, 'emit');
    component.executeDelete();

    expect(roundService.deleteRound).toHaveBeenCalledWith('round-1');
    expect(deletedSpy).toHaveBeenCalledWith('round-1');
    expect(component.visible()).toBe(false);
  });

  it('should recalculate break-even and update state on recalculate', () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('round', sampleRound);
    component.visible.set(true);
    fixture.detectChanges();

    const savedSpy = jest.spyOn(component.saved, 'emit');
    component.recalculate();

    expect(roundService.recalculateRound).toHaveBeenCalledWith('round-1');
    expect(component.capitalInvested()).toBe(20000);
    expect(component.status()).toBe('RECOVERED');
    expect(savedSpy).toHaveBeenCalled();
  });

  it('should handle createRound error gracefully', () => {
    roundService.createRound.mockReturnValueOnce(throwError(() => ({ error: { detail: 'Error de prueba' } })));
    component.visible.set(true);
    fixture.detectChanges();

    component.name.set('Ronda Fallida');
    component.saveRound(true);

    expect(roundService.createRound).toHaveBeenCalled();
    expect(component.isSubmitting()).toBe(false);
    expect(component.savingAction()).toBeNull();
    expect(component.visible()).toBe(true);
  });
});
