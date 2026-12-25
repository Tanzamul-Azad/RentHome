/*
 * Puts a key for the assistant in apps/api/.env, which git ignores, without showing it anywhere.
 *
 *   node infra/local/assistant-key.mjs           Google's Gemini, which has a free tier
 *   node infra/local/assistant-key.mjs openai    OpenAI, which is paid
 *
 * It asks for the key and hides what you paste. Make a free Gemini key at https://aistudio.google.com/apikey
 * first (docs/FOUNDER_SETUP.md, section 6). Restart the API afterwards.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [name, setting] =
  process.argv[2] === 'openai' ? ['OpenAI', 'OPENAI_API_KEY'] : ['Gemini', 'GEMINI_API_KEY'];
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
      // Something must show that the paste arrived, or people paste again.
      stdout.write(`\r\x1b[K${typed.length} characters received. Press Enter once.`);
    });
  });
}

/** The key once, when it was pasted several times in a row. */
const once = (text) => /^(.{20,}?)\1+$/.exec(text)?.[1] ?? text;

const key = once(await hidden(`Paste the ${name} key once and press Enter (it stays hidden): `));
if (!/^[\w.-]{20,}$/.test(key)) {
  console.error('That does not look like a key. Nothing was saved.');
  process.exit(1);
}
const kept = existsSync(target)
  ? readFileSync(target, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith(`${setting}=`))
  : [];
writeFileSync(target, `${[...kept, `${setting}=${key}`].join('\n')}\n`, { mode: 0o600 });
console.log('Saved in apps/api/.env. Restart the API to use it.');
