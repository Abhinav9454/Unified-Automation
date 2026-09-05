import { api } from "./api";
import type { ApiResponse } from "../types/api";
import type { ApiKey, ApiKeyCreated, ApiKeyCreatePayload } from "../types/apiKey";

export const apiKeysApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getApiKeys: builder.query<ApiResponse<ApiKey[]>, void>({
      query: () => ({ url: "/api-keys" }),
      providesTags: ["ApiKey"],
    }),
    createApiKey: builder.mutation<ApiResponse<ApiKeyCreated>, ApiKeyCreatePayload>({
      query: (body) => ({ url: "/api-keys", method: "POST", data: body }),
      invalidatesTags: ["ApiKey"],
    }),
    revokeApiKey: builder.mutation<ApiResponse<ApiKey>, number>({
      query: (id) => ({ url: `/api-keys/${id}`, method: "DELETE" }),
      invalidatesTags: ["ApiKey"],
    }),
  }),
});

export const {
  useCreateApiKeyMutation,
  useGetApiKeysQuery,
  useRevokeApiKeyMutation,
} = apiKeysApi;
