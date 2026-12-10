import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as events from '../controllers/eventController.js';
import { bookEvent } from '../controllers/bookingController.js';

const router = Router();
const organiser = [requireAuth, requireRole('organiser')];

router.get('/', events.listEvents);
router.get('/:id', events.getEvent);
router.post('/', organiser, events.createEvent);
router.put('/:id', organiser, events.updateEvent);
router.delete('/:id', organiser, events.deleteEvent);
router.get('/:id/attendees', organiser, events.listAttendees);
router.post('/:id/book', requireAuth, requireRole('student'), bookEvent);

export default router;
