import { create } from 'zustand';

interface GlobalSearchState {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  clearSearch: () => void;
}

export const useGlobalSearch = create<GlobalSearchState>((set) => ({
  searchTerm: '',
  setSearchTerm: (term: string) => set({ searchTerm: term }),
  clearSearch: () => set({ searchTerm: '' }),
}));