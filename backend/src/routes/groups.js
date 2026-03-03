const express = require('express');
const { body, validationResult } = require('express-validator');
const { Group, GroupMember, User, Expense, ExpenseSplit } = require('../models');
const { auth } = require('../middleware/auth');
const { Op } = require('sequelize');

const router = express.Router();
router.use(auth);

// Create group and add members (memberIds including creator)
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Group name is required'),
    body('memberIds').isArray({ min: 1 }).withMessage('At least one member required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
      const { name, memberIds } = req.body;
      const userId = req.user.id;
      const uniqueIds = [...new Set([userId, ...memberIds].map(Number))];
      const group = await Group.create({ name, createdBy: userId });
      await GroupMember.bulkCreate(uniqueIds.map((uid) => ({ groupId: group.id, userId: uid })));
      const members = await User.findAll({
        where: { id: uniqueIds },
        attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'],
      });
      return res.json({ success: true, group: { id: group.id, name: group.name, createdBy: userId, members } });
    } catch (e) {
      return res.status(500).json({ success: false, message: e.message });
    }
  }
);

// List my groups (not left)
router.get('/', async (req, res) => {
  try {
    const memberships = await GroupMember.findAll({
      where: { userId: req.user.id, leftAt: null },
      include: [{ model: Group, include: [{ model: User, as: 'Creator', attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] }] }],
    });
    const groups = await Promise.all(
      memberships.map(async (m) => {
        const g = m.Group;
        const memberList = await GroupMember.findAll({
          where: { groupId: g.id, leftAt: null },
          include: [{ model: User, attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] }],
        });
        return {
          id: g.id,
          name: g.name,
          createdBy: g.createdBy,
          creator: g.Creator,
          members: memberList.map((mm) => mm.User),
        };
      })
    );
    return res.json({ success: true, groups });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

// Get group by id with members
router.get('/:id', async (req, res) => {
  try {
    const member = await GroupMember.findOne({
      where: { groupId: req.params.id, userId: req.user.id, leftAt: null },
    });
    if (!member) return res.status(404).json({ success: false, message: 'Group not found or you left.' });
    const group = await Group.findByPk(req.params.id, {
      include: [{ model: User, as: 'Creator', attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] }],
    });
    if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });
    const memberList = await GroupMember.findAll({
      where: { groupId: group.id, leftAt: null },
      include: [{ model: User, attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'] }],
    });
    return res.json({
      success: true,
      group: {
        id: group.id,
        name: group.name,
        createdBy: group.createdBy,
        creator: group.Creator,
        members: memberList.map((m) => m.User),
      },
    });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

// Leave group
router.post('/:id/leave', async (req, res) => {
  try {
    const member = await GroupMember.findOne({
      where: { groupId: req.params.id, userId: req.user.id, leftAt: null },
    });
    if (!member) return res.status(404).json({ success: false, message: 'Group not found or already left.' });
    await member.update({ leftAt: new Date() });
    return res.json({ success: true, message: 'Left the group.' });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

// Search users by phone or name (for adding to group)
router.get('/search/users', async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (q.length < 2) return res.json({ success: true, users: [] });
    const users = await User.findAll({
      where: {
        id: { [Op.ne]: req.user.id },
        [Op.or]: [
          { phone: { [Op.like]: `%${q}%` } },
          { name: { [Op.like]: `%${q}%` } },
          { email: { [Op.like]: `%${q}%` } },
        ],
      },
      attributes: ['id', 'name', 'email', 'phone', 'profilePhoto'],
      limit: 20,
    });
    return res.json({ success: true, users });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

module.exports = router;
