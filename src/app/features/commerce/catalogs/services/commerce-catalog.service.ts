import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { forkJoin, map, Observable } from 'rxjs';

import { ConfigService } from '@core/config/config.service';
import { CatalogItem } from '@core/models/catalog.model';
import { CatalogService } from '@core/services/catalog.service';
import { LoggerService } from '@core/services/logger.service';

import {
  CatalogQueryParams,
  CategoryCreatePayload,
  CategoryUpdatePayload,
  ChannelCreatePayload,
  ChannelUpdatePayload,
  CommerceCategory,
  CommerceChannel,
  DEFAULT_STORAGE_LOCATION_TYPE_OPTIONS,
  StorageLocation,
  StorageLocationCreatePayload,
  StorageLocationUpdatePayload
} from '../models/commerce-catalog.model';

@Injectable({
  providedIn: 'root'
})
export class CommerceCatalogService {
  private readonly http = inject(HttpClient);
  private readonly configService = inject(ConfigService);
  private readonly catalogService = inject(CatalogService);
  private readonly logger = inject(LoggerService);

  private get baseCommerceUrl(): string {
    return `${this.configService.apiUrl}/commerce`;
  }

  private appendLocationFilters(httpParams: HttpParams, params?: Partial<CatalogQueryParams>): HttpParams {
    if (!params) return httpParams;
    if (params.search) httpParams = httpParams.set('search', params.search);
    if (params.location_type) httpParams = httpParams.set('location_type', params.location_type);
    if (params.location_types?.length) {
      params.location_types.forEach(type => {
        httpParams = httpParams.append('location_types', type);
      });
    }
    if (params.is_active !== undefined) httpParams = httpParams.set('is_active', params.is_active.toString());
    return httpParams;
  }

  private buildHttpParams(params: CatalogQueryParams): HttpParams {
    let httpParams = new HttpParams();
    if (params.offset !== undefined) httpParams = httpParams.set('offset', params.offset.toString());
    if (params.limit !== undefined) httpParams = httpParams.set('limit', params.limit.toString());
    if (params.sort_by) httpParams = httpParams.set('sort_by', params.sort_by);
    if (params.sort_order) httpParams = httpParams.set('sort_order', params.sort_order);
    return this.appendLocationFilters(httpParams, params);
  }

  // =========================================================================
  // 1. CATEGORÍAS DE PRODUCTO
  // =========================================================================

  getCategories(params: CatalogQueryParams): Observable<CommerceCategory[]> {
    const httpParams = this.buildHttpParams(params);
    this.logger.debug('Fetching categories', { params }, 'CommerceCatalogService');
    return this.http.get<CommerceCategory[]>(`${this.baseCommerceUrl}/categories/`, { params: httpParams });
  }

  getCategoriesCount(search?: string): Observable<number> {
    let httpParams = new HttpParams();
    if (search) httpParams = httpParams.set('search', search);
    return this.http.get<{ total: number }>(`${this.baseCommerceUrl}/categories/count`, { params: httpParams }).pipe(
      map(res => res.total)
    );
  }

  loadCategoriesPage(params: CatalogQueryParams): Observable<{ data: CommerceCategory[]; total: number }> {
    return forkJoin({
      data: this.getCategories(params),
      total: this.getCategoriesCount(params.search)
    });
  }

  createCategory(payload: CategoryCreatePayload): Observable<CommerceCategory> {
    this.logger.info('Creating category', { code: payload.code, name: payload.name }, 'CommerceCatalogService');
    return this.http.post<CommerceCategory>(`${this.baseCommerceUrl}/categories/`, payload);
  }

  updateCategory(id: string, payload: CategoryUpdatePayload): Observable<CommerceCategory> {
    this.logger.info('Updating category', { id, payload }, 'CommerceCatalogService');
    return this.http.put<CommerceCategory>(`${this.baseCommerceUrl}/categories/${id}`, payload);
  }

  deleteCategory(id: string): Observable<{ message: string }> {
    this.logger.info('Deleting category', { id }, 'CommerceCatalogService');
    return this.http.delete<{ message: string }>(`${this.baseCommerceUrl}/categories/${id}`);
  }

  // =========================================================================
  // 2. CANALES DE VENTA
  // =========================================================================

