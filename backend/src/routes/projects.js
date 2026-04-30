const router = require('express').Router();
const { body } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const {
  createProject, getProjects, getProject, updateProject, deleteProject,
  addMember, removeMember, getMembers
} = require('../controllers/projectController');

router.use(authenticate);

router.post('/', [body('name').trim().notEmpty().withMessage('Project name required')], createProject);
router.get('/', getProjects);
router.get('/:id', getProject);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);
router.get('/:id/members', getMembers);
router.post('/:id/members', addMember);
router.delete('/:id/members/:userId', removeMember);

module.exports = router;
