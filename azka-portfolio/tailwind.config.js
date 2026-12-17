/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: '#05070b',
        panel: '#0a0f16',
        mint: '#5eead4',
        electric: '#38bdf8',
      },
      boxShadow: {
        glow: '0 0 40px -8px rgba(56, 189, 248, 0.45)',
      },
    },
  },
  plugins: [],
}
