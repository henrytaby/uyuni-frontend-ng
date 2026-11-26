import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductConditionTabComponent } from './product-condition-tab.component';

describe('ProductConditionTabComponent', () => {
  let component: ProductConditionTabComponent;
  let fixture: ComponentFixture<ProductConditionTabComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductConditionTabComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductConditionTabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component with default values', () => {
    expect(component).toBeTruthy();
    expect(component.physicalCondition()).toBe('OPERATIONAL');
    expect(component.isReviewed()).toBe(false);
    expect(component.defectDetail()).toBe('');
  });

  it('should display automatic commercial status tag and merma warning when merma >= initial', () => {
    fixture.componentRef.setInput('calculatedProductStatus', {
      value: 'SCRAPPED',
      label: 'Merma Total (Baja)',
      severity: 'danger'
    });
    fixture.componentRef.setInput('initialQuantity', 5);
    fixture.componentRef.setInput('mermaQuantity', 5);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Merma Total (Baja)');
    expect(text).toContain('Cambiado automáticamente a Dañado / Merma por Merma Total de la caja.');
  });
});
