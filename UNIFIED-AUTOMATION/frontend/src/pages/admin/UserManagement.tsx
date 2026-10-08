import { App, Button, Card, Drawer, Form, Input, Select, Space, Switch, Table, Tag, Typography } from "antd";
import { useState } from "react";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import {
  useCreateUserMutation,
  useDeleteUserMutation,
  useGetUsersQuery,
  useUpdateUserMutation,
} from "../../services/userService";
import { useGetOrganizationsQuery } from "../../services/organizationService";
import { useAuth } from "../../hooks/useAuth";
import type { RoleName, User, UserFormValues } from "../../types/user";

const roleOptions: { label: string; value: RoleName }[] = [
  { label: "User", value: "ROLE_USER" },
  { label: "Workflow Editor", value: "ROLE_EDITOR" },
  { label: "Workflow Viewer", value: "ROLE_VIEWER" },
  { label: "Admin", value: "ROLE_ADMIN" },
  { label: "Super Admin", value: "ROLE_SUPER_ADMIN" },
];

export default function UserManagement() {
  const { message, modal } = App.useApp();
  const { isSuperAdmin } = useAuth();
  const { data, isFetching } = useGetUsersQuery();
  const { data: organizations } = useGetOrganizationsQuery(undefined, { skip: !isSuperAdmin });
  const [createUser] = useCreateUserMutation();
  const [updateUser] = useUpdateUserMutation();
  const [deleteUser] = useDeleteUserMutation();
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form] = Form.useForm<UserFormValues>();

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
            { title: "Enabled", dataIndex: "enabled", render: (value) => <Tag color={value ? "green" : "red"}>{value ? "YES" : "NO"}</Tag> },
            {
              title: "Roles",
              render: (_, record) =>
                record.roles.map((role) => {
                  const color =
                    role === "ROLE_SUPER_ADMIN"
                      ? "purple"
                      : role === "ROLE_ADMIN"
                      ? "blue"
                      : role === "ROLE_EDITOR"
                      ? "cyan"
                      : role === "ROLE_VIEWER"
                      ? "orange"
                      : "green";
                  return <Tag key={role} color={color}>{role.replace("ROLE_", "")}</Tag>;
                }),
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
          {isSuperAdmin && (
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
              options={roleOptions.filter((role) => isSuperAdmin || role.value !== "ROLE_SUPER_ADMIN")}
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
