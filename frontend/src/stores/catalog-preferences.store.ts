import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type PageSizeOption = 10 | 20 | 50;

interface CatalogPreferencesState {
  pageSize: PageSizeOption;
  setPageSize: (pageSize: PageSizeOption) => void;
}

// Persiste únicamente preferencias no sensibles de UI (tamaño de página).
// Ningún dato sensible ni JWT se almacena en localStorage.
export const useCatalogPreferencesStore = create<CatalogPreferencesState>()(
  persist(
    (set) => ({
      pageSize: 20,
      setPageSize: (pageSize) => set({ pageSize }),
    }),
    {
      name: 'upc_catalog_preferences',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
