import Booking from '../models/booking.js';
import Event from '../models/event.js';

// Takes one seat only if one is free. The check and the increase are a single
// database operation, so two requests cannot both get the last seat.
async function claimSeat(eventId) {
  const event = await Event.findOneAndUpdate(
    { _id: eventId, $expr: { $lt: ['$seatsTaken', '$capacity'] } },
    { $inc: { seatsTaken: 1 } }
  );
  return event !== null;
}

async function releaseSeat(eventId) {
  await Event.updateOne({ _id: eventId }, { $inc: { seatsTaken: -1 } });
}

// Confirms the person who has been waiting longest. Returns null if nobody is waiting.
function promoteNext(eventId) {
  return Booking.findOneAndUpdate(
    { event: eventId, status: 'waitlisted' },
    { status: 'confirmed' },
    { sort: { queuedAt: 1 }, returnDocument: 'after' }
  );
}

// Used when an organiser adds seats
export async function fillFreeSeats(eventId) {
  while (await claimSeat(eventId)) {
    if (!(await promoteNext(eventId))) {
      await releaseSeat(eventId);
      return;
    }
  }
}

export async function bookEvent(req, res) {
  const event = await Event.findById(req.params.id);
  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }
  if (event.startsAt < new Date()) {
    return res.status(400).json({ message: 'This event has already started' });
  }

  const existing = await Booking.findOne({ event: event.id, user: req.user.id });
  if (existing && existing.status !== 'cancelled') {
    return res.status(409).json({ message: 'You have already booked this event' });
  }

  const gotSeat = await claimSeat(event.id);
  const status = gotSeat ? 'confirmed' : 'waitlisted';
  let booking;

  try {
    if (existing) {
      // the unique index allows only one row, so reuse the cancelled one
      booking = await Booking.findOneAndUpdate(
        { _id: existing.id, status: 'cancelled' },
        { status, queuedAt: new Date() },
        { returnDocument: 'after' }
      );
    } else {
      booking = await Booking.create({ event: event.id, user: req.user.id, status });
    }
  } catch (error) {
    if (gotSeat) await releaseSeat(event.id);
    throw error;
  }

  if (!booking) {
    if (gotSeat) await releaseSeat(event.id);
    return res.status(409).json({ message: 'You have already booked this event' });
  }

  res.status(201).json(booking);
}

export async function cancelBooking(req, res) {
  const booking = await Booking.findById(req.params.id).populate('event');
  if (!booking || String(booking.user) !== req.user.id) {
    return res.status(404).json({ message: 'Booking not found' });
  }
  if (booking.event.startsAt < new Date()) {
    return res.status(400).json({ message: 'This event has already started' });
  }

  // returns the booking as it was before, and only once even if clicked twice
  const before = await Booking.findOneAndUpdate(
    { _id: booking.id, status: { $ne: 'cancelled' } },
    { status: 'cancelled' }
  );
  if (!before) {
    return res.status(409).json({ message: 'This booking is already cancelled' });
  }

  // a confirmed seat passes to the next person, or becomes free
  if (before.status === 'confirmed' && !(await promoteNext(before.event))) {
    await releaseSeat(before.event);
  }

  res.json({ message: 'Booking cancelled' });
}

export async function myBookings(req, res) {
  const bookings = await Booking.find({ user: req.user.id, status: { $ne: 'cancelled' } })
    .populate('event')
    .sort({ createdAt: -1 });

  const result = await Promise.all(
    bookings.map(async (booking) => {
      const data = booking.toObject();
      if (booking.status === 'waitlisted') {
        const ahead = await Booking.countDocuments({
          event: booking.event._id,
          status: 'waitlisted',
          queuedAt: { $lt: booking.queuedAt },
        });
        data.position = ahead + 1;
      }
      return data;
    })
  );

  res.json(result);
}
