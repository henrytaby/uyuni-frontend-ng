import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { LoadingService } from '@core/services/loading.service';

import { GlobalProgressBarComponent } from './global-progress-bar.component';

describe('GlobalProgressBarComponent', () => {
  let isNavigating: WritableSignal<boolean>;
  let isFetching: WritableSignal<boolean>;
  let isStalled: WritableSignal<boolean>;

  beforeEach(() => {
    isNavigating = signal(false);
    isFetching = signal(false);
    isStalled = signal(false);

    TestBed.configureTestingModule({
      imports: [GlobalProgressBarComponent],
      providers: [
        { provide: LoadingService, useValue: { isNavigating, isFetching, isStalled } }
      ]
    });
  });

  it('should not render the bar while idle', () => {
    const fixture = TestBed.createComponent(GlobalProgressBarComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('p-progressbar')).toBeNull();
  });

  it('should render the bar while fetching', () => {
    isFetching.set(true);

    const fixture = TestBed.createComponent(GlobalProgressBarComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('p-progressbar')).not.toBeNull();
  });

  it('should render the bar while navigating', () => {
    isNavigating.set(true);

    const fixture = TestBed.createComponent(GlobalProgressBarComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('p-progressbar')).not.toBeNull();
  });

  it('should surface a stalled load while keeping the bar visible', () => {
    isFetching.set(true);
    isStalled.set(true);

    const fixture = TestBed.createComponent(GlobalProgressBarComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Carga lenta');
    expect(fixture.nativeElement.querySelector('p-progressbar')).not.toBeNull();
  });

  it('should not surface the stalled notice during a normal load', () => {
    isFetching.set(true);

    const fixture = TestBed.createComponent(GlobalProgressBarComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Carga lenta');
  });
});
