import { Alert, Button, Form, Input, Space } from "antd";
import { Link } from "react-router-dom";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { ROUTES } from "../../utils/constants";

export default function ForgotPassword() {
  return (
    <AuthLayout title="Password recovery" subtitle="Enter your email and the platform will prepare a reset request for admin follow-up.">
      <Space direction="vertical" size="middle" style={{ width: "100%" }}>
        <Alert type="info" message="For this self-hosted build, password resets are handled by the company admin until SMTP is configured." />
        <Form layout="vertical">
          <Form.Item label="Account email" name="email" rules={[{ type: "email", required: true }]}>
            <Input size="large" placeholder="Enter your email" />
          </Form.Item>
          <Button size="large" type="primary" block>
            Request reset
          </Button>
        </Form>
        <Link to={ROUTES.login}>Back to login</Link>
      </Space>
    </AuthLayout>
  );
}
