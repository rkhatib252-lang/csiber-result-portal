const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'CommonJS', moduleResolution: 'Node' } });
const { createToken, verifyToken, getCookieOptions } = require('../lib/auth.ts');

test('JWT security regression checks', async (t) => {
  const original = process.env.AUTH_SECRET;
  try {
    process.env.AUTH_SECRET = randomBytes(32).toString('hex');
    const token = await createToken({ sub: 'synthetic-user', role: 'STUDENT', prn: 'DEMO001' });
    await t.test('valid token round trip', async () => {
      assert.equal((await verifyToken(token))?.sub, 'synthetic-user');
    });
    await t.test('modified token rejected', async () => {
      const parts = token.split('.');
      parts[2] = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1);
      assert.equal(await verifyToken(parts.join('.')), null);
    });
    await t.test('missing subject rejected', async () => {
      assert.equal(await verifyToken(await createToken({ role: 'STUDENT' })), null);
    });
    await t.test('rotated secret rejects old token', async () => {
      process.env.AUTH_SECRET = randomBytes(32).toString('hex');
      assert.equal(await verifyToken(token), null);
    });
    await t.test('weak or missing secret rejected', async () => {
      process.env.AUTH_SECRET = 'short';
      await assert.rejects(createToken({ sub: 'synthetic-user' }));
      delete process.env.AUTH_SECRET;
      await assert.rejects(createToken({ sub: 'synthetic-user' }));
    });
    await t.test('cookie protections', () => {
      assert.equal(getCookieOptions().httpOnly, true);
      assert.equal(getCookieOptions().sameSite, 'lax');
    });
  } finally {
    if (original === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = original;
  }
});
