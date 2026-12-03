import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductMasterBatchTabComponent } from './product-master-batch-tab.component';

describe('ProductMasterBatchTabComponent', () => {
  let component: ProductMasterBatchTabComponent;
  let fixture: ComponentFixture<ProductMasterBatchTabComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductMasterBatchTabComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterBatchTabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should hide batch validation error before the form is submitted', () => {
    fixture.componentRef.setInput('batchValidation', {
      isValid: false,
      error: 'Debe asociar este producto físico a una Caja o Lote.'
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Caja o Lote Asociado *');
    expect(compiled.textContent).not.toContain(
      'Debe asociar este producto físico a una Caja o Lote.'
    );
  });

  it('should display batch validation error when batchValidation is invalid and form is submitted', () => {
    fixture.componentRef.setInput('batchValidation', {
      isValid: false,
      error: 'Debe asociar este producto físico a una Caja o Lote.'
    });
    fixture.componentRef.setInput('formSubmitted', true);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Caja o Lote Asociado *');
    expect(compiled.textContent).toContain('Debe asociar este producto físico a una Caja o Lote.');
  });

  describe('parseMasterItem helper', () => {
    it('should parse label with # prefix correctly', () => {
      const res = component.parseMasterItem({
        value: 'prod-186',
        label: '#186 - Adaptador Multitoma de Pared 5 en 1'
      });
      expect(res.itemNumber).toBe('#186');
      expect(res.name).toBe('Adaptador Multitoma de Pared 5 en 1');
    });

    it('should parse label without # prefix and normalize with #', () => {
      const res = component.parseMasterItem({
        value: 'prod-14',
        label: '14 - Audífonos Inalámbricos Microlab'
      });
      expect(res.itemNumber).toBe('#14');
      expect(res.name).toBe('Audífonos Inalámbricos Microlab');
    });

    it('should handle label without number pattern', () => {
      const res = component.parseMasterItem({
        value: 'prod-raw',
        label: 'Producto Sin Número de Ítem'
      });
      expect(res.itemNumber).toBe('');
      expect(res.name).toBe('Producto Sin Número de Ítem');
    });

    it('should handle string id lookup from masterProducts input', () => {
      fixture.componentRef.setInput('masterProducts', [
        { value: 'm-186', label: '#186 - Adaptador Multitoma' }
      ]);
      fixture.detectChanges();

      const res = component.parseMasterItem('m-186');
      expect(res.itemNumber).toBe('#186');
      expect(res.name).toBe('Adaptador Multitoma');
    });

    it('should return empty values when input is null or empty', () => {
      expect(component.parseMasterItem(null)).toEqual({ itemNumber: '', name: '' });
      expect(component.parseMasterItem(undefined)).toEqual({ itemNumber: '', name: '' });
    });
  });
});
