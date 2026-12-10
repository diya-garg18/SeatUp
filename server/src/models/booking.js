import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['confirmed', 'waitlisted', 'cancelled'], required: true },
    // decides the waitlist order; reset when someone books again after cancelling
    queuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// one booking per student per event
bookingSchema.index({ event: 1, user: 1 }, { unique: true });

export default mongoose.model('Booking', bookingSchema);
