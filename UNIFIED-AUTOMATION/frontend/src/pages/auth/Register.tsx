import { Alert, App, Button, Col, Input, Row, Space } from "antd";
import { Formik } from "formik";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { useRegisterMutation } from "../../services/authService";
import { useAppDispatch } from "../../store/hooks";
import { setCredentials } from "../../store/slices/authSlice";
import { ROUTES } from "../../utils/constants";
import { registerSchema } from "../../utils/validators";

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get("invite") || "";
  const dispatch = useAppDispatch();
  const { message } = App.useApp();
  const [register, { isLoading }] = useRegisterMutation();

  return (
    <AuthLayout
      title={inviteToken ? "Join Team Workspace" : "Create your company workspace"}
      subtitle={
        inviteToken
          ? "You've been invited to join an existing workspace. Complete your profile to join."
          : "Start a free self-hosted SaaS workspace for your company."
      }
    >
      {inviteToken ? (
        <Alert
          type="info"
          showIcon
          message="Team Invitation Active"
          description="You will automatically join the workspace with your pre-assigned role upon registration."
          style={{ marginBottom: 16 }}
        />
      ) : null}
      <Formik
        initialValues={{
          username: "",
          email: "",
          password: "",
          firstName: "",
          lastName: "",
          organizationName: "",
          organizationSlug: "",
          inviteToken: inviteToken,
        }}
        validationSchema={registerSchema}
        onSubmit={async (values) => {
          try {
            const payload = {
              ...values,
              inviteToken: inviteToken || undefined,
            };
            const response = await register(payload).unwrap();
            dispatch(setCredentials(response.data));
            message.success(inviteToken ? "Welcome to the workspace!" : "Account created");
            navigate(ROUTES.dashboard, { replace: true });
          } catch (err: any) {
            message.error(err?.data?.message || err?.message || "Failed to create workspace");
          }
        }}
      >
        {({ errors, handleChange, handleSubmit, touched, values }) => (
          <form onSubmit={handleSubmit}>
            <Space direction="vertical" size="middle" style={{ width: "100%" }}>
              <Row gutter={12}>
                <Col span={12}>
                  <Input name="firstName" placeholder="First name" value={values.firstName} onChange={handleChange} />
                </Col>
                <Col span={12}>
                  <Input name="lastName" placeholder="Last name" value={values.lastName} onChange={handleChange} />
                </Col>
              </Row>
              <div>
                <Input
                  name="username"
                  placeholder="Username"
                  status={touched.username && errors.username ? "error" : undefined}
                  value={values.username}
                  onChange={handleChange}
                />
                {touched.username && errors.username && (
                  <div style={{ color: "#ff4d4f", fontSize: 12, marginTop: 4 }}>{errors.username}</div>
                )}
              </div>
              <div>
                <Input
                  name="email"
                  placeholder="Email"
                  status={touched.email && errors.email ? "error" : undefined}
                  value={values.email}
                  onChange={handleChange}
                />
                {touched.email && errors.email && (
                  <div style={{ color: "#ff4d4f", fontSize: 12, marginTop: 4 }}>{errors.email}</div>
                )}
              </div>
              <div>
                <Input.Password
                  name="password"
                  placeholder="Password (min 6 characters)"
                  status={touched.password && errors.password ? "error" : undefined}
                  value={values.password}
                  onChange={handleChange}
                />
                {touched.password && errors.password && (
                  <div style={{ color: "#ff4d4f", fontSize: 12, marginTop: 4 }}>{errors.password}</div>
                )}
              </div>
              {!inviteToken && (
                <>
                  <Row gutter={12}>
                    <Col span={12}>
                      <Input
                        name="organizationName"
                        placeholder="Company name"
                        value={values.organizationName}
                        onChange={handleChange}
                      />
                    </Col>
                    <Col span={12}>
                      <Input
                        name="organizationSlug"
                        placeholder="company-slug"
                        status={touched.organizationSlug && errors.organizationSlug ? "error" : undefined}
                        value={values.organizationSlug}
                        onChange={handleChange}
                      />
                    </Col>
                  </Row>
                  {touched.organizationSlug && errors.organizationSlug && (
                    <div style={{ color: "#ff4d4f", fontSize: 12, marginTop: -8 }}>{errors.organizationSlug}</div>
                  )}
                </>
              )}
              <Button block type="primary" htmlType="submit" loading={isLoading}>
                {inviteToken ? "Join Workspace" : "Create Workspace"}
              </Button>
              <Link to={ROUTES.login}>Already have an account?</Link>
            </Space>
          </form>
        )}
      </Formik>
    </AuthLayout>
  );
}
