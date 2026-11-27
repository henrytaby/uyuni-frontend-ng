import { ComponentFixture, TestBed } from '@angular/core/testing';

import { getRoundStatusInfo } from '../../models/round.model';
import { RoundBreakevenTabComponent } from './round-breakeven-tab.component';

describe('RoundBreakevenTabComponent', () => {
  let component: RoundBreakevenTabComponent;
  let fixture: ComponentFixture<RoundBreakevenTabComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoundBreakevenTabComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(RoundBreakevenTabComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('statusInfo', getRoundStatusInfo('IN_RECOVERY'));
    fixture.componentRef.setInput('status', 'IN_RECOVERY');
    fixture.componentRef.setInput('capitalInvested', 12500);
    fixture.detectChanges();
  });

  it('should create and display status label', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('En Recuperación (<80%)');
    expect(fixture.nativeElement.textContent).toContain('12,500.00');
  });

  it('should hide recalculate button in create mode and show it in edit mode', () => {
    expect(fixture.nativeElement.textContent).not.toContain('Recalcular Punto de Equilibrio');

    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('roundId', 'round-1');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Recalcular Punto de Equilibrio');
  });

  it('should emit recalculate when button is clicked', () => {
    const recalcSpy = jest.spyOn(component.recalculate, 'emit');
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('roundId', 'round-1');
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('p-button button');
    btn?.click();

    expect(recalcSpy).toHaveBeenCalled();
  });
});
