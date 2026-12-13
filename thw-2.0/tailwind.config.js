/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        thw: {
          bg: "#07060c",
          panel: "#12101c",
          line: "#242038",
          purple: "#a855f7",
          pink: "#ec4899",
          gold: "#fcd34d",
          cyan: "#22d3ee",
        },
      },
      fontFamily: {
        sans: ["Sora", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glass: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 60px rgba(0,0,0,.5)",
      },
    },
  },
  plugins: [],
};
