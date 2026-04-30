const router = require('express').Router();
const { authenticate, isAdmin } = require('../middleware/auth');
const { getAllUsers, updateUser, deleteUser } = require('../controllers/userController');
const { getDashboard } = require('../controllers/taskController');

router.use(authenticate);

router.get('/dashboard', getDashboard);
router.get('/', isAdmin, getAllUsers);
router.put('/:id', isAdmin, updateUser);
router.delete('/:id', isAdmin, deleteUser);

module.exports = router;
