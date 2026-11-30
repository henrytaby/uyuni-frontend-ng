import { TestBed } from '@angular/core/testing';

import { DataSkeletonComponent } from './data-skeleton.component';

describe('DataSkeletonComponent', () => {
  it('should default to the table variant with five columns', () => {
    const fixture = TestBed.createComponent(DataSkeletonComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance;

    expect(component.variant()).toBe('table');
    expect(component.columns()).toBe(5);
  });

  it('should build the requested number of rows', () => {
    const fixture = TestBed.createComponent(DataSkeletonComponent);
    fixture.componentRef.setInput('rows', 3);
    fixture.detectChanges();

    expect(fixture.componentInstance.rowIndexes()).toEqual([0, 1, 2]);
  });
});
