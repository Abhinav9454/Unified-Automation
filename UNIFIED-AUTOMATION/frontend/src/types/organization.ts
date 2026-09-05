export type Organization = {
  id: number;
  name: string;
  slug: string;
  domain?: string | null;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type OrganizationFormValues = {
  name: string;
  slug: string;
  domain?: string;
  active?: boolean;
};
