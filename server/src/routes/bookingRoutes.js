import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { cancelBooking, myBookings } from '../controllers/bookingController.js';

const router = Router();

router.use(requireAuth, requireRole('student'));
router.get('/mine', myBookings);
router.delete('/:id', cancelBooking);

export default router;
