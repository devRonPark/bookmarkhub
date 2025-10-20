require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { getDatabase, closeDatabase } = require('../../src/config/database');

/**
 * Run database seeds
 */
async function runSeeds() {
  console.log('🌱 Running database seeds...');

  try {
    const db = getDatabase();
    const seedFile = path.join(__dirname, 'default_categories.sql');
    const sql = fs.readFileSync(seedFile, 'utf8');

    // Split by semicolon and execute each statement
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    for (const statement of statements) {
      await new Promise((resolve, reject) => {
        db.run(statement, err => {
          if (err) reject(err);
          else resolve();
        });
      });
    }

    console.log('✅ Seeds completed successfully');
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  } finally {
    closeDatabase();
  }
}

// Run if called directly
if (require.main === module) {
  runSeeds();
}

module.exports = { runSeeds };
