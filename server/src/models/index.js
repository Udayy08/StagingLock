const { Schema, model } = require('mongoose');

const environmentSchema = new Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true, unique: true, maxlength: 40 },
  url: { type: String, trim: true, maxlength: 200, default: '' },
});

const bookingSchema = new Schema({
  environment: { type: Schema.Types.ObjectId, ref: 'Environment', required: true },
  person: { type: String, required: [true, 'Your name is required'], trim: true, maxlength: 40 },
  branch: { type: String, required: [true, 'Branch is required'], trim: true, maxlength: 80 },
  start: { type: Date, required: true },
  end: { type: Date, required: true },
  slots: { type: [Number], required: true }, // start time (ms) of each 30-minute block
  pinHash: { type: String, select: false },
  releasedAt: Date,
}, { timestamps: true });

// One environment can never hold the same slot twice, even with simultaneous requests
bookingSchema.index({ environment: 1, slots: 1 }, { unique: true });

module.exports = {
  Environment: model('Environment', environmentSchema),
  Booking: model('Booking', bookingSchema),
};
