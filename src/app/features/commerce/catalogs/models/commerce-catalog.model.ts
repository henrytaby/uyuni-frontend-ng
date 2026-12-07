export interface CatalogQueryParams {
  offset?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  is_active?: boolean;
}

// 1. Categorías de Producto
export interface CommerceCategory {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  typical_products?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CategoryCreatePayload {
  code: string;
  name: string;
  description?: string | null;
  typical_products?: string | null;
}

export interface CategoryUpdatePayload {
  code?: string;
  name?: string;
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
  description?: string | null;
  is_active: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface StorageLocationCreatePayload {
  code: string;
  name: string;
  description?: string | null;
  is_active?: boolean;
}

export interface StorageLocationUpdatePayload {
  code?: string;
  name?: string;
  description?: string | null;
  is_active?: boolean;
}

