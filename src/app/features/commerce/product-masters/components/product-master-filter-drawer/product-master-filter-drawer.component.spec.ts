import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductMasterFilterDrawerComponent } from './product-master-filter-drawer.component';

describe('ProductMasterFilterDrawerComponent', () => {
  let component: ProductMasterFilterDrawerComponent;
  let fixture: ComponentFixture<ProductMasterFilterDrawerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductMasterFilterDrawerComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterFilterDrawerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render pill filter groups and sync filterState when opened', () => {
    fixture.componentRef.setInput('filterState', {
      selectedCategory: 'cat-1',
      selectedStorageLocation: 'loc-1',
      selectedStockStatus: 'in_stock',
      selectedHasVideo: true,
      selectedWhatsappPublished: false,
      selectedReviewed: true,
      selectedActivo: true
    });
    component.visible.set(true);
    fixture.detectChanges();

    expect(component.draftCategory()).toBe('cat-1');
    expect(component.draftStorageLocation()).toBe('loc-1');
    expect(component.draftStockStatus()).toBe('in_stock');
    expect(component.draftHasVideo()).toBe(true);
    expect(component.draftWhatsappPublished()).toBe(false);
    expect(component.draftReviewed()).toBe(true);
    expect(component.draftActivo()).toBe(true);
    expect(component.activeDraftCount()).toBe(7);
  });

  it('should emit all filter values on applyFilters and reset on clearAll', () => {
    const appliedSpy = jest.spyOn(component.filterApplied, 'emit');
    const clearedSpy = jest.spyOn(component.filterCleared, 'emit');

    component.visible.set(true);
    fixture.detectChanges();

    component.draftStockStatus.set('out_of_stock');
    component.draftHasVideo.set(true);
    component.draftWhatsappPublished.set(true);
    component.draftReviewed.set(false);
    fixture.detectChanges();

    component.applyFilters();

    expect(appliedSpy).toHaveBeenCalledWith({
      selectedCategory: null,
      selectedStorageLocation: null,
      selectedStockStatus: 'out_of_stock',
      selectedHasVideo: true,
      selectedWhatsappPublished: true,
      selectedReviewed: false,
      selectedActivo: null
    });
    expect(component.visible()).toBe(false);

    component.visible.set(true);
    component.clearAll();

    expect(clearedSpy).toHaveBeenCalled();
    expect(component.activeDraftCount()).toBe(0);
    expect(component.visible()).toBe(false);
  });
});
