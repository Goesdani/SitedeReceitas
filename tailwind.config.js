/** @type {import('tailwindcss').Config} */
module.exports = {
  // Controle manual de tema escuro via classe .dark no elemento <html>
  darkMode: "class",
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      // Design Tokens semânticos da identidade visual ChefIA
      colors: {
        chef: {
          canvas: "var(--chef-bg-canvas)",
          surface: "var(--chef-bg-surface)",
          border: "var(--chef-border)",
          accent: "var(--chef-accent)",
        },
      },
    },
  },
  plugins: [],
};