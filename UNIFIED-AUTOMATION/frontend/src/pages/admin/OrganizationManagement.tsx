import { App, Button, Card, Drawer, Form, Input, Space, Switch, Table, Tag, Typography } from "antd";
import { useState } from "react";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import {
  useCreateOrganizationMutation,
  useDeleteOrganizationMutation,
  useGetOrganizationsQuery,
  useUpdateOrganizationMutation,
} from "../../services/organizationService";
import type { Organization, OrganizationFormValues } from "../../types/organization";

export default function OrganizationManagement() {
  const { message, modal } = App.useApp();
  const { data, isFetching } = useGetOrganizationsQuery();
  const [createOrganization] = useCreateOrganizationMutation();
  const [updateOrganization] = useUpdateOrganizationMutation();
  const [deleteOrganization] = useDeleteOrganizationMutation();
  const [editingOrganization, setEditingOrganization] = useState<Organization | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form] = Form.useForm<OrganizationFormValues>();

  if (isFetching && !data?.data) {
    return <PageSkeleton variant="table" />;
  }

  const openEditor = (organization?: Organization) => {
    setEditingOrganization(organization ?? null);
    form.setFieldsValue(
      organization
        ? {
            name: organization.name,
            slug: organization.slug,
            domain: organization.domain ?? "",
            active: organization.active,
          }
        : { active: true },
    );
    setDrawerOpen(true);
  };

  const submit = async (values: OrganizationFormValues) => {
    const payload = { ...values, slug: values.slug.toLowerCase().trim() };
    if (editingOrganization) {
      await updateOrganization({ id: editingOrganization.id, payload }).unwrap();
      message.success("Company updated");
    } else {
      await createOrganization(payload).unwrap();
      message.success("Company created");
    }
    setDrawerOpen(false);
  };

  return (
    <div>
      <div className="page-title-row">
        <div>
          <Typography.Title level={2}>Companies</Typography.Title>
          <Typography.Text type="secondary">Create isolated workspaces for each client/company.</Typography.Text>
        </div>
        <Button type="primary" onClick={() => openEditor()}>
          New Company
        </Button>
      </div>
      <Card>
        <Table<Organization>
          rowKey="id"
          loading={isFetching}
          dataSource={data?.data ?? []}
          columns={[
            { title: "Name", dataIndex: "name" },
            { title: "Slug", dataIndex: "slug", render: (value) => <Tag>{value}</Tag> },
            { title: "Domain", dataIndex: "domain", render: (value) => value || "-" },
            { title: "Status", dataIndex: "active", render: (value) => <Tag color={value ? "green" : "red"}>{value ? "ACTIVE" : "DISABLED"}</Tag> },
            {
              title: "Actions",
              render: (_, record) => (
                <Space>
                  <Button onClick={() => openEditor(record)}>Edit</Button>
                  <Button
                    danger
                    disabled={record.slug === "platform"}
                    onClick={() =>
                      modal.confirm({
                        title: "Delete company?",
                        content: "This is intended only for empty/test companies.",
                        onOk: async () => {
                          await deleteOrganization(record.id).unwrap();
                          message.success("Company deleted");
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
      <Drawer title={editingOrganization ? "Edit Company" : "Create Company"} open={drawerOpen} onClose={() => setDrawerOpen(false)} width={440}>
        <Form<OrganizationFormValues> form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="name" label="Company Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="slug"
            label="Workspace Slug"
            rules={[{ required: true }, { pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: "Use lowercase letters, numbers, and hyphens" }]}
          >
            <Input placeholder="acme-corp" />
          </Form.Item>
          <Form.Item name="domain" label="Domain">
            <Input placeholder="acme.com" />
          </Form.Item>
          <Form.Item name="active" label="Active" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>
            Save
          </Button>
        </Form>
      </Drawer>
    </div>
  );
}
