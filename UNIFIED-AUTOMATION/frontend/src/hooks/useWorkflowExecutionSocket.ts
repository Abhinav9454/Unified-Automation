import { Client } from "@stomp/stompjs";
import { useCallback, useRef } from "react";
import type { WorkflowExecutionEvent } from "../types/workflow";
import { ACCESS_TOKEN_KEY } from "../utils/constants";

const getWsBaseUrl = () => {
  const { protocol, host } = window.location;
  const wsProtocol = protocol === "https:" ? "wss:" : "ws:";
  return `${wsProtocol}//${host}/api/ws`;
};

export function useWorkflowExecutionSocket() {
  const clientRef = useRef<Client | null>(null);

  const disconnect = useCallback(() => {
    void clientRef.current?.deactivate();
    clientRef.current = null;
  }, []);

  const connect = useCallback((workflowId: number, onEvent: (event: WorkflowExecutionEvent) => void) => {
    disconnect();

    const token = typeof window !== "undefined" ? localStorage.getItem(ACCESS_TOKEN_KEY) : null;
    const client = new Client({
      brokerURL: getWsBaseUrl(),
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 3000,
      onConnect: () => {
        client.subscribe(`/topic/workflows/${workflowId}/executions`, (message) => {
          onEvent(JSON.parse(message.body) as WorkflowExecutionEvent);
        });
      },
    });

    client.activate();
    clientRef.current = client;
    return disconnect;
  }, [disconnect]);

  return { connect, disconnect };
}
