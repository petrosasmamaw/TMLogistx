import { Router } from 'express';
import {
  getRequests,
  getMyRequests,
  getRequestById,
  getRequestFormContext,
  createRequest,
  cancelRequest,
  rejectRequest,
  purgePendingRequests
} from '../controllers/requestController.js';
import { authenticateJWT, requireRoles } from '../middleware/auth.js';
import { DISPATCH_ROLES } from '../constants/roles.js';

const router = Router();

router.use(authenticateJWT);

router.get('/', getRequests);
router.get('/my', getMyRequests);
router.get('/form-context', getRequestFormContext);
router.delete('/pending', requireRoles(...DISPATCH_ROLES), purgePendingRequests);
router.get('/:id', getRequestById);
router.post('/', createRequest);
router.patch('/:id/cancel', cancelRequest);
router.patch('/:id/reject', requireRoles(...DISPATCH_ROLES), rejectRequest);

export default router;
