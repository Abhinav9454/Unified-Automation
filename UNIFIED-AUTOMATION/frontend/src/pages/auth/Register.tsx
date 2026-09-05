import { App, Button, Col, Input, Row, Space } from "antd";
import { Formik } from "formik";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { useRegisterMutation } from "../../services/authService";
import { useAppDispatch } from "../../store/hooks";
import { setCredentials } from "../../store/slices/authSlice";
import { ROUTES } from "../../utils/constants";
import { registerSchema } from "../../utils/validators";

export default function Register() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { message } = App.useApp();
  const [register, { isLoading }] = useRegisterMutation();

  return (
    <AuthLayout title="Create your company workspace" subtitle="Start a free self-hosted SaaS workspace for your company.">
      <Formik
        initialValues={{
          username: "",
          email: "",
          password: "",
          firstName: "",
          lastName: "",
          organizationName: "",
          organizationSlug: "",
        }}
        validationSchema={registerSchema}
        onSubmit={async (values) => {
          const response = await register(values).unwrap();
          dispatch(setCredentials(response.data));
          message.success("Account created");
          navigate(ROUTES.dashboard, { replace: true });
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
              <Input
                name="username"
                placeholder="Username"
                status={touched.username && errors.username ? "error" : undefined}
                value={values.username}
                onChange={handleChange}
              />
              <Input
                name="email"
                placeholder="Email"
                status={touched.email && errors.email ? "error" : undefined}
                value={values.email}
                onChange={handleChange}
              />
              <Input.Password
                name="password"
                placeholder="Password"
                status={touched.password && errors.password ? "error" : undefined}
                value={values.password}
                onChange={handleChange}
              />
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
              <Button block type="primary" htmlType="submit" loading={isLoading}>
                Create Workspace
              </Button>
              <Link to={ROUTES.login}>Already have an account?</Link>
            </Space>
          </form>
        )}
      </Formik>
    </AuthLayout>
  );
}
