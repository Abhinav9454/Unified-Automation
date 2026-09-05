import { RobotOutlined, SendOutlined } from "@ant-design/icons";
import { App, Button, Card, Input, Space, Tag, Typography } from "antd";
import { useEffect, useMemo, useState } from "react";
import { useAskAssistantMutation } from "../../services/chatService";
import type { ChatHistoryMessage, ChatMessage } from "../../types/chat";

const starterSuggestions = ["Create a workflow", "Use an API key", "Fix a 403 error", "Export reports"];

export function ChatBot() {
  const { message } = App.useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [askAssistant, { isLoading }] = useAskAssistantMutation();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hi, I am your Unified Automation assistant. I can help with workflows, API keys, SaaS setup, reports, users, and common errors.",
      suggestions: starterSuggestions,
    },
  ]);

  useEffect(() => {
    const toggle = () => setOpen((value) => !value);
    const openPanel = () => setOpen(true);
    window.addEventListener("ua:toggle-chatbot", toggle as EventListener);
    window.addEventListener("ua:open-chatbot", openPanel as EventListener);
    return () => {
      window.removeEventListener("ua:toggle-chatbot", toggle as EventListener);
      window.removeEventListener("ua:open-chatbot", openPanel as EventListener);
    };
  }, []);

  const history = useMemo<ChatHistoryMessage[]>(
    () => messages.slice(-5).map(({ role, content }) => ({ role, content })),
    [messages],
  );

  const renderInlineMarkdown = (text: string, keyPrefix: string) => {
    return text.split(/(\*\*.*?\*\*)/g).filter(Boolean).map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={`${keyPrefix}-${index}`}>{part.slice(2, -2)}</strong>;
      }
      return <span key={`${keyPrefix}-${index}`}>{part}</span>;
    });
  };

  const renderMarkdown = (content: string) => {
    const blocks = content.split("```");
    return blocks.map((block, blockIndex) => {
      if (blockIndex % 2 === 1) {
        return (
          <pre className="chatbot-code-block" key={`code-${blockIndex}`}>
            {block.trim()}
          </pre>
        );
      }

      return block.split("\n\n").filter(Boolean).map((section, sectionIndex) => {
        const lines = section.split("\n").filter(Boolean);
        const isList = lines.every((line) => /^[-*]\s+/.test(line.trim()));
        if (isList) {
          return (
            <ul className="chatbot-markdown-list" key={`list-${blockIndex}-${sectionIndex}`}>
              {lines.map((line, lineIndex) => (
                <li key={`item-${blockIndex}-${sectionIndex}-${lineIndex}`}>
                  {renderInlineMarkdown(line.replace(/^[-*]\s+/, ""), `list-${blockIndex}-${sectionIndex}-${lineIndex}`)}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <Typography.Paragraph key={`para-${blockIndex}-${sectionIndex}`}>
            {renderInlineMarkdown(section, `para-${blockIndex}-${sectionIndex}`)}
          </Typography.Paragraph>
        );
      });
    });
  };

  const sendMessage = async (value?: string) => {
    const text = (value ?? input).trim();
    if (!text) {
      return;
    }

    setInput("");
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", content: text };
    setMessages((current) => [...current, userMessage]);

    try {
      const response = await askAssistant({ message: text, history }).unwrap();
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: response.data.answer,
        suggestions: response.data.suggestions,
      };
      setMessages((current) => [...current, assistantMessage]);
    } catch {
      message.error("Assistant is not available right now");
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "I could not reach the assistant service. Please check backend health and try again.",
          suggestions: ["Check backend health", "Docker status", "Try again"],
        },
      ]);
    }
  };

  return (
    <>
      {open && (
        <Card
          className="chatbot-panel"
          title={
            <Space>
              <RobotOutlined />
              <span>Automation Assistant</span>
            </Space>
          }
          extra={<Button type="text" onClick={() => setOpen(false)}>Close</Button>}
        >
          <div className="chatbot-messages">
            {messages.map((chat) => (
              <div key={chat.id} className={`chatbot-message chatbot-message-${chat.role}`}>
                {renderMarkdown(chat.content)}
                {chat.suggestions?.length ? (
                  <Space wrap>
                    {chat.suggestions.map((suggestion) => (
                      <Tag className="chatbot-suggestion" key={suggestion} onClick={() => sendMessage(suggestion)}>
                        {suggestion}
                      </Tag>
                    ))}
                  </Space>
                ) : null}
              </div>
            ))}
          </div>
          <Space.Compact style={{ width: "100%" }}>
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onPressEnter={() => sendMessage()}
              placeholder="Ask about workflows, API keys, errors..."
              disabled={isLoading}
            />
            <Button type="primary" icon={<SendOutlined />} loading={isLoading} onClick={() => sendMessage()}>
              Send
            </Button>
          </Space.Compact>
        </Card>
      )}
      <Button className="chatbot-launcher" type="primary" shape="circle" size="large" icon={<RobotOutlined />} onClick={() => setOpen((value) => !value)} />
    </>
  );
}
