import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    venue: { type: String, required: true, trim: true, maxlength: 100 },
    startsAt: { type: Date, required: true },
    capacity: { type: Number, required: true, min: 1, max: 10000 },
    // number of confirmed bookings, only changed by atomic updates
    seatsTaken: { type: Number, default: 0, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Event', eventSchema);
