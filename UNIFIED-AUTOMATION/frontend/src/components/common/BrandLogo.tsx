import React from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../utils/constants";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  clickable?: boolean;
  to?: string;
  className?: string;
  style?: React.CSSProperties;
  theme?: "light" | "dark" | "auto";
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = "md",
  showSubtitle = true,
  clickable = true,
  to = ROUTES.home,
  className = "",
  style = {},
  theme = "auto",
}) => {
  const dimensions = {
    sm: { box: 32, rx: 9, bolt: 16, title: 15, sub: 10, gap: 10 },
    md: { box: 42, rx: 12, bolt: 22, title: 18, sub: 11.5, gap: 12 },
    lg: { box: 54, rx: 16, bolt: 28, title: 22, sub: 13, gap: 14 },
  }[size];

  const content = (
    <div
      className={`ua-brand-lockup ua-brand-${size} ${className}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: `${dimensions.gap}px`,
        textDecoration: "none",
        cursor: clickable ? "pointer" : "default",
        userSelect: "none",
        ...style,
      }}
    >
      {/* Iconic Purple Lightning Badge */}
      <div
        className="ua-brand-icon-box"
        style={{
          width: `${dimensions.box}px`,
          height: `${dimensions.box}px`,
          borderRadius: `${dimensions.rx}px`,
          background: "linear-gradient(135deg, #6366f1 0%, #7c3aed 55%, #8b5cf6 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          boxShadow: "0 8px 20px -3px rgba(99, 102, 241, 0.42), 0 2px 6px -1px rgba(124, 58, 237, 0.3)",
          transition: "transform 200ms ease, box-shadow 200ms ease",
        }}
      >
        <svg
          width={dimensions.bolt}
          height={dimensions.bolt}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ display: "block" }}
        >
          <path
            d="M13.5 2L4 13.5H11.5L9.5 22L19 10.5H11.5L13.5 2Z"
            fill="#ffffff"
            stroke="#ffffff"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Brand Typography */}
      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
        <span
          className="ua-brand-title"
          style={{
            fontSize: `${dimensions.title}px`,
            fontWeight: 800,
            letterSpacing: "-0.025em",
            color: theme === "dark" ? "#ffffff" : theme === "light" ? "#0f172a" : "var(--brand-heading-color, #0f172a)",
            fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          }}
        >
          Unified Automation
        </span>
        {showSubtitle && (
          <span
            className="ua-brand-subtitle"
            style={{
              fontSize: `${dimensions.sub}px`,
              fontWeight: 700,
              letterSpacing: "0.01em",
              color: "#6366f1",
              marginTop: "2px",
              fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            }}
          >
            Intelligent Orchestration Engine
          </span>
        )}
      </div>
    </div>
  );

  if (clickable) {
    return (
      <Link to={to} style={{ textDecoration: "none", color: "inherit" }}>
        {content}
      </Link>
    );
  }

  return content;
};
export default BrandLogo;
