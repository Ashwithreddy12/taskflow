const router = require('express').Router({ mergeParams: true });
const { body } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { createTask, getTasks, getTask, updateTask, deleteTask } = require('../controllers/taskController');

router.use(authenticate);

router.post('/', [body('title').trim().notEmpty().withMessage('Task title required')], createTask);
router.get('/', getTasks);
router.get('/:taskId', getTask);
router.put('/:taskId', updateTask);
router.delete('/:taskId', deleteTask);

module.exports = router;
