import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import Booking from '../src/models/booking.js';

// A throwaway database in memory, so tests never touch Atlas
let database;
let server;
let baseUrl;
let organiser;
let userCount = 0;

before(async () => {
  process.env.JWT_SECRET = 'test-secret';
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  server = app.listen(0);
  baseUrl = `http://localhost:${server.address().port}/api`;
  organiser = await newUser('organiser');
});

after(async () => {
  server.close();
  await mongoose.disconnect();
  await database.stop();
});

async function call(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(baseUrl + path, { method, headers, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
}

async function newUser(role = 'student') {
  userCount += 1;
  const body = { name: `User ${userCount}`, email: `user${userCount}@test.com`, password: 'password123', role };
  const response = await call('POST', '/auth/register', { body });
  assert.equal(response.status, 201);
  return { ...response.body, email: body.email };
}

function eventBody(capacity) {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  return { title: 'Git workshop', venue: 'Lab 2', startsAt: tomorrow, capacity };
}

async function newEvent(capacity) {
  const response = await call('POST', '/events', { token: organiser.token, body: eventBody(capacity) });
  assert.equal(response.status, 201);
  return response.body;
}

const book = (event, user) => call('POST', `/events/${event._id}/book`, { token: user.token });
const seatsTaken = async (event) => (await call('GET', `/events/${event._id}`)).body.seatsTaken;

test('register does not return the password hash, and a repeat email is refused', async () => {
  const user = await newUser();
  assert.equal(user.user.passwordHash, undefined);

  const body = { name: 'Again', email: user.email.toUpperCase(), password: 'password123' };
  assert.equal((await call('POST', '/auth/register', { body })).status, 409);
});

test('login works with the right password only', async () => {
  const user = await newUser();
  const right = await call('POST', '/auth/login', { body: { email: user.email, password: 'password123' } });
  const wrong = await call('POST', '/auth/login', { body: { email: user.email, password: 'wrongpass1' } });
  assert.equal(right.status, 200);
  assert.ok(right.body.token);
  assert.equal(wrong.status, 401);
});

test('only a logged-in organiser can create events', async () => {
  const student = await newUser();
  assert.equal((await call('POST', '/events', { body: eventBody(5) })).status, 401);
  assert.equal((await call('POST', '/events', { token: student.token, body: eventBody(5) })).status, 403);
});

test('event input is validated', async () => {
  const send = (body) => call('POST', '/events', { token: organiser.token, body });
  assert.equal((await send(eventBody(0))).status, 400);
  assert.equal((await send({ ...eventBody(5), startsAt: '2001-01-01' })).status, 400);
  assert.equal((await send({ ...eventBody(5), title: '' })).status, 400);
  assert.equal((await call('GET', '/events/not-an-id')).status, 400);
});

test('an organiser cannot change another organiser\'s event', async () => {
  const event = await newEvent(5);
  const other = await newUser('organiser');
  const response = await call('DELETE', `/events/${event._id}`, { token: other.token });
  assert.equal(response.status, 403);
});

test('the same student cannot book twice', async () => {
  const event = await newEvent(5);
  const student = await newUser();
  assert.equal((await book(event, student)).status, 201);
  assert.equal((await book(event, student)).status, 409);
  assert.equal(await seatsTaken(event), 1);
});

test('a full event waitlists, and cancelling promotes the next person', async () => {
  const event = await newEvent(1);
  const [first, second, third] = [await newUser(), await newUser(), await newUser()];

  const firstBooking = (await book(event, first)).body;
  assert.equal(firstBooking.status, 'confirmed');
  assert.equal((await book(event, second)).body.status, 'waitlisted');
  assert.equal((await book(event, third)).body.status, 'waitlisted');

  const thirdBefore = await call('GET', '/bookings/mine', { token: third.token });
  assert.equal(thirdBefore.body[0].position, 2);

  await call('DELETE', `/bookings/${firstBooking._id}`, { token: first.token });

  const secondAfter = await call('GET', '/bookings/mine', { token: second.token });
  assert.equal(secondAfter.body[0].status, 'confirmed');
  assert.equal(await seatsTaken(event), 1);

  // booking again after cancelling puts the student at the back of the queue
  assert.equal((await book(event, first)).body.status, 'waitlisted');
  const firstAgain = await call('GET', '/bookings/mine', { token: first.token });
  assert.equal(firstAgain.body[0].position, 2);
});

test('adding seats promotes waitlisted students, and the limit cannot drop below bookings', async () => {
  const event = await newEvent(1);
  await book(event, await newUser());
  await book(event, await newUser());

  const update = (capacity) =>
    call('PUT', `/events/${event._id}`, { token: organiser.token, body: eventBody(capacity) });

  assert.equal((await update(3)).body.seatsTaken, 2);
  assert.equal((await update(1)).status, 400);
});

test('20 students booking 5 seats at once: exactly 5 are confirmed', async () => {
  const event = await newEvent(5);
  const students = [];
  for (let i = 0; i < 20; i += 1) students.push(await newUser());

  await Promise.all(students.map((student) => book(event, student)));

  assert.equal(await Booking.countDocuments({ event: event._id, status: 'confirmed' }), 5);
  assert.equal(await Booking.countDocuments({ event: event._id, status: 'waitlisted' }), 15);
  assert.equal(await seatsTaken(event), 5);
});
