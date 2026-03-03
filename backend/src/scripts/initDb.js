const path = require('path');
const fs = require('fs');
const { sequelize } = require('../config/database');
const models = require('../models');

const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

async function init() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ force: true });
    console.log('Database synced successfully.');
    process.exit(0);
  } catch (e) {
    console.error('Database init failed:', e.message);
    process.exit(1);
  }
}

init();
