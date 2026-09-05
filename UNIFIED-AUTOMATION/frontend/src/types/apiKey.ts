export type ApiKey = {
  id: number;
  organizationId: number;
  organizationName: string;
  name: string;
  keyPrefix: string;
  active: boolean;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  createdAt?: string;
};

export type ApiKeyCreatePayload = {
  name: string;
  expiresAt?: string | null;
};

export type ApiKeyCreated = {
  apiKey: ApiKey;
  plainTextKey: string;
};
