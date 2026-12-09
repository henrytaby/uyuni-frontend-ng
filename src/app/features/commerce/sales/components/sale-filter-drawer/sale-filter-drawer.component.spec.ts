import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SaleFilterDrawerComponent } from './sale-filter-drawer.component';

describe('SaleFilterDrawerComponent', () => {
  let component: SaleFilterDrawerComponent;
  let fixture: ComponentFixture<SaleFilterDrawerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SaleFilterDrawerComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(SaleFilterDrawerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.activeDraftCount()).toBe(0);
  });

  it('should track active draft count correctly', () => {
    component.draftChannel.set('TIKTOK');
    component.draftPaymentStatus.set('COLLECTED');
    expect(component.activeDraftCount()).toBe(2);

    component.draftDeliveryStatus.set('DELIVERED');
    expect(component.activeDraftCount()).toBe(3);

    component.resetDraft();
    expect(component.activeDraftCount()).toBe(0);
  });

  it('should emit filterApplied when applying filters and close drawer', () => {
    const emitSpy = jest.spyOn(component.filterApplied, 'emit');

    component.visible.set(true);
    component.draftChannel.set('MARKETPLACE');
    component.draftPaymentStatus.set('PENDING');
    component.draftDeliveryStatus.set('SHIPPED');
    component.draftBatchId.set('b-1');
    component.draftCostingMethod.set('SPECIFIC_ITEM');

    component.applyFilters();

    expect(emitSpy).toHaveBeenCalledWith({
      selectedChannel: 'MARKETPLACE',
      selectedPaymentStatus: 'PENDING',
      selectedDeliveryStatus: 'SHIPPED',
      selectedBatchId: 'b-1',
      selectedCostingMethod: 'SPECIFIC_ITEM'
    });
    expect(component.visible()).toBe(false);
  });

  it('should emit filterCleared and reset draft when clearAll is called', () => {
    const clearSpy = jest.spyOn(component.filterCleared, 'emit');

    component.visible.set(true);
    component.draftChannel.set('WHATSAPP');
    component.clearAll();

    expect(component.draftChannel()).toBeNull();
    expect(clearSpy).toHaveBeenCalled();
    expect(component.visible()).toBe(false);
  });
});
