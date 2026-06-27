import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      colors: {
        ink: "#0b0f17",
        panel: "#121826",
        edge: "#1f2937",
        brand: { DEFAULT: "#6366f1", soft: "#818cf8" },
        ok: "#22c55e",
        warn: "#f59e0b",
        crit: "#ef4444",
      },
    },
  },
  plugins: [],
};

export default config;
