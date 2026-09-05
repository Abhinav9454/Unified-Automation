import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import {
  BaseQueryFn,
  createApi,
} from "@reduxjs/toolkit/query/react";
import type { RootState } from "../store";
import { logout, setCredentials } from "../store/slices/authSlice";
import type { ApiResponse } from "../types/api";
import type { JwtUserPayload } from "../types/user";

type AxiosArgs = {
  url: string;
  method?: AxiosRequestConfig["method"];
  data?: AxiosRequestConfig["data"];
  params?: AxiosRequestConfig["params"];
};

export const axiosInstance = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

const axiosBaseQuery =
  (): BaseQueryFn<AxiosArgs, unknown, { status?: number; data?: unknown }> =>
  async (args, api) => {
    const state = api.getState() as RootState;
    const token = state.auth.accessToken;
    try {
      const result = await axiosInstance({
        url: args.url,
        method: args.method ?? "GET",
        data: args.data,
        params: args.params,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      return { data: result.data };
    } catch (error) {
      const axiosError = error as AxiosError;
      if (axiosError.response?.status === 401) {
        const refreshToken = (api.getState() as RootState).auth.refreshToken;
        if (refreshToken) {
          try {
            const refreshResponse = await axiosInstance.post<ApiResponse<JwtUserPayload>>("/auth/refresh-token", {
              refreshToken,
            });
            api.dispatch(setCredentials(refreshResponse.data.data));
            const retried = await axiosInstance({
              url: args.url,
              method: args.method ?? "GET",
              data: args.data,
              params: args.params,
              headers: {
                Authorization: `Bearer ${refreshResponse.data.data.accessToken}`,
              },
            });
            return { data: retried.data };
          } catch {
            api.dispatch(logout());
            if (typeof window !== "undefined") {
              window.location.href = "/login";
            }
          }
        } else {
          api.dispatch(logout());
          if (typeof window !== "undefined") {
            window.location.href = "/login";
          }
        }
      }
      return {
        error: {
          status: axiosError.response?.status,
          data: axiosError.response?.data ?? axiosError.message,
        },
      };
    }
  };

export const api = createApi({
  reducerPath: "api",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["Auth", "User", "Organization", "ApiKey", "Credential", "AuditLog", "Workflow", "Task", "Tool", "Approval", "Report", "Settings", "Health", "Chat"],
  endpoints: () => ({}),
});
