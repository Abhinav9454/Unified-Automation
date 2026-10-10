import { App, Button, Card, Drawer, Form, Input, Select, Space, Switch, Table, Tag, Typography } from "antd";
import { useState } from "react";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import {
  useApproveUserMutation,
  useCreateUserMutation,
  useDeleteUserMutation,
  useGetUsersQuery,
  useRejectUserMutation,
  useUpdateUserMutation,
} from "../../services/userService";
import { useGetOrganizationsQuery } from "../../services/organizationService";
import { useAuth } from "../../hooks/useAuth";
import type { RoleName, User, UserFormValues } from "../../types/user";

const roleOptions: { label: string; value: RoleName }[] = [
  { label: "User", value: "ROLE_USER" },
  { label: "Admin", value: "ROLE_ADMIN" },
];

export default function UserManagement() {
  const { message, modal } = App.useApp();
  const { isAdmin } = useAuth();
  const { data, isFetching } = useGetUsersQuery();
  const { data: organizations } = useGetOrganizationsQuery(undefined, { skip: !isAdmin });
  const [createUser] = useCreateUserMutation();
  const [updateUser] = useUpdateUserMutation();
  const [deleteUser] = useDeleteUserMutation();
  const [approveUser] = useApproveUserMutation();
  const [rejectUser] = useRejectUserMutation();
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form] = Form.useForm<UserFormValues>();

  const handleVerify = async (userId: number) => {
    try {
      await approveUser(userId).unwrap();
      message.success("User verified successfully (Yes)");
    } catch (err: any) {
      message.error(err?.data?.message || "Failed to verify user");
    }
  };

  const handleRevoke = async (userId: number) => {
    try {
      await rejectUser({ id: userId }).unwrap();
      message.success("User verification revoked (No)");
    } catch (err: any) {
      message.error(err?.data?.message || "Failed to revoke verification");
    }
  };

  if (isFetching && !data?.data) {
    return <PageSkeleton variant="table" />;
  }

  const openEditor = (user?: User) => {
    setEditingUser(user ?? null);
    form.setFieldsValue(
      user
        ? {
            username: user.username,
            email: user.email,
            firstName: user.firstName ?? "",
            lastName: user.lastName ?? "",
            organizationId: user.organizationId,
            enabled: user.enabled,
            roleNames: user.roles,
          }
        : { enabled: true, roleNames: ["ROLE_USER"] },
    );
    setDrawerOpen(true);
  };

  const submit = async (values: UserFormValues) => {
    if (editingUser) {
      await updateUser({ id: editingUser.id, payload: values }).unwrap();
      message.success("User updated");
    } else {
      await createUser(values).unwrap();
      message.success("User created");
    }
    setDrawerOpen(false);
  };

  return (
    <div>
      <div className="page-title-row">
        <Typography.Title level={2}>User Management</Typography.Title>
        <Button type="primary" onClick={() => openEditor()}>New User</Button>
      </div>
      <Card>
        <Table<User>
          rowKey="id"
          loading={isFetching}
          dataSource={data?.data ?? []}
          columns={[
            { title: "Username", dataIndex: "username" },
            { title: "Email", dataIndex: "email" },
            { title: "Company", dataIndex: "organizationName" },
            {
              title: "Role",
              render: (_, record) =>
                record.roles.map((role) => {
                  const isAdminRole = role === "ROLE_ADMIN";
                  return (
                    <Tag key={role} color={isAdminRole ? "blue" : "default"} style={{ fontWeight: 600 }}>
                      {isAdminRole ? "Admin" : "User"}
                    </Tag>
                  );
                }),
            },
            {
              title: "Verified by Admin",
              render: (_, record) => {
                const isVerified = record.approvalStatus === "APPROVED" || record.roles.includes("ROLE_ADMIN");
                return (
                  <Tag color={isVerified ? "green" : "default"} style={{ fontWeight: 600 }}>
                    {isVerified ? "YES" : "NO"}
                  </Tag>
                );
              },
            },
            {
              title: "Verification Action",
              render: (_, record) => {
                const isVerified = record.approvalStatus === "APPROVED" || record.roles.includes("ROLE_ADMIN");
                return isVerified ? (
                  <Button size="small" onClick={() => handleRevoke(record.id)}>
                    Revoke (No)
                  </Button>
                ) : (
                  <Button
                    type="primary"
                    size="small"
                    style={{ backgroundColor: "#10b981", borderColor: "#10b981" }}
                    onClick={() => handleVerify(record.id)}
                  >
                    Yes (Verify)
                  </Button>
                );
              },
            },
            {
              title: "Actions",
              render: (_, record) => (
                <Space>
                  <Button onClick={() => openEditor(record)}>Edit</Button>
                  <Button
                    danger
                    onClick={() =>
                      modal.confirm({
                        title: "Delete user?",
                        onOk: async () => {
                          await deleteUser(record.id).unwrap();
                          message.success("User deleted");
                        },
                      })
                    }
                  >
                    Delete
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>
      <Drawer title={editingUser ? "Edit User" : "Create User"} open={drawerOpen} onClose={() => setDrawerOpen(false)} width={440}>
        <Form<UserFormValues> form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="username" label="Username" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: "email" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="password" label="Password" rules={editingUser ? [] : [{ required: true, min: 6 }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item name="firstName" label="First Name">
            <Input />
          </Form.Item>
          <Form.Item name="lastName" label="Last Name">
            <Input />
          </Form.Item>
          {isAdmin && (
            <Form.Item name="organizationId" label="Company" rules={[{ required: true }]}>
              <Select
                options={(organizations?.data ?? []).map((organization) => ({
                  label: organization.name,
                  value: organization.id,
                }))}
              />
            </Form.Item>
          )}
          <Form.Item name="enabled" label="Enabled" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="roleNames" label="Roles" rules={[{ required: true }]}>
            <Select
              mode="multiple"
              options={roleOptions}
            />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>
            Save
          </Button>
        </Form>
      </Drawer>
    </div>
  );
}
