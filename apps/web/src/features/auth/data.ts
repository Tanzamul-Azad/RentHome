import 'server-only';
import { cacheLife } from 'next/cache';
import { connection } from 'next/server';
import { signInMethods, SignInMethods, type SignInMethod } from '@findspace/contracts';
import { serverGet } from '@/lib/server-api';

async function read(): Promise<SignInMethod[]> {
  'use cache';
  cacheLife('minutes');
  return (await serverGet('/v1/auth/methods', SignInMethods)).methods;
}

/**
 * The ways to sign in that work right now, asked per visit and never baked in at build time. When
 * the API does not answer, every way is offered: trying one then says what is wrong.
 */
export async function findSignInMethods(): Promise<SignInMethod[]> {
  await connection();
  return read().catch(() => [...signInMethods]);
}
