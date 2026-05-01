const User = require('./User');
const Project = require('./Project');
const Task = require('./Task');

// Associations

// Project Creator (User)
Project.belongsTo(User, { as: 'creator', foreignKey: 'createdById' });
User.hasMany(Project, { foreignKey: 'createdById' });

// Project Members (Many-to-Many)
Project.belongsToMany(User, { through: 'ProjectMembers', as: 'members' });
User.belongsToMany(Project, { through: 'ProjectMembers', as: 'projects' });

// Tasks in a Project
Task.belongsTo(Project, { foreignKey: 'projectId' });
Project.hasMany(Task, { foreignKey: 'projectId' });

// Task Assignee
Task.belongsTo(User, { as: 'assignedUser', foreignKey: 'assignedToId' });
User.hasMany(Task, { foreignKey: 'assignedToId' });

module.exports = {
  User,
  Project,
  Task
};
