/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: 'var(--primary)', sidebar: 'var(--sidebar)', accent: 'var(--accent)',
        background: 'var(--background)', surface: 'var(--surface)', foreground: 'var(--foreground)',
        border: 'var(--border)', muted: 'var(--muted)', success: 'var(--success)',
        warning: 'var(--warning)', danger: 'var(--danger)', info: 'var(--info)',
      },
      fontFamily: { sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
