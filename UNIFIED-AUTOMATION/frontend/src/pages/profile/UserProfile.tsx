import { CameraOutlined, CheckCircleFilled, DeleteOutlined, LockOutlined, UserOutlined, SafetyOutlined } from "@ant-design/icons";
import { App, Avatar, Button, Card, Col, Form, Input, Row, Space, Tabs, Tag, Typography, Upload } from "antd";
import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useChangePasswordMutation, useUpdateCurrentUserMutation } from "../../services/userService";
import { useAppDispatch } from "../../store/hooks";
import { setCurrentUser } from "../../store/slices/authSlice";
import type { UserFormValues } from "../../types/user";

export default function UserProfile() {
  const { user } = useAuth();
  const { message } = App.useApp();
  const dispatch = useAppDispatch();
  const [updateCurrentUser, { isLoading }] = useUpdateCurrentUserMutation();
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation();

  const [form] = Form.useForm<UserFormValues>();
  const [passwordForm] = Form.useForm<{ currentPassword: string; newPassword: string; confirmPassword: string }>();

  const avatarStorageKey = user ? `profile-avatar-${user.id}` : "profile-avatar";
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(
    user?.avatarUrl ?? localStorage.getItem(avatarStorageKey) ?? undefined,
  );

  if (!user) {
    return null;
  }

  const profileTab = (
    <div>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 20 }}>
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
          try {
            const response = await updateCurrentUser({ ...values, roleNames: user.roles }).unwrap();
            if (values.avatarUrl) {
              localStorage.setItem(avatarStorageKey, values.avatarUrl);
            } else {
              localStorage.removeItem(avatarStorageKey);
            }
            dispatch(setCurrentUser({ ...response.data, avatarUrl: values.avatarUrl || null }));
            message.success("Profile updated successfully");
          } catch (err: any) {
            message.error(err?.data?.message || err?.message || "Failed to update profile");
          }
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
    </div>
  );

  const securityTab = (
    <div>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 20 }}>
        Update your account password to ensure your automations and credentials remain secure.
      </Typography.Paragraph>
      <Form
        form={passwordForm}
        layout="vertical"
        onFinish={async (values) => {
          try {
            await changePassword({
              currentPassword: values.currentPassword,
              newPassword: values.newPassword,
            }).unwrap();
            message.success("Password changed successfully");
            passwordForm.resetFields();
          } catch (err: any) {
            message.error(err?.data?.message || err?.message || "Failed to change password");
          }
        }}
      >
        <Form.Item
          label="Current Password"
          name="currentPassword"
          rules={[{ required: true, message: "Please enter your current password" }]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder="Enter your current password" />
        </Form.Item>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              label="New Password"
              name="newPassword"
              rules={[
                { required: true, message: "Please enter a new password" },
                { min: 6, message: "Password must be at least 6 characters" },
              ]}
            >
              <Input.Password prefix={<LockOutlined />} placeholder="At least 6 characters" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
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
              <Input.Password prefix={<LockOutlined />} placeholder="Re-enter new password" />
            </Form.Item>
          </Col>
        </Row>
        <Button type="primary" htmlType="submit" loading={isChangingPassword}>
          Update Password
        </Button>
      </Form>
    </div>
  );

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} xl={8}>
        <Card className="ops-card profile-summary-card">
          <div className="profile-avatar-panel">
            <Avatar size={108} src={avatarPreview} icon={<UserOutlined />} />
            <Space direction="vertical" size={8}>
              <Typography.Title level={3} style={{ margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                <span>{user.firstName || user.lastName ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() : user.username}</span>
                {(user.approvalStatus === "APPROVED" || user.roles?.includes("ROLE_ADMIN")) && (
                  <CheckCircleFilled style={{ color: "#10b981", fontSize: 18 }} title="Verified User" />
                )}
              </Typography.Title>
              <Typography.Text type="secondary">{user.email}</Typography.Text>
              <Space wrap>
                {user.roles?.includes("ROLE_ADMIN") ? (
                  <Tag color="blue" style={{ fontWeight: 600 }}>Admin</Tag>
                ) : (
                  <Tag color="default" style={{ fontWeight: 600 }}>User</Tag>
                )}
                {(user.approvalStatus === "APPROVED" || user.roles?.includes("ROLE_ADMIN")) && (
                  <Tag color="success" style={{ fontWeight: 700, borderRadius: 12, padding: "2px 10px" }}>
                    ✓ Verified
                  </Tag>
                )}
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
          <Typography.Title level={2}>Account Settings</Typography.Title>
          <Tabs
            defaultActiveKey="profile"
            items={[
              {
                key: "profile",
                label: (
                  <span>
                    <UserOutlined />
                    General Info
                  </span>
                ),
                children: profileTab,
              },
              {
                key: "security",
                label: (
                  <span>
                    <SafetyOutlined />
                    Security & Password
                  </span>
                ),
                children: securityTab,
              },
            ]}
          />
        </Card>
      </Col>
    </Row>
  );
}
