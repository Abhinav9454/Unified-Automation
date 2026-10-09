import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Button, Form, Input, Result, Space } from "antd";
import { LockOutlined, KeyOutlined } from "@ant-design/icons";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { useResetPasswordMutation } from "../../services/authService";
import { ROUTES } from "../../utils/constants";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tokenFromUrl = searchParams.get("token") || "";

  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const onFinish = async (values: { token: string; newPassword: string }) => {
    setErrorMessage(null);
    try {
      await resetPassword({
        token: values.token.trim(),
        newPassword: values.newPassword,
      }).unwrap();
      setSuccess(true);
    } catch (err: any) {
      setErrorMessage(
        err?.data?.message || err?.message || "Failed to reset password. The link may have expired or is invalid."
      );
    }
  };

  if (success) {
    return (
      <AuthLayout title="Password updated" subtitle="Your security credentials have been changed successfully.">
        <Result
          status="success"
          title="Password Reset Complete"
          subTitle="Your password has been changed. You can now use your new password to access your account."
          extra={[
            <Button type="primary" size="large" key="login" onClick={() => navigate(ROUTES.login)} block>
              Log in to your account
            </Button>,
          ]}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create new password"
      subtitle="Ensure your new password is at least 6 characters long and secure."
    >
      <Space direction="vertical" size="middle" style={{ width: "100%" }}>
        {errorMessage && (
          <Alert type="error" message={errorMessage} showIcon closable onClose={() => setErrorMessage(null)} />
        )}

        <Form layout="vertical" onFinish={onFinish} initialValues={{ token: tokenFromUrl }}>
          <Form.Item
            label="Reset Token"
            name="token"
            rules={[{ required: true, message: "Please provide the recovery token" }]}
            tooltip="This is usually populated automatically from the link in your email"
          >
            <Input prefix={<KeyOutlined />} size="large" placeholder="Enter recovery token" />
          </Form.Item>

          <Form.Item
            label="New Password"
            name="newPassword"
            rules={[
              { required: true, message: "Please enter a new password" },
              { min: 6, message: "Password must be at least 6 characters" },
            ]}
          >
            <Input.Password prefix={<LockOutlined />} size="large" placeholder="New secure password" />
          </Form.Item>

          <Form.Item
            label="Confirm New Password"
            name="confirmPassword"
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: "Please confirm your new password" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("newPassword") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error("The two passwords do not match!"));
                },
              }),
            ]}
          >
            <Input.Password prefix={<LockOutlined />} size="large" placeholder="Re-enter new password" />
          </Form.Item>

          <Button type="primary" htmlType="submit" size="large" loading={isLoading} block style={{ marginTop: 8 }}>
            Reset Password
          </Button>
        </Form>

        <div style={{ textAlign: "center", marginTop: 12 }}>
          <Link to={ROUTES.login}>Back to login</Link>
        </div>
      </Space>
    </AuthLayout>
  );
}
