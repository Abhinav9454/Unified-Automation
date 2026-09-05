import { api } from "./api";

export type HealthResponse = {
  status: "UP" | "DOWN" | "OUT_OF_SERVICE" | "UNKNOWN";
};

export const healthApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getBackendHealth: builder.query<HealthResponse, void>({
      query: () => ({ url: "/actuator/health" }),
      providesTags: ["Health"],
    }),
  }),
});

export const { useGetBackendHealthQuery } = healthApi;
