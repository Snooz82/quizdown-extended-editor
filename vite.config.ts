import { fileURLToPath } from 'node:url';
import { readFile, writeFile, readdir, mkdir } from 'node:fs';
import path from 'node:path';
import { defineConfig, type PluginOption, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const routeBase = '/__quiz-editor';

const resolveQuizzesDir = () => {
  const envDir = process.env.QUIZDOWN_QUIZZES_DIR;
  if (envDir) return path.resolve(envDir);
  return path.resolve(__dirname, 'public', 'quizzes');
};

const quizzesDir = resolveQuizzesDir();

function collectFiles(dir: string, base: string, out: string[] = []): Promise<string[]> {
  return new Promise((resolve, reject) => {
    readdir(dir, { withFileTypes: true }, async (err, entries) => {
      if (err) {
        if (err.code === 'ENOENT') return resolve([]);
        return reject(err);
      }
      try {
        for (const entry of entries) {
          const full = path.join(dir, entry.name);
          const rel = path.relative(base, full).split(path.sep).join('/');
          if (entry.isDirectory()) {
            await collectFiles(full, base, out);
          } else {
            out.push(rel);
          }
        }
        resolve(out);
      } catch (e) {
        reject(e);
      }
    });
  });
}

const quizEditorPlugin: PluginOption = {
  name: 'quiz-editor-dev-endpoints',
  configureServer(server: ViteDevServer) {
    server.middlewares.use((req, res, next) => {
      if (!req.url) return next();

      const serveQuizFile = (relativePath: string) => {
        const safePath = path.normalize(relativePath).replace(/^\.\/+/, '');
        const filePath = path.join(quizzesDir, safePath);
        if (!filePath.startsWith(quizzesDir)) {
          res.statusCode = 404;
          return res.end('File not allowed');
        }
        readFile(filePath, 'utf8', (err, data) => {
          if (err) {
            res.statusCode = err.code === 'ENOENT' ? 404 : 500;
            return res.end(err.code === 'ENOENT' ? 'File not found' : 'Unable to read file');
          }
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          return res.end(data);
        });
      };

      const ensureDir = (dirPath: string, cb: (err?: NodeJS.ErrnoException | null) => void) => {
        mkdir(dirPath, { recursive: true }, cb);
      };

      if (req.url.startsWith('/quizzes/')) {
        const matchQuiz = req.url.match(/^\/quizzes\/(.+)$/);
        if (!matchQuiz) return next();
        return serveQuizFile(matchQuiz[1]);
      }

      if (!req.url.startsWith(routeBase)) return next();

      const url = req.url.replace(routeBase, '');

      if (url === '/list' && req.method === 'GET') {
        ensureDir(quizzesDir, (mkErr) => {
          if (mkErr) {
            res.statusCode = 500;
            return res.end('Unable to prepare directory');
          }
          collectFiles(quizzesDir, quizzesDir)
            .then((files) => {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ files }));
            })
            .catch(() => {
              res.statusCode = 500;
              res.end('Unable to list files');
            });
        });
        return;
      }

      const match = url.match(/^\/quizzes\/(.+)$/);
      if (!match) return next();
      const filename = match[1];
      const safePath = path.normalize(filename).replace(/^\.\/+/, '');
      const filePath = path.join(quizzesDir, safePath);
      if (!filePath.startsWith(quizzesDir)) {
        res.statusCode = 404;
        return res.end('File not allowed');
      }

      const ensureFileDir = (cb: (err?: NodeJS.ErrnoException | null) => void) => {
        const dir = path.dirname(filePath);
        mkdir(dir, { recursive: true }, cb);
      };

      if (req.method === 'GET') {
        readFile(filePath, 'utf8', (err, data) => {
          if (err) {
            res.statusCode = err.code === 'ENOENT' ? 404 : 500;
            return res.end(err.code === 'ENOENT' ? 'File not found' : 'Unable to read file');
          }
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          return res.end(data);
        });
        return;
      }

      if (req.method === 'POST' || req.method === 'PUT') {
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          ensureFileDir((mkErr) => {
            if (mkErr) {
              res.statusCode = 500;
              return res.end('Unable to prepare directory');
            }
            writeFile(filePath, body, 'utf8', (err) => {
              if (err) {
                res.statusCode = 500;
                return res.end('Unable to save file');
              }
              res.setHeader('Content-Type', 'application/json');
              return res.end(JSON.stringify({ ok: true }));
            });
          });
        });
        return;
      }

      return next();
    });
  },
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), quizEditorPlugin],
  server: {
    port: 4173,
  },
});
