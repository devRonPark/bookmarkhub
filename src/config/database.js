const sqlite3 = require('sqlite3').verbose();
const path = require('path');

let db = null;

/**
 * Get database instance (singleton pattern)
 * @returns {sqlite3.Database}
 */
function getDatabase() {
  if (db) {
    return db;
  }

  const dbPath =
    process.env.DB_PATH ||
    path.join(__dirname, '../../database/bookmarkhub.db');

  // Use :memory: for tests or create file-based database
  const dbLocation = dbPath === ':memory:' ? ':memory:' : dbPath;

  db = new sqlite3.Database(dbLocation, async err => {
    if (err) {
      console.error('Error opening database:', err.message);
      throw err;
    }
    console.log(`📦 Connected to SQLite database: ${dbLocation}`);
  });

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON', pragmaErr => {
    if (pragmaErr) {
      console.error('Error enabling foreign keys:', pragmaErr.message);
    }
  });

  return db;
}

/**
 * Close database connection
 */
function closeDatabase() {
  if (db) {
    db.close(err => {
      if (err) {
        console.error('Error closing database:', err.message);
      } else {
        console.log('📦 Database connection closed');
      }
      db = null;
    });
  }
}

/**
 * Run a SQL query (for INSERT, UPDATE, DELETE)
 * @param {string} sql - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise}
 */
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDatabase().run(sql, params, function (err) {
      if (err) {
        reject(err);
      } else {
        resolve({ id: this.lastID, changes: this.changes });
      }
    });
  });
}

/**
 * Get a single row
 * @param {string} sql - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise}
 */
function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDatabase().get(sql, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
}

/**
 * Get all rows
 * @param {string} sql - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise}
 */
function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDatabase().all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
}

module.exports = {
  getDatabase,
  closeDatabase,
  run,
  get,
  all,
};
