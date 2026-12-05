import { Router } from 'express';
import requireAuth from '../middleware/requireAuth.js';
import requireHousehold from '../middleware/requireHousehold.js';

const router = Router();
router.use(requireAuth, requireHousehold);
// Every route below can use:
//   req.user        -> { id, name, email, householdId }  (the logged-in user)
//   req.householdId -> the user's household id (filter every query by it!)

// Example (replace with real routes):
router.get('/', async (req, res) => {
  res.json({ message: 'route works', user: req.user.name });
});

export default router;