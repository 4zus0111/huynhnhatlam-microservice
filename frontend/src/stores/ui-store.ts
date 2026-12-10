import { create } from "zustand";
import type { Section } from "@/lib/types";

type UiState = {
  section: Section;
  setSection: (section: Section) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
};

export const useUiStore = create<UiState>((set) => ({
  section: "overview",
  setSection: (section) => set({ section, sidebarOpen: false }),
  sidebarOpen: false,
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
}));
