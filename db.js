const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'tasks.sqlite');
const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      details TEXT,
      category TEXT,
      completed INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);
});

module.exports = {
  getAllTasks: () => all('SELECT * FROM tasks ORDER BY completed, created_at DESC'),
  createTask: (task) => run('INSERT INTO tasks (title, details, category, completed) VALUES (?, ?, ?, ?)', [task.title, task.details || '', task.category || 'Motivation', task.completed ? 1 : 0]),
  updateTask: (id, task) => run('UPDATE tasks SET title = ?, details = ?, category = ? WHERE id = ?', [task.title, task.details || '', task.category || 'Motivation', id]),
  deleteTask: (id) => run('DELETE FROM tasks WHERE id = ?', [id]),
  toggleComplete: async (id, completed) => {
    const val = completed ? 1 : 0;
    await run('UPDATE tasks SET completed = ? WHERE id = ?', [val, id]);
    return get('SELECT * FROM tasks WHERE id = ?', [id]);
  }
};
