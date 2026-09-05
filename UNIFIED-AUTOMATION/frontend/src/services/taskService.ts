import { api } from "./api";
import type { ApiResponse } from "../types/api";
import type { Task, TaskFormValues } from "../types/task";
import type { ExecutionLog } from "../types/report";

export const tasksApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getTasksByWorkflow: builder.query<ApiResponse<Task[]>, number>({
      query: (workflowId) => ({ url: `/tasks/workflow/${workflowId}` }),
      providesTags: ["Task"],
    }),
    getTask: builder.query<ApiResponse<Task>, number>({
      query: (id) => ({ url: `/tasks/${id}` }),
      providesTags: ["Task"],
    }),
    createTask: builder.mutation<ApiResponse<Task>, TaskFormValues>({
      query: (body) => ({ url: "/tasks", method: "POST", data: body }),
      invalidatesTags: ["Task", "Workflow", "Report"],
    }),
    updateTask: builder.mutation<ApiResponse<Task>, { id: number; payload: TaskFormValues }>({
      query: ({ id, payload }) => ({ url: `/tasks/${id}`, method: "PUT", data: payload }),
      invalidatesTags: ["Task", "Report"],
    }),
    deleteTask: builder.mutation<ApiResponse<null>, number>({
      query: (id) => ({ url: `/tasks/${id}`, method: "DELETE" }),
      invalidatesTags: ["Task", "Workflow", "Report"],
    }),
    getExecutionLogs: builder.query<ApiResponse<ExecutionLog[]>, number>({
      query: (workflowId) => ({ url: `/tasks/logs/${workflowId}` }),
      providesTags: ["Task", "Report"],
    }),
  }),
});

export const {
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useGetExecutionLogsQuery,
  useGetTaskQuery,
  useGetTasksByWorkflowQuery,
  useUpdateTaskMutation,
} = tasksApi;
