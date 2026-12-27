const router = require('express').Router();
const { isValidObjectId } = require('mongoose');
const { Environment, Booking } = require('../models');
const { buildSlots, fail } = require('../slots');
const { isValidPin, hashPin, verifyPin } = require('../pin');

async function findById(Model, id) {
  const doc = isValidObjectId(id) && (await Model.findById(id));
  if (!doc) throw fail(`${Model.modelName} not found`, 404);
  return doc;
}

router.get('/environments', async (req, res) => {
  const now = new Date();
  const [envs, upcoming] = await Promise.all([
    Environment.find().sort('name').lean(),
    Booking.find({ end: { $gt: now } }).sort('start').lean(),
  ]);
  res.json(envs.map((env) => {
    const mine = upcoming.filter((b) => String(b.environment) === String(env._id));
    return { ...env, current: mine.find((b) => b.start <= now) || null, next: mine.filter((b) => b.start > now) };
  }));
});

router.post('/environments', async (req, res) => {
  const { name, url } = req.body || {};
  res.status(201).json(await Environment.create({ name, url }));
});

router.delete('/environments/:id', async (req, res) => {
  const env = await findById(Environment, req.params.id);
  if (await Booking.exists({ environment: env._id, end: { $gt: new Date() } })) {
    throw fail('Release or cancel its bookings first', 409);
  }
  await Booking.deleteMany({ environment: env._id });
  await env.deleteOne();
  res.status(204).end();
});

router.get('/bookings', async (req, res) => {
  res.json(await Booking.find().populate('environment', 'name').sort('-start').limit(100));
});

router.post('/bookings', async (req, res) => {
  const { environment, person, branch, start, end, pin } = req.body || {};
  await findById(Environment, environment);
  if (!isValidPin(pin)) throw fail('PIN must be exactly 4 digits', 400);
  const slots = buildSlots(start, end);
  const pinHash = hashPin(pin);
  const created = await Booking.create({ environment, person, branch, start, end, slots, pinHash });
  const safe = created.toObject();
  delete safe.pinHash;
  res.status(201).json(safe);
});

// Future booking: cancelled. Running booking: ended now, unused slots freed.
router.patch('/bookings/:id/release', async (req, res) => {
  const booking = isValidObjectId(req.params.id) && (await Booking.findById(req.params.id).select('+pinHash'));
  if (!booking) throw fail('Booking not found', 404);
  if (booking.pinHash && !verifyPin(req.body?.pin, booking.pinHash)) {
    throw fail('Wrong PIN', 403);
  }
  const now = new Date();
  if (booking.end <= now) throw fail('This booking has already ended', 409);
  if (booking.start > now) {
    await booking.deleteOne();
    return res.json({ message: 'Booking cancelled' });
  }
  booking.slots = booking.slots.filter((s) => s < now.getTime());
  booking.end = now;
  booking.releasedAt = now;
  await booking.save();
  res.json({ message: 'Environment released' });
});

module.exports = router;
