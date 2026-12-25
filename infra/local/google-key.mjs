/*
 * Puts the Google sign-in key in apps/api/.env, which git ignores, without showing it anywhere.
 *
 *   node infra/local/google-key.mjs "<the client_secret_….json file from Google Cloud>"
 *
 * Restart the API afterwards. The downloaded file is not needed any more; delete it.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const callback = '/api/v1/auth/social/google/callback';
const target = resolve(import.meta.dirname, '../../apps/api/.env');
const source = process.argv[2];

if (!source || !existsSync(source)) {
  console.error('Give the path of the JSON file downloaded from Google Cloud.');
  process.exit(1);
}
const client = JSON.parse(readFileSync(source, 'utf8')).web;
if (!client?.client_id || !client.client_secret) {
  console.error('This file holds no key for a web application.');
  process.exit(1);
}
if (!client.redirect_uris?.some((uri) => uri.endsWith(callback))) {
  console.error(`This key belongs to another app: it does not return to ${callback}.`);
  process.exit(1);
}
const kept = existsSync(target)
  ? readFileSync(target, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line && !/^GOOGLE_CLIENT_(ID|SECRET)=/.test(line))
  : [];
const lines = [
  ...kept,
  `GOOGLE_CLIENT_ID=${client.client_id}`,
  `GOOGLE_CLIENT_SECRET=${client.client_secret}`,
];
writeFileSync(target, `${lines.join('\n')}\n`, { mode: 0o600 });
console.log('Saved in apps/api/.env. Restart the API to use it.');
