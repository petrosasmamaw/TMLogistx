import { Router } from 'express';
import { listAuditLogs } from '../controllers/auditController.js';
import { authenticateJWT, requireRoles } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateJWT, requireRoles(['SYSTEM_ADMIN']), listAuditLogs);

export default router;