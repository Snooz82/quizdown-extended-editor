#!/usr/bin/env node
import { createServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

function parseArgs() {
  const args = process.argv.slice(2);
  let quizzesArg;
  let port = 4173;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--quizzes' && args[i + 1]) {
      quizzesArg = args[i + 1];
      i += 1;
    } else if (arg.startsWith('--port=')) {
      const maybe = Number(arg.split('=')[1]);
      if (!Number.isNaN(maybe)) port = maybe;
    } else if (arg === '--port' && args[i + 1]) {
      const maybe = Number(args[i + 1]);
      if (!Number.isNaN(maybe)) port = maybe;
      i += 1;
    }
  }

  return { quizzesArg, port };
}

async function main() {
  const { quizzesArg, port } = parseArgs();
  const quizzesDir = quizzesArg ? path.resolve(process.cwd(), quizzesArg) : path.resolve(process.cwd(), 'quizzes');
  process.env.QUIZDOWN_QUIZZES_DIR = quizzesDir;

  mkdirSync(quizzesDir, { recursive: true });

  console.log(`Quizdown Extended Live Editor`);
  console.log(`- quizzes directory: ${quizzesDir}`);
  console.log(`- port: ${port}`);

  try {
    const server = await createServer({
      root: projectRoot,
      server: { port },
      clearScreen: false,
    });

    await server.listen();
    server.printUrls();
  } catch (err) {
    console.error('Failed to start editor:', err);
    process.exit(1);
  }
}

main();
