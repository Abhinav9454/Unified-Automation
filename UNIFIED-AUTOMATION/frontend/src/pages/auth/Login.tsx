import { LockOutlined, UserOutlined } from "@ant-design/icons";
import { Alert, App, Button, Input, Space } from "antd";
import { Formik } from "formik";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { useLoginMutation } from "../../services/authService";
import { useAppDispatch } from "../../store/hooks";
import { setCredentials } from "../../store/slices/authSlice";
import { ROUTES } from "../../utils/constants";
import { loginSchema } from "../../utils/validators";

export default function Login() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();
  const [login, { isLoading, error }] = useLoginMutation();

  const from = (location.state as { from?: Location })?.from?.pathname || ROUTES.dashboard;

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to orchestrate workflows, monitor executions, and manage automation safely.">
      <Formik
        initialValues={{ username: "", password: "" }}
        validationSchema={loginSchema}
        onSubmit={async (values) => {
          const response = await login(values).unwrap();
          dispatch(setCredentials(response.data));
          message.success("Logged in successfully");
          navigate(from, { replace: true });
        }}
      >
        {({ errors, handleChange, handleSubmit, touched, values }) => (
          <form onSubmit={handleSubmit}>
            {error ? <Alert type="error" message="Invalid credentials or server unavailable" style={{ marginBottom: 16 }} /> : null}
            <Space direction="vertical" size="middle" style={{ width: "100%" }}>
              <Input
                size="large"
                name="username"
                prefix={<UserOutlined />}
                placeholder="Username"
                value={values.username}
                status={touched.username && errors.username ? "error" : undefined}
                onChange={handleChange}
              />
              <Input.Password
                size="large"
                name="password"
                prefix={<LockOutlined />}
                placeholder="Password"
                value={values.password}
                status={touched.password && errors.password ? "error" : undefined}
                onChange={handleChange}
              />
              <Button block size="large" type="primary" htmlType="submit" loading={isLoading}>
                Sign in
              </Button>
              <Space style={{ justifyContent: "space-between", width: "100%" }}>
                <Link to={ROUTES.register}>Create account</Link>
                <Link to={ROUTES.forgotPassword}>Forgot password?</Link>
              </Space>
            </Space>
          </form>
        )}
      </Formik>
    </AuthLayout>
  );
}
