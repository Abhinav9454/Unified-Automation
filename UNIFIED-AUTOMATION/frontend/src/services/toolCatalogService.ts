import type { ApiResponse } from "../types/api";
import type { CustomTool, ToolTestRequest, ToolTestResponse } from "../types/tool";
import { api } from "./api";

export const toolCatalogApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getToolCatalog: builder.query<ApiResponse<CustomTool[]>, void>({
      query: () => ({ url: "/tools/catalog" }),
      providesTags: ["Tool"],
    }),
    createTool: builder.mutation<ApiResponse<CustomTool>, Partial<CustomTool>>({
      query: (payload) => ({ url: "/tools/catalog", method: "POST", data: payload }),
      invalidatesTags: ["Tool"],
    }),
    testTool: builder.mutation<ApiResponse<ToolTestResponse>, ToolTestRequest>({
      query: (payload) => ({ url: "/tools/catalog/test", method: "POST", data: payload }),
    }),
  }),
});

export const { useGetToolCatalogQuery, useCreateToolMutation, useTestToolMutation } = toolCatalogApi;

