const express = require('express');
const router = express.Router();
const { saveResume, deleteResume } = require('../controllers/resumeController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const { uploadResume } = require('../middleware/uploadMiddleware');

router.post('/', verifyToken, requireRole('seeker'), uploadResume, saveResume);
router.delete('/', verifyToken, requireRole('seeker'), deleteResume);

module.exports = router;