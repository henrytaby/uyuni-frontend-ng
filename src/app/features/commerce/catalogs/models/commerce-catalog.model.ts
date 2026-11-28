export type StorageLocationType =
  | 'BASKET'
  | 'SHELF'
  | 'SHOWCASE'
  | 'RACK'
  | 'WAREHOUSE'
  | 'OTHER';

export const DEFAULT_STORAGE_LOCATION_TYPE_OPTIONS: { value: StorageLocationType; label: string }[] = [
  { value: 'BASKET', label: 'Canasta' },
  { value: 'SHELF', label: 'Estante' },
  { value: 'SHOWCASE', label: 'Vitrina' },
  { value: 'RACK', label: 'Rack' },
  { value: 'WAREHOUSE', label: 'Depósito' },
  { value: 'OTHER', label: 'Otro' }
];

export interface CatalogQueryParams {
  offset?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  location_type?: StorageLocationType;
  location_types?: StorageLocationType[];
  is_active?: boolean;
}

// 1. Categorías de Producto
export interface CommerceCategory {
  id: string;
  code: string;
  name: string;
  icon?: string | null;
  description?: string | null;
  typical_products?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CategoryCreatePayload {
  code: string;
  name: string;
  icon?: string | null;
  description?: string | null;
  typical_products?: string | null;
}

export interface CategoryUpdatePayload {
  code?: string;
  name?: string;
  icon?: string | null;
  description?: string | null;
  typical_products?: string | null;
}

// 2. Canales de Venta
export interface CommerceChannel {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  is_active: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface ChannelCreatePayload {
  code: string;
  name: string;
  description?: string | null;
  is_active?: boolean;
}

export interface ChannelUpdatePayload {
  code?: string;
  name?: string;
  description?: string | null;
  is_active?: boolean;
}

// 3. Ubicaciones Físicas (Storage Locations)
export interface StorageLocation {
  id: string;
  code: string;
  name: string;
  label: string;
  location_type: StorageLocationType;
  description?: string | null;
  is_active: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface StorageLocationCreatePayload {
  code: string;
  name: string;
  label: string;
  location_type?: StorageLocationType;
  description?: string | null;
  is_active?: boolean;
}

export interface StorageLocationUpdatePayload {
  code?: string;
  name?: string;
  label?: string;
  location_type?: StorageLocationType;
  description?: string | null;
  is_active?: boolean;
}

