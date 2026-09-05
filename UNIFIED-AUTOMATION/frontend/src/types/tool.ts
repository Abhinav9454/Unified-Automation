export type CustomTool = {
  id: number;
  name: string;
  type: string;
  category: string;
  description?: string | null;
  defaultConfig?: string | null;
  active: boolean;
};
