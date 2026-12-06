import { useState } from "react";

export const APP_NAME = "SplitWatt";

export function LogoMark({ size = 28 }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="var(--primary)" />
      <path d="M14 30 32 15l18 15v19a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z" fill="var(--on-primary)" />
      <path
        d="M34.5 24 26 37h6l-2.5 10L38 34h-6z"
        fill="var(--ill-light)"
        stroke="var(--primary)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="brand">{APP_NAME}</span>
    </span>
  );
}

const THEMES = [
  { id: "ink", label: "Ink: navy, ivory and mint", colors: ["#1f2a44", "#fbf7f0", "#7fd8be"], meta: "#fbf7f0" },
  { id: "plum", label: "Plum: plum, shell and apricot", colors: ["#4a2545", "#fbf0ec", "#ffb37a"], meta: "#fbf0ec" },
  { id: "midnight", label: "Midnight: midnight, mist and lilac", colors: ["#1c1f2e", "#cfd3e0", "#b69cff"], meta: "#1c1f2e" },
];

// Switches between the three colour themes; the choice is remembered on this device.
export function ThemePicker() {
  const [current, setCurrent] = useState(() => document.documentElement.getAttribute("data-theme") || "ink");

  const choose = (theme) => {
    document.documentElement.setAttribute("data-theme", theme.id);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.meta);
    try {
      localStorage.setItem("theme", theme.id);
    } catch {}
    setCurrent(theme.id);
  };

  return (
    <span className="theme-picker" role="group" aria-label="Colour theme">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`swatch${current === t.id ? " is-current" : ""}`}
          style={{ background: `conic-gradient(${t.colors[0]} 0 50%, ${t.colors[2]} 50% 75%, ${t.colors[1]} 75%)` }}
          aria-label={t.label}
          aria-pressed={current === t.id}
          title={t.label}
          onClick={() => choose(t)}
        />
      ))}
    </span>
  );
}
