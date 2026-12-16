import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0F0F12",
          900: "#18181B",
          700: "#3F3F46",
          600: "#57534E",
          500: "#78716C",
          400: "#A8A29E"
        },
        ivory: "#FAF9F7",
        sand: "#F4F1EC",
        peach: "#FDF3EB",
        apricot: "#F8DEC9",
        hairline: "#EAE6E1",
        terracotta: {
          100: "#FDF3EB",
          200: "#FADBC4",
          400: "#E07343",
          500: "#D15B28",
          600: "#B84A1C"
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', "Georgia", "Cambria", "serif"],
        sans: [
          '"Plus Jakarta Sans"',
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "sans-serif"
        ],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"]
      }
    }
  },
  plugins: []
} satisfies Config;
