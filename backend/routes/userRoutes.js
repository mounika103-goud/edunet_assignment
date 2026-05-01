const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { User } = require('../models');

// @desc    Get all users (for assigning tasks/projects)
// @route   GET /api/users
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'name', 'email', 'role'],
      order: [['name', 'ASC']]
    });
    res.status(200).json(users);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
