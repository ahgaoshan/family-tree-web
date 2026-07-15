import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // 中式传统色彩
        vermilion: {
          DEFAULT: "#8B2500",
          light: "#A53014",
          dark: "#6B1C00",
        },
        ink: {
          DEFAULT: "#1A1A2E",
          light: "#2A2A3E",
          dark: "#0F0F1A",
        },
        "rice-paper": {
          DEFAULT: "#F5F0E8",
          light: "#FAFAF5",
          dark: "#E8E0D0",
        },
        bronze: {
          DEFAULT: "#B87333",
          light: "#D08842",
          dark: "#8C5626",
        },
        jade: "#00A86B",
        "indigo-blue": "#3F51B5",
        gold: {
          DEFAULT: "#D4AF37",
          light: "#E5C158",
          dark: "#A88628",
        },
        "cloud-white": "#FAFAF5",
        "ash-gray": "#6B7280",
        "pine-green": {
          DEFAULT: "#2D5016",
          mid: "#3A6B1E",
          light: "#5A9E3A",
        },
        // 主题变量（通过 CSS variables 支持明暗切换）
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
      },
      fontFamily: {
        serif: [
          "Noto Serif SC",
          "Source Han Serif CN",
          "STSong",
          "serif",
        ],
        sans: [
          "Noto Sans SC",
          "Source Han Sans CN",
          "PingFang SC",
          "system-ui",
          "sans-serif",
        ],
        brush: [
          "Ma Shan Zheng",
          "ZCOOL KuaiLe",
          "STXingkai",
          "cursive",
        ],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      backgroundImage: {
        "rice-paper-texture":
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' /%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='0.08'/%3E%3C/svg%3E\")",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "fade-in-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.5s ease-out",
        "fade-in-up": "fade-in-up 0.6s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
