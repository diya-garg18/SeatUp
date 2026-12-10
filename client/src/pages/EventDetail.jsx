import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, formatDate } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useLoad } from '../useLoad.js';

export default function EventDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const event = await api(`/events/${id}`);
    let booking = null;
    let attendees = null;
    if (user?.role === 'student') {
      const mine = await api('/bookings/mine');
      booking = mine.find((item) => item.event?._id === id) ?? null;
    }
    if (user?.id === event.createdBy) {
      attendees = await api(`/events/${id}/attendees`);
    }
    return { event, booking, attendees };
  }, [id, user]);

  const { data, error, loading, reload } = useLoad(load);

  // runs a button's request, then shows the new state or the error
  async function run(action) {
    setBusy(true);
    setActionError('');
    try {
      await action();
    } catch (err) {
      setActionError(err.message);
    }
    setBusy(false);
  }

  if (loading) return <p>Loading…</p>;
  if (error) return <p className="error">{error}</p>;

  const { event, booking, attendees } = data;
  const seatsLeft = event.capacity - event.seatsTaken;

  const book = () => run(async () => {
    await api(`/events/${id}/book`, { method: 'POST' });
    reload();
  });

  const cancel = () => run(async () => {
    await api(`/bookings/${booking._id}`, { method: 'DELETE' });
    reload();
  });

  const remove = () => {
    if (!window.confirm('Delete this event and all its bookings?')) return;
    run(async () => {
      await api(`/events/${id}`, { method: 'DELETE' });
      navigate('/');
    });
  };

  return (
    <>
      <h1>{event.title}</h1>
      <p>{formatDate(event.startsAt)} · {event.venue}</p>
      {event.description && <p>{event.description}</p>}
      <p className={seatsLeft > 0 ? 'ok' : 'full'}>
        {seatsLeft > 0 ? `${seatsLeft} of ${event.capacity} seats left` : 'This event is full'}
      </p>
      {actionError && <p className="error">{actionError}</p>}

      {!user && <p><Link to="/login">Log in</Link> to book a seat.</p>}

      {user?.role === 'student' && booking && (
        <>
          <p className="notice">
            {booking.status === 'confirmed'
              ? 'Your seat is confirmed.'
              : `You are number ${booking.position} on the waitlist.`}
          </p>
          <button type="button" className="danger" disabled={busy} onClick={cancel}>Cancel booking</button>
        </>
      )}

      {user?.role === 'student' && !booking && (
        <button type="button" disabled={busy} onClick={book}>
          {seatsLeft > 0 ? 'Book a seat' : 'Join the waitlist'}
        </button>
      )}

      {attendees && (
        <>
          <p className="row">
            <Link to={`/events/${id}/edit`} className="button">Edit</Link>
            <button type="button" className="danger" disabled={busy} onClick={remove}>Delete</button>
          </p>
          <h2>Attendees ({attendees.length})</h2>
          {attendees.length === 0 && <p>Nobody has booked yet.</p>}
          <ul>
            {attendees.map((item) => (
              <li key={item._id}>
                {item.user?.name} ({item.user?.email}): {item.status}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
