import type { ConfigFile } from "@rtk-query/codegen-openapi";

const config: ConfigFile = {
  schemaFile: "http://localhost:8080/api/api-docs",
  apiFile: "./src/services/api.ts",
  apiImport: "api",
  outputFile: "./src/services/generatedApi.ts",
  exportName: "generatedApi",
  hooks: true,
};

export default config;
