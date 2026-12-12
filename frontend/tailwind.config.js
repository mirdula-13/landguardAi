/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        risk: {
          low: "#22c55e",
          moderate: "#eab308",
          high: "#f97316",
          veryhigh: "#ef4444",
          critical: "#991b1b",
        },
        command: {
          bg: "#0b0f14",
          panel: "#121821",
          border: "#232b36",
          text: "#e6edf3",
          muted: "#8b98a5",
        },
      },
    },
  },
  plugins: [],
};
