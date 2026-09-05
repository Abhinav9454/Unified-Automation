import { api } from "./api";
import type { ApiResponse } from "../types/api";
import type { ChatHistoryMessage, ChatResponse } from "../types/chat";

type AskAssistantPayload = {
  message: string;
  history: ChatHistoryMessage[];
};

export const chatApi = api.injectEndpoints({
  endpoints: (builder) => ({
    askAssistant: builder.mutation<ApiResponse<ChatResponse>, AskAssistantPayload>({
      query: (body) => ({ url: "/chat/assistant", method: "POST", data: body }),
    }),
  }),
});

export const { useAskAssistantMutation } = chatApi;
