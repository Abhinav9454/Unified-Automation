import {
  AuditOutlined,
  BankOutlined,
  CheckCircleOutlined,
  CodeOutlined,
  CopyOutlined,
  CreditCardOutlined,
  ApiOutlined,
  DashboardOutlined,
  FileTextOutlined,
  KeyOutlined,
  LineChartOutlined,
  ProfileOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  TeamOutlined,
  ToolOutlined,
  UnorderedListOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Empty, Input, List, Modal, Space, Typography } from "antd";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { setTheme } from "../../store/slices/uiSlice";
import { ROUTES } from "../../utils/constants";

type RouteCommand = {
  label: string;
  route: string;
  icon: React.ReactNode;
  keywords?: string[];
};

type ActionCommand = {
  label: string;
  action: "toggleAssistant" | "copyPageUrl" | "copyApiBaseUrl" | "toggleDarkMode";
  icon: React.ReactNode;
  keywords?: string[];
};

type Command = RouteCommand | ActionCommand;

const commands: Command[] = [
  { label: "Dashboard", route: ROUTES.dashboard, icon: <DashboardOutlined /> },
  { label: "Analytics", route: ROUTES.analytics, icon: <LineChartOutlined /> },
  { label: "Templates", route: ROUTES.templates, icon: <ProfileOutlined /> },
  { label: "Developer", route: ROUTES.developer, icon: <CodeOutlined /> },
  { label: "Tools", route: ROUTES.tools, icon: <ToolOutlined /> },
  { label: "Workflows", route: ROUTES.workflows, icon: <ProfileOutlined /> },
  { label: "New Workflow", route: ROUTES.workflowNew, icon: <ProfileOutlined /> },
  { label: "Tasks", route: ROUTES.tasks, icon: <UnorderedListOutlined /> },
  { label: "Reports", route: ROUTES.reports, icon: <FileTextOutlined /> },
  { label: "Credentials", route: ROUTES.credentials, icon: <SafetyCertificateOutlined /> },
  { label: "Audit Logs", route: ROUTES.auditLogs, icon: <AuditOutlined /> },
  { label: "Invites", route: ROUTES.invites, icon: <TeamOutlined /> },
  { label: "Approvals", route: ROUTES.approvals, icon: <CheckCircleOutlined /> },
  { label: "Billing & Plans", route: ROUTES.billing, icon: <CreditCardOutlined />, keywords: ["plan", "upgrade", "invoice", "quota"] },
  { label: "Profile", route: ROUTES.profile, icon: <UserOutlined /> },
  { label: "Admin Users", route: ROUTES.adminUsers, icon: <TeamOutlined /> },
  { label: "API Keys", route: ROUTES.adminApiKeys, icon: <KeyOutlined /> },
  { label: "Roles", route: ROUTES.adminRoles, icon: <TeamOutlined /> },
  { label: "Companies", route: ROUTES.adminOrganizations, icon: <BankOutlined /> },
  { label: "Settings", route: ROUTES.adminSettings, icon: <ToolOutlined /> },
  { label: "Toggle Assistant", action: "toggleAssistant", icon: <SearchOutlined />, keywords: ["chat", "bot", "help"] },
  { label: "Copy Current Page URL", action: "copyPageUrl", icon: <CopyOutlined />, keywords: ["share", "link", "url"] },
  { label: "Copy API Base URL", action: "copyApiBaseUrl", icon: <ApiOutlined />, keywords: ["api", "backend", "base"] },
  { label: "Toggle Dark Mode", action: "toggleDarkMode", icon: <ToolOutlined />, keywords: ["theme", "dark", "light"] },
];

export function CommandPalette() {
  const dispatch = useAppDispatch();
  const themeMode = useAppSelector((state) => state.ui.theme);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    };
    const onOpenCustom = () => setOpen(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("ua:open-command-palette", onOpenCustom);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("ua:open-command-palette", onOpenCustom);
    };
  }, []);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    itemRefs.current[selectedIndex]?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  const fuzzyIncludes = (source: string, queryText: string) => {
    let pointer = 0;
    for (const char of source) {
      if (char === queryText[pointer]) {
        pointer += 1;
      }
      if (pointer === queryText.length) {
        return true;
      }
    }
    return false;
  };

  const filteredCommands = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return commands;
    }
    return commands.filter((command) => {
      const label = command.label.toLowerCase();
      const route = "route" in command ? command.route.toLowerCase() : "";
      const keywords = (command.keywords ?? []).join(" ").toLowerCase();
      return label.includes(normalized)
        || route.includes(normalized)
        || keywords.includes(normalized)
        || fuzzyIncludes(label, normalized)
        || fuzzyIncludes(route, normalized)
        || fuzzyIncludes(keywords, normalized);
    });
  }, [query]);

  const runCommand = async (command: Command) => {
    setOpen(false);
    setQuery("");
    if ("route" in command) {
      navigate(command.route);
      return;
    }
    if (command.action === "toggleAssistant") {
      window.dispatchEvent(new Event("ua:toggle-chatbot"));
      return;
    }
    if (command.action === "copyPageUrl") {
      await navigator.clipboard.writeText(window.location.href);
      return;
    }
    if (command.action === "copyApiBaseUrl") {
      const configuredApiUrl = import.meta.env.VITE_API_URL as string | undefined;
      const apiBaseUrl = configuredApiUrl ?? `${window.location.origin}/api`;
      await navigator.clipboard.writeText(apiBaseUrl);
      return;
    }
    if (command.action === "toggleDarkMode") {
      dispatch(setTheme(themeMode === "dark" ? "light" : "dark"));
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
    } else if (event.key === "Enter" && filteredCommands[selectedIndex]) {
      void runCommand(filteredCommands[selectedIndex]);
    }
  };

  return (
    <Modal
      title="Command Palette"
      open={open}
      footer={null}
      onCancel={() => setOpen(false)}
      width={640}
      destroyOnClose
    >
      <Input
        autoFocus
        prefix={<SearchOutlined />}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Search pages, tools, settings..."
      />
      <List
        className="command-palette-list"
        dataSource={filteredCommands}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No commands found" /> }}
        renderItem={(command, index) => (
          <List.Item
            ref={(node) => { itemRefs.current[index] = node; }}
            className={index === selectedIndex ? "selected-command" : ""}
            onClick={() => void runCommand(command)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                void runCommand(command);
              }
            }}
            role="button"
            tabIndex={0}
            aria-selected={index === selectedIndex}
            style={{ cursor: "pointer", backgroundColor: index === selectedIndex ? "rgba(0,0,0,0.04)" : "transparent" }}
          >
            <Space>
              {command.icon}
              <Typography.Text>{command.label}</Typography.Text>
            </Space>
          </List.Item>
        )}
      />
    </Modal>
  );
}
