/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#090A0D',
          900: '#090A0D',
          850: '#111318',
          800: '#111318',
          700: '#171A21',
          600: '#222630',
        },
        surface: {
          ground: 'var(--g-main)',
          card: 'var(--g-surface)',
          alt: 'var(--g-alt)',
          border: 'var(--border)',
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glow: 'none',
        card: '0 1px 2px rgba(0, 0, 0, 0.04)',
      },
    },
  },
  plugins: [],
};
