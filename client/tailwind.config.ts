import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Config } from 'tailwindcss';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Absolute paths so content globs resolve correctly regardless of the
// process's working directory when the dev server is launched.
export default {
  content: [path.join(__dirname, 'index.html'), path.join(__dirname, 'src/**/*.{ts,tsx}')],
  theme: {
    extend: {
      colors: {
        // Black/red/white brand from the Virelo wordmark.
        brand: {
          DEFAULT: '#E42313',
          50: '#FDECEA',
          100: '#FBD9D5',
          200: '#F5AEA4',
          300: '#EF8373',
          400: '#E95742',
          500: '#E42313',
          600: '#B91C0F',
          700: '#8C150B',
          800: '#5F0E08',
          900: '#330705',
        },
        ink: {
          DEFAULT: '#0B0B0C',
          50: '#F5F5F6',
          100: '#E5E5E7',
          200: '#C7C7CB',
          300: '#A0A0A6',
          400: '#71717A',
          500: '#4C4C53',
          600: '#38383D',
          700: '#28282C',
          800: '#18181B',
          900: '#0B0B0C',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11, 11, 12, 0.06), 0 1px 8px rgba(11, 11, 12, 0.05)',
      },
    },
  },
  plugins: [],
} satisfies Config;
