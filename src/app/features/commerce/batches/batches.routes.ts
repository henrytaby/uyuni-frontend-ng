import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/batch-list/batch-list.component').then(
        m => m.BatchListComponent
      ),
    title: 'Lotes y Cajas | UyuniAdmin'
  },
  {
    path: 'portfolio-report',
    loadComponent: () =>
      import('./pages/batch-portfolio-report/batch-portfolio-report.component').then(
        m => m.BatchPortfolioReportComponent
      ),
    title: 'Reporte Financiero de Portafolio | UyuniAdmin'
  }
];

