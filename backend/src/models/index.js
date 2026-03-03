const { sequelize } = require('../config/database');
const User = require('./User');
const Otp = require('./Otp');
const Group = require('./Group');
const GroupMember = require('./GroupMember');
const Expense = require('./Expense');
const ExpenseSplit = require('./ExpenseSplit');

User.hasMany(Group, { foreignKey: 'createdBy' });
Group.belongsTo(User, { foreignKey: 'createdBy', as: 'Creator' });

Group.belongsToMany(User, { through: GroupMember, foreignKey: 'groupId', otherKey: 'userId' });
User.belongsToMany(Group, { through: GroupMember, foreignKey: 'userId', otherKey: 'groupId' });

GroupMember.belongsTo(Group, { foreignKey: 'groupId' });
GroupMember.belongsTo(User, { foreignKey: 'userId' });
Group.hasMany(GroupMember, { foreignKey: 'groupId' });
User.hasMany(GroupMember, { foreignKey: 'userId' });

Expense.belongsTo(Group, { foreignKey: 'groupId' });
Expense.belongsTo(User, { foreignKey: 'createdBy', as: 'Creator' });
Group.hasMany(Expense, { foreignKey: 'groupId' });
User.hasMany(Expense, { foreignKey: 'createdBy' });

ExpenseSplit.belongsTo(Expense, { foreignKey: 'expenseId' });
ExpenseSplit.belongsTo(User, { foreignKey: 'userId' });
Expense.hasMany(ExpenseSplit, { foreignKey: 'expenseId' });
User.hasMany(ExpenseSplit, { foreignKey: 'userId' });

module.exports = {
  sequelize,
  User,
  Otp,
  Group,
  GroupMember,
  Expense,
  ExpenseSplit,
};
