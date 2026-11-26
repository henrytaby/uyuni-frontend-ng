import { ComponentFixture, TestBed } from '@angular/core/testing';

import { getRoundStatusInfo } from '../../models/round.model';
import { RoundCommercialTabComponent } from './round-commercial-tab.component';

describe('RoundCommercialTabComponent', () => {
  let component: RoundCommercialTabComponent;
  let fixture: ComponentFixture<RoundCommercialTabComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoundCommercialTabComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(RoundCommercialTabComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('statusInfo', getRoundStatusInfo('ACTIVE'));
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should update models and emit dirtyChange on field edits', () => {
    const dirtySpy = jest.spyOn(component.dirtyChange, 'emit');

    component.onCodeChange('RONDA-99');
    expect(component.code()).toBe('RONDA-99');

    component.onNameChange('Ronda Test');
    expect(component.name()).toBe('Ronda Test');

    const date = new Date(2026, 4, 1);
    component.onDateChange(date);
    expect(component.disbursementDate()).toEqual(date);

    component.onObservationsChange('Obs test');
    expect(component.observations()).toBe('Obs test');

    expect(dirtySpy).toHaveBeenCalledTimes(4);
  });
});
