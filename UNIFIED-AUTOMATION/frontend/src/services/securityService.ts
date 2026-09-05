import type { ApiResponse } from "../types/api";
import type { AuditLog, Credential, CredentialCreateRequest, WorkspaceInvite, WorkspaceInviteRequest } from "../types/security";
import { api } from "./api";

export const securityApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCredentials: builder.query<ApiResponse<Credential[]>, void>({
      query: () => ({ url: "/credentials" }),
      providesTags: ["Credential"],
    }),
    createCredential: builder.mutation<ApiResponse<Credential>, CredentialCreateRequest>({
      query: (data) => ({ url: "/credentials", method: "POST", data }),
      invalidatesTags: ["Credential"],
    }),
    revokeCredential: builder.mutation<ApiResponse<Credential>, number>({
      query: (id) => ({ url: `/credentials/${id}`, method: "DELETE" }),
      invalidatesTags: ["Credential"],
    }),
    getAuditLogs: builder.query<ApiResponse<AuditLog[]>, void>({
      query: () => ({ url: "/audit-logs" }),
      providesTags: ["AuditLog"],
    }),
    getWorkspaceInvites: builder.query<ApiResponse<WorkspaceInvite[]>, void>({
      query: () => ({ url: "/invites" }),
      providesTags: ["AuditLog"],
    }),
    createWorkspaceInvite: builder.mutation<ApiResponse<WorkspaceInvite>, WorkspaceInviteRequest>({
      query: (data) => ({ url: "/invites", method: "POST", data }),
      invalidatesTags: ["AuditLog"],
    }),
    revokeWorkspaceInvite: builder.mutation<ApiResponse<WorkspaceInvite>, number>({
      query: (id) => ({ url: `/invites/${id}`, method: "DELETE" }),
      invalidatesTags: ["AuditLog"],
    }),
  }),
});

export const {
  useCreateCredentialMutation,
  useCreateWorkspaceInviteMutation,
  useGetAuditLogsQuery,
  useGetCredentialsQuery,
  useGetWorkspaceInvitesQuery,
  useRevokeCredentialMutation,
  useRevokeWorkspaceInviteMutation,
} = securityApi;
