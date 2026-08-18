/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Триатлонная палитра: синий акцент в светлой теме, голубой — в тёмной
        accent: {
          DEFAULT: "#1565C0",
          light: "#1565C0",
          dark: "#4FC3F7",
        },
        surface: {
          light: "#FFFFFF",
          dark: "#121212",
        },
        card: {
          light: "#F5F7FA",
          dark: "#1E1E1E",
        },
        muted: {
          light: "#6B7280",
          dark: "#9CA3AF",
        },
        swim: "#00ACC1",
        bike: "#FB8C00",
        run: "#7CB342",
        danger: "#E53935",
      },
    },
  },
  plugins: [],
};
