import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  model,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Button } from 'primeng/button';
import { Drawer } from 'primeng/drawer';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Tooltip } from 'primeng/tooltip';
import {
  LucideArrowRight,
  LucideBookOpen,
  LucideCircleCheck,
  LucideCompass,
  LucideDollarSign,
  LucideLightbulb,
  LucideMaximize2,
  LucideMinimize2,
  LucidePackage,
  LucideSearch,
  LucideShare2,
  LucideSparkles,
  LucideVideo,
  LucideX
} from '@lucide/angular';

import {
  PRODUCT_GUIDE_MARKETING_ITEMS,
  PRODUCT_GUIDE_PRICING_CARDS,
  PRODUCT_GUIDE_STOCK_CARDS,
  PRODUCT_GUIDE_TABS,
  PRODUCT_GUIDE_WORKFLOW,
  ProductGuideSectionId
} from './product-master-guide-drawer.data';

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

@Component({
  selector: 'app-product-master-guide-drawer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Drawer,
    Button,
    InputText,
    IconField,
    InputIcon,
    Tooltip,
    LucideBookOpen,
    LucideMaximize2,
    LucideMinimize2,
    LucideX,
    LucideSearch,
    LucideCompass,
    LucideDollarSign,
    LucidePackage,
    LucideShare2,
    LucideSparkles,
    LucideCircleCheck,
    LucideVideo,
    LucideLightbulb,
    LucideArrowRight
  ],
  templateUrl: './product-master-guide-drawer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductMasterGuideDrawerComponent {
  readonly visible = model<boolean>(false);
  readonly activeSection = model<ProductGuideSectionId>('all');

  readonly searchQuery = signal<string>('');
  readonly isMaximized = signal<boolean>(false);

  readonly tabs = PRODUCT_GUIDE_TABS;
  readonly quickTerms = ['Piso', 'Publicado', 'Stock', 'Marketing', 'WhatsApp', 'Ubicación'];

  private readonly normalizedQuery = computed(() => normalizeSearch(this.searchQuery()));

  readonly filteredPricing = computed(() => {
    const q = this.normalizedQuery();
    if (!q) return PRODUCT_GUIDE_PRICING_CARDS;
    return PRODUCT_GUIDE_PRICING_CARDS.filter(c =>
      normalizeSearch(`${c.title} ${c.badgeLabel} ${c.formula ?? ''} ${c.explanation} ${c.tip}`).includes(q)
    );
  });

  readonly filteredStock = computed(() => {
    const q = this.normalizedQuery();
    if (!q) return PRODUCT_GUIDE_STOCK_CARDS;
    return PRODUCT_GUIDE_STOCK_CARDS.filter(c =>
      normalizeSearch(`${c.title} ${c.badgeLabel} ${c.formula ?? ''} ${c.explanation} ${c.tip}`).includes(q)
    );
  });

  readonly filteredMarketing = computed(() => {
    const q = this.normalizedQuery();
    if (!q) return PRODUCT_GUIDE_MARKETING_ITEMS;
    return PRODUCT_GUIDE_MARKETING_ITEMS.filter(m =>
      normalizeSearch(`${m.name} ${m.whereConfigured} ${m.whyItMatters}`).includes(q)
    );
  });

  readonly filteredWorkflow = computed(() => {
    const q = this.normalizedQuery();
    if (!q) return PRODUCT_GUIDE_WORKFLOW;
    return PRODUCT_GUIDE_WORKFLOW.filter(w =>
      normalizeSearch(`${w.step} ${w.title} ${w.detail}`).includes(q)
    );
  });

  readonly showPricing = computed(() => {
    const sec = this.activeSection();
    return (sec === 'all' || sec === 'pricing') && this.filteredPricing().length > 0;
  });

  readonly showStock = computed(() => {
    const sec = this.activeSection();
    return (sec === 'all' || sec === 'stock') && this.filteredStock().length > 0;
  });

  readonly showMarketing = computed(() => {
    const sec = this.activeSection();
    return (sec === 'all' || sec === 'marketing') && this.filteredMarketing().length > 0;
  });

  readonly showWorkflow = computed(() => {
    const sec = this.activeSection();
    return (sec === 'all' || sec === 'workflow') && this.filteredWorkflow().length > 0;
  });

  readonly totalMatches = computed(
    () =>
      this.filteredPricing().length +
      this.filteredStock().length +
      this.filteredMarketing().length +
      this.filteredWorkflow().length
  );

  readonly hasContent = computed(
    () => this.showPricing() || this.showStock() || this.showMarketing() || this.showWorkflow()
  );

  selectSection(section: ProductGuideSectionId): void {
    this.activeSection.set(section);
  }

  applyQuickTerm(term: string): void {
    if (this.searchQuery().toLowerCase() === term.toLowerCase()) {
      this.searchQuery.set('');
      return;
    }
    this.activeSection.set('all');
    this.searchQuery.set(term);
  }

  clearSearch(): void {
    this.searchQuery.set('');
  }

  toggleMaximize(): void {
    this.isMaximized.update(v => !v);
  }

  onVisibleChange(val: boolean): void {
    this.visible.set(val);
    if (!val) {
      this.isMaximized.set(false);
      this.searchQuery.set('');
    }
  }
}
