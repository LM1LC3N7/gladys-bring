// -----------------------------------------------------------------------------
// The client's sign-in against the fake Bring!: negative cache of a 401/403,
// masking of the API key on every path, the key kept off the client dump.
// -----------------------------------------------------------------------------

import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import { BringClient } from '../src/bring/api.js';
import { parseApiKey } from '../src/config.js';
import { bringState, installBring, json, USER } from './helpers/fakeBring.js';

const KEY = 'MyOwnBringKey0123456789abcdefXYZ';
const NOW = Date.parse('2026-10-14T08:00:00Z');
const MIN = 60_000;

let bring;
afterEach(() => bring?.restore());

function make({ state = bringState(), session, apiKey = KEY } = {}) {
  bring = installBring(state);
  const clock = { now: NOW };
  const client = new BringClient({
    email: 'user@example.com',
    password: 's3cret-pa55',
    session,
    apiKey,
    now: () => clock.now,
  });
  return { client, state, clock };
}

const logins = () => bring.count('POST', /bringauth$/);
const renewals = () => bring.count('POST', /bringauth\/token$/);

async function fails(promise) {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  return assert.fail('should have failed');
}

test('a 403 on the sign-in is cached: growing wait, no sign-in per read', async () => {
  const { client, state, clock } = make();
  state.login = () => json({ message: 'no' }, 403);
  assert.equal((await fails(client.lists())).code, 'forbidden');
  assert.equal(logins(), 1);
  // 20 reads within the first minute: the remembered error, no call.
  for (let i = 0; i < 20; i++) {
    clock.now += 2_000;
    assert.equal((await fails(client.lists())).code, 'forbidden');
  }
  assert.equal(logins(), 1);
  // 1 minute: one new attempt, then the wait doubles (2, 4, ... 30 minutes).
  clock.now = NOW; // the failed attempt's own time
  const waits = [];
  let delay = MIN;
  for (let step = 0; step < 7; step++) {
    waits.push(delay);
    const before = logins();
    clock.now += delay - 1;
    await fails(client.lists());
    assert.equal(logins(), before, `still waiting ${delay}`);
    clock.now += 1;
    await fails(client.lists());
    assert.equal(logins(), before + 1, `retried after ${delay}`);
    delay = Math.min(delay * 2, 30 * MIN);
  }
  assert.deepEqual(waits.slice(-3), [16 * MIN, 30 * MIN, 30 * MIN]);
  // Success resets: the next failure waits one minute again.
  clock.now += 30 * MIN;
  state.login = (s) => json(s.auth);
  await client.lists();
  assert.ok(logins() > 0);
  client.authorization = undefined;
  client.session = undefined;
  state.login = () => json({ message: 'no' }, 403);
  await fails(client.lists());
  const count = logins();
  clock.now += MIN;
  await fails(client.lists());
  assert.equal(logins(), count + 1);
});

test('a 403 on the renewal is cached too; the password is not sent in its place', async () => {
  const session = {
    email: 'user@example.com',
    uuid: USER,
    publicUuid: 'p',
    listUuid: 'l',
    refreshToken: 'refresh-token-0',
  };
  const { client, state, clock } = make({ session });
  state.renew = () => json({ message: 'no' }, 403);
  for (let i = 0; i < 5; i++) {
    assert.equal((await fails(client.lists())).code, 'forbidden');
    clock.now += 5_000;
  }
  assert.equal(renewals(), 1);
  assert.equal(logins(), 0);
});

test('the API key is masked, every occurrence, in the sign-in, the renewal and the translations', async () => {
  const echo = (status) => json({ message: `key ${KEY} then ${KEY} again` }, status);
  const session = {
    email: 'user@example.com',
    uuid: USER,
    publicUuid: 'p',
    listUuid: 'l',
    refreshToken: 'refresh-token-0',
  };
  const checks = {
    login: async () => {
      const { client, state } = make();
      state.login = () => echo(500);
      return fails(client.lists());
    },
    renew: async () => {
      const { client, state } = make({ session });
      state.renew = () => echo(500);
      return fails(client.lists());
    },
    articles: async () => {
      const { client, state } = make();
      state.articles['fr-FR'] = undefined;
      state.fail = (call) => (call.path.includes('/locale/') ? echo(500) : undefined);
      return fails(client.articles('fr-FR'));
    },
    call: async () => {
      const { client, state } = make();
      state.fail = (call) => (call.path.endsWith('/lists') ? echo(500) : undefined);
      return fails(client.lists());
    },
  };
  for (const [name, run] of Object.entries(checks)) {
    const err = await run();
    assert.equal(err.code, 'http_500', name);
    assert.ok(!err.message.includes(KEY), `${name}: key leaked`);
    assert.equal(err.message.split('***').length - 1, 2, `${name}: both occurrences masked`);
    bring.restore();
  }
});

test('a dump of the client never shows the API key', () => {
  const { client } = make();
  for (const dump of [JSON.stringify(client), inspect(client, { depth: 5 }), Object.keys(client)]) {
    assert.ok(!String(dump).includes(KEY));
  }
  assert.equal(client.headers()['X-BRING-API-KEY'], KEY);
});

test('the API key length limit is exactly 1024 characters, spaces included', () => {
  const key = 'a'.repeat(16);
  assert.equal(parseApiKey(key + ' '.repeat(1024 - 16)), key);
  assert.equal(parseApiKey(key + ' '.repeat(1025 - 16)), null);
});
