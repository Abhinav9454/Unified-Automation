import { theme as antdTheme, type ThemeConfig } from "antd";

export const getThemeConfig = (isDark: boolean): ThemeConfig => ({
  algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  token: {
    colorPrimary: isDark ? "#818cf8" : "#4f46e5",
    colorSuccess: isDark ? "#34d399" : "#10b981",
    colorWarning: isDark ? "#fbbf24" : "#f59e0b",
    colorError: isDark ? "#fb7185" : "#f43f5e",
    colorInfo: isDark ? "#38bdf8" : "#0284c7",
    colorText: isDark ? "#f8fafc" : "#0f172a",
    colorTextSecondary: isDark ? "#94a3b8" : "#64748b",
    colorBgLayout: isDark ? "#090d16" : "#f8fafc",
    colorBgContainer: isDark ? "#111827" : "#ffffff",
    colorBgElevated: isDark ? "#1e293b" : "#ffffff",
    colorBorder: isDark ? "rgba(255, 255, 255, 0.08)" : "#e2e8f0",
    colorBorderSecondary: isDark ? "rgba(255, 255, 255, 0.04)" : "#f1f5f9",
    borderRadius: 12,
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  components: {
    Layout: {
      headerBg: "transparent",
      siderBg: isDark ? "#0b0f19" : "#0f172a",
      bodyBg: "transparent",
    },
    Card: {
      borderRadiusLG: 16,
      boxShadowTertiary: isDark
        ? "0 10px 30px -5px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.08)"
        : "0 10px 30px -5px rgba(15, 23, 42, 0.04), 0 0 0 1px rgba(226, 232, 240, 0.8)",
    },
    Button: {
      borderRadius: 10,
      controlHeight: 38,
      fontWeight: 600,
    },
    Table: {
      borderRadius: 12,
      headerBg: isDark ? "#131d2e" : "#f8fafc",
      headerColor: isDark ? "#94a3b8" : "#64748b",
      borderColor: isDark ? "rgba(255, 255, 255, 0.06)" : "#e2e8f0",
      rowHoverBg: isDark ? "rgba(99, 102, 241, 0.06)" : "rgba(99, 102, 241, 0.03)",
    },
    Input: {
      borderRadius: 10,
      controlHeight: 38,
      colorBgContainer: isDark ? "#0d1424" : "#ffffff",
    },
    Select: {
      borderRadius: 10,
      controlHeight: 38,
      colorBgContainer: isDark ? "#0d1424" : "#ffffff",
    },
    Tag: {
      borderRadiusSM: 8,
    },
    Menu: {
      itemBg: "transparent",
      itemColor: isDark ? "#94a3b8" : "#cbd5e1",
      itemSelectedColor: "#ffffff",
      itemSelectedBg: isDark ? "rgba(99, 102, 241, 0.16)" : "rgba(99, 102, 241, 0.22)",
      itemHoverColor: isDark ? "#f8fafc" : "#ffffff",
      itemHoverBg: isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(255, 255, 255, 0.08)",
      fontSize: 14,
    },
  },
});

export const theme: ThemeConfig = getThemeConfig(false);
