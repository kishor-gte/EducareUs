import { apiData, apiPaginated } from '@/lib/api-client';

export type ShortlistEntityType =
  | 'INSTITUTION'
  | 'UNIVERSITY'
  | 'PROGRAMME'
  | 'PROGRAMME_OFFERING'
  | 'EXAMINATION'
  | 'ADMISSION_CYCLE'
  | 'HISTORICAL_CUTOFF';

export type ShortlistPriority = 'HIGH' | 'INTERESTED' | 'EXPLORING';

export interface ShortlistCollection {
  id: string;
  name: string;
  description?: string | null;
  itemCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ShortlistSummary {
  total: number;
  byType: Record<ShortlistEntityType, number>;
  savedKeys: string[];
  savedExamIds: string[];
  collections: ShortlistCollection[];
}

export interface ShortlistItem {
  id: string;
  entityType: ShortlistEntityType;
  entityId: string;
  priority: ShortlistPriority | null;
  notes: string | null;
  collectionId: string | null;
  collectionName: string | null;
  savedAt: string;
  updatedAt: string;
  availability: 'AVAILABLE' | 'UNAVAILABLE';
  title: string;
  subtitle: string | null;
  badges: string[];
  meta: Record<string, string | number | null>;
  detailUrl: string | null;
}

export const shortlistService = {
  getSummary() {
    return apiData<ShortlistSummary>('/students/me/shortlist/summary');
  },

  listItems(params: {
    search?: string;
    entityType?: ShortlistEntityType;
    priority?: ShortlistPriority | 'UNSET';
    collectionId?: string;
    availability?: 'AVAILABLE' | 'UNAVAILABLE';
    sort?: 'recent' | 'oldest' | 'name_asc' | 'name_desc' | 'priority';
    page?: number;
    limit?: number;
  }) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return apiPaginated<ShortlistItem>(
      `/students/me/shortlist${qs ? `?${qs}` : ''}`,
    );
  },

  saveItem(payload: {
    entityType: ShortlistEntityType;
    entityId: string;
    priority?: ShortlistPriority;
    notes?: string;
    collectionId?: string;
  }) {
    return apiData<{ item: ShortlistItem; created: boolean }>(
      '/students/me/shortlist',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  updateItem(
    id: string,
    payload: {
      priority?: ShortlistPriority | null;
      notes?: string | null;
      collectionId?: string | null;
    },
  ) {
    return apiData<ShortlistItem>(`/students/me/shortlist/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  removeItem(id: string) {
    return apiData<{ removed: boolean; id: string }>(
      `/students/me/shortlist/${id}`,
      { method: 'DELETE' },
    );
  },

  removeByEntity(entityType: ShortlistEntityType, entityId: string) {
    return apiData<{
      removed: boolean;
      entityType: ShortlistEntityType;
      entityId: string;
    }>(`/students/me/shortlist/by-entity/${entityType}/${entityId}`, {
      method: 'DELETE',
    });
  },

  listCollections() {
    return apiData<ShortlistCollection[]>('/students/me/shortlist/collections');
  },

  createCollection(payload: { name: string; description?: string }) {
    return apiData<ShortlistCollection>('/students/me/shortlist/collections', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateCollection(
    collectionId: string,
    payload: { name?: string; description?: string | null },
  ) {
    return apiData<ShortlistCollection>(
      `/students/me/shortlist/collections/${collectionId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  },

  deleteCollection(collectionId: string) {
    return apiData<{ removed: boolean; id: string }>(
      `/students/me/shortlist/collections/${collectionId}`,
      { method: 'DELETE' },
    );
  },
};
