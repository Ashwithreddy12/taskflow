const jwt = require('jsonwebtoken');
const { User } = require('../models');

const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'No token provided' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id, { attributes: { exclude: ['password'] } });
    if (!user) return res.status(401).json({ message: 'User not found' });

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

const isProjectAdmin = async (req, res, next) => {
  const { ProjectMember } = require('../models');
  const member = await ProjectMember.findOne({
    where: { projectId: req.params.projectId || req.params.id, userId: req.user.id }
  });
  if (!member || member.role !== 'admin') {
    // Also allow global admins
    if (req.user.role === 'admin') return next();
    return res.status(403).json({ message: 'Project admin access required' });
  }
  next();
};

module.exports = { authenticate, isAdmin, isProjectAdmin };
