const express = require('express');
const router = express.Router();
const admin = require('../controllers/adminController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Every route in this file is admin-only
router.use(verifyToken, requireRole('admin'));

router.get('/stats', admin.getStats);
router.get('/users', admin.getUsers);
router.put('/users/:id/status', admin.setUserStatus);
router.delete('/users/:id', admin.deleteUser);
router.get('/jobs', admin.getAllJobs);
router.get('/applications', admin.getAllApplications);

module.exports = router;