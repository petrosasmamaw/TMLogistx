import { Router } from 'express';
import { getUsers, createUser, updateUser, deleteUser } from '../controllers/userController.js';
import { authenticateJWT, requireRoles } from '../middleware/auth.js';
import { WORKER_USER_ROLES } from '../constants/roles.js';

const router = Router();

// All user management routes require authentication
router.use(authenticateJWT);

// Get users (scoped to authorized projects)
router.get('/', getUsers);

// Create users (SYSTEM_ADMIN or MASTER_PERSON for authorized projects)
router.post('/', requireRoles(...WORKER_USER_ROLES), createUser);

router.patch('/:id', requireRoles(...WORKER_USER_ROLES), updateUser);

// Deactivate user
router.delete('/:id', requireRoles('SYSTEM_ADMIN', 'MASTER_PERSON'), deleteUser);

export default router;
