import { Spin, Typography } from "antd";

type LoaderProps = {
  compact?: boolean;
  message?: string;
};

export function Loader({ compact = false, message = "Loading workspace..." }: LoaderProps) {
  return (
    <div className={`centered-loader${compact ? " centered-loader-compact" : ""}`}>
      <div className={`app-loader-shell${compact ? " app-loader-shell-compact" : ""}`}>
        <div className="app-loader-mark">UA</div>
        <Spin size={compact ? "default" : "large"} />
        <Typography.Text className="app-loader-copy">{message}</Typography.Text>
      </div>
    </div>
  );
}
