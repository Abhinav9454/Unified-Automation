import { api } from "./api";
import type { ApiResponse } from "../types/api";
import type { User, UserFormValues, RoleName } from "../types/user";

export const usersApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<ApiResponse<User[]>, void>({
      query: () => ({ url: "/users" }),
      providesTags: ["User"],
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
  useAssignRoleMutation,
  useCreateUserMutation,
  useDeleteUserMutation,
  useGetUsersQuery,
  useRemoveRoleMutation,
  useUpdateCurrentUserMutation,
  useUpdateUserMutation,
} = usersApi;
