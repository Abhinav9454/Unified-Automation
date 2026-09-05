import { api } from "./api";
import type { ApiResponse } from "../types/api";
import type { SmtpTestRequest, SystemSettings } from "../types/settings";

export const settingsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getSystemSettings: builder.query<ApiResponse<SystemSettings>, void>({
      query: () => ({ url: "/settings" }),
      providesTags: ["Settings"],
    }),
    updateSystemSettings: builder.mutation<ApiResponse<SystemSettings>, SystemSettings>({
      query: (body) => ({ url: "/settings", method: "PUT", data: body }),
      invalidatesTags: ["Settings"],
    }),
    testSmtpConnection: builder.mutation<ApiResponse<null>, SmtpTestRequest>({
      query: (body) => ({ url: "/settings/test-smtp", method: "POST", data: body }),
    }),
    getAvailableTimezones: builder.query<ApiResponse<string[]>, void>({
      query: () => ({ url: "/settings/timezones" }),
      providesTags: ["Settings"],
    }),
  }),
});

export const {
  useGetSystemSettingsQuery,
  useGetAvailableTimezonesQuery,
  useUpdateSystemSettingsMutation,
  useTestSmtpConnectionMutation,
} = settingsApi;
