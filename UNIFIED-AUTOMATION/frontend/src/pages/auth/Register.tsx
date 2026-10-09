import { Alert, App, Button, Col, Input, Row, Space, Typography } from "antd";
import { Formik } from "formik";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { useRegisterMutation } from "../../services/authService";
import { useAppDispatch } from "../../store/hooks";
import { setCredentials } from "../../store/slices/authSlice";
import { ROUTES } from "../../utils/constants";
import { registerSchema } from "../../utils/validators";

const { Text } = Typography;

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function extractErrorMessage(err: any): string {
  if (err?.status === 502 || err?.status === 503) {
    return "Backend server is waking up on Render. Please wait 15-20 seconds and retry.";
  }
  if (err?.data?.message) {
    return err.data.message;
  }
  if (typeof err?.data === "string" && err.data.length > 0 && err.data.length < 200) {
    return err.data;
  }
  if (err?.message) {
    return err.message;
  }
  return "Failed to create workspace. Please ensure your username, email, and company slug are unique.";
}

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get("invite") || "";
  const dispatch = useAppDispatch();
  const { message } = App.useApp();
  const [register, { isLoading }] = useRegisterMutation();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedPending, setSubmittedPending] = useState(false);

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

      {submittedPending && (
        <Alert
          type="info"
          showIcon
          message="Registration Submitted for Admin Approval"
          description="Your account request has been connected to the Admin. Once the administrator reviews and approves your account, you can sign in."
          action={
            <Button size="small" type="primary" onClick={() => navigate(ROUTES.login)}>
              Go to Sign In
            </Button>
          }
          style={{ marginBottom: 16 }}
        />
      )}

      {errorMessage && (
        <Alert
          type="error"
          showIcon
          closable
          onClose={() => setErrorMessage(null)}
          message={errorMessage}
          style={{ marginBottom: 16 }}
        />
      )}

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
          setErrorMessage(null);
          try {
            const payload = {
              ...values,
              inviteToken: inviteToken || undefined,
            };
            const response = await register(payload).unwrap();
            if (response.data?.user && !response.data.user.enabled) {
              setSubmittedPending(true);
              message.info("Registration submitted for Admin review & approval.");
            } else {
              dispatch(setCredentials(response.data));
              message.success(inviteToken ? "Welcome to the workspace!" : "Workspace account created successfully!");
              navigate(ROUTES.dashboard, { replace: true });
            }
          } catch (err: any) {
            const msg = extractErrorMessage(err);
            setErrorMessage(msg);
            message.error(msg);
          }
        }}
      >
        {({ errors, handleChange, handleSubmit, setFieldValue, touched, values }) => (
          <form onSubmit={handleSubmit}>
            <Space direction="vertical" size="middle" style={{ width: "100%" }}>
              <Row gutter={12}>
                <Col span={12}>
                  <Input
                    name="firstName"
                    placeholder="First name"
                    value={values.firstName}
                    onChange={handleChange}
                  />
                </Col>
                <Col span={12}>
                  <Input
                    name="lastName"
                    placeholder="Last name"
                    value={values.lastName}
                    onChange={handleChange}
                  />
                </Col>
              </Row>

              <div>
                <Input
                  name="username"
                  placeholder="Username (e.g. johndoe)"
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
                  type="email"
                  placeholder="Email address (e.g. name@company.com)"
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
                  placeholder="Password (minimum 6 characters)"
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
                        placeholder="Company name (optional)"
                        value={values.organizationName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFieldValue("organizationName", val);
                          if (!touched.organizationSlug || !values.organizationSlug || values.organizationSlug === slugify(values.organizationName)) {
                            setFieldValue("organizationSlug", slugify(val));
                          }
                        }}
                      />
                    </Col>
                    <Col span={12}>
                      <Input
                        name="organizationSlug"
                        placeholder="workspace-slug (auto)"
                        status={touched.organizationSlug && errors.organizationSlug ? "error" : undefined}
                        value={values.organizationSlug}
                        onChange={handleChange}
                      />
                    </Col>
                  </Row>
                  {touched.organizationSlug && errors.organizationSlug ? (
                    <div style={{ color: "#ff4d4f", fontSize: 12, marginTop: -8 }}>{errors.organizationSlug}</div>
                  ) : (
                    <Text type="secondary" style={{ fontSize: 11, display: "block", marginTop: -8 }}>
                      Optional: Leave blank to automatically create a private personal workspace for your account.
                    </Text>
                  )}
                </>
              )}

              <Button
                block
                type="primary"
                htmlType="submit"
                loading={isLoading}
                style={{ height: 42, fontWeight: 600 }}
              >
                {inviteToken ? "Join Workspace" : "Create Workspace"}
              </Button>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 4 }}>
                <Link to={ROUTES.login}>Already have an account? Sign In</Link>
                <Link to={`${ROUTES.login}?demo=true`}>🚀 1-Click Demo Login</Link>
              </div>
            </Space>
          </form>
        )}
      </Formik>
    </AuthLayout>
  );
}
