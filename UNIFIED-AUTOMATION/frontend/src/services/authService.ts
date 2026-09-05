import { api } from "./api";
import type { ApiResponse, LoginPayload, RefreshTokenPayload, RegisterPayload } from "../types/api";
import type { JwtUserPayload, User } from "../types/user";

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<ApiResponse<JwtUserPayload>, LoginPayload>({
      query: (body) => ({ url: "/auth/login", method: "POST", data: body }),
      invalidatesTags: ["Auth"],
    }),
    register: builder.mutation<ApiResponse<JwtUserPayload>, RegisterPayload>({
      query: (body) => ({ url: "/auth/register", method: "POST", data: body }),
      invalidatesTags: ["Auth"],
    }),
    refreshToken: builder.mutation<ApiResponse<JwtUserPayload>, RefreshTokenPayload>({
      query: (body) => ({ url: "/auth/refresh-token", method: "POST", data: body }),
    }),
    getMe: builder.query<ApiResponse<User>, void>({
      query: () => ({ url: "/auth/me" }),
      providesTags: ["Auth"],
    }),
  }),
});

export const {
  useGetMeQuery,
  useLazyGetMeQuery,
  useLoginMutation,
  useRefreshTokenMutation,
  useRegisterMutation,
} = authApi;
