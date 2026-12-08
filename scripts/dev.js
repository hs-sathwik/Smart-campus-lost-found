import { spawn } from 'node:child_process';

const children = [];
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;

  for (const child of children) {
    if (child.exitCode === null) child.kill();
  }

  process.exitCode = code;
}

function start(command, args, name) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    cwd: process.cwd()
  });

  children.push(child);

  child.on('error', (error) => {
    console.error(`${name} error:`, error.message);
    stop(1);
  });

  child.on('exit', (code) => {
    if (!stopping) {
      console.log(`${name} stopped.`);
      stop(code ?? 1);
    }
  });
}

start(
  process.execPath,
  ['--env-file-if-exists=.env', 'server/index.js'],
  'Backend'
);

start(
  process.execPath,
  ['node_modules/vite/bin/vite.js'],
  'Frontend'
);

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
