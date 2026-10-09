export type CustomTool = {
  id: number;
  name: string;
  type: string;
  category: string;
  description?: string | null;
  defaultConfig?: string | null;
  active: boolean;
};

export type ToolTestRequest = {
  type: string;
  config?: string;
  inputPayload?: string;
};

export type ToolTestResponse = {
  toolType: string;
  status: string;
  durationMs: number;
  output?: string | null;
  errorMessage?: string | null;
  success: boolean;
};

