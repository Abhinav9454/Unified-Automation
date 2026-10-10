import React from "react";
import { Link } from "react-router-dom";
import { useAppSelector } from "../../store/hooks";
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
  const currentTheme = useAppSelector((state) => state.ui.theme);
  const isDark = theme === "dark" || (theme === "auto" && currentTheme === "dark");

  const dimensions = {
    sm: { box: 34, rx: 10, icon: 20, title: 15, sub: 10, gap: 10 },
    md: { box: 44, rx: 13, icon: 26, title: 18, sub: 11.5, gap: 12 },
    lg: { box: 54, rx: 16, icon: 32, title: 22, sub: 13, gap: 14 },
  }[size];

  const content = (
    <div
      className={`ua-brand-lockup ua-brand-${size} ${isDark ? "ua-brand-dark" : "ua-brand-light"} ${className}`}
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
      {/* Brand-New Quantum Hexagonal Nexus Insignia */}
      <div
        className="ua-brand-icon-box"
        style={{
          width: `${dimensions.box}px`,
          height: `${dimensions.box}px`,
          borderRadius: `${dimensions.rx}px`,
          background: isDark
            ? "linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #312e81 100%)"
            : "linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)",
          border: isDark
            ? "1px solid rgba(129, 140, 248, 0.45)"
            : "1px solid rgba(99, 102, 241, 0.3)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          boxShadow: isDark
            ? "0 0 24px -2px rgba(99, 102, 241, 0.55), 0 4px 12px rgba(0, 0, 0, 0.6)"
            : "0 8px 24px -4px rgba(79, 70, 229, 0.35), 0 2px 6px rgba(15, 23, 42, 0.15)",
          transition: "transform 200ms ease, box-shadow 200ms ease",
        }}
      >
        <svg
          width={dimensions.icon}
          height={dimensions.icon}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ display: "block" }}
        >
          <defs>
            <linearGradient id={`flow1_${size}`} x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38bdf8" />
              <stop offset="0.5" stopColor="#6366f1" />
              <stop offset="1" stopColor="#c084fc" />
            </linearGradient>
            <linearGradient id={`flow2_${size}`} x1="28" y1="4" x2="4" y2="28" gradientUnits="userSpaceOnUse">
              <stop stopColor="#c084fc" />
              <stop offset="0.5" stopColor="#818cf8" />
              <stop offset="1" stopColor="#22d3ee" />
            </linearGradient>
            <filter id={`spark_${size}`} x="10" y="10" width="12" height="12" filterUnits="userSpaceOnUse">
              <feGaussianBlur stdDeviation="1" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Outer Quantum Hexagonal Ring */}
          <path
            d="M16 4L27 10.5V21.5L16 28L5 21.5V10.5L16 4Z"
            stroke={`url(#flow1_${size})`}
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="rgba(99, 102, 241, 0.16)"
          />

          {/* Tri-Axial Kinetic Automation Conduits */}
          <path
            d="M16 8V16M16 16L9 20.5M16 16L23 20.5"
            stroke={`url(#flow2_${size})`}
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Glowing Quantum Core Spark */}
          <circle cx="16" cy="16" r="3.2" fill="#ffffff" filter={`url(#spark_${size})`} />
          <circle cx="16" cy="16" r="1.6" fill="#6366f1" />

          {/* Satellite Nodes */}
          <circle cx="27" cy="10.5" r="1.8" fill="#38bdf8" />
          <circle cx="5" cy="21.5" r="1.8" fill="#c084fc" />
          <circle cx="27" cy="21.5" r="1.8" fill="#818cf8" />
        </svg>
      </div>

      {/* Brand Wordmark Typography */}
      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
        <span
          className="ua-brand-title"
          style={{
            fontSize: `${dimensions.title}px`,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            color: isDark ? "#ffffff" : "#0f172a",
            fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            transition: "color 200ms ease",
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
              letterSpacing: "0.02em",
              color: isDark ? "#a5b4fc" : "#6366f1",
              marginTop: "2px",
              fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
              transition: "color 200ms ease",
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
