require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const { Environment, Booking } = require('./models');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([Environment.init(), Booking.init()]); // build unique indexes first
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`API running on http://localhost:${port}`));
})().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
