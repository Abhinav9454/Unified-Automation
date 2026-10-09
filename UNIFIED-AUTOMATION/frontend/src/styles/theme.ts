import { theme as antdTheme, type ThemeConfig } from "antd";

export const getThemeConfig = (isDark: boolean): ThemeConfig => ({
  algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  token: {
    colorPrimary: isDark ? "#818cf8" : "#4f46e5",
    colorSuccess: isDark ? "#34d399" : "#10b981",
    colorWarning: isDark ? "#fbbf24" : "#f59e0b",
    colorError: isDark ? "#fb7185" : "#f43f5e",
    colorInfo: isDark ? "#38bdf8" : "#0284c7",
    colorText: isDark ? "#ffffff" : "#000000",
    colorTextSecondary: isDark ? "#e2e8f0" : "#1e293b",
    colorTextHeading: isDark ? "#ffffff" : "#000000",
    colorTextDescription: isDark ? "#cbd5e1" : "#334155",
    colorTextPlaceholder: isDark ? "#94a3b8" : "#64748b",
    colorBgLayout: isDark ? "#000000" : "#f8fafc",
    colorBgContainer: isDark ? "#050811" : "#ffffff",
    colorBgElevated: isDark ? "#090d18" : "#ffffff",
    colorBorder: isDark ? "rgba(255, 255, 255, 0.12)" : "#cbd5e1",
    colorBorderSecondary: isDark ? "rgba(255, 255, 255, 0.08)" : "#e2e8f0",
    borderRadius: 12,
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  components: {
    Layout: {
      headerBg: "transparent",
      siderBg: isDark ? "#000000" : "#ffffff",
      bodyBg: "transparent",
    },
    Card: {
      borderRadiusLG: 16,
      colorBgContainer: isDark ? "#050811" : "#ffffff",
      colorText: isDark ? "#ffffff" : "#000000",
      colorTextHeading: isDark ? "#ffffff" : "#000000",
      boxShadowTertiary: isDark
        ? "0 10px 30px -5px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.1)"
        : "0 10px 30px -5px rgba(15, 23, 42, 0.04), 0 0 0 1px rgba(226, 232, 240, 0.8)",
    },
    Button: {
      borderRadius: 10,
      controlHeight: 38,
      fontWeight: 600,
    },
    Table: {
      borderRadius: 12,
      colorText: isDark ? "#ffffff" : "#000000",
      headerBg: isDark ? "#000000" : "#f1f5f9",
      headerColor: isDark ? "#ffffff" : "#000000",
      borderColor: isDark ? "rgba(255, 255, 255, 0.1)" : "#e2e8f0",
      rowHoverBg: isDark ? "rgba(99, 102, 241, 0.12)" : "rgba(99, 102, 241, 0.04)",
    },
    Input: {
      borderRadius: 10,
      controlHeight: 38,
      colorBgContainer: isDark ? "#000000" : "#ffffff",
      colorText: isDark ? "#ffffff" : "#000000",
      colorBorder: isDark ? "rgba(255, 255, 255, 0.18)" : "#cbd5e1",
    },
    Select: {
      borderRadius: 10,
      controlHeight: 38,
      colorBgContainer: isDark ? "#000000" : "#ffffff",
      colorText: isDark ? "#ffffff" : "#000000",
      colorBorder: isDark ? "rgba(255, 255, 255, 0.18)" : "#cbd5e1",
    },
    Tag: {
      borderRadiusSM: 8,
    },
    Menu: {
      itemBg: "transparent",
      itemColor: isDark ? "#ffffff" : "#000000",
      itemSelectedColor: isDark ? "#ffffff" : "#4f46e5",
      itemSelectedBg: isDark ? "rgba(99, 102, 241, 0.25)" : "rgba(79, 70, 229, 0.12)",
      itemHoverColor: isDark ? "#ffffff" : "#000000",
      itemHoverBg: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
      fontSize: 14,
    },
  },
});

export const theme: ThemeConfig = getThemeConfig(false);
