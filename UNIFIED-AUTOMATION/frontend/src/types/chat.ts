export type ChatMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
  suggestions?: string[];
};

export type ChatHistoryMessage = {
  role: "assistant" | "user";
  content: string;
};

export type ChatResponse = {
  answer: string;
  suggestions: string[];
};
