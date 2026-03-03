const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ExpenseSplit = sequelize.define(
  'ExpenseSplit',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    expenseId: { type: DataTypes.INTEGER, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    paid: { type: DataTypes.BOOLEAN, defaultValue: false },
    paidAt: { type: DataTypes.DATE, allowNull: true },
    razorpayOrderId: { type: DataTypes.STRING(100), allowNull: true },
    razorpayPaymentId: { type: DataTypes.STRING(100), allowNull: true },
  },
  { tableName: 'expense_splits', timestamps: true }
);

module.exports = ExpenseSplit;
