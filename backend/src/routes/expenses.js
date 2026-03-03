const express = require('express');
const { body, validationResult } = require('express-validator');
const { Group, GroupMember, Expense, ExpenseSplit, User } = require('../models');
const { auth } = require('../middleware/auth');
const { Op } = require('sequelize');
const razorpayService = require('../services/razorpayService');

const router = express.Router();
router.use(auth);

// Ensure sum of amounts exactly equals total (no rounding error)
function roundToTwo(n) {
  return Math.round(n * 100) / 100;
}
function distributeExact(totalAmount, amounts) {
  const total = Number(totalAmount);
  const sum = amounts.reduce((s, a) => s + a, 0);
  if (sum === 0) return amounts;
  const diff = roundToTwo(total - sum);
  if (diff === 0) return amounts;
  amounts[0] = roundToTwo(amounts[0] + diff);
  return amounts;
}

function computeSplits(splitType, totalAmount, participantIds, splitMeta) {
  const amount = Number(totalAmount);
  const ids = participantIds.map(Number);
  const n = ids.length;
  if (splitType === 'equal') {
    const totalPaise = Math.round(amount * 100);
    const basePaise = Math.floor(totalPaise / n);
    const remainder = totalPaise - basePaise * n;
    return ids.map((userId, i) => {
      const paise = basePaise + (i < remainder ? 1 : 0);
      return { userId, amount: paise / 100 };
    });
  }
  if (splitType === 'amount') {
    const meta = splitMeta || {};
    const amounts = ids.map((userId) => roundToTwo(Number(meta[userId]) || 0));
    distributeExact(amount, amounts);
    return ids.map((userId, i) => ({ userId, amount: amounts[i] }));
  }
  if (splitType === 'percentage') {
    const meta = splitMeta || {};
    let amounts = ids.map((userId) => {
      const pct = Number(meta[userId]) || 0;
      return roundToTwo((amount * pct) / 100);
    });
    amounts = distributeExact(amount, amounts);
    return ids.map((userId, i) => ({ userId, amount: amounts[i] }));
  }
  if (splitType === 'shares') {
    const meta = splitMeta || {};
    const totalShares = ids.reduce((s, id) => s + (Number(meta[id]) || 0), 0) || 1;
    let amounts = ids.map((userId) => {
      const shares = Number(meta[userId]) || 0;
      const part = totalShares ? (amount * shares) / totalShares : 0;
      return roundToTwo(part);
    });
    amounts = distributeExact(amount, amounts);
    return ids.map((userId, i) => ({ userId, amount: amounts[i] }));
  }
  return [];
}

// Create expense
router.post(
  '/',
  [
    body('groupId').isInt().withMessage('Group is required'),
    body('totalAmount').isFloat({ min: 0.01 }).withMessage('Valid amount required'),
    body('splitType').isIn(['equal', 'amount', 'percentage', 'shares']).withMessage('Invalid split type'),
    body('participantIds').isArray({ min: 1 }).withMessage('At least one participant required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
      const { groupId, totalAmount, description, splitType, participantIds, splitMeta } = req.body;
      const userId = req.user.id;
      const member = await GroupMember.findOne({ where: { groupId, userId, leftAt: null } });
      if (!member) return res.status(403).json({ success: false, message: 'Not a member of this group.' });
      const group = await Group.findByPk(groupId);
      if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });
      const uniqueParticipants = [...new Set(participantIds.map(Number))];
      const validMembers = await GroupMember.findAll({
        where: { groupId, userId: uniqueParticipants, leftAt: null },
      });
      const validIds = validMembers.map((m) => m.userId);
      if (validIds.length !== uniqueParticipants.length) {
        return res.status(400).json({ success: false, message: 'All participants must be current group members.' });
      }
      const splits = computeSplits(splitType, totalAmount, validIds, splitMeta);
      const expense = await Expense.create({
        groupId,
        createdBy: userId,
        totalAmount,
        description: description || null,
        splitType,
        splitMeta: splitMeta || null,
      });
      await ExpenseSplit.bulkCreate(splits.map((s) => ({ expenseId: expense.id, userId: s.userId, amount: s.amount })));
      const withUser = await Expense.findByPk(expense.id, {
        include: [
          { model: User, as: 'Creator', attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] },
          { model: ExpenseSplit, include: [{ model: User, attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] }] },
        ],
      });
      return res.json({ success: true, expense: withUser });
    } catch (e) {
      return res.status(500).json({ success: false, message: e.message });
    }
  }
);

