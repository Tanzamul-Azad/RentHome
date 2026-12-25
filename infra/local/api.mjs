/*
 * The API on Windows without Docker: PostgreSQL 16 with PostGIS, and Django, from one folder.
 *
 *   pnpm api:setup     download, create the database, load the sample people and places (once)
 *   pnpm api           run it on http://localhost:8000; Ctrl+C stops it and the database
 *   pnpm api:jobs      the same, with the background worker (needs Redis, or Memurai on Windows)
 *   pnpm api:test      the same as `pnpm api`, on a new database with only the sample data, for the
 *                      browser tests: what they sign up, list and report never reaches yours
 *   pnpm api:stop      stop the database if a window was closed without Ctrl+C
 *   pnpm api:check     what CI runs: format, lint, types, migrations, schema, tests
 *   pnpm api:manage …  any manage.py command, for example `pnpm api:manage make_admin <email>`
 *
 * Everything lives in BHARAGHOR_LOCAL (default: a `bharaghor-local` folder on the drive that holds
 * the repository). Delete that folder to undo the setup. Values here are for local synthetic data.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  rmSync,
} from 'node:fs';
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { delimiter, join, parse, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { parseEnv } from 'node:util';

const repo = resolve(import.meta.dirname, '../..');
const home = process.env.BHARAGHOR_LOCAL ?? join(parse(repo).root, 'bharaghor-local');
const pg = join(home, 'pgsql');
const data = join(home, 'data');
const venv = join(home, 'venv');
const api = join(repo, 'apps/api');
const python = join(venv, 'Scripts/python.exe');
const tool = (name) => join(pg, 'bin', `${name}.exe`);

// Not 5432, so this and the Docker stack can both be installed.
const PORT = 5433;
const REDIS = 'redis://127.0.0.1:6379/5';
const REDIS_TESTS = 'redis://127.0.0.1:6379/6';
const login = 'renthome:renthome@127.0.0.1';

const downloads = [
  {
    name: 'PostgreSQL 16.11 (324 MB)',
    file: 'postgresql.zip',
    url: 'https://get.enterprisedb.com/postgresql/postgresql-16.11-1-windows-x64-binaries.zip',
    sha256: '3761aee1252a2083679020b5dc79c75df2d567eea708a2cbb9f6ff5402e27101',
    // The archive also holds pgAdmin and the manual, which nothing here uses.
    parts: ['pgsql/bin', 'pgsql/lib', 'pgsql/share'],
  },
  {
    name: 'PostGIS 3.7 (84 MB)',
    file: 'postgis.zip',
    url: 'https://download.osgeo.org/postgis/windows/pg16/postgis-bundle-pg16-3.7.0x64.zip',
    sha256: 'd7e6f505f44e8ae1668a87b79104713fe39fe8ef3dbb4cee5ece9b32874a654a',
    parts: [],
  },
];

// Keys for real services (Google sign-in, an email sender). The local values below win over it.
const keys = join(api, '.env');

const env = (extra = {}) => ({
  ...process.env,
  ...(existsSync(keys) ? parseEnv(readFileSync(keys, 'utf8')) : {}),
  PATH: [join(pg, 'bin'), process.env.PATH].join(delimiter),
  PYTHONUTF8: '1',
  PGPASSWORD: 'renthome',
  DJANGO_SETTINGS_MODULE: 'config.settings.dev',
  DJANGO_SECRET_KEY: 'local-development-only',
  DATABASE_URL: `postgis://${login}:${PORT}/renthome`,
  GDAL_LIBRARY_PATH: library('libgdal'),
  GEOS_LIBRARY_PATH: library('libgeos_c'),
  GDAL_DATA: join(pg, 'gdal-data'),
  PROJ_DATA: join(pg, 'share/contrib/postgis-3.7/proj'),
  MEDIA_ROOT: join(home, 'media'),
  // The same as infra/docker/compose.yaml: every sign-in code is 123456, with no wait between codes.
  SMS_BACKEND: 'console',
  AUTH_TEST_CODE: '123456',
  AUTH_RATE: '600/min',
  ASSISTANT_RATE: '600/min',
  AUTH_CODE_RESEND: '0',
  AUTH_CODES_PER_HOUR: '100',
  ...extra,
});

function library(prefix) {
  const bin = join(pg, 'bin');
  const found = existsSync(bin)
    ? readdirSync(bin).find((name) => name.startsWith(prefix) && name.endsWith('.dll'))
    : undefined;
  return found ? join(bin, found) : '';
}

function run(command, args, options = {}) {
  const done = spawnSync(command, args, { stdio: 'inherit', cwd: api, env: env(), ...options });
  if (done.error) throw done.error;
  if (done.status !== 0) throw new Error(`${command} ${args[0]} stopped with ${done.status}.`);
}
const manage = (args, extra) => run(python, ['manage.py', ...args], { env: env(extra) });

const isRunning = () =>
  spawnSync(tool('pg_ctl'), ['status', '-D', data], { stdio: 'ignore' }).status === 0;

function startDatabase() {
  if (isRunning()) return;
  run(tool('pg_ctl'), ['start', '-w', '-s', '-D', data, '-l', join(home, 'postgres.log')], {
    // The database keeps the handles it is given, so it gets none of this window's.
    stdio: 'ignore',
  });
}
function stopDatabase() {
  if (isRunning()) run(tool('pg_ctl'), ['stop', '-s', '-m', 'fast', '-D', data]);
}

function redisAnswers() {
  return new Promise((done) => {
    const socket = connect(6379, '127.0.0.1');
    const end = (answer) => {
      socket.destroy();
      done(answer);
    };
    socket.setTimeout(1000, () => end(false));
    socket.on('connect', () => socket.write('PING\r\n'));
    socket.on('data', (reply) => end(reply.toString().startsWith('+PONG')));
    socket.on('error', () => end(false));
  });
}

async function fetchArchive({ name, url, file, sha256 }) {
  const path = join(home, file);
  if (!existsSync(path)) {
    console.log(`Downloading ${name}`);
    const response = await fetch(url);
    if (!response.ok || !response.body) throw new Error(`${url} answered ${response.status}.`);
    await pipeline(Readable.fromWeb(response.body), createWriteStream(path));
  }
  const hash = createHash('sha256');
  await pipeline(createReadStream(path), hash);
  if (hash.digest('hex') !== sha256) {
    rmSync(path);
    throw new Error(`${name} is not the file this setup was written for. Nothing was installed.`);
  }
  return path;
}

async function installDatabase() {
  if (library('libgdal')) return;
  const [server, gis] = await Promise.all(downloads.map(fetchArchive));
  const tar = join(process.env.SystemRoot ?? 'C:/Windows', 'System32/tar.exe');
  run(tar, ['-xf', server, '-C', home, ...downloads[0].parts], { cwd: home });
  const unpacked = join(home, 'postgis');
  mkdirSync(unpacked, { recursive: true });
  run(tar, ['-xf', gis, '-C', unpacked, '--strip-components=1'], { cwd: home });
  for (const part of ['bin', 'lib', 'share', 'gdal-data'])
    cpSync(join(unpacked, part), join(pg, part), { recursive: true });
  // The bundle's main libcurl needs two libraries it does not ship; the copy for its desktop tools is
  // complete, and GDAL loads with it. Those tools are not used here.
  const tools = join(pg, 'bin/postgisgui');
  cpSync(join(tools, 'libcurl.dll'), join(pg, 'bin/libcurl.dll'));
  rmSync(tools, { recursive: true });
  for (const leftover of [server, gis, unpacked]) rmSync(leftover, { recursive: true });
}

function createDatabase() {
  if (existsSync(join(data, 'PG_VERSION'))) return;
  const secret = join(home, 'password.txt');
  writeFileSync(secret, 'renthome');
  run(tool('initdb'), [
    ...['-D', data, '-U', 'renthome', `--pwfile=${secret}`, '-A', 'scram-sha-256'],
    ...['-E', 'UTF8', '--locale=C', '--locale-provider=icu', '--icu-locale=en-US'],
  ]);
  rmSync(secret);
  // Small and local: this machine only, and little memory beside whatever else it is doing.
  appendFileSync(
    join(data, 'postgresql.conf'),
    [
      '',
      "listen_addresses = '127.0.0.1'",
      `port = ${PORT}`,
      'max_connections = 40',
      'shared_buffers = 64MB',
      'maintenance_work_mem = 32MB',
      'max_parallel_workers_per_gather = 0',
      '',
    ].join('\n'),
  );
  startDatabase();
  run(tool('createdb'), ['-h', '127.0.0.1', '-p', String(PORT), '-U', 'renthome', 'renthome']);
}

async function setup() {
  mkdirSync(home, { recursive: true });
  await installDatabase();
  run('uv', ['sync', '--frozen', '--python', '3.13'], {
    env: { ...process.env, UV_PROJECT_ENVIRONMENT: venv },
  });
  createDatabase();
  startDatabase();
  manage(['migrate', '--noinput']);
  manage(['seed_sample']);
  manage(['rebuild_search']);
  stopDatabase();
  console.log('Ready. Start it with: pnpm api');
}

/** The browser tests' own world: made anew each time, beside the one people work in. */
function testWorld() {
  const name = 'renthome_e2e';
  const at = ['-h', '127.0.0.1', '-p', String(PORT), '-U', 'renthome'];
  const media = join(home, 'media-e2e');
  startDatabase();
  run(tool('dropdb'), [...at, '--if-exists', '--force', name]);
  run(tool('createdb'), [...at, name]);
  rmSync(media, { recursive: true, force: true });
  const world = {
    DATABASE_URL: `postgis://${login}:${PORT}/${name}`,
    MEDIA_ROOT: media,
  };
  for (const step of ['migrate', 'seed_sample', 'rebuild_search']) manage([step], world);
  return world;
}

