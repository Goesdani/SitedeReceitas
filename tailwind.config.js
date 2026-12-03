/** @type {import('tailwindcss').Config} */
module.exports = {
  // Analisa HTML e TypeScript dentro de /src para compilar apenas as classes utilizadas
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      // Tipografia editorial para interface e monoespaçada para métricas numéricas
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};