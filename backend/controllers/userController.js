const User = require('../models/User');

// GET /api/user/profile
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.status(200).json(user);
  } catch (err) {
    console.error('GET PROFILE ERROR:', err);
    return res.status(500).json({ message: 'Server error: ' + err.message });
  }
};

// PUT /api/user/profile
exports.updateProfile = async (req, res) => {
  try {
    const { income, savingsGoal, name } = req.body;
    const updateFields = {};

    if (income !== undefined) updateFields.income = parseFloat(income) || 0;
    if (savingsGoal !== undefined) updateFields.savingsGoal = parseFloat(savingsGoal) || 0;
    if (name && name.trim()) updateFields.name = name.trim();

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updateFields },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json(user);
  } catch (err) {
    console.error('UPDATE PROFILE ERROR:', err);
    return res.status(500).json({ message: 'Server error: ' + err.message });
  }
};