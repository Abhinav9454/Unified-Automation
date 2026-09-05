import type { ThemeConfig } from "antd";

export const theme: ThemeConfig = {
  token: {
    colorPrimary: "var(--color-primary)",
    colorSuccess: "var(--color-success)",
    colorWarning: "var(--color-warning)",
    colorError: "var(--color-error)",
    colorText: "var(--color-text)",
    colorBgLayout: "var(--color-bg-layout)",
    borderRadius: 14,
    fontFamily: "Manrope, Avenir Next, Segoe UI, sans-serif",
  },
  components: {
    Layout: {
      headerBg: "transparent",
      siderBg: "var(--color-sider-bg)",
      bodyBg: "transparent",
    },
    Card: {
      borderRadiusLG: 22,
      boxShadowTertiary: "0 18px 60px rgba(15, 42, 34, 0.08)",
    },
    Button: {
      borderRadius: 12,
      controlHeight: 38,
    },
  },
};
