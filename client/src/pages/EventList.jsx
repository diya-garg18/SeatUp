import { Link } from 'react-router-dom';
import { api, formatDate } from '../api.js';
import { useLoad } from '../useLoad.js';

const loadEvents = () => api('/events');

export default function EventList() {
  const { data: events, error, loading } = useLoad(loadEvents);

  if (loading) return <p>Loading events…</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <>
      <h1>Upcoming events</h1>
      {events.length === 0 && <p>No upcoming events yet.</p>}
      {events.map((event) => {
        const seatsLeft = event.capacity - event.seatsTaken;
        return (
          <Link key={event._id} to={`/events/${event._id}`} className="card">
            <h2>{event.title}</h2>
            <p>{formatDate(event.startsAt)} · {event.venue}</p>
            <p className={seatsLeft > 0 ? 'ok' : 'full'}>
              {seatsLeft > 0 ? `${seatsLeft} of ${event.capacity} seats left` : 'Full: join the waitlist'}
            </p>
          </Link>
        );
      })}
    </>
  );
}
