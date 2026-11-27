import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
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
  LucideCalculator,
  LucideChartBar,
  LucideCircleCheck,
  LucideCompass,
  LucideLayers,
  LucideLightbulb,
  LucideMaximize2,
  LucideMinimize2,
  LucideSearch,
  LucideSparkles,
  LucideTarget,
  LucideX
} from '@lucide/angular';

import { BatchPortfolioSummary, formatBatchCurrency } from '../../models/batch.model';
import {
  GUIDE_COLUMN_GROUPS,
  GUIDE_CONCEPTS,
  GUIDE_DECISIONS,
  GUIDE_KPIS,
  GUIDE_TABS,
  GuideColumnGroup,
  GuideConceptItem,
  GuideDecisionRule,
  GuideKpiItem,
  GuideSectionId
} from './batch-portfolio-guide-drawer.data';

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

@Component({
  selector: 'app-batch-portfolio-guide-drawer',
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
    LucideChartBar,
    LucideTarget,
    LucideLayers,
    LucideCalculator,
    LucideLightbulb,
    LucideCircleCheck,
    LucideSparkles,
    LucideArrowRight
  ],
  templateUrl: './batch-portfolio-guide-drawer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BatchPortfolioGuideDrawerComponent {
  readonly visible = model<boolean>(false);
  readonly activeSection = model<GuideSectionId>('all');
  readonly selectedBlockId = model<string>('all');
  readonly summary = input<BatchPortfolioSummary | null>(null);

  readonly searchQuery = signal<string>('');
  readonly isMaximized = signal<boolean>(false);

  readonly tabs = GUIDE_TABS;
  readonly allColumnGroups = GUIDE_COLUMN_GROUPS;
  readonly quickSearchTerms = ['ROI', 'COGS', 'Merma', 'Bal. Real', 'Piso'];

  private readonly normalizedQuery = computed(() => normalizeSearchText(this.searchQuery()));

  readonly filteredKpis = computed<GuideKpiItem[]>(() => {
    const q = this.normalizedQuery();
    if (!q) return GUIDE_KPIS;
    return GUIDE_KPIS.filter(kpi =>
      normalizeSearchText(`${kpi.title} ${kpi.badgeLabel} ${kpi.formula} ${kpi.explanation} ${kpi.howToRead}`).includes(q)
    );
  });

  readonly filteredColumnGroups = computed<GuideColumnGroup[]>(() => {
    const q = this.normalizedQuery();
    const blockFilter = this.selectedBlockId();

    return GUIDE_COLUMN_GROUPS.filter(group => q || blockFilter === 'all' || group.id === blockFilter)
      .map(group => {
        if (!q) return group;
        const groupMatches = normalizeSearchText(`${group.badge} ${group.title} ${group.purpose}`).includes(q);
        if (groupMatches) return group;
        const fields = group.fields.filter(f =>
          normalizeSearchText(`${f.name} ${f.label} ${f.formula ?? ''} ${f.meaning} ${f.tip}`).includes(q)
        );
        return { ...group, fields };
      })
      .filter(group => group.fields.length > 0);
  });

  readonly filteredConcepts = computed<GuideConceptItem[]>(() => {
    const q = this.normalizedQuery();
    if (!q) return GUIDE_CONCEPTS;
    return GUIDE_CONCEPTS.filter(c =>
      normalizeSearchText(`${c.tag} ${c.title} ${c.formula ?? ''} ${c.explanation} ${c.example} ${c.keyTakeaway}`).includes(q)
    );
  });

  readonly filteredDecisions = computed<GuideDecisionRule[]>(() => {
    const q = this.normalizedQuery();
    if (!q) return GUIDE_DECISIONS;
    return GUIDE_DECISIONS.filter(d =>
      normalizeSearchText(`${d.scenario} ${d.signal} ${d.action} ${d.badgeText}`).includes(q)
    );
  });

  readonly totalMatches = computed<number>(() => {
    const fieldCount = this.filteredColumnGroups().reduce((acc, g) => acc + g.fields.length, 0);
    return (
      this.filteredKpis().length +
      fieldCount +
      this.filteredConcepts().length +
      this.filteredDecisions().length
    );
  });

  readonly showKpisSection = computed(() => {
    const sec = this.activeSection();
    return (sec === 'all' || sec === 'kpis') && this.filteredKpis().length > 0;
  });

  readonly showColumnsSection = computed(() => {
    const sec = this.activeSection();
    return (sec === 'all' || sec === 'columns') && this.filteredColumnGroups().length > 0;
  });

  readonly showConceptsSection = computed(() => {
    const sec = this.activeSection();
    return (sec === 'all' || sec === 'concepts') && this.filteredConcepts().length > 0;
  });

  readonly showDecisionsSection = computed(() => {
    const sec = this.activeSection();
    return (sec === 'all' || sec === 'decisions') && this.filteredDecisions().length > 0;
  });

  readonly hasVisibleContent = computed(() => {
    return (
      this.showKpisSection() ||
      this.showColumnsSection() ||
      this.showConceptsSection() ||
      this.showDecisionsSection()
    );
  });

  formatCurrency(currency?: string | null): string {
    return formatBatchCurrency(currency);
  }

  getGroupShortLabel(group: GuideColumnGroup): string {
    const parts = group.badge.split('·');
    return (parts[1] ?? group.badge).trim();
  }

  selectSection(section: GuideSectionId): void {
    this.activeSection.set(section);
  }

  selectBlock(blockId: string): void {
    this.selectedBlockId.set(blockId);
  }

  applyQuickSearch(term: string): void {
    if (this.searchQuery().toLowerCase() === term.toLowerCase()) {
      this.searchQuery.set('');
      return;
    }
    this.activeSection.set('all');
    this.selectedBlockId.set('all');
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
