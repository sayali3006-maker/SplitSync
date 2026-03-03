const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Otp = sequelize.define(
  'Otp',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    email: { type: DataTypes.STRING(255), allowNull: false },
    code: { type: DataTypes.STRING(6), allowNull: false },
    purpose: { type: DataTypes.ENUM('register', 'login', 'forgot_password'), allowNull: false },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    used: { type: DataTypes.BOOLEAN, defaultValue: false },
  },
  { tableName: 'otps', timestamps: true }
);

module.exports = Otp;
