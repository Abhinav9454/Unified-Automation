import dayjs from "dayjs";

export const formatDateTime = (value?: string | null) =>
  value ? dayjs(value).format("DD MMM YYYY, hh:mm A") : "-";

export const formatDuration = (value?: number | null) =>
  value == null ? "-" : `${value} ms`;

export const formatPercent = (value: number) => `${Math.round(value)}%`;
