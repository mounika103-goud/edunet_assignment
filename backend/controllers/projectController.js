const { Project, User } = require('../models');

// @desc    Create a project
// @route   POST /api/projects
// @access  Private/Admin
const createProject = async (req, res, next) => {
  try {
    const { name, description, members } = req.body;

    const project = await Project.create({
      name,
      description,
      createdById: req.user.id
    });

    if (members && members.length > 0) {
      await project.setMembers(members);
    }

    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all projects (based on user access)
// @route   GET /api/projects
// @access  Private
const getProjects = async (req, res, next) => {
  try {
    let projects;

    if (req.user.role === 'admin') {
      // Admins see all projects
      projects = await Project.findAll({
        include: [
          { model: User, as: 'creator', attributes: ['id', 'name', 'email'] },
          { model: User, as: 'members', attributes: ['id', 'name', 'email'], through: { attributes: [] } }
        ]
      });
    } else {
      // Members only see projects they are a part of
      const user = await User.findByPk(req.user.id, {
        include: [
          {
            model: Project,
            as: 'projects',
            include: [
              { model: User, as: 'creator', attributes: ['id', 'name', 'email'] },
              { model: User, as: 'members', attributes: ['id', 'name', 'email'], through: { attributes: [] } }
            ]
          }
        ]
      });
      projects = user.projects;
    }

    res.status(200).json(projects);
  } catch (error) {
    next(error);
  }
};

// @desc    Add/remove members from a project
// @route   PUT /api/projects/:id/members
// @access  Private/Admin
const updateProjectMembers = async (req, res, next) => {
  try {
    const { members } = req.body; // Expecting an array of user IDs

    const project = await Project.findByPk(req.params.id);

    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    await project.setMembers(members);

    const updatedProject = await Project.findByPk(req.params.id, {
      include: [
        { model: User, as: 'members', attributes: ['id', 'name', 'email'], through: { attributes: [] } }
      ]
    });

    res.status(200).json(updatedProject);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProject,
  getProjects,
  updateProjectMembers
};
