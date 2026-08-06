import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Point tailwindcss at the config file explicitly (absolute path) rather
// than relying on its default upward directory search, which starts from
// process.cwd() and can miss this config when the dev server is launched
// from outside the client folder.
export default {
  plugins: {
    tailwindcss: { config: path.join(__dirname, 'tailwind.config.ts') },
    autoprefixer: {},
  },
};
