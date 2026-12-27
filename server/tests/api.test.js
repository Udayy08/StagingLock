require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const { Environment, Booking } = require('../src/models');
const { SLOT } = require('../src/slots');

const at = (n) => new Date((Math.ceil(Date.now() / SLOT) + n) * SLOT).toISOString();
let env;
const book = (from, to, extra) =>
  request(app).post('/api/bookings').send({ environment: env._id, person: 'Asha', branch: 'main', start: at(from), end: at(to), ...extra });

beforeAll(async () => {
  if (!process.env.MONGO_URI_TEST) throw new Error('Set MONGO_URI_TEST in server/.env');
  await mongoose.connect(process.env.MONGO_URI_TEST);
  await mongoose.connection.dropDatabase();
  await Promise.all([Environment.init(), Booking.init()]);
  env = await Environment.create({ name: 'staging-1' });
});
afterAll(() => mongoose.disconnect());
beforeEach(() => Booking.deleteMany());

test('creates a booking', async () => {
  expect((await book(2, 4)).status).toBe(201);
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
});

test('cancelling frees the slot', async () => {
  const { body } = await book(2, 4);
  await request(app).patch(`/api/bookings/${body._id}/release`).expect(200);
  expect((await book(2, 4)).status).toBe(201);
});
