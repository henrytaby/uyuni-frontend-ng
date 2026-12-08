import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductFilterDrawerComponent } from './product-filter-drawer.component';

describe('ProductFilterDrawerComponent', () => {
  let component: ProductFilterDrawerComponent;
  let fixture: ComponentFixture<ProductFilterDrawerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductFilterDrawerComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductFilterDrawerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.activeDraftCount()).toBe(0);
  });

  it('should track active draft count correctly', () => {
    component.draftBatch.set('batch-1');
    component.draftCategory.set('cat-1');
    expect(component.activeDraftCount()).toBe(2);

    component.draftStorageLocation.set('loc-1');
    component.draftStockStatus.set('in_stock');
    component.draftIsReviewed.set(true);
    expect(component.activeDraftCount()).toBe(5);

    component.resetDraft();
    expect(component.activeDraftCount()).toBe(0);
  });

  it('should emit filterApplied when applying filters and close drawer', () => {
    const emitSpy = jest.spyOn(component.filterApplied, 'emit');

    component.draftBatch.set('batch-1');
    component.draftCategory.set('cat-1');
    component.draftStorageLocation.set('loc-1');
    component.draftStockStatus.set('out_of_stock');
    component.draftIsReviewed.set(false);
    component.applyFilters();

    expect(emitSpy).toHaveBeenCalledWith({
      selectedBatch: 'batch-1',
      selectedCategory: 'cat-1',
      selectedStorageLocation: 'loc-1',
      selectedStockStatus: 'out_of_stock',
      selectedIsReviewed: false
    });
    expect(component.visible()).toBe(false);
  });

  it('should emit filterCleared when clearing all and close drawer', () => {
    const clearSpy = jest.spyOn(component.filterCleared, 'emit');

    component.draftBatch.set('batch-1');
    component.clearAll();

    expect(component.draftBatch()).toBeNull();
    expect(clearSpy).toHaveBeenCalled();
    expect(component.visible()).toBe(false);
  });
});
