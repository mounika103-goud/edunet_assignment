const express = require('express');
const router = express.Router();
const { createProject, getProjects, updateProjectMembers } = require('../controllers/projectController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/roleMiddleware');

router.route('/')
  .post(protect, admin, createProject)
  .get(protect, getProjects);

router.route('/:id/members')
  .put(protect, admin, updateProjectMembers);

module.exports = router;
