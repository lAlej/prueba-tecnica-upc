import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const pnpmCmd = isWindows ? 'pnpm.cmd' : 'pnpm';

const processes = [
  { name: 'API', color: '\x1b[36m', args: ['--dir', 'backend', 'start:dev'] },
  { name: 'WEB', color: '\x1b[35m', args: ['--dir', 'frontend', 'dev'] },
];

const resetColor = '\x1b[0m';
const children = [];

function prefixLines(stream, label, color, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`${color}[${label}]${resetColor} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer) {
      target.write(`${color}[${label}]${resetColor} ${buffer}\n`);
    }
  });
}

function shutdown(exitCode = 0) {
  for (const child of children) {
    if (!child.killed && child.pid) {
      if (isWindows) {
        spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
          stdio: 'ignore',
        });
      } else {
        child.kill('SIGTERM');
      }
    }
  }
  process.exit(exitCode);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

for (const proc of processes) {
  const child = spawn(pnpmCmd, proc.args, {
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: isWindows,
  });

  prefixLines(child.stdout, proc.name, proc.color, process.stdout);
  prefixLines(child.stderr, proc.name, proc.color, process.stderr);

  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`${proc.color}[${proc.name}]${resetColor} exited with code ${code}`);
      shutdown(code);
    }
  });

  children.push(child);
}
