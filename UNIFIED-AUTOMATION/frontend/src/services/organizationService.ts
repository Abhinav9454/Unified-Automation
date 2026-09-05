import { api } from "./api";
import type { ApiResponse } from "../types/api";
import type { Organization, OrganizationFormValues } from "../types/organization";

export const organizationsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getOrganizations: builder.query<ApiResponse<Organization[]>, void>({
      query: () => ({ url: "/organizations" }),
      providesTags: ["Organization"],
    }),
    createOrganization: builder.mutation<ApiResponse<Organization>, OrganizationFormValues>({
      query: (body) => ({ url: "/organizations", method: "POST", data: body }),
      invalidatesTags: ["Organization"],
    }),
    updateOrganization: builder.mutation<ApiResponse<Organization>, { id: number; payload: OrganizationFormValues }>({
      query: ({ id, payload }) => ({ url: `/organizations/${id}`, method: "PUT", data: payload }),
      invalidatesTags: ["Organization", "User"],
    }),
    deleteOrganization: builder.mutation<ApiResponse<null>, number>({
      query: (id) => ({ url: `/organizations/${id}`, method: "DELETE" }),
      invalidatesTags: ["Organization"],
    }),
  }),
});

export const {
  useCreateOrganizationMutation,
  useDeleteOrganizationMutation,
  useGetOrganizationsQuery,
  useUpdateOrganizationMutation,
} = organizationsApi;
