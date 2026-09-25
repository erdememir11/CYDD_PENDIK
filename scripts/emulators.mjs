import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { resolve, delimiter } from 'node:path';
const env = { ...process.env };
delete env.DEBUG;
const javaRoot = resolve('.tools/java');
if (existsSync(javaRoot)) {
  const folder = readdirSync(javaRoot).find(
    (n) =>
      existsSync(resolve(javaRoot, n, 'bin/java.exe')) ||
      existsSync(resolve(javaRoot, n, 'bin/java')),
  );
  if (folder) {
    env.JAVA_HOME = resolve(javaRoot, folder);
    const pathKey = Object.keys(env).find((key) => key.toLowerCase() === 'path');
const currentPath = pathKey ? env[pathKey] : '';
if (pathKey) delete env[pathKey];
env.PATH = `${resolve(env.JAVA_HOME, 'bin')}${delimiter}${currentPath}`;
  }
}
const test = process.argv[2] === 'test';
const args = [
  resolve('node_modules/firebase-tools/lib/bin/firebase.js'),
  test ? 'emulators:exec' : 'emulators:start',
  '--only',
  'firestore,auth',
  '--project',
  'demo-cydd-pendik',
];
if (test) args.push('node node_modules/vitest/vitest.mjs run tests/rules.test.ts');
const child = spawn(process.execPath, args, { stdio: 'inherit', env });
child.on('exit', (code) => process.exit(code ?? 1));
child.on('error', (err) => {
  console.error(err.message);
  process.exit(1);
});
