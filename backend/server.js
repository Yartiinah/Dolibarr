import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Database connection
const dbPath = join(__dirname, '../database/holidays.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initDb();
  }
});

// Initialize database and create table
function initDb() {
  db.run(`CREATE TABLE IF NOT EXISTS holidays (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    date TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) {
      console.error('Error creating table:', err.message);
    } else {
      console.log('Holidays table ready');
    }
  });
}

// CRUD Routes

// GET all holidays
app.get('/api/holidays', (req, res) => {
  db.all('SELECT * FROM holidays ORDER BY date', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ data: rows });
  });
});

// GET single holiday by ID
app.get('/api/holidays/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM holidays WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Holiday not found' });
      return;
    }
    res.json({ data: row });
  });
});

// POST create new holiday
app.post('/api/holidays', (req, res) => {
  const { name, date, description } = req.body;
  
  if (!name || !date) {
    res.status(400).json({ error: 'Name and date are required' });
    return;
  }

  const sql = 'INSERT INTO holidays (name, date, description) VALUES (?, ?, ?)';
  db.run(sql, [name, date, description || null], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.status(201).json({ 
      data: { 
        id: this.lastID, 
        name, 
        date, 
        description,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } 
    });
  });
});

// PUT update holiday
app.put('/api/holidays/:id', (req, res) => {
  const { id } = req.params;
  const { name, date, description } = req.body;
  
  if (!name || !date) {
    res.status(400).json({ error: 'Name and date are required' });
    return;
  }

  const sql = 'UPDATE holidays SET name = ?, date = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
  db.run(sql, [name, date, description || null, id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Holiday not found' });
      return;
    }
    res.json({ 
      data: { 
        id: parseInt(id), 
        name, 
        date, 
        description,
        updated_at: new Date().toISOString()
      } 
    });
  });
});

// DELETE holiday
app.delete('/api/holidays/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM holidays WHERE id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Holiday not found' });
      return;
    }
    res.json({ message: 'Holiday deleted successfully' });
  });
});

// DELETE all holidays (for reset functionality)
app.delete('/api/holidays', (req, res) => {
  db.run('DELETE FROM holidays', function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ 
      message: 'All holidays deleted successfully',
      deleted_count: this.changes 
    });
  });
});

// DELETE toutes les données de toutes les tables SQLite (reset global)
app.delete('/api/reset', (req, res) => {
  // Récupérer dynamiquement toutes les tables utilisateur (hors tables système SQLite)
  db.all(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
    [],
    (err, tables) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }

      if (tables.length === 0) {
        res.json({ message: 'Aucune table à vider', deleted_tables: [] });
        return;
      }

      const tableNames = tables.map(t => t.name);
      let completed = 0;
      let totalDeleted = 0;
      const errors = [];

      tableNames.forEach(tableName => {
        db.run(`DELETE FROM "${tableName}"`, function(err) {
          if (err) {
            errors.push({ table: tableName, error: err.message });
          } else {
            totalDeleted += this.changes;
            console.log(`Table "${tableName}" vidée : ${this.changes} ligne(s) supprimée(s)`);
          }

          completed++;
          if (completed === tableNames.length) {
            res.json({
              message: `Toutes les tables SQLite ont été vidées`,
              deleted_tables: tableNames,
              total_deleted_rows: totalDeleted,
              errors: errors.length > 0 ? errors : undefined
            });
          }
        });
      });
    }
  );
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});