  getChannels(params: CatalogQueryParams): Observable<CommerceChannel[]> {
    const httpParams = this.buildHttpParams(params);
    this.logger.debug('Fetching sales channels', { params }, 'CommerceCatalogService');
    return this.http.get<CommerceChannel[]>(`${this.baseCommerceUrl}/channels/`, { params: httpParams });
  }

  getChannelsCount(search?: string): Observable<number> {
    let httpParams = new HttpParams();
    if (search) httpParams = httpParams.set('search', search);
    return this.http.get<{ total: number }>(`${this.baseCommerceUrl}/channels/count`, { params: httpParams }).pipe(
      map(res => res.total)
    );
  }

  loadChannelsPage(params: CatalogQueryParams): Observable<{ data: CommerceChannel[]; total: number }> {
    return forkJoin({
      data: this.getChannels(params),
      total: this.getChannelsCount(params.search)
    });
  }

  createChannel(payload: ChannelCreatePayload): Observable<CommerceChannel> {
    this.logger.info('Creating sales channel', { code: payload.code, name: payload.name }, 'CommerceCatalogService');
    return this.http.post<CommerceChannel>(`${this.baseCommerceUrl}/channels/`, payload);
  }

  updateChannel(id: string, payload: ChannelUpdatePayload): Observable<CommerceChannel> {
    this.logger.info('Updating sales channel', { id, payload }, 'CommerceCatalogService');
    return this.http.put<CommerceChannel>(`${this.baseCommerceUrl}/channels/${id}`, payload);
  }

  deleteChannel(id: string): Observable<{ message: string }> {
    this.logger.info('Deleting sales channel', { id }, 'CommerceCatalogService');
    return this.http.delete<{ message: string }>(`${this.baseCommerceUrl}/channels/${id}`);
  }

  // =========================================================================
  // 3. UBICACIONES FÍSICAS (STORAGE LOCATIONS)
  // =========================================================================

  getStorageLocationTypes(): Observable<CatalogItem[]> {
    this.logger.debug('Fetching storage location types catalog', null, 'CommerceCatalogService');
    return this.catalogService
      .getBulkCatalogs({ commerce_storage_location_types: {} })
      .pipe(
        map(res => {
          const items = res['commerce_storage_location_types'];
          return items && items.length > 0 ? items : DEFAULT_STORAGE_LOCATION_TYPE_OPTIONS;
        })
      );
  }

  getStorageLocations(params: CatalogQueryParams): Observable<StorageLocation[]> {
    const httpParams = this.buildHttpParams(params);
    this.logger.debug('Fetching storage locations', { params }, 'CommerceCatalogService');
    return this.http.get<StorageLocation[]>(`${this.baseCommerceUrl}/storage-locations/`, { params: httpParams });
  }

  getStorageLocationsCount(params?: Partial<CatalogQueryParams>): Observable<number> {
    const httpParams = this.appendLocationFilters(new HttpParams(), params);
    return this.http
      .get<{ total: number }>(`${this.baseCommerceUrl}/storage-locations/count`, { params: httpParams })
      .pipe(map(res => res.total));
  }

  loadStorageLocationsPage(params: CatalogQueryParams): Observable<{ data: StorageLocation[]; total: number }> {
    return forkJoin({
      data: this.getStorageLocations(params),
      total: this.getStorageLocationsCount(params)
    });
  }

  createStorageLocation(payload: StorageLocationCreatePayload): Observable<StorageLocation> {
    this.logger.info('Creating storage location', { code: payload.code, label: payload.label }, 'CommerceCatalogService');
    return this.http.post<StorageLocation>(`${this.baseCommerceUrl}/storage-locations/`, payload);
  }

  updateStorageLocation(id: string, payload: StorageLocationUpdatePayload): Observable<StorageLocation> {
    this.logger.info('Updating storage location', { id, payload }, 'CommerceCatalogService');
    return this.http.put<StorageLocation>(`${this.baseCommerceUrl}/storage-locations/${id}`, payload);
  }

  deleteStorageLocation(id: string): Observable<{ message: string }> {
    this.logger.info('Deleting storage location', { id }, 'CommerceCatalogService');
    return this.http.delete<{ message: string }>(`${this.baseCommerceUrl}/storage-locations/${id}`);
  }
}