// List expenses for a group
router.get('/group/:groupId', async (req, res) => {
  try {
    const member = await GroupMember.findOne({
      where: { groupId: req.params.groupId, userId: req.user.id, leftAt: null },
    });
    if (!member) return res.status(403).json({ success: false, message: 'Not a member.' });
    const expenses = await Expense.findAll({
      where: { groupId: req.params.groupId },
      order: [['createdAt', 'DESC']],
      include: [
        { model: User, as: 'Creator', attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] },
        { model: ExpenseSplit, include: [{ model: User, attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] }] },
      ],
    });
    return res.json({ success: true, expenses });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

// Get single expense (creator or participant)
router.get('/:id', async (req, res) => {
  try {
    const expense = await Expense.findByPk(req.params.id, {
      include: [
        { model: Group },
        { model: User, as: 'Creator', attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] },
        { model: ExpenseSplit, include: [{ model: User, attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] }] },
      ],
    });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found.' });
    const isCreator = expense.createdBy === req.user.id;
    const isParticipant = expense.ExpenseSplits?.some((s) => s.userId === req.user.id);
    const member = await GroupMember.findOne({
      where: { groupId: expense.groupId, userId: req.user.id, leftAt: null },
    });
    if (!member && !isCreator) return res.status(403).json({ success: false, message: 'Access denied.' });
    return res.json({ success: true, expense });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

// Create Razorpay order for my split (amount in paise)
router.post('/:id/create-order', async (req, res) => {
  try {
    const split = await ExpenseSplit.findOne({
      where: { expenseId: req.params.id, userId: req.user.id },
      include: [{ model: Expense, attributes: ['id', 'description', 'totalAmount'] }],
    });
    if (!split) return res.status(404).json({ success: false, message: 'Split not found.' });
    if (split.paid) return res.status(400).json({ success: false, message: 'Already paid.' });
    const amount = Number(split.amount);
    if (amount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount.' });
    const receipt = `exp_${req.params.id}_split_${split.id}`;
    const { orderId, amount: amountPaise, currency } = await razorpayService.createOrder(amount, receipt);
    await split.update({ razorpayOrderId: orderId });
    const keyId = razorpayService.getKeyId();
    return res.json({
      success: true,
      orderId,
      amount: amountPaise,
      currency,
      keyId,
      splitAmount: amount,
    });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

// Verify Razorpay payment and mark split as paid
router.post(
  '/:id/verify-payment',
  [
    body('razorpay_order_id').trim().notEmpty().withMessage('Order ID required'),
    body('razorpay_payment_id').trim().notEmpty().withMessage('Payment ID required'),
    body('razorpay_signature').trim().notEmpty().withMessage('Signature required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0]?.msg });
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
      const split = await ExpenseSplit.findOne({
        where: { expenseId: req.params.id, userId: req.user.id },
      });
      if (!split) return res.status(404).json({ success: false, message: 'Split not found.' });
      if (split.paid) return res.json({ success: true, message: 'Already paid.', split });
      if (split.razorpayOrderId !== razorpay_order_id) return res.status(400).json({ success: false, message: 'Order mismatch.' });
      const valid = razorpayService.verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
      if (!valid) return res.status(400).json({ success: false, message: 'Payment verification failed.' });
      await split.update({
        paid: true,
        paidAt: new Date(),
        razorpayPaymentId: razorpay_payment_id,
      });
      const expense = await Expense.findByPk(req.params.id, {
        include: [
          { model: Group, attributes: ['id', 'name'] },
          { model: User, as: 'Creator', attributes: ['id', 'name', 'email'] },
          { model: ExpenseSplit, include: [{ model: User, attributes: ['id', 'name', 'email'] }] },
        ],
      });
      return res.json({ success: true, message: 'Payment successful.', split, expense });
    } catch (e) {
      return res.status(500).json({ success: false, message: e.message });
    }
  }
);

// Get payment receipt for my split (expense + my payment details)
router.get('/:id/receipt', async (req, res) => {
  try {
    const split = await ExpenseSplit.findOne({
      where: { expenseId: req.params.id, userId: req.user.id },
      include: [
        { model: User, attributes: ['id', 'name', 'email'] },
        {
          model: Expense,
          include: [
            { model: Group, attributes: ['id', 'name'] },
            { model: User, as: 'Creator', attributes: ['id', 'name', 'email'] },
            { model: ExpenseSplit, include: [{ model: User, attributes: ['id', 'name', 'email'] }] },
          ],
        },
      ],
    });
    if (!split) return res.status(404).json({ success: false, message: 'Split not found.' });
    if (!split.paid) return res.status(400).json({ success: false, message: 'Payment not completed yet.' });
    const expense = split.Expense;
    const receipt = {
      expenseId: expense.id,
      description: expense.description || 'Expense',
      groupName: expense.Group?.name,
      totalAmount: expense.totalAmount,
      currency: expense.currency || 'INR',
      splitType: expense.splitType,
      createdBy: expense.Creator?.name,
      myAmount: split.amount,
      paidAt: split.paidAt,
      razorpayOrderId: split.razorpayOrderId,
      razorpayPaymentId: split.razorpayPaymentId,
      paidBy: split.User?.name,
      paidByEmail: split.User?.email,
    };
    return res.json({ success: true, receipt });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

// Mark my split as paid (offline / other method)
router.post('/:id/mark-paid', async (req, res) => {
  try {
    const split = await ExpenseSplit.findOne({
      where: { expenseId: req.params.id, userId: req.user.id },
    });
    if (!split) return res.status(404).json({ success: false, message: 'Split not found.' });
    await split.update({ paid: true, paidAt: new Date() });
    return res.json({ success: true, message: 'Marked as paid.', split });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

// Dashboard: all splits assigned to me (across groups)
router.get('/dashboard/splits', async (req, res) => {
  try {
    const splits = await ExpenseSplit.findAll({
      where: { userId: req.user.id },
      include: [
        {
          model: Expense,
          include: [
            { model: Group, attributes: ['id', 'name'] },
            { model: User, as: 'Creator', attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] },
            { model: ExpenseSplit, include: [{ model: User, attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] }] },
          ],
        },
      ],
      order: [[{ model: Expense }, 'createdAt', 'DESC']],
    });
    const expenseIds = [...new Set(splits.map((s) => s.Expense?.id).filter(Boolean))];
    const paidCounts = await ExpenseSplit.findAll({
      where: { expenseId: expenseIds },
      attributes: ['expenseId', 'paid'],
    });
    const countMap = {};
    paidCounts.forEach((r) => {
      if (!countMap[r.expenseId]) countMap[r.expenseId] = { total: 0, paid: 0 };
      countMap[r.expenseId].total++;
      if (r.paid) countMap[r.expenseId].paid++;
    });
    const result = splits.map((s) => {
      const e = s.Expense ? s.Expense.toJSON() : null;
      if (!e) return null;
      const { total, paid } = countMap[e.id] || { total: 0, paid: 0 };
      const mySplit = { id: s.id, amount: s.amount, paid: s.paid, userId: s.userId };
      return { ...e, paidCount: paid, totalSplits: total, mySplit };
    }).filter(Boolean);
    return res.json({ success: true, splits: result });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

module.exports = router;
