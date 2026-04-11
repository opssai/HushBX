import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#0a0a0a",
        foreground: "#ededed",
        card: "#121212",
        primary: {
          DEFAULT: "#3b82f6",
          dark: "#2563eb",
        },
        secondary: "#6b7280",
        accent: "#f59e0b",
      },
    },
  },
  plugins: [],
};
export default config;
