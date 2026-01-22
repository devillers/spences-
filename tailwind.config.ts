import type { Config } from "tailwindcss"

export default {
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background) / <alpha-value>)",
        foreground: "hsl(var(--foreground) / <alpha-value>)",
        card: "hsl(var(--card) / <alpha-value>)",
        "card-foreground": "hsl(var(--card-foreground) / <alpha-value>)",
        muted: "hsl(var(--muted) / <alpha-value>)",
        "muted-foreground": "hsl(var(--muted-foreground) / <alpha-value>)",
        border: "hsl(var(--border) / <alpha-value>)",
        input: "hsl(var(--input) / <alpha-value>)",
        "brand-1": "hsl(var(--brand-1) / <alpha-value>)",
        "brand-1-foreground": "hsl(var(--brand-1-foreground) / <alpha-value>)",
        "brand-2": "hsl(var(--brand-2) / <alpha-value>)",
        "brand-2-foreground": "hsl(var(--brand-2-foreground) / <alpha-value>)",
        "brand-3": "hsl(var(--brand-3) / <alpha-value>)",
        "brand-3-foreground": "hsl(var(--brand-3-foreground) / <alpha-value>)",
        "brand-4": "hsl(var(--brand-4) / <alpha-value>)",
        "brand-4-foreground": "hsl(var(--brand-4-foreground) / <alpha-value>)",
        "brand-5": "hsl(var(--brand-5) / <alpha-value>)",
        "brand-5-foreground": "hsl(var(--brand-5-foreground) / <alpha-value>)",
        primary: "hsl(var(--primary) / <alpha-value>)",
        "primary-foreground": "hsl(var(--primary-foreground) / <alpha-value>)",
        success: "hsl(var(--success) / <alpha-value>)",
        "success-foreground": "hsl(var(--success-foreground) / <alpha-value>)",
        warning: "hsl(var(--warning) / <alpha-value>)",
        "warning-foreground": "hsl(var(--warning-foreground) / <alpha-value>)",
        danger: "hsl(var(--danger) / <alpha-value>)",
        "danger-foreground": "hsl(var(--danger-foreground) / <alpha-value>)"
      },
      borderRadius: {
        xl: "var(--radius-xl)",
        "2xl": "var(--radius-2xl)"
      },
      boxShadow: {
        soft: "0 1px 2px 0 rgb(0 0 0 / 0.06), 0 8px 24px -16px rgb(0 0 0 / 0.25)"
      }
    }
  },
  plugins: []
} satisfies Config
