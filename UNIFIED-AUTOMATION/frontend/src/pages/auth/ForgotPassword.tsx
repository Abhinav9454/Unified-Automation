import { useState } from "react";
import { Alert, Button, Form, Input, Result, Space } from "antd";
import { MailOutlined } from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { useForgotPasswordMutation } from "../../services/authService";
import { ROUTES } from "../../utils/constants";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [simulatedToken, setSimulatedToken] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const onFinish = async (values: { email: string }) => {
    setErrorMessage(null);
    try {
      const response = await forgotPassword({ email: values.email.trim() }).unwrap();
      setSubmittedEmail(values.email.trim());
      if (response?.data?.resetToken) {
        setSimulatedToken(response.data.resetToken);
      }
    } catch (err: any) {
      setErrorMessage(
        err?.data?.message || err?.message || "Failed to submit recovery request. Please try again."
      );
    }
  };

  if (submittedEmail) {
    return (
      <AuthLayout
        title="Check your inbox"
        subtitle={`Password recovery instructions have been prepared for ${submittedEmail}.`}
      >
        <Result
          status="info"
          title="Recovery Link Prepared"
          subTitle={
            simulatedToken
              ? "Because outbound SMTP email is not currently active, your recovery token has been generated below for immediate verification."
              : "If an account matches this email, a secure password reset link has been dispatched to your inbox."
          }
          extra={[
            simulatedToken ? (
              <Button
                type="primary"
                size="large"
                key="reset"
                onClick={() => navigate(`${ROUTES.resetPassword}?token=${simulatedToken}`)}
                block
              >
                Proceed to Reset Password
              </Button>
            ) : null,
            <Button key="back" size="large" onClick={() => navigate(ROUTES.login)} block>
              Return to Login
            </Button>,
          ].filter(Boolean)}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Password recovery"
      subtitle="Enter the email associated with your account and we will send you a reset link."
    >
      <Space direction="vertical" size="middle" style={{ width: "100%" }}>
        {errorMessage && (
          <Alert type="error" message={errorMessage} showIcon closable onClose={() => setErrorMessage(null)} />
        )}

        <Form layout="vertical" onFinish={onFinish}>
          <Form.Item
            label="Account Email"
            name="email"
            rules={[
              { required: true, message: "Please enter your email" },
              { type: "email", message: "Please enter a valid email address" },
            ]}
          >
            <Input prefix={<MailOutlined />} size="large" placeholder="name@company.com" autoFocus />
          </Form.Item>
          <Button size="large" type="primary" htmlType="submit" loading={isLoading} block>
            Send Recovery Link
          </Button>
        </Form>
        <div style={{ textAlign: "center", marginTop: 8 }}>
          <Link to={ROUTES.login}>Remember your password? Back to login</Link>
        </div>
      </Space>
    </AuthLayout>
  );
}
