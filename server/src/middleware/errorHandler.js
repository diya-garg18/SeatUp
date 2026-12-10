// Every error from any route ends up here.
// Express only treats this as an error handler if it has all four arguments.
export default function errorHandler(error, req, res, next) {
  // 11000 is MongoDB's "duplicate value" code: a repeat email or a repeat booking
  if (error.code === 11000) {
    const message = error.keyPattern?.email
      ? 'That email is already registered'
      : 'You have already booked this event';
    return res.status(409).json({ message });
  }
  // an id in the URL that is not a real MongoDB id
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id' });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: error.message });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON' });
  }

  console.error(error);
  res.status(500).json({ message: 'Something went wrong' });
}
