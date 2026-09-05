import * as Yup from "yup";

export const loginSchema = Yup.object({
  username: Yup.string().required("Username is required"),
  password: Yup.string().required("Password is required"),
});

export const registerSchema = Yup.object({
  username: Yup.string().required("Username is required"),
  email: Yup.string().email("Enter a valid email").required("Email is required"),
  password: Yup.string().min(6, "Password must be at least 6 characters").required("Password is required"),
  firstName: Yup.string().optional(),
  lastName: Yup.string().optional(),
  organizationName: Yup.string().optional(),
  organizationSlug: Yup.string()
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens")
    .optional(),
});

export const workflowSchema = Yup.object({
  name: Yup.string().required("Workflow name is required"),
  description: Yup.string().optional(),
});

export const profileSchema = Yup.object({
  email: Yup.string().email("Enter a valid email").required("Email is required"),
  firstName: Yup.string().optional(),
  lastName: Yup.string().optional(),
});
