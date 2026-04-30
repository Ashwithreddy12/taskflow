const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { Project, ProjectMember, User, Task } = require('../models');

exports.createProject = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { name, description, deadline } = req.body;
    const project = await Project.create({ name, description, deadline, ownerId: req.user.id });

    // Add creator as project admin
    await ProjectMember.create({ projectId: project.id, userId: req.user.id, role: 'admin' });

    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getProjects = async (req, res) => {
  try {
    let projects;
    if (req.user.role === 'admin') {
      projects = await Project.findAll({
        include: [
          { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
          { model: User, as: 'members', attributes: ['id', 'name', 'email'], through: { attributes: ['role'] } },
        ],
        order: [['createdAt', 'DESC']],
      });
    } else {
      const memberships = await ProjectMember.findAll({ where: { userId: req.user.id } });
      const projectIds = memberships.map(m => m.projectId);
      projects = await Project.findAll({
        where: { id: { [Op.in]: projectIds } },
        include: [
          { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
          { model: User, as: 'members', attributes: ['id', 'name', 'email'], through: { attributes: ['role'] } },
        ],
        order: [['createdAt', 'DESC']],
      });
    }
    res.json(projects);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getProject = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id, {
      include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'members', attributes: ['id', 'name', 'email'], through: { attributes: ['role'] } },
        { model: Task, include: [
          { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
          { model: User, as: 'creator', attributes: ['id', 'name'] },
        ]},
      ],
    });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    // Check membership
    if (req.user.role !== 'admin') {
      const member = await ProjectMember.findOne({ where: { projectId: project.id, userId: req.user.id } });
      if (!member) return res.status(403).json({ message: 'Access denied' });
    }

    res.json(project);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updateProject = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const member = await ProjectMember.findOne({ where: { projectId: project.id, userId: req.user.id, role: 'admin' } });
    if (!member && req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });

    await project.update(req.body);
    res.json(project);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (project.ownerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only owner or admin can delete' });
    }

    await project.destroy();
    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.addMember = async (req, res) => {
  try {
    const { userId, role } = req.body;
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const callerMember = await ProjectMember.findOne({ where: { projectId: project.id, userId: req.user.id, role: 'admin' } });
    if (!callerMember && req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const existing = await ProjectMember.findOne({ where: { projectId: project.id, userId } });
    if (existing) return res.status(409).json({ message: 'User already a member' });

    const member = await ProjectMember.create({ projectId: project.id, userId, role: role || 'member' });
    res.status(201).json(member);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.removeMember = async (req, res) => {
  try {
    const { userId } = req.params;
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const callerMember = await ProjectMember.findOne({ where: { projectId: project.id, userId: req.user.id, role: 'admin' } });
    if (!callerMember && req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });

    await ProjectMember.destroy({ where: { projectId: project.id, userId } });
    res.json({ message: 'Member removed' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getMembers = async (req, res) => {
  try {
    const members = await ProjectMember.findAll({
      where: { projectId: req.params.id },
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email', 'role'] }],
    });
    res.json(members);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
