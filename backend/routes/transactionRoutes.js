const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const {
  addTransaction, getTransactions, deleteTransaction,
  getSummary, getAnalytics
} = require('../controllers/transactionController');

router.use(auth);
router.post('/add', addTransaction);
router.get('/', getTransactions);
router.delete('/:id', deleteTransaction);
router.get('/summary', getSummary);
router.get('/analytics', getAnalytics);

module.exports = router;