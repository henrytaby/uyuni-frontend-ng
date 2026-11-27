import { inject, Injectable } from '@angular/core';

import { LoggerService } from '@core/services/logger.service';

import { BatchParams } from '../models/batch.model';

export interface BatchFilterState {
  selectedStatus: string | null;
  selectedFinancialStatus: string | null;
  selectedRound: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class BatchFilterService {
  private readonly logger = inject(LoggerService);

  /**
   * Construye el payload BatchParams para BatchService basado en el estado de filtros y búsqueda
   */
  buildParams(
    filterState: BatchFilterState,
    search: string,
    offset: number,
    limit: number,
    sortField?: string,
    sortOrder?: number
  ): BatchParams {
    this.logger.debug(
      'Building batch params from filter state',
      { filterState, search },
      'BatchFilterService'
    );

    return {
      offset,
      limit,
      search: search ? search.trim() : undefined,
      sort_by: sortField ? sortField.toString() : undefined,
      sort_order: sortField ? (sortOrder === 1 ? 'asc' : 'desc') : undefined,
      investment_round_id: filterState.selectedRound || undefined,
      status: filterState.selectedStatus || undefined,
      financial_status: filterState.selectedFinancialStatus || undefined
    };
  }
}

