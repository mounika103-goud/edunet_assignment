const { Task, Project, User } = require('../models');

// @desc    Create a task
// @route   POST /api/tasks
// @access  Private/Admin
const createTask = async (req, res, next) => {
  try {
    const { title, description, projectId, assignedToId, status, dueDate } = req.body;

    // Check if project exists
    const project = await Project.findByPk(projectId);
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    const task = await Task.create({
      title,
      description,
      projectId,
      assignedToId,
      status: status || 'pending',
      dueDate
    });

    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
};

// @desc    Get tasks with optional filtering and pagination
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const offset = (page - 1) * limit;

    // Filtering
    let whereClause = {};

    if (req.query.projectId) {
      whereClause.projectId = req.query.projectId;
    }

    if (req.query.status) {
      whereClause.status = req.query.status;
    }

    // Role-based visibility
    if (req.user.role !== 'admin') {
      const user = await User.findByPk(req.user.id, {
        include: [{ model: Project, as: 'projects', attributes: ['id'] }]
      });
      
      const projectIds = user.projects.map(p => p.id);
      
      if (whereClause.projectId) {
        if (!projectIds.includes(parseInt(whereClause.projectId, 10))) {
          // If they filtered for a project they aren't in, return nothing
          whereClause.projectId = null; 
        }
      } else {
        whereClause.projectId = projectIds;
      }
    }

    const { count, rows } = await Task.findAndCountAll({
      where: whereClause,
      include: [
        { model: Project, attributes: ['id', 'name'] },
        { model: User, as: 'assignedUser', attributes: ['id', 'name', 'email'] }
      ],
      offset,
      limit,
      order: [['createdAt', 'DESC']]
    });

    res.status(200).json({
      success: true,
      count: rows.length,
      total: count,
      page,
      pages: Math.ceil(count / limit),
      data: rows
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task status
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
  try {
    const { status, assignedToId, title, description, dueDate } = req.body;

    let task = await Task.findByPk(req.params.id);

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    // Role-based update permission
    if (req.user.role !== 'admin') {
      // Member trying to update
      if (task.assignedToId && task.assignedToId !== req.user.id) {
        res.status(403);
        throw new Error('Not authorized to update this task');
      }
      
      // Members can ONLY update status based on requirements
      task.status = status || task.status;
    } else {
      // Admin can update anything
      task.status = status || task.status;
      task.assignedToId = assignedToId || task.assignedToId;
      task.title = title || task.title;
      task.description = description || task.description;
      task.dueDate = dueDate || task.dueDate;
    }

    await task.save();

    res.status(200).json(task);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  getTasks,
  updateTask
};
