import { theme as antdTheme, type ThemeConfig } from "antd";

export const getThemeConfig = (isDark: boolean): ThemeConfig => ({
  algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  token: {
    colorPrimary: isDark ? "#2dd4bf" : "#0f766e",
    colorSuccess: isDark ? "#34d399" : "#059669",
    colorWarning: isDark ? "#fbbf24" : "#d97706",
    colorError: isDark ? "#f87171" : "#dc2626",
    colorText: isDark ? "#f8fafc" : "#0f172a",
    colorTextSecondary: isDark ? "#94a3b8" : "#475569",
    colorBgLayout: isDark ? "#091412" : "#f1f5f4",
    colorBgContainer: isDark ? "#0e1e1b" : "#ffffff",
    colorBgElevated: isDark ? "#142925" : "#ffffff",
    colorBorder: isDark ? "rgba(45, 212, 191, 0.16)" : "#e2e8f0",
    colorBorderSecondary: isDark ? "rgba(255, 255, 255, 0.08)" : "#f1f5f9",
    borderRadius: 12,
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  components: {
    Layout: {
      headerBg: "transparent",
      siderBg: isDark ? "#061311" : "#071f1b",
      bodyBg: "transparent",
    },
    Card: {
      borderRadiusLG: 16,
      boxShadowTertiary: isDark
        ? "0 10px 30px -5px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.06)"
        : "0 10px 30px -5px rgba(15, 42, 34, 0.06), 0 0 0 1px rgba(15, 118, 110, 0.06)",
    },
    Button: {
      borderRadius: 10,
      controlHeight: 38,
      fontWeight: 600,
    },
    Table: {
      borderRadius: 12,
    },
    Input: {
      borderRadius: 10,
      controlHeight: 38,
    },
    Select: {
      borderRadius: 10,
      controlHeight: 38,
    },
    Tag: {
      borderRadiusSM: 8,
    },
  },
});

export const theme: ThemeConfig = getThemeConfig(false);
