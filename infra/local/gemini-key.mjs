/*
 * Puts the assistant's Gemini key in apps/api/.env, which git ignores, without showing it anywhere.
 *
 *   node infra/local/gemini-key.mjs
 *
 * It asks for the key and hides what you paste. Make a free key at https://aistudio.google.com/apikey
 * first (docs/FOUNDER_SETUP.md, section 6). Restart the API afterwards.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const target = resolve(import.meta.dirname, '../../apps/api/.env');

function hidden(question) {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) {
    console.error('Run this in a terminal window.');
    process.exit(1);
  }
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding('utf8');
  return new Promise((done) => {
    let typed = '';
    stdin.on('data', (chunk) => {
      for (const key of chunk) {
        if (key === '\u0003') process.exit(1);
        if (key === '\r' || key === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdout.write('\n');
          done(typed.trim());
          return;
        }
        typed = key === '\u007f' || key === '\b' ? typed.slice(0, -1) : typed + key;
      }
    });
  });
}

const key = await hidden('Paste the Gemini key and press Enter (it stays hidden): ');
if (!/^[\w.-]{20,}$/.test(key)) {
  console.error('That does not look like a key. Nothing was saved.');
  process.exit(1);
}
const kept = existsSync(target)
  ? readFileSync(target, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith('GEMINI_API_KEY='))
  : [];
writeFileSync(target, `${[...kept, `GEMINI_API_KEY=${key}`].join('\n')}\n`, { mode: 0o600 });
console.log('Saved in apps/api/.env. Restart the API to use it.');
