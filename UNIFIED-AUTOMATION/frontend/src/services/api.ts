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
  withCredentials: true,
});

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

const axiosBaseQuery =
  (): BaseQueryFn<AxiosArgs, unknown, { status?: number; data?: unknown }> =>
  async (args, api) => {
    const state = api.getState() as RootState;
    const token = state.auth.accessToken || localStorage.getItem("accessToken");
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
        if (!isRefreshing) {
          isRefreshing = true;
          refreshPromise = (async () => {
            const refreshToken =
              (api.getState() as RootState).auth.refreshToken || localStorage.getItem("refreshToken");
            if (!refreshToken) {
              api.dispatch(logout());
              localStorage.removeItem("accessToken");
              localStorage.removeItem("refreshToken");
              localStorage.removeItem("user");
              if (typeof window !== "undefined") {
                const next = encodeURIComponent(window.location.pathname + window.location.search);
                window.location.href = `/login?next=${next}`;
              }
              return null;
            }

            try {
              const refreshResponse = await axios.post<ApiResponse<JwtUserPayload>>("/api/auth/refresh-token", {
                refreshToken,
              });
              const data = refreshResponse.data.data;
              api.dispatch(setCredentials(data));
              localStorage.setItem("accessToken", data.accessToken);
              if (data.refreshToken) {
                localStorage.setItem("refreshToken", data.refreshToken);
              }
              return data.accessToken;
            } catch {
              api.dispatch(logout());
              localStorage.removeItem("accessToken");
              localStorage.removeItem("refreshToken");
              localStorage.removeItem("user");
              if (typeof window !== "undefined") {
                const next = encodeURIComponent(window.location.pathname + window.location.search);
                window.location.href = `/login?next=${next}`;
              }
              return null;
            } finally {
              isRefreshing = false;
              refreshPromise = null;
            }
          })();
        }

        const newAccessToken = await refreshPromise;
        if (newAccessToken) {
          const retried = await axiosInstance({
            url: args.url,
            method: args.method ?? "GET",
            data: args.data,
            params: args.params,
            headers: {
              Authorization: `Bearer ${newAccessToken}`,
            },
          });
          return { data: retried.data };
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
