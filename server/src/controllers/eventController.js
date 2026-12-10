import Booking from '../models/booking.js';
import Event from '../models/event.js';
import { fillFreeSeats } from './bookingController.js';

// Picks only the fields an organiser may set, so seatsTaken and createdBy cannot be sent in.
// Returns { error } or { data }.
function readEventBody(body = {}) {
  const { title, description = '', venue, startsAt, capacity } = body;

  if (typeof title !== 'string' || !title.trim()) return { error: 'Title is required' };
  if (typeof venue !== 'string' || !venue.trim()) return { error: 'Venue is required' };
  if (typeof description !== 'string') return { error: 'Description must be text' };

  const date = new Date(typeof startsAt === 'string' ? startsAt : NaN);
  if (Number.isNaN(date.getTime())) return { error: 'A valid date and time is required' };
  if (date < new Date()) return { error: 'The date must be in the future' };

  if (!Number.isInteger(capacity) || capacity < 1) {
    return { error: 'Seat limit must be a whole number, 1 or more' };
  }

  return { data: { title, description, venue, startsAt: date, capacity } };
}

export async function listEvents(req, res) {
  const events = await Event.find({ startsAt: { $gte: new Date() } }).sort({ startsAt: 1 });
  res.json(events);
}

export async function getEvent(req, res) {
  const event = await Event.findById(req.params.id);
  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }
  res.json(event);
}

export async function createEvent(req, res) {
  const { error, data } = readEventBody(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }
  const event = await Event.create({ ...data, createdBy: req.user.id });
  res.status(201).json(event);
}

// Finds an event only if the logged-in organiser created it
async function findOwnEvent(req, res) {
  const event = await Event.findById(req.params.id);
  if (!event) {
    res.status(404).json({ message: 'Event not found' });
    return null;
  }
  if (String(event.createdBy) !== req.user.id) {
    res.status(403).json({ message: 'You can only manage your own events' });
    return null;
  }
  return event;
}

export async function updateEvent(req, res) {
  const event = await findOwnEvent(req, res);
  if (!event) return;

  const { error, data } = readEventBody(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }

  // the filter stops the limit dropping below seats already given out
  const updated = await Event.findOneAndUpdate(
    { _id: event.id, seatsTaken: { $lte: data.capacity } },
    data,
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) {
    return res.status(400).json({ message: 'Seat limit cannot be lower than seats already booked' });
  }

  await fillFreeSeats(event.id);
  res.json(await Event.findById(event.id));
}

export async function deleteEvent(req, res) {
  const event = await findOwnEvent(req, res);
  if (!event) return;

  await Booking.deleteMany({ event: event.id });
  await event.deleteOne();
  res.json({ message: 'Event deleted' });
}

export async function listAttendees(req, res) {
  const event = await findOwnEvent(req, res);
  if (!event) return;

  const bookings = await Booking.find({ event: event.id, status: { $ne: 'cancelled' } })
    .populate('user', 'name email')
    .sort({ queuedAt: 1 });
  res.json(bookings);
}
