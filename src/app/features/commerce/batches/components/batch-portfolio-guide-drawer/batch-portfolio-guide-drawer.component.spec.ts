import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BatchPortfolioSummary } from '../../models/batch.model';
import { BatchPortfolioGuideDrawerComponent } from './batch-portfolio-guide-drawer.component';

describe('BatchPortfolioGuideDrawerComponent', () => {
  let component: BatchPortfolioGuideDrawerComponent;
  let fixture: ComponentFixture<BatchPortfolioGuideDrawerComponent>;

  const sampleSummary: BatchPortfolioSummary = {
    total_batches: 4,
    recovered_batches: 2,
    near_breakeven_batches: 0,
    in_recovery_batches: 2,
    currency: 'BOB',
    total_cost: 17840,
    collected_amount: 16830,
    pending_amount: 1110,
    cash_balance: -1010,
    recovery_progress_percent: 94.3,
    available_items: 147,
    remaining_stock_min_value: 13973,
    projected_min_net_profit: 14073,
    projected_min_roi_percent: 78.9,
    remaining_stock_published_value: 16155,
    projected_published_net_profit: 16255,
    projected_published_roi_percent: 91.1
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BatchPortfolioGuideDrawerComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(BatchPortfolioGuideDrawerComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('summary', sampleSummary);
    component.visible.set(true);
    fixture.detectChanges();
  });

  it('should render KPIs, all 31 column fields, ROI concepts, and live Bs. summary when open', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent || '';

    expect(text).toContain('Guía Ejecutiva del Reporte Financiero');
    expect(text).toContain('17,840.00 Bs.');
    expect(text).toContain('16,830.00 Bs.');
    expect(text).toContain('6 bloques · 31 columnas');
    expect(text).toContain('COGS');
    expect(text).toContain('Bal. Real');
    expect(text).toContain('ROI Pub.');
    expect(text).toContain('¿Qué es el ROI (Retorno sobre la Inversión)?');
    expect(text).toContain('Playbook de Decisiones');
  });

  it('should filter definitions by search, quick search chips, and column block selector', () => {
    component.applyQuickSearch('COGS');
    fixture.detectChanges();

    expect(component.filteredKpis().length).toBe(0);
    expect(component.filteredColumnGroups().length).toBe(1);
    expect(component.filteredColumnGroups()[0].fields.some(f => f.name === 'COGS')).toBe(true);
    expect(component.filteredConcepts().some(c => c.id === 'payback-vs-realized')).toBe(true);

    component.clearSearch();
    component.selectSection('columns');
    component.selectBlock('realizado');
    fixture.detectChanges();

    expect(component.showKpisSection()).toBe(false);
    expect(component.showColumnsSection()).toBe(true);
    expect(component.filteredColumnGroups().length).toBe(1);
    expect(component.filteredColumnGroups()[0].id).toBe('realizado');
  });

  it('should reset maximize state when drawer closes', () => {
    component.toggleMaximize();
    expect(component.isMaximized()).toBe(true);

    component.onVisibleChange(false);
    expect(component.visible()).toBe(false);
    expect(component.isMaximized()).toBe(false);
  });
});
