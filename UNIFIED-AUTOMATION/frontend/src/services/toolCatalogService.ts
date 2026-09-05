import type { ApiResponse } from "../types/api";
import type { CustomTool } from "../types/tool";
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
  }),
});

export const { useGetToolCatalogQuery, useCreateToolMutation } = toolCatalogApi;
