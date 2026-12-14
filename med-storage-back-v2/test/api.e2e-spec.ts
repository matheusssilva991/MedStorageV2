import assert from 'node:assert/strict';
import { before, it } from 'node:test';
import { randomUUID } from 'node:crypto';
import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';

const baseUrl = process.env.MEDSTORAGE_TEST_URL;
const adminPassword = process.env.MEDSTORAGE_TEST_ADMIN_PASSWORD;
const jwtSecret = process.env.MEDSTORAGE_TEST_JWT_SECRET;

if (!baseUrl || !adminPassword || !jwtSecret) {
  throw new Error(
    'Execute bash docker/test-integration.sh para provisionar a API de teste.',
  );
}

const api = request(baseUrl);
const suffix = randomUUID().slice(0, 8);
const userPassword = 'Medstorage-Fixture@1';
const adminEmail = 'admin@example.test';

// Minimal valid 1x1 PNG buffer
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

let adminToken: string;
let adminId: string;

async function login(email: string, password: string) {
  const agent = request.agent(baseUrl);
  const res = await agent
    .post('/api/auth/login')
    .send({ email, password })
    .expect(201);
  return {
    agent,
    accessToken: res.body.accessToken as string,
    user: res.body.user as { id: string; email: string; role: string },
    cookies: res.headers['set-cookie'] as unknown as string[],
  };
}

before(async () => {
  const session = await login(adminEmail, adminPassword);
  adminToken = session.accessToken;
  adminId = session.user.id;
});

it('serves health check, frontend SPA security headers, and Swagger docs', async () => {
  const health = await api.get('/api/health').expect(200);
  assert.equal(health.body.status, 'ok');
  assert.equal(health.body.database, 'up');

  const home = await api.get('/').expect(200);
  assert.equal(home.headers['x-content-type-options'], 'nosniff');
  assert.equal(home.headers['x-frame-options'], 'SAMEORIGIN');
  assert.ok(home.headers['content-security-policy']);

  const swaggerJson = await api
    .get('/api/docs-json')
    .expect(200)
    .expect('Content-Type', /json/);
  const document = swaggerJson.body as OpenAPIObject;
  assert.equal(document.info.title, 'MedStorage V2');
  assert.ok(document.paths['/api/auth/login']);
  assert.ok(document.paths['/api/databases/{databaseId}/images']);
});

it('supports HttpOnly refresh token rotation, reuse detection, change-password, and logout', async () => {
  const email = `rot-${suffix}@example.test`;
  const created = await api
    .post('/api/users')
    .auth(adminToken, { type: 'bearer' })
    .send({
      name: 'Usuário Rotação',
      email,
      password: userPassword,
      institution: 'Inst',
      country: 'Brasil',
    })
    .expect(201);

  const session = await login(email, userPassword);
  assert.ok(session.cookies.some((c) => c.includes('medstorage_refresh=')));
  assert.ok(session.cookies.some((c) => /HttpOnly/i.test(c)));

  const firstCookie = session.cookies.find((c) =>
    c.startsWith('medstorage_refresh='),
  )!;

  // Normal refresh rotates token
  const refresh1 = await session.agent.post('/api/auth/refresh').expect(201);
  assert.ok(refresh1.body.accessToken);
  const rotatedToken = refresh1.body.accessToken as string;

  await api
    .get('/api/auth/me')
    .auth(rotatedToken, { type: 'bearer' })
    .expect(200);

  // Reusing the old cookie triggers reuse detection and invalidates sessions
  await api
    .post('/api/auth/refresh')
    .set('Cookie', firstCookie)
    .expect(401);

  // Access token should now be rejected due to tokenVersion increment
  await api
    .get('/api/auth/me')
    .auth(rotatedToken, { type: 'bearer' })
    .expect(401);

  // Log in again and test change-password + logout
  const session2 = await login(email, userPassword);
  const newPass = 'Medstorage-Fixture@2';
  const changed = await session2.agent
    .post('/api/auth/change-password')
    .auth(session2.accessToken, { type: 'bearer' })
    .send({ currentPassword: userPassword, newPassword: newPass })
    .expect(201);

  // Old token invalidated immediately
  await api
    .get('/api/auth/me')
    .auth(session2.accessToken, { type: 'bearer' })
    .expect(401);

  // New token works
  await api
    .get('/api/auth/me')
    .auth(changed.body.accessToken as string, { type: 'bearer' })
    .expect(200);

  // Logout clears cookie
  await session2.agent.post('/api/auth/logout').expect(201);
  await session2.agent.post('/api/auth/refresh').expect(401);

  // Cleanup user
  await api
    .delete(`/api/users/${created.body.id}`)
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
});

it('protects against self-deletion and deleting the last admin', async () => {
  await api
    .delete(`/api/users/${adminId}`)
    .auth(adminToken, { type: 'bearer' })
    .expect(400);
});

