import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  function logOut() {
    signOut();
    navigate('/');
  }

  return (
    <header>
      <Link to="/" className="brand">SeatUp</Link>
      <nav>
        <Link to="/">Events</Link>
        {user?.role === 'student' && <Link to="/bookings">My bookings</Link>}
        {user?.role === 'organiser' && <Link to="/events/new">New event</Link>}
        {user ? (
          <button type="button" className="secondary" onClick={logOut}>Log out ({user.name})</button>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}