async function start({ jobs = false, tests = false }) {
  const redis = await redisAnswers();
  if (jobs && !redis) throw new Error('The worker needs Redis (or Memurai) on port 6379.');
  startDatabase();
  // Without a worker, background jobs (sign-in codes, alerts) run inside the request.
  const extra = {
    ...(redis ? { REDIS_URL: tests ? REDIS_TESTS : REDIS, CELERY_EAGER: jobs ? '' : '1' } : {}),
    ...(tests ? testWorld() : {}),
  };
  manage(['migrate', '--noinput'], extra);
  const children = [['manage.py', 'runserver', '127.0.0.1:8000']];
  if (jobs) {
    const celery = ['-m', 'celery', '-A', 'config'];
    // Windows has no fork, so the worker uses threads.
    children.push([...celery, 'worker', '--loglevel=INFO', '--pool=threads', '--concurrency=2']);
    children.push([...celery, 'beat', '--loglevel=INFO', '-s', join(home, 'beat-schedule')]);
  }
  const running = children.map((args) =>
    spawn(python, args, { cwd: api, env: env(extra), stdio: 'inherit' }),
  );
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    running.forEach((child) => child.kill());
    stopDatabase();
    process.exit();
  };
  ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'].forEach((signal) => process.on(signal, stop));
  running.forEach((child) => child.on('exit', stop));
}

