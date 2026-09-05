export type Credential = {
  id: number;
  name: string;
  provider: string;
  secretMask: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type CredentialCreateRequest = {
  name: string;
  provider: string;
  secret: string;
};

export type AuditLog = {
  id: number;
  actorUsername?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: string | null;
  createdAt?: string;
};

export type WorkspaceInvite = {
  id: number;
  email: string;
  roleName: string;
  status: "PENDING" | "REVOKED" | "ACCEPTED" | "EXPIRED";
  invitedByUsername?: string | null;
  inviteUrl: string;
  expiresAt?: string | null;
  createdAt?: string;
};

export type WorkspaceInviteRequest = {
  email: string;
  roleName: string;
};
