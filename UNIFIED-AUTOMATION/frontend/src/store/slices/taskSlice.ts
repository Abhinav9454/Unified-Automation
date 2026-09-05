import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

type TaskState = {
  selectedWorkflowId: number | null;
};

const initialState: TaskState = {
  selectedWorkflowId: null,
};

const taskSlice = createSlice({
  name: "task",
  initialState,
  reducers: {
    setSelectedWorkflowId: (state, action: PayloadAction<number | null>) => {
      state.selectedWorkflowId = action.payload;
    },
  },
});

export const { setSelectedWorkflowId } = taskSlice.actions;
export default taskSlice.reducer;
