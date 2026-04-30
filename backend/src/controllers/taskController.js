const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { Task, Project, ProjectMember, User } = require('../models');

const checkProjectAccess = async (projectId, userId, userRole) => {
  if (userRole === 'admin') return true;
  const member = await ProjectMember.findOne({ where: { projectId, userId } });
  return !!member;
};

exports.createTask = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { projectId } = req.params;
    const hasAccess = await checkProjectAccess(projectId, req.user.id, req.user.role);
    if (!hasAccess) return res.status(403).json({ message: 'Access denied' });

    const task = await Task.create({ ...req.body, projectId, creatorId: req.user.id });
    const fullTask = await Task.findByPk(task.id, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'creator', attributes: ['id', 'name'] },
      ],
    });
    res.status(201).json(fullTask);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getTasks = async (req, res) => {
  try {
    const { projectId } = req.params;
    const hasAccess = await checkProjectAccess(projectId, req.user.id, req.user.role);
    if (!hasAccess) return res.status(403).json({ message: 'Access denied' });

    const where = { projectId };
    if (req.query.status) where.status = req.query.status;
    if (req.query.priority) where.priority = req.query.priority;
    if (req.query.assigneeId) where.assigneeId = req.query.assigneeId;

    const tasks = await Task.findAll({
      where,
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'creator', attributes: ['id', 'name'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getTask = async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.taskId, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'creator', attributes: ['id', 'name'] },
        { model: Project, attributes: ['id', 'name'] },
      ],
    });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updateTask = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;
    const task = await Task.findByPk(taskId);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const hasAccess = await checkProjectAccess(projectId, req.user.id, req.user.role);
    if (!hasAccess) return res.status(403).json({ message: 'Access denied' });

    // Members can only update their own tasks or tasks assigned to them
    if (req.user.role !== 'admin') {
      const member = await ProjectMember.findOne({ where: { projectId, userId: req.user.id } });
      if (member?.role !== 'admin' && task.creatorId !== req.user.id && task.assigneeId !== req.user.id) {
        // Allow status updates by any member
        const allowedFields = ['status'];
        const updates = {};
        allowedFields.forEach(f => { if (req.body[f]) updates[f] = req.body[f]; });
        await task.update(updates);
        return res.json(task);
      }
    }

    await task.update(req.body);
    const updated = await Task.findByPk(taskId, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'creator', attributes: ['id', 'name'] },
      ],
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;
    const task = await Task.findByPk(taskId);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const member = await ProjectMember.findOne({ where: { projectId, userId: req.user.id } });
    if (member?.role !== 'admin' && task.creatorId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Permission denied' });
    }

    await task.destroy();
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();

    let taskWhere = {};
    if (req.user.role !== 'admin') {
      taskWhere.assigneeId = userId;
    }

    const [total, todo, inProgress, review, done, overdue] = await Promise.all([
      Task.count({ where: taskWhere }),
      Task.count({ where: { ...taskWhere, status: 'todo' } }),
      Task.count({ where: { ...taskWhere, status: 'in_progress' } }),
      Task.count({ where: { ...taskWhere, status: 'review' } }),
      Task.count({ where: { ...taskWhere, status: 'done' } }),
      Task.count({ where: { ...taskWhere, dueDate: { [Op.lt]: now }, status: { [Op.ne]: 'done' } } }),
    ]);

    const recentTasks = await Task.findAll({
      where: taskWhere,
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name'] },
        { model: Project, attributes: ['id', 'name'] },
      ],
      order: [['updatedAt', 'DESC']],
      limit: 5,
    });

    const overdueTasks = await Task.findAll({
      where: { ...taskWhere, dueDate: { [Op.lt]: now }, status: { [Op.ne]: 'done' } },
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name'] },
        { model: Project, attributes: ['id', 'name'] },
      ],
      order: [['dueDate', 'ASC']],
      limit: 5,
    });

    res.json({ stats: { total, todo, inProgress, review, done, overdue }, recentTasks, overdueTasks });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
