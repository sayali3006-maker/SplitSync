/**
 * Seed script: creates tables (sync) and inserts dummy users + sample group/expense.
 * Run: node src/scripts/seed.js
 * Requires: database configured in .env (or SQLite by default).
 */
const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/database');
const { User, Otp, Group, GroupMember, Expense, ExpenseSplit } = require('../models');

const DUMMY_USERS = [
  { email: 'alice@example.com', name: 'Alice', phone: '9876543210', password: 'password123' },
  { email: 'bob@example.com', name: 'Bob', phone: '9876543211', password: 'password123' },
  { email: 'carol@example.com', name: 'Carol', phone: '9876543212', password: 'password123' },
];

async function seed() {
  try {
    await sequelize.authenticate();
    console.log('Syncing database...');
    await sequelize.sync({ alter: true });

    const hashed = await Promise.all(
      DUMMY_USERS.map(async (u) => ({
        ...u,
        password: await bcrypt.hash(u.password, 10),
      }))
    );

    for (const u of hashed) {
      const [user, created] = await User.findOrCreate({
        where: { email: u.email },
        defaults: {
          email: u.email,
          name: u.name,
          phone: u.phone,
          password: u.password,
          isVerified: true,
        },
      });
      if (created) console.log('Created user:', user.email);
    }

    const alice = await User.findOne({ where: { email: 'alice@example.com' } });
    const bob = await User.findOne({ where: { email: 'bob@example.com' } });
    const carol = await User.findOne({ where: { email: 'carol@example.com' } });
    if (alice && bob && carol) {
      const [group, groupCreated] = await Group.findOrCreate({
        where: { name: 'Dummy Trip', createdBy: alice.id },
        defaults: { name: 'Dummy Trip', createdBy: alice.id },
      });
      if (groupCreated) {
        await GroupMember.bulkCreate([
          { groupId: group.id, userId: alice.id },
          { groupId: group.id, userId: bob.id },
          { groupId: group.id, userId: carol.id },
        ]);
        const expense = await Expense.create({
          groupId: group.id,
          createdBy: alice.id,
          totalAmount: 1500,
          description: 'Dinner',
          splitType: 'equal',
        });
        await ExpenseSplit.bulkCreate([
          { expenseId: expense.id, userId: alice.id, amount: 500 },
          { expenseId: expense.id, userId: bob.id, amount: 500 },
          { expenseId: expense.id, userId: carol.id, amount: 500 },
        ]);
        console.log('Created dummy group "Dummy Trip" and expense "Dinner" (₹1500 split equally).');
      }
    }

    console.log('Seed completed.');
    process.exit(0);
  } catch (e) {
    console.error('Seed failed:', e.message);
    process.exit(1);
  }
}

seed();
