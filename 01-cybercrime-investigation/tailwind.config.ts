import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#060b16",
          900: "#0a1224",
          850: "#0f1a33",
          800: "#142242",
          700: "#1d315c",
          600: "#28427a",
        },
        brass: {
          300: "#f0d38a",
          400: "#e2b857",
          500: "#c99a2e",
          600: "#a67c1e",
        },
        cyber: {
          400: "#38bdf8",
          500: "#0ea5e9",
          600: "#0284c7",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-sans-en)",
          "var(--font-sans-ta)",
          "Noto Sans Tamil",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        tamil: [
          "var(--font-sans-ta)",
          "Noto Sans Tamil",
          "var(--font-sans-en)",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "var(--font-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Consolas",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
