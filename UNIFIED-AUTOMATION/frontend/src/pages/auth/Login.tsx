import { ArrowRightOutlined, LockOutlined, RocketOutlined, UserOutlined } from "@ant-design/icons";
import { Alert, App, Button, Divider, Input, Space, Tag, Typography } from "antd";
import { Formik } from "formik";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { useAuth } from "../../hooks/useAuth";
import { useLoginMutation } from "../../services/authService";
import { useAppDispatch } from "../../store/hooks";
import { setCredentials } from "../../store/slices/authSlice";
import { ROUTES } from "../../utils/constants";
import { loginSchema } from "../../utils/validators";

export default function Login() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isDemoParam = searchParams.get("demo") === "true";
  const { isAuthenticated } = useAuth();
  const { message } = App.useApp();
  const [login, { isLoading, error }] = useLoginMutation();
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const from = (location.state as { from?: Location })?.from?.pathname || ROUTES.dashboard;

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, from, navigate]);

  const handleQuickDemoLogin = async () => {
    setDemoLoading(true);
    setErrorMessage(null);
    try {
      const response = await login({ username: "admin", password: "admin123" }).unwrap();
      dispatch(setCredentials(response.data));
      message.success("Logged into Admin Workspace successfully!");
      navigate(from, { replace: true });
    } catch (err: any) {
      const status = err?.status;
      if (status === 502 || status === 503) {
        setErrorMessage("Backend server is waking up on Render. Please wait 15 seconds and retry.");
      } else {
        setErrorMessage(err?.data?.message || err?.message || "Failed to log in to workspace.");
      }
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome to Workspace"
      subtitle="Sign in to orchestrate workflows, monitor executions, and manage automation safely."
    >
      <div style={{ marginBottom: 18 }}>
        <Button
          type="primary"
          size="large"
          block
          icon={<RocketOutlined />}
          loading={demoLoading || isLoading}
          onClick={handleQuickDemoLogin}
          className="demo-login-btn"
          style={{
            height: 46,
            background: "linear-gradient(135deg, #6366f1 0%, #4f46e5 50%, #06b6d4 100%)",
            border: "none",
            boxShadow: "0 8px 24px -4px rgba(99, 102, 241, 0.45)",
            fontWeight: 700,
            fontSize: 15,
          }}
        >
          🚀 1-Click Admin Workspace Access
        </Button>
        <div style={{ textAlign: "center", marginTop: 8 }}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Instant access with pre-configured Admin credentials
          </Typography.Text>
        </div>
      </div>

      <Divider plain style={{ margin: "16px 0", fontSize: 12, color: "#94a3b8" }}>
        or sign in with credentials
      </Divider>

      {errorMessage && (
        <Alert
          type="error"
          showIcon
          message={errorMessage}
          action={
            <Button size="small" type="primary" onClick={handleQuickDemoLogin} loading={demoLoading}>
              Retry
            </Button>
          }
          style={{ marginBottom: 16 }}
        />
      )}

      {error && !errorMessage && (
        <Alert
          type="error"
          showIcon
          message={
            (error as any)?.status === 502 || (error as any)?.status === 503
              ? "Backend is waking up (cold start). Click 1-Click Access to retry."
              : ((error as any)?.data?.message || "Invalid credentials or server unavailable")
          }
          style={{ marginBottom: 16 }}
        />
      )}

      <Formik
        initialValues={{
          username: isDemoParam ? "admin" : "",
          password: isDemoParam ? "admin123" : "",
        }}
        validationSchema={loginSchema}
        onSubmit={async (values) => {
          setErrorMessage(null);
          try {
            const response = await login(values).unwrap();
            dispatch(setCredentials(response.data));
            message.success("Logged in successfully");
            navigate(from, { replace: true });
          } catch (err: any) {
            const status = err?.status;
            if (status === 502 || status === 503) {
              setErrorMessage("Server container is starting up on Render. Please wait 15 seconds and try again.");
            } else {
              setErrorMessage(err?.data?.message || "Invalid credentials. Check username and password.");
            }
          }
        }}
      >
        {({ errors, handleChange, handleSubmit, setFieldValue, touched, values }) => (
          <form onSubmit={handleSubmit}>
            <Space direction="vertical" size="middle" style={{ width: "100%" }}>
              <div>
                <Input
                  size="large"
                  name="username"
                  prefix={<UserOutlined style={{ color: "var(--color-primary, #6366f1)" }} />}
                  placeholder="Username or Email"
                  value={values.username}
                  status={touched.username && errors.username ? "error" : undefined}
                  onChange={handleChange}
                />
              </div>

              <div>
                <Input.Password
                  size="large"
                  name="password"
                  prefix={<LockOutlined style={{ color: "var(--color-primary, #6366f1)" }} />}
                  placeholder="Password"
                  value={values.password}
                  status={touched.password && errors.password ? "error" : undefined}
                  onChange={handleChange}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  Quick fill:
                </Typography.Text>
                <Tag
                  color="blue"
                  style={{ cursor: "pointer", margin: 0, padding: "2px 8px" }}
                  onClick={() => {
                    setFieldValue("username", "admin");
                    setFieldValue("password", "admin123");
                  }}
                >
                  admin / admin123
                </Tag>
              </div>

              <Button
                block
                size="large"
                type="primary"
                htmlType="submit"
                loading={isLoading || demoLoading}
                icon={<ArrowRightOutlined />}
                style={{ fontWeight: 600, height: 42 }}
              >
                Sign in to Workspace
              </Button>

              <Space style={{ justifyContent: "space-between", width: "100%" }}>
                <Link to={ROUTES.register}>Create new workspace</Link>
                <Link to={ROUTES.forgotPassword}>Forgot password?</Link>
              </Space>
            </Space>
          </form>
        )}
      </Formik>
    </AuthLayout>
  );
}
