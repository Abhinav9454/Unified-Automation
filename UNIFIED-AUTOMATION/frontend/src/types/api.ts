export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
};

export type LoginPayload = {
  username: string;
  password: string;
};

export type RegisterPayload = {
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  organizationName?: string;
  organizationSlug?: string;
  inviteToken?: string;
};

export type RefreshTokenPayload = {
  refreshToken: string;
};

export type PaginationParams = {
  page?: number;
  size?: number;
};