it('executes full catalog CRUD, image upload/validation/download, solicitations, dashboard, and audit logs', async () => {
  // 1. ExamType & ImageType CRUD
  const examType = await api
    .post('/api/exam-types')
    .auth(adminToken, { type: 'bearer' })
    .send({ name: `Mamografia-${suffix}` })
    .expect(201);

  const imageType = await api
    .post('/api/image-types')
    .auth(adminToken, { type: 'bearer' })
    .send({
      name: `DICOM-PNG-${suffix}`,
      description: 'Tipo de teste',
      requiredData: ['patientAge', 'laterality'],
      optionalData: ['notes'],
    })
    .expect(201);

  // 2. Database CRUD
  const db = await api
    .post('/api/databases')
    .auth(adminToken, { type: 'bearer' })
    .send({
      name: `Banco-${suffix}`,
      description: 'Banco de imagens teste',
      examTypeId: examType.body.id,
      imageTypeId: imageType.body.id,
      imageQuality: [8, 12],
      url: 'https://example.test/dataset',
    })
    .expect(201);

  // Cannot delete examType/imageType while in use (409 Conflict)
  await api
    .delete(`/api/exam-types/${examType.body.id}`)
    .auth(adminToken, { type: 'bearer' })
    .expect(409);

  await api
    .delete(`/api/image-types/${imageType.body.id}`)
    .auth(adminToken, { type: 'bearer' })
    .expect(409);

  // 3. Medical image upload + magic-byte & metadata validation
  await api
    .post(`/api/databases/${db.body.id}/images`)
    .auth(adminToken, { type: 'bearer' })
    .attach('file', Buffer.from('<svg></svg>'), 'evil.png')
    .field('metadata', JSON.stringify({ patientAge: '45', laterality: 'L' }))
    .expect(400);

  await api
    .post(`/api/databases/${db.body.id}/images`)
    .auth(adminToken, { type: 'bearer' })
    .attach('file', TINY_PNG, 'exam.png')
    .field('metadata', JSON.stringify({ patientAge: '45' })) // missing laterality
    .expect(400);

  const uploaded = await api
    .post(`/api/databases/${db.body.id}/images`)
    .auth(adminToken, { type: 'bearer' })
    .attach('file', TINY_PNG, 'exam.png')
    .field('metadata', JSON.stringify({ patientAge: '45', laterality: 'L' }))
    .field('quality', '8')
    .expect(201);

  assert.equal(uploaded.body.mimeType, 'image/png');
  assert.equal(uploaded.body.quality, 8);
  assert.equal(uploaded.body.metadata.laterality, 'L');

  // Download image file authenticated
  const downloaded = await api
    .get(`/api/images/${uploaded.body.id}/file?download=1`)
    .auth(adminToken, { type: 'bearer' })
    .expect(200)
    .expect('Content-Type', /image\/png/);
  assert.equal(Buffer.compare(downloaded.body, TINY_PNG), 0);

  // 4. Public register solicitation + approval
  const researcherEmail = `pesq-${suffix}@example.test`;
  const regSol = await api
    .post('/api/solicitations/register')
    .send({
      name: 'Pesquisador Aprovado',
      email: researcherEmail.toUpperCase(),
      password: userPassword,
      institution: 'USP',
      country: 'Brasil',
    })
    .expect(201);
  assert.equal(regSol.body.passwordHash, undefined);
  assert.equal((regSol.body.data as Record<string, unknown>).password, undefined);

  const approvedUser = await api
    .post(`/api/solicitations/${regSol.body.id}/approve`)
    .auth(adminToken, { type: 'bearer' })
    .send({})
    .expect(201);
  assert.equal(approvedUser.body.created.email, researcherEmail);

  const researcherSession = await login(researcherEmail, userPassword);

  // 5. Researcher database solicitation -> reject with required reviewNote -> mine
  const dbSol = await api
    .post('/api/solicitations/database')
    .auth(researcherSession.accessToken, { type: 'bearer' })
    .send({
      name: `Solicitado-${suffix}`,
      description: 'Banco solicitado',
      examTypeId: examType.body.id,
      imageTypeId: imageType.body.id,
      imageQuality: [12],
    })
    .expect(201);

  await api
    .post(`/api/solicitations/${dbSol.body.id}/reject`)
    .auth(adminToken, { type: 'bearer' })
    .send({})
    .expect(400);

  const rejected = await api
    .post(`/api/solicitations/${dbSol.body.id}/reject`)
    .auth(adminToken, { type: 'bearer' })
    .send({ reviewNote: 'Descrição incompleta para catalogação.' })
    .expect(201);
  assert.equal(rejected.body.status, 'rejected');

  const mine = await api
    .get('/api/solicitations/mine')
    .auth(researcherSession.accessToken, { type: 'bearer' })
    .expect(200);
  assert.equal(mine.body.meta.total, 1);
  assert.equal(
    mine.body.data[0].reviewNote,
    'Descrição incompleta para catalogação.',
  );

  // 6. Dashboard stats & Audit logs
  const stats = await api
    .get('/api/dashboard/stats')
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
  assert.ok(stats.body.totals.databases >= 1);
  assert.ok(stats.body.totals.images >= 1);

  const auditLogs = await api
    .get('/api/audit-logs')
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
  assert.ok(auditLogs.body.data.length >= 1);

  // 7. Cleanup in FK order
  await api
    .delete(`/api/images/${uploaded.body.id}`)
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
  await api
    .delete(`/api/databases/${db.body.id}`)
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
  await api
    .delete(`/api/exam-types/${examType.body.id}`)
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
  await api
    .delete(`/api/image-types/${imageType.body.id}`)
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
  await api
    .delete(`/api/users/${approvedUser.body.created.id}`)
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
});
