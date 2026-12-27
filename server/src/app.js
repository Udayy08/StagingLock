const path = require('path');
const express = require('express');
const cors = require('cors');
const api = require('./routes/api');

const app = express();
const clientDist = path.join(__dirname, '../../client/dist');

app.use(cors());
app.use(express.json());
app.use('/api', api);
app.use(express.static(clientDist));
app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Express 5 forwards async errors here
app.use((err, req, res, next) => {
  if (err.code === 11000) {
    const message = err.keyPattern?.slots ? 'That time is already booked' : 'That name already exists';
    return res.status(409).json({ error: message });
  }
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ error: Object.values(err.errors || {})[0]?.message || 'Invalid input' });
  }
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong' });
});

module.exports = app;
