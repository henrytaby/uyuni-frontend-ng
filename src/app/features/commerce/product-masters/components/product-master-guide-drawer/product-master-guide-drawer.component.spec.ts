import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductMasterGuideDrawerComponent } from './product-master-guide-drawer.component';

describe('ProductMasterGuideDrawerComponent', () => {
  let component: ProductMasterGuideDrawerComponent;
  let fixture: ComponentFixture<ProductMasterGuideDrawerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductMasterGuideDrawerComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductMasterGuideDrawerComponent);
    component = fixture.componentInstance;
    component.visible.set(true);
    fixture.detectChanges();
  });

  it('should render pricing, stock, marketing checklist, and workflow sections', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent || '';

    expect(text).toContain('Guía del Catálogo Maestro de Productos');
    expect(text).toContain('Precio Oficial (Lista)');
    expect(text).toContain('Precio Mínimo Protegido (Piso)');
    expect(text).toContain('Stock Físico Consolidado (Automático)');
    expect(text).toContain('Checklist de Marketing y Redes');
    expect(text).toContain('Flujo Recomendado de Operación y Ventas');
  });

  it('should filter sections via search and quick terms', () => {
    component.applyQuickTerm('WhatsApp');
    fixture.detectChanges();

    expect(component.filteredMarketing().some(m => m.key === 'is_whatsapp_published')).toBe(true);

    component.clearSearch();
    component.selectSection('pricing');
    fixture.detectChanges();

    expect(component.showPricing()).toBe(true);
    expect(component.showStock()).toBe(false);
  });

  it('should reset maximize and search on close', () => {
    component.toggleMaximize();
    component.searchQuery.set('Piso');

    component.onVisibleChange(false);

    expect(component.visible()).toBe(false);
    expect(component.isMaximized()).toBe(false);
    expect(component.searchQuery()).toBe('');
  });
});
