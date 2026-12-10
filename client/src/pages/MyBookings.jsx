import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatDate } from '../api.js';
import { useLoad } from '../useLoad.js';

const loadBookings = () => api('/bookings/mine');

export default function MyBookings() {
  const { data: bookings, error, loading, reload } = useLoad(loadBookings);
  const [actionError, setActionError] = useState('');

  async function cancel(id) {
    setActionError('');
    try {
      await api(`/bookings/${id}`, { method: 'DELETE' });
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  if (loading) return <p>Loading your bookings…</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <>
      <h1>My bookings</h1>
      {actionError && <p className="error">{actionError}</p>}
      {bookings.length === 0 && <p>You have no bookings. <Link to="/">See upcoming events</Link>.</p>}
      {bookings.map((booking) => (
        <div key={booking._id} className="card">
          <h2><Link to={`/events/${booking.event._id}`}>{booking.event.title}</Link></h2>
          <p>{formatDate(booking.event.startsAt)} · {booking.event.venue}</p>
          <p className={booking.status === 'confirmed' ? 'ok' : 'full'}>
            {booking.status === 'confirmed' ? 'Confirmed' : `Waitlist position ${booking.position}`}
          </p>
          <button type="button" className="danger" onClick={() => cancel(booking._id)}>Cancel booking</button>
        </div>
      ))}
    </>
  );
}
