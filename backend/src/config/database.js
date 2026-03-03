const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

const useSqlite = !process.env.DB_HOST && !process.env.DB_NAME;

const sequelize = useSqlite
  ? new Sequelize({
      dialect: 'sqlite',
      storage: path.join(__dirname, '../../data/split_expense.sqlite'),
      logging: false,
    })
  : new Sequelize(
      process.env.DB_NAME || 'split_expense',
      process.env.DB_USER || 'root',
      process.env.DB_PASSWORD || '',
      {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        dialect: 'mysql',
        logging: false,
        pool: { max: 5, min: 0, acquire: 30000, idle: 10000 },
      }
    );

module.exports = { sequelize, Sequelize };
