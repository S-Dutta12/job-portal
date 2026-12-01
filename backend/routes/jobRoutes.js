const express = require('express');
const router = express.Router();
const jobs = require('../controllers/jobController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const { getRecommendations } = require('../controllers/recommendationController');

router.get('/', jobs.searchJobs);                                              // public
router.get('/mine/list', verifyToken, requireRole('employer'), jobs.getMyJobs); // must stay above /:id
router.get('/recommended', verifyToken, requireRole('seeker'), getRecommendations);
router.get('/:id', jobs.getJob);                                               // public
router.post('/', verifyToken, requireRole('employer'), jobs.createJob);
router.put('/:id', verifyToken, requireRole('employer'), jobs.updateJob);
router.delete('/:id', verifyToken, requireRole('employer', 'admin'), jobs.deleteJob);
router.get('/:id/match', verifyToken, requireRole('seeker'), jobs.getMatch);

module.exports = router;