function check() {
  const wasRunning = isRunning();
  startDatabase();
  const module = (...args) => run(python, ['-m', ...args]);
  try {
    module('ruff', 'format', '--check', '.');
    module('ruff', 'check', '.');
    module('mypy', '.');
    manage(['makemigrations', '--check', '--dry-run']);
    manage(['spectacular', '--validate', '--fail-on-warn', '--file', join(home, 'openapi.json')]);
    module('pytest', '-q', ...process.argv.slice(3));
  } finally {
    if (!wasRunning) stopDatabase();
  }
}

const commands = {
  setup,
  start: () => start({}),
  jobs: () => start({ jobs: true }),
  test: () => start({ tests: true }),
  stop: stopDatabase,
  check,
  manage() {
    startDatabase();
    manage(process.argv.slice(3));
  },
};
const command = commands[process.argv[2] ?? 'start'];
if (process.platform !== 'win32') {
  console.error('This setup is for Windows. Elsewhere use infra/docker/compose.yaml.');
  process.exit(1);
}
if (!command) {
  console.error(`Choose one of: ${Object.keys(commands).join(', ')}`);
  process.exit(1);
}
if (!['setup', undefined].includes(process.argv[2]) && !existsSync(python)) {
  console.error('Run `pnpm api:setup` first.');
  process.exit(1);
}
try {
  await command();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
