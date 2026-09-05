import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

type WorkflowState = {
  currentWorkflowId: number | null;
  designerDefinition: string;
};

const initialState: WorkflowState = {
  currentWorkflowId: null,
  designerDefinition: "",
};

const workflowSlice = createSlice({
  name: "workflow",
  initialState,
  reducers: {
    setCurrentWorkflowId: (state, action: PayloadAction<number | null>) => {
      state.currentWorkflowId = action.payload;
    },
    setDesignerDefinition: (state, action: PayloadAction<string>) => {
      state.designerDefinition = action.payload;
    },
  },
});

export const { setCurrentWorkflowId, setDesignerDefinition } = workflowSlice.actions;
export default workflowSlice.reducer;
