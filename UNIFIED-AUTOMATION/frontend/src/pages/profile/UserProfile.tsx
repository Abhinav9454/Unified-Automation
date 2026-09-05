import { CameraOutlined, DeleteOutlined, UserOutlined } from "@ant-design/icons";
import { App, Avatar, Button, Card, Col, Form, Input, Row, Space, Tag, Typography, Upload } from "antd";
import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useUpdateCurrentUserMutation } from "../../services/userService";
import { useAppDispatch } from "../../store/hooks";
import { setCurrentUser } from "../../store/slices/authSlice";
import type { UserFormValues } from "../../types/user";

export default function UserProfile() {
  const { user } = useAuth();
  const { message } = App.useApp();
  const dispatch = useAppDispatch();
  const [updateCurrentUser, { isLoading }] = useUpdateCurrentUserMutation();
  const [form] = Form.useForm<UserFormValues>();
  const avatarStorageKey = user ? `profile-avatar-${user.id}` : "profile-avatar";
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(
    user?.avatarUrl ?? localStorage.getItem(avatarStorageKey) ?? undefined,
  );

  if (!user) {
    return null;
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} xl={8}>
        <Card className="ops-card profile-summary-card">
          <div className="profile-avatar-panel">
            <Avatar size={108} src={avatarPreview} icon={<UserOutlined />} />
            <Space direction="vertical" size={8}>
              <Typography.Title level={3} style={{ margin: 0 }}>
                {user.firstName || user.lastName ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() : user.username}
              </Typography.Title>
              <Typography.Text type="secondary">{user.email}</Typography.Text>
              <Space wrap>
                {user.roles.map((role) => <Tag key={role}>{role}</Tag>)}
                <Tag color={user.enabled ? "green" : "default"}>{user.enabled ? "Active" : "Disabled"}</Tag>
              </Space>
            </Space>
          </div>
          <div className="profile-upload-actions">
            <Upload
              accept="image/png,image/jpeg,image/webp"
              showUploadList={false}
              beforeUpload={(file) => {
                const isValidImage = ["image/png", "image/jpeg", "image/webp"].includes(file.type);
                if (!isValidImage) {
                  message.error("Please upload a PNG, JPG, or WebP image");
                  return Upload.LIST_IGNORE;
                }
                if (file.size > 1024 * 1024) {
                  message.error("Image should be under 1 MB");
                  return Upload.LIST_IGNORE;
                }
                const reader = new FileReader();
                reader.onload = () => {
                  const value = String(reader.result);
                  setAvatarPreview(value);
                  form.setFieldValue("avatarUrl", value);
                  localStorage.setItem(avatarStorageKey, value);
                };
                reader.readAsDataURL(file);
                return false;
              }}
            >
              <Button icon={<CameraOutlined />}>Upload Image</Button>
            </Upload>
            <Button
              icon={<DeleteOutlined />}
              onClick={() => {
                setAvatarPreview(undefined);
                form.setFieldValue("avatarUrl", "");
                localStorage.removeItem(avatarStorageKey);
              }}
            >
              Remove
            </Button>
          </div>
          <Typography.Text type="secondary">PNG, JPG, or WebP. Max 1 MB.</Typography.Text>
        </Card>
      </Col>
      <Col xs={24} xl={16}>
        <Card className="ops-card profile-form-card">
          <Typography.Title level={2}>Profile</Typography.Title>
          <Typography.Paragraph type="secondary">
            Keep your account details and avatar up to date so the workspace stays identifiable and clean.
          </Typography.Paragraph>
          <Form<UserFormValues>
            form={form}
            layout="vertical"
            initialValues={{
              username: user.username,
              email: user.email,
              firstName: user.firstName ?? "",
              lastName: user.lastName ?? "",
              avatarUrl: user.avatarUrl ?? localStorage.getItem(avatarStorageKey) ?? "",
              enabled: user.enabled,
              roleNames: user.roles,
            }}
            onFinish={async (values) => {
              const response = await updateCurrentUser({ ...values, roleNames: user.roles }).unwrap();
              if (values.avatarUrl) {
                localStorage.setItem(avatarStorageKey, values.avatarUrl);
              } else {
                localStorage.removeItem(avatarStorageKey);
              }
              dispatch(setCurrentUser({ ...response.data, avatarUrl: values.avatarUrl || null }));
              message.success("Profile updated");
            }}
          >
            <Form.Item name="avatarUrl" hidden>
              <Input />
            </Form.Item>
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item label="Username" name="username">
                  <Input disabled />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Email" name="email" rules={[{ required: true, type: "email" }]}>
                  <Input />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item label="First Name" name="firstName">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Last Name" name="lastName">
                  <Input />
                </Form.Item>
              </Col>
            </Row>
            <Button type="primary" htmlType="submit" loading={isLoading}>
              Update Profile
            </Button>
          </Form>
        </Card>
      </Col>
    </Row>
  );
}
