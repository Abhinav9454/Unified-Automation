import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

type UiState = {
  sidebarCollapsed: boolean;
  theme: "light" | "dark";
};

const initialState: UiState = {
  sidebarCollapsed: true,
  theme: typeof window !== "undefined" && window.localStorage.getItem("ua_theme") === "dark" ? "dark" : "light",
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.sidebarCollapsed = action.payload;
    },
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setTheme: (state, action: PayloadAction<"light" | "dark">) => {
      state.theme = action.payload;
    },
  },
});

export const { setSidebarCollapsed, setTheme, toggleSidebar } = uiSlice.actions;
export default uiSlice.reducer;
