import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/user.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// What we send back to the browser. The password hash is left out on purpose.
function authResponse(user) {
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '1d',
  });
  return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}

// Request bodies can contain anything, so check that these are real text.
function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

export async function register(req, res) {
  const { name, email, password, role } = req.body ?? {};

  if (!isText(name) || !isText(email) || !isText(password)) {
    return res.status(400).json({ message: 'Name, email and password are required' });
  }
  if (!EMAIL_PATTERN.test(email.trim())) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }
  // bcrypt ignores everything after 72 bytes
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: 'Password must be 8 to 72 characters' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, role });

  res.status(201).json(authResponse(user));
}

export async function login(req, res) {
  const { email, password } = req.body ?? {};

  if (!isText(email) || !isText(password)) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  const passwordMatches = user && (await bcrypt.compare(password, user.passwordHash));

  // Same message for both cases, so nobody can find out which emails are registered here
  if (!passwordMatches) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }

  res.json(authResponse(user));
}
