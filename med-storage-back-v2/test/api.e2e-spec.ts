import assert from 'node:assert/strict';
import { before, it } from 'node:test';
import { randomUUID } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import type {
  OpenAPIObject,
  ParameterObject,
  RequestBodyObject,
  SchemaObject,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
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
let adminToken: string;
let adminId: string;

function userData(email: string) {
  return {
    name: 'Pesquisador',
    email,
    password: userPassword,
    institution: 'Instituto Teste',
    country: 'Brasil',
  };
}

async function login(email: string, password: string): Promise<string> {
  const { body } = await api
    .post('/api/login')
    .send({ email, password })
    .expect(201);
  return body.accessToken;
}

before(async () => {
  adminToken = await login(adminEmail, adminPassword);
  const { body } = await api
    .get('/api/me')
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
  adminId = body.user._id;
});

it('serves Swagger UI and its assets through the frontend proxy', async () => {
  const { text } = await api
    .get('/api/docs/')
    .expect(200)
    .expect('Content-Type', /html/);
  assert.match(text, /Swagger UI/);
  await api
    .get('/api/docs/swagger-ui.css')
    .expect(200)
    .expect('Content-Type', /css/);
  await api
    .get('/api/docs/swagger-ui-init.js')
    .expect(200)
    .expect('Content-Type', /javascript/);
});

it('documents public and authenticated operations with their actual request and response shapes', async () => {
  const { body } = await api
    .get('/api/docs-json')
    .expect(200)
    .expect('Content-Type', /json/);
  const document = body as OpenAPIObject;
  assert.equal(document.info.title, 'MedStorage V2');
  assert.deepEqual(document.components?.securitySchemes?.bearer, {
    scheme: 'bearer',
    bearerFormat: 'JWT',
    type: 'http',
  });

  const paths = document.paths;
  assert.equal(Object.keys(paths).length, 20);
  assert.ok(paths['/api/login'].post?.responses['201']);
  assert.equal(paths['/api/login'].post?.security, undefined);
  assert.deepEqual(paths['/api/me'].get?.security, [{ bearer: [] }]);
  assert.deepEqual(paths['/api/users'].get?.security, [{ bearer: [] }]);
  const listedUsers = paths['/api/users'].get as { 'x-roles'?: string[] };
  assert.deepEqual(listedUsers['x-roles'], ['admin']);

  const databaseParams = paths['/api/databases'].get
    ?.parameters as ParameterObject[];
  assert.equal(
    databaseParams.find((parameter) => parameter.name === 'page')?.required,
    false,
  );
  const databaseId = paths['/api/database/{id}'].get
    ?.parameters?.[0] as ParameterObject;
  assert.equal(databaseId.in, 'path');
  assert.equal(databaseId.required, true);
  const imageQuality = databaseParams.find(
    (parameter) => parameter.name === 'imageQuality',
  );
  assert.equal((imageQuality?.schema as SchemaObject).type, 'string');

  const solicitation = paths['/api/solicitation'].post;
  assert.equal(solicitation?.security, undefined);
  const bodySchema = (solicitation?.requestBody as RequestBodyObject).content[
    'application/json'
  ];
  assert.deepEqual(Object.keys(bodySchema.examples ?? {}).sort(), [
    'newDatabase',
    'newUser',
  ]);
  assert.equal((bodySchema.schema as SchemaObject).oneOf?.length, 2);

  const schemas = document.components?.schemas;
  assert.ok(schemas);
  const publicSignup = schemas.CreatePublicUserDto as SchemaObject;
  const user = schemas.UserResponse as SchemaObject;
  const update = schemas.UpdateUserDto as SchemaObject;
  assert.ok(publicSignup.properties?.password);
  assert.ok(!publicSignup.properties?.role);
  assert.ok(!user.properties?.password);
  assert.ok(!update.required?.length);
});

it('serves the API health check and requires current credentials for the session', async () => {
  await api.get('/api/health').expect(200);
  await api.get('/api/me').expect(401);
  await api
    .get('/api/me')
    .auth('expired-or-invalid', { type: 'bearer' })
    .expect(401);
  await api
    .post('/api/login')
    .send({ email: adminEmail, password: 'wrong-password' })
    .expect(401);
  await api
    .post('/api/login')
    .send({ email: 'missing@example.test', password: 'wrong-password' })
    .expect(401);
  const expired = new JwtService({ secret: jwtSecret }).sign(
    { sub: adminId },
    { expiresIn: -1 },
  );
  await api.get('/api/me').auth(expired, { type: 'bearer' }).expect(401);
  const { body } = await api
    .get('/api/me')
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
  assert.equal(body.user._id, adminId);
  assert.equal(body.user.role, 'admin');
  assert.ok(!('password' in body.user));
});

it('provisions only the researcher role and creates one user for concurrent approvals', async () => {
  const email = `researcher-${suffix}@example.test`;
  await api
    .post('/api/solicitation')
    .send({ type: 'newUser', data: { ...userData(email), role: 'admin' } })
    .expect(400);

  const { body: pending } = await api
    .post('/api/solicitation')
    .send({ type: 'newUser', data: userData(email) })
    .expect(201);
  assert.ok(!('password' in pending.data));
  await api
    .patch(`/api/solicitation/${pending._id}`)
    .auth(adminToken, { type: 'bearer' })
    .send({ status: 'accepted' })
    .expect(400);

  const approve = () =>
    api
      .post('/api/user-by-solicitation')
      .auth(adminToken, { type: 'bearer' })
      .send({ solicitationId: pending._id });
  const approvals = await Promise.all([approve(), approve()]);
  assert.deepEqual(approvals.map(({ status }) => status).sort(), [201, 400]);
  const approved = approvals.find(({ status }) => status === 201);
  assert.ok(approved);
  assert.equal(approved.body.email, email);
  assert.equal(approved.body.role, 'user');
  assert.ok(!('password' in approved.body));

  const token = await login(email, userPassword);
  const url = `/api/user/${approved.body._id}`;
  await api.get('/api/users').auth(token, { type: 'bearer' }).expect(403);
  await api
    .get(`/api/user/${adminId}`)
    .auth(token, { type: 'bearer' })
    .expect(403);
  await api
    .patch(url)
    .auth(token, { type: 'bearer' })
    .send({ city: 'Recife' })
    .expect(200);
  const { body: updated } = await api
    .get(url)
    .auth(token, { type: 'bearer' })
    .expect(200);
  assert.equal(updated.city, 'Recife');
  assert.equal(updated.email, email);
  assert.equal(updated.role, 'user');
  const { body: deleted } = await api
    .delete(url)
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
  assert.equal(deleted._id, updated._id);
  assert.ok(!('password' in deleted));
  await api.delete(url).auth(adminToken, { type: 'bearer' }).expect(404);
  await api.get('/api/me').auth(token, { type: 'bearer' }).expect(401);
});

it('rolls back a database approval when a referenced type has been removed', async () => {
  const { body: exam } = await api
    .post('/api/exam-type')
    .auth(adminToken, { type: 'bearer' })
    .send({ name: `Temporary-${suffix}` })
    .expect(201);
  const { body: image } = await api
    .post('/api/image-type')
    .auth(adminToken, { type: 'bearer' })
    .send({
      name: `Image-${suffix}`,
      description: 'Fixture',
      requiredData: ['filename'],
    })
    .expect(201);
  const { body: pending } = await api
    .post('/api/solicitation')
    .send({
      type: 'newDatabase',
      data: {
        name: `Pending-${suffix}`,
        examType: exam._id,
        imageType: image._id,
        description: 'Fixture',
        imageQuality: [1],
      },
    })
    .expect(201);

  await api
    .delete(`/api/exam-type/${exam._id}`)
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
  await api
    .post('/api/database-by-solicitation')
    .auth(adminToken, { type: 'bearer' })
    .send({ solicitationId: pending._id })
    .expect(404);
  await api
    .post('/api/database-by-solicitation')
    .auth(adminToken, { type: 'bearer' })
    .send({ solicitationId: new Types.ObjectId().toHexString() })
    .expect(404);
  const { body } = await api
    .get(`/api/solicitation/${pending._id}`)
    .auth(adminToken, { type: 'bearer' })
    .expect(200);
  assert.equal(body.status, 'pending');
});

it('filters databases before pagination and supports partial updates', async () => {
  const { body: matchingExam } = await api
    .post('/api/exam-type')
    .auth(adminToken, { type: 'bearer' })
    .send({ name: `MRI [${suffix}]` })
    .expect(201);
  const { body: otherExam } = await api
    .post('/api/exam-type')
    .auth(adminToken, { type: 'bearer' })
    .send({ name: `CT ${suffix}` })
    .expect(201);
  const { body: image } = await api
    .post('/api/image-type')
    .auth(adminToken, { type: 'bearer' })
    .send({
      name: `Image2-${suffix}`,
      description: 'Fixture',
      requiredData: ['filename'],
    })
    .expect(201);

  async function create(name: string, examType: string) {
    const { body } = await api
      .post('/api/database')
      .auth(adminToken, { type: 'bearer' })
      .send({
        name,
        examType,
        imageType: image._id,
        description: 'Fixture',
        imageQuality: [1],
      })
      .expect(201);
    return body;
  }
  await create(`0-${suffix}`, otherExam._id);
  const first = await create(`1-${suffix}`, matchingExam._id);
  const second = await create(`2-${suffix}`, matchingExam._id);

  const page = (page: number) =>
    api
      .get('/api/databases')
      .query({
        page,
        limit: 1,
        sort: 'name',
        examType: `[${suffix}]`,
      })
      .auth(adminToken, { type: 'bearer' })
      .expect(200);
  assert.equal((await page(1)).body[0]._id, first._id);
  assert.equal((await page(2)).body[0]._id, second._id);

  const { body } = await api
    .patch(`/api/database/${first._id}`)
    .auth(adminToken, { type: 'bearer' })
    .send({ description: 'Descrição atualizada' })
    .expect(200);
  assert.equal(body.description, 'Descrição atualizada');
  assert.equal(body.examType, matchingExam._id);
  await api
    .get('/api/databases')
    .query({ imageQuality: 'invalid' })
    .auth(adminToken, { type: 'bearer' })
    .expect(400);
});

it('approves a database request with existing references', async () => {
  const auth = { type: 'bearer' } as const;
  const { body: exam } = await api
    .post('/api/exam-type')
    .auth(adminToken, auth)
    .send({ name: `ValidExam-${suffix}` })
    .expect(201);
  const { body: image } = await api
    .post('/api/image-type')
    .auth(adminToken, auth)
    .send({
      name: `ValidImage-${suffix}`,
      description: 'Fixture',
      requiredData: ['filename'],
    })
    .expect(201);
  const { body: pending } = await api
    .post('/api/solicitation')
    .send({
      type: 'newDatabase',
      data: {
        name: `ValidDb-${suffix}`,
        examType: exam._id,
        imageType: image._id,
        description: 'Fixture',
        imageQuality: [1],
      },
    })
    .expect(201);

  const { body: database } = await api
    .post('/api/database-by-solicitation')
    .auth(adminToken, auth)
    .send({ solicitationId: pending._id })
    .expect(201);
  assert.equal(database.name, pending.data.name);
  const { body } = await api
    .get(`/api/solicitation/${pending._id}`)
    .auth(adminToken, auth)
    .expect(200);
  assert.equal(body.status, 'accepted');
});
