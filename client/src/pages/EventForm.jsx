import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useLoad } from '../useLoad.js';

const EMPTY = { title: '', description: '', venue: '', startsAt: '', capacity: 30 };

// a date input wants local time written as 2026-12-31T18:30
function toInputValue(date) {
  const local = new Date(new Date(date).getTime() - new Date(date).getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

// One page for both "new" and "edit". With an id in the URL it edits that event.
export default function EventForm() {
  const { id } = useParams();
  const load = useCallback(async () => {
    if (!id) return EMPTY;
    const event = await api(`/events/${id}`);
    return { ...event, startsAt: toInputValue(event.startsAt) };
  }, [id]);
  const { data, error, loading } = useLoad(load);

  if (loading) return <p>Loading…</p>;
  if (error) return <p className="error">{error}</p>;
  return <Fields key={id ?? 'new'} id={id} initial={data} />;
}

function Fields({ id, initial }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = {
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        capacity: Number(form.capacity),
      };
      const saved = await api(id ? `/events/${id}` : '/events', { method: id ? 'PUT' : 'POST', body });
      navigate(`/events/${saved._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h1>{id ? 'Edit event' : 'New event'}</h1>
      {error && <p className="error">{error}</p>}
      <label>Title<input name="title" value={form.title} onChange={change} maxLength={100} required /></label>
      <label>Description<textarea name="description" value={form.description} onChange={change} maxLength={1000} /></label>
      <label>Venue<input name="venue" value={form.venue} onChange={change} maxLength={100} required /></label>
      <label>Date and time<input name="startsAt" type="datetime-local" value={form.startsAt} onChange={change} required /></label>
      <label>Seat limit<input name="capacity" type="number" min="1" max="10000" value={form.capacity} onChange={change} required /></label>
      <button type="submit" disabled={busy}>Save</button>
    </form>
  );
}
