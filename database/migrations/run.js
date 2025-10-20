require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { getDatabase, closeDatabase } = require('../../src/config/database');

/**
 * Run database migrations
 */
async function runMigrations() {
  console.log('🔄 Running database migrations...');

  try {
    const db = getDatabase();
    const migrationFile = path.join(__dirname, '001_initial_schema.sql');
    const sql = fs.readFileSync(migrationFile, 'utf8');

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

    console.log('✅ Migrations completed successfully');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    closeDatabase();
  }
}

// Run if called directly
if (require.main === module) {
  runMigrations();
}

module.exports = { runMigrations };
