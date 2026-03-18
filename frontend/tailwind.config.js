/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0a0e1a',
          800: '#0d1424',
          700: '#111827',
          600: '#1a2235',
        },
        amber: {
          DEFAULT: '#f59e0b',
          dim: '#92400e',
        },
        'emerald-live': '#10b981',
        'rail-upi': '#3b82f6',
        'rail-neft': '#8b5cf6',
        'rail-rtgs': '#f59e0b',
        'rail-imps': '#10b981',
        'rail-nach': '#ef4444',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
};

