const express = require('express');
const router = express.Router();
const iv = require('../controllers/interviewController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.post('/', verifyToken, requireRole('employer'), iv.schedule);
router.get('/employer', verifyToken, requireRole('employer'), iv.getEmployerInterviews);
router.get('/mine', verifyToken, requireRole('seeker'), iv.getMyInterviews);
router.put('/:id', verifyToken, requireRole('employer'), iv.update);

module.exports = router;