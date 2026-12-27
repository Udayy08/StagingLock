require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const { Environment, Booking } = require('../src/models');
const { SLOT } = require('../src/slots');

const at = (n) => new Date((Math.ceil(Date.now() / SLOT) + n) * SLOT).toISOString();
let env;
const book = (from, to, extra) =>
  request(app).post('/api/bookings').send({ environment: env._id, person: 'Asha', branch: 'main', start: at(from), end: at(to), pin: '1234', ...extra });

beforeAll(async () => {
  if (!process.env.MONGO_URI_TEST) throw new Error('Set MONGO_URI_TEST in server/.env');
  await mongoose.connect(process.env.MONGO_URI_TEST);
  await mongoose.connection.dropDatabase();
  await Promise.all([Environment.init(), Booking.init()]);
  env = await Environment.create({ name: 'staging-1' });
});
afterAll(() => mongoose.disconnect());
beforeEach(() => Booking.deleteMany());

test('creates a booking without exposing PIN or hash', async () => {
  const res = await book(2, 4);
  expect(res.status).toBe(201);
  expect(res.body.pin).toBeUndefined();
  expect(res.body.pinHash).toBeUndefined();
});

test('rejects an overlap', async () => {
  await book(2, 4);
  expect((await book(3, 5)).status).toBe(409);
});

test('only one of two simultaneous bookings wins', async () => {
  const results = await Promise.all([book(2, 4), book(2, 4)]);
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
});

test('validates input', async () => {
  expect((await book(4, 2)).status).toBe(400);
  expect((await book(2, 3, { branch: '' })).status).toBe(400);
  expect((await book(2, 3, { pin: '12' })).status).toBe(400);
  expect((await book(2, 3, { pin: 'abcd' })).status).toBe(400);
});

test('cancelling with wrong or missing PIN returns 403', async () => {
  const { body } = await book(2, 4, { pin: '4829' });
  expect((await request(app).patch(`/api/bookings/${body._id}/release`).send({ pin: '0000' })).status).toBe(403);
  expect((await request(app).patch(`/api/bookings/${body._id}/release`).send({})).status).toBe(403);
});

test('cancelling with correct PIN frees the slot', async () => {
  const { body } = await book(2, 4, { pin: '4829' });
  await request(app).patch(`/api/bookings/${body._id}/release`).send({ pin: '4829' }).expect(200);
  expect((await book(2, 4)).status).toBe(201);
});

test('legacy booking without PIN can be released without one', async () => {
  const legacy = await Booking.create({
    environment: env._id,
    person: 'Legacy',
    branch: 'old-branch',
    start: at(2),
    end: at(4),
    slots: [new Date(at(2)).getTime(), new Date(at(3)).getTime()],
  });
  await request(app).patch(`/api/bookings/${legacy._id}/release`).send({}).expect(200);
});

test('history and environments endpoints never expose pinHash', async () => {
  await book(2, 4, { pin: '9876' });
  const hist = await request(app).get('/api/bookings').expect(200);
  expect(hist.body[0].pinHash).toBeUndefined();
  expect(hist.body[0].pin).toBeUndefined();
  const envs = await request(app).get('/api/environments').expect(200);
  expect(envs.body[0].next[0].pinHash).toBeUndefined();
  expect(envs.body[0].next[0].pin).toBeUndefined();
});
