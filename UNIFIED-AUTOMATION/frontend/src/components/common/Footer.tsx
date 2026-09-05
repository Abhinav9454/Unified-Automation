import { Layout, Typography } from "antd";

export function Footer() {
  return (
    <Layout.Footer className="app-footer">
      <Typography.Text type="secondary">
        © {new Date().getFullYear()} Unified Automation. All rights reserved.
      </Typography.Text>
    </Layout.Footer>
  );
}
