const SLOT = 30 * 60 * 1000;
const MAX_SLOTS = 16; // 8 hours

function fail(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

function buildSlots(start, end, now = Date.now()) {
  const from = new Date(start).getTime();
  const to = new Date(end).getTime();
  if (Number.isNaN(from) || Number.isNaN(to)) throw fail('Start and end times are required');
  if (from % SLOT || to % SLOT) throw fail('Times must be on the hour or half hour (UTC)');
  if (to <= from) throw fail('End time must be after start time');
  if (from + SLOT <= now) throw fail('Start time is in the past');
  const count = (to - from) / SLOT;
  if (count > MAX_SLOTS) throw fail('A booking can be at most 8 hours');
  return Array.from({ length: count }, (_, i) => from + i * SLOT);
}

module.exports = { SLOT, buildSlots, fail };
