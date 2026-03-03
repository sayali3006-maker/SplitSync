const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const EXPENSE_SPLIT_TYPES = ['equal', 'amount', 'percentage', 'shares'];

const Expense = sequelize.define(
  'Expense',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    groupId: { type: DataTypes.INTEGER, allowNull: false },
    createdBy: { type: DataTypes.INTEGER, allowNull: false },
    totalAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    currency: { type: DataTypes.STRING(5), defaultValue: 'INR' },
    description: { type: DataTypes.STRING(255), allowNull: true },
    splitType: { type: DataTypes.ENUM(...EXPENSE_SPLIT_TYPES), allowNull: false },
    splitMeta: { type: DataTypes.JSON, allowNull: true }, // { userId: amount } or { userId: percentage } or { userId: shares }
  },
  { tableName: 'expenses', timestamps: true }
);

Expense.EXPENSE_SPLIT_TYPES = EXPENSE_SPLIT_TYPES;
module.exports = Expense;
