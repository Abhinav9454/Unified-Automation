export type RoleName = "ROLE_USER" | "ROLE_ADMIN";

export type User = {
  id: number;
  username: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  organizationId: number;
  organizationName: string;
  organizationSlug: string;
  enabled: boolean;
  approvalStatus?: "PENDING" | "APPROVED" | "REJECTED";
  roles: RoleName[];
  createdAt?: string;
  updatedAt?: string;
};

export type JwtUserPayload = {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  accessTokenExpiresInMs: number;
  refreshTokenExpiresInMs: number;
  user: User;
};

export type UserFormValues = {
  username: string;
  email: string;
  password?: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  organizationId?: number;
  enabled?: boolean;
  roleNames?: RoleName[];
};
