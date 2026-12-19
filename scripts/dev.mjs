import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = process.cwd();
const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const venvPython = isWindows
  ? resolve(rootDir, 'analytics', '.venv', 'Scripts', 'python.exe')
  : resolve(rootDir, 'analytics', '.venv', 'bin', 'python');

const services = [
  {
    name: 'backend',
    color: '\x1b[36m',
    command: npmCmd,
    args: ['run', 'dev'],
    cwd: resolve(rootDir, 'backend'),
    required: true
  },
  {
    name: 'frontend',
    color: '\x1b[32m',
    command: npmCmd,
    args: ['run', 'dev'],
    cwd: resolve(rootDir, 'frontend'),
    required: true
  }
];

if (existsSync(venvPython)) {
  services.unshift({
    name: 'analytics',
    color: '\x1b[35m',
    command: venvPython,
    args: ['-m', 'uvicorn', 'app.main:app', '--port', '8001'],
    cwd: resolve(rootDir, 'analytics'),
    required: false
  });
} else {
  console.log(
    '\x1b[33m[analytics]\x1b[0m Ambiente virtual Python não encontrado em analytics/.venv. O backend usará o fallback local de insights.'
  );
}

const reset = '\x1b[0m';
const children = [];
let shuttingDown = false;

function pipeWithPrefix(stream, prefix, color, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`${color}[${prefix}]${reset} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`${color}[${prefix}]${reset} ${buffer}\n`);
    }
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (!child.killed) {
      if (isWindows && child.pid) {
        spawn('taskkill', ['/pid', String(child.pid), '/f', '/t'], { stdio: 'ignore' });
      } else {
        child.kill('SIGTERM');
      }
    }
  }

  setTimeout(() => process.exit(exitCode), 300);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

for (const svc of services) {
  const child = spawn(svc.command, svc.args, {
    cwd: svc.cwd,
    shell: isWindows && svc.command.endsWith('.cmd'),
    env: process.env
  });

  children.push(child);

  if (child.stdout) pipeWithPrefix(child.stdout, svc.name, svc.color, process.stdout);
  if (child.stderr) pipeWithPrefix(child.stderr, svc.name, svc.color, process.stderr);

  child.on('exit', (code) => {
    if (shuttingDown) return;
    if (svc.required && code !== 0) {
      console.error(`${svc.color}[${svc.name}]${reset} encerrou com código ${code}. Finalizando...`);
      shutdown(code ?? 1);
    } else if (!svc.required && code !== 0) {
      console.warn(
        `${svc.color}[${svc.name}]${reset} encerrou com código ${code}. O backend continuará com fallback local.`
      );
    }
  });
}
