const express = require('express');
const router = express.Router();
const apps = require('../controllers/applicationController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const { uploadResume } = require('../middleware/uploadMiddleware');

router.post('/', verifyToken, requireRole('seeker'), uploadResume, apps.applyForJob);
router.get('/mine', verifyToken, requireRole('seeker'), apps.getMyApplications);
router.get('/job/:jobId', verifyToken, requireRole('employer'), apps.getApplicationsForJob);
router.put('/:id/status', verifyToken, requireRole('employer'), apps.updateStatus);
router.get('/:id/resume', verifyToken, apps.downloadResume);

module.exports = router;