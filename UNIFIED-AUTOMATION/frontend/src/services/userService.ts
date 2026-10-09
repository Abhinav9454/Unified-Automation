import { api } from "./api";
import type { ApiResponse } from "../types/api";
import type { User, UserFormValues, RoleName } from "../types/user";

export const usersApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<ApiResponse<User[]>, void>({
      query: () => ({ url: "/users" }),
      providesTags: ["User"],
    }),
    getPendingUsers: builder.query<ApiResponse<User[]>, void>({
      query: () => ({ url: "/users/pending" }),
      providesTags: ["User"],
    }),
    approveUser: builder.mutation<ApiResponse<User>, number>({
      query: (id) => ({ url: `/users/${id}/approve`, method: "POST" }),
      invalidatesTags: ["User", "Approval", "Auth"],
    }),
    rejectUser: builder.mutation<ApiResponse<User>, { id: number; reason?: string }>({
      query: ({ id, reason }) => ({
        url: `/users/${id}/reject`,
        method: "POST",
        data: reason ? { reason } : {},
      }),
      invalidatesTags: ["User", "Approval", "Auth"],
    }),
    createUser: builder.mutation<ApiResponse<User>, UserFormValues>({
      query: (body) => ({ url: "/users", method: "POST", data: body }),
      invalidatesTags: ["User"],
    }),
    updateUser: builder.mutation<ApiResponse<User>, { id: number; payload: UserFormValues }>({
      query: ({ id, payload }) => ({ url: `/users/${id}`, method: "PUT", data: payload }),
      invalidatesTags: ["User", "Auth"],
    }),
    updateCurrentUser: builder.mutation<ApiResponse<User>, UserFormValues>({
      query: (body) => ({ url: "/users/me", method: "PUT", data: body }),
      invalidatesTags: ["User", "Auth"],
    }),
    changePassword: builder.mutation<ApiResponse<null>, { currentPassword: string; newPassword: string }>({
      query: (body) => ({ url: "/users/me/change-password", method: "POST", data: body }),
      invalidatesTags: ["Auth"],
    }),
    deleteUser: builder.mutation<ApiResponse<null>, number>({
      query: (id) => ({ url: `/users/${id}`, method: "DELETE" }),
      invalidatesTags: ["User"],
    }),
    assignRole: builder.mutation<ApiResponse<User>, { id: number; roleName: RoleName }>({
      query: ({ id, roleName }) => ({ url: `/users/${id}/roles/${roleName}`, method: "POST" }),
      invalidatesTags: ["User"],
    }),
    removeRole: builder.mutation<ApiResponse<User>, { id: number; roleName: RoleName }>({
      query: ({ id, roleName }) => ({ url: `/users/${id}/roles/${roleName}`, method: "DELETE" }),
      invalidatesTags: ["User"],
    }),
  }),
});

export const {
  useApproveUserMutation,
  useAssignRoleMutation,
  useChangePasswordMutation,
  useCreateUserMutation,
  useDeleteUserMutation,
  useGetPendingUsersQuery,
  useGetUsersQuery,
  useRejectUserMutation,
  useRemoveRoleMutation,
  useUpdateCurrentUserMutation,
  useUpdateUserMutation,
} = usersApi;
