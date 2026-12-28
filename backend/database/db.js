
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Store the database inside backend/database
const dbPath = path.join(__dirname, 'taskflow.db');

// Create database directory if it doesn't exist
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

// Connect to SQLite
const db = new Database(dbPath);

// Enable foreign key support
db.pragma('foreign_keys = ON');

// Create tasks table
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    taskName TEXT NOT NULL,
    description TEXT DEFAULT '',
    duration REAL NOT NULL CHECK(duration >= 0),
    dependencies TEXT NOT NULL DEFAULT '[]',
    priority INTEGER NOT NULL DEFAULT 2,
    status TEXT NOT NULL DEFAULT 'Pending',
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  );

     CREATE TABLE IF NOT EXISTS resources (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    quantity REAL NOT NULL DEFAULT 0 CHECK(quantity >= 0),
    unit TEXT NOT NULL,
    location TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Available',
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  );
    CREATE TABLE IF NOT EXISTS task_resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    taskId TEXT NOT NULL,
    resourceId TEXT NOT NULL,
    requiredQuantity REAL NOT NULL CHECK(requiredQuantity > 0),
    FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (resourceId) REFERENCES resources(id) ON DELETE CASCADE,
    UNIQUE(taskId, resourceId)
  );
`);

console.log('TaskFlow SQLite database connected successfully.');

module.exports = db;
