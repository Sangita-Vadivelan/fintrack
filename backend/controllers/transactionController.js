const Transaction = require('../models/Transaction');

// POST /api/transactions/add
exports.addTransaction = async (req, res) => {
  try {
    const { amount, category, type, note, date } = req.body;

    if (!amount || !category || !type) {
      return res.status(400).json({ message: 'amount, category, and type are required' });
    }

    if (!['income', 'expense'].includes(type)) {
      return res.status(400).json({ message: 'type must be income or expense' });
    }

    const tx = await Transaction.create({
      userId: req.userId,
      amount: parseFloat(amount),
      category: category.trim(),
      type,
      note: note ? note.trim() : '',
      date: date ? new Date(date) : new Date()
    });

    return res.status(201).json(tx);
  } catch (err) {
    console.error('ADD TRANSACTION ERROR:', err);
    return res.status(500).json({ message: 'Server error: ' + err.message });
  }
};

// GET /api/transactions
exports.getTransactions = async (req, res) => {
  try {
    const { type, category, limit = 200 } = req.query;
    const filter = { userId: req.userId };
    if (type) filter.type = type;
    if (category) filter.category = new RegExp(category, 'i');

    const txs = await Transaction.find(filter)
      .sort({ date: -1 })
      .limit(Number(limit));

    return res.status(200).json(txs);
  } catch (err) {
    console.error('GET TRANSACTIONS ERROR:', err);
    return res.status(500).json({ message: 'Server error: ' + err.message });
  }
};

// DELETE /api/transactions/:id
exports.deleteTransaction = async (req, res) => {
  try {
    const tx = await Transaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId
    });

    if (!tx) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    return res.status(200).json({ message: 'Transaction deleted successfully' });
  } catch (err) {
    console.error('DELETE TRANSACTION ERROR:', err);
    return res.status(500).json({ message: 'Server error: ' + err.message });
  }
};

// GET /api/transactions/summary
exports.getSummary = async (req, res) => {
  try {
    const txs = await Transaction.find({ userId: req.userId });

    const totalIncome = txs
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = txs
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const balance = totalIncome - totalExpense;

    return res.status(200).json({ totalIncome, totalExpense, balance });
  } catch (err) {
    console.error('GET SUMMARY ERROR:', err);
    return res.status(500).json({ message: 'Server error: ' + err.message });
  }
};

// GET /api/transactions/analytics
exports.getAnalytics = async (req, res) => {
  try {
    const txs = await Transaction.find({ userId: req.userId }).sort({ date: 1 });

    // Group by month label
    const monthlyMap = {};
    txs.forEach(tx => {
      const key = new Date(tx.date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short'
      });
      if (!monthlyMap[key]) {
        monthlyMap[key] = { income: 0, expense: 0 };
      }
      monthlyMap[key][tx.type] += tx.amount;
    });

    const labels = Object.keys(monthlyMap);
    const incomeData = labels.map(l => monthlyMap[l].income);
    const expenseData = labels.map(l => monthlyMap[l].expense);

    // Cumulative savings over time
    let cumIncome = 0;
    let cumExpense = 0;
    const savingsData = labels.map((l, i) => {
      cumIncome += incomeData[i];
      cumExpense += expenseData[i];
      return cumIncome - cumExpense;
    });

    // Category breakdown (expenses only)
    const catMap = {};
    txs
      .filter(t => t.type === 'expense')
      .forEach(t => {
        catMap[t.category] = (catMap[t.category] || 0) + t.amount;
      });

    return res.status(200).json({
      labels,
      incomeData,
      expenseData,
      savingsData,
      categoryBreakdown: catMap
    });
  } catch (err) {
    console.error('GET ANALYTICS ERROR:', err);
    return res.status(500).json({ message: 'Server error: ' + err.message });
  }
};