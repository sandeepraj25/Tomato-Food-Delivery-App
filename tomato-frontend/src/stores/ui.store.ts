import { create } from 'zustand';

interface UiState {
  isSupportWidgetOpen: boolean;
  isMobileSidebarOpen: boolean;
  setSupportWidgetOpen: (open: boolean) => void;
  toggleSupportWidget: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  toggleMobileSidebar: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  isSupportWidgetOpen: false,
  isMobileSidebarOpen: false,
  setSupportWidgetOpen: (open) => set({ isSupportWidgetOpen: open }),
  toggleSupportWidget: () =>
    set((state) => ({ isSupportWidgetOpen: !state.isSupportWidgetOpen })),
  setMobileSidebarOpen: (open) => set({ isMobileSidebarOpen: open }),
  toggleMobileSidebar: () =>
    set((state) => ({ isMobileSidebarOpen: !state.isMobileSidebarOpen })),
}));
