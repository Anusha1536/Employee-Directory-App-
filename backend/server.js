const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const connection = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

// Expose Content-Disposition header so frontend can read filename when downloading CSV
app.use(cors({ exposedHeaders: ['Content-Disposition'] }));
app.use(bodyParser.json());


// GET all employees
app.get('/employees', (req, res) => {
  const sql = 'SELECT * FROM employees';
  connection.query(sql, (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

// Helper to escape CSV fields
function escapeCSV(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

// POST add a new employee
app.post('/employees', (req, res) => {
  const { name, email, department, designation, join_date } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });

  const sql = 'INSERT INTO employees (name, email, department, designation, join_date) VALUES (?, ?, ?, ?, ?)';
  connection.query(sql, [name, email, department, designation, join_date], (err, result) => {
    if (err) return res.status(500).json({ error: err });

    const newId = result.insertId;
    connection.query('SELECT * FROM employees WHERE id = ?', [newId], (err2, rows) => {
      if (err2) return res.status(500).json({ error: err2 });
      res.json(rows[0]);
    });
  });
});

// PUT update an existing employee by id
app.put('/employees/:id', (req, res) => {
  const id = req.params.id;
  const { name, email, department, designation, join_date } = req.body;

  const sql = 'UPDATE employees SET name = ?, email = ?, department = ?, designation = ?, join_date = ? WHERE id = ?';
  connection.query(sql, [name, email, department, designation, join_date, id], (err, result) => {
  // Accept optional filters so pagination can be applied to search results
  const { department, designation, join_date } = req.query;
  const conditions = [];
  const params = [];
  if (department) { conditions.push('department LIKE ?'); params.push('%' + department + '%'); }
  if (designation) { conditions.push('designation LIKE ?'); params.push('%' + designation + '%'); }
  if (join_date) { conditions.push('DATE(join_date) = ?'); params.push(join_date); }

  const where = conditions.length ? ' WHERE ' + conditions.join(' AND ') : '';

  const countSql = 'SELECT COUNT(*) as total FROM employees' + where;
  connection.query(countSql, params, (err, countRows) => {
    if (err) return res.status(500).json({ error: err });
    const total = countRows[0].total || 0;
    const sql = 'SELECT * FROM employees' + where + ' LIMIT ? OFFSET ?';
    const selectParams = params.slice();
    selectParams.push(limit, offset);
    connection.query(sql, selectParams, (err2, results) => {
      if (err2) return res.status(500).json({ error: err2 });
      res.json({ data: results, total });
    });
  });
    res.json({ message: 'Employee deleted successfully' });
  });
});

// GET search/filter employees (department, designation, join_date optional)
app.get('/employees/search', (req, res) => {
  const { department, designation, join_date } = req.query;
  let sql = 'SELECT * FROM employees';
  const conditions = [];
  const params = [];

  // Use case-insensitive partial matches for text fields and date-only matching for join_date
  if (department) { conditions.push('department LIKE ?'); params.push('%' + department + '%'); }
  if (designation) { conditions.push('designation LIKE ?'); params.push('%' + designation + '%'); }
  if (join_date) { conditions.push('DATE(join_date) = ?'); params.push(join_date); }

  if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');

  connection.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});

// GET pagination: /employees/page?page=1&limit=10
app.get('/employees/page', (req, res) => {
  let page = parseInt(req.query.page, 10) || 1;
  let limit = parseInt(req.query.limit, 10) || 10;
  if (page < 1) page = 1;
  if (limit < 1) limit = 10;
  const offset = (page - 1) * limit;
  // Support optional filters (department, designation, join_date) - reuse search-style matching
  const { department, designation, join_date } = req.query;
  let where = '';
  const conditions = [];
  const params = [];
  if (department) { conditions.push('department LIKE ?'); params.push('%' + department + '%'); }
  if (designation) { conditions.push('designation LIKE ?'); params.push('%' + designation + '%'); }
  if (join_date) { conditions.push('DATE(join_date) = ?'); params.push(join_date); }
  if (conditions.length) where = ' WHERE ' + conditions.join(' AND ');

  // Count matching rows then fetch page
  const countSql = 'SELECT COUNT(*) as total FROM employees' + where;
  connection.query(countSql, params, (err, countRows) => {
    if (err) return res.status(500).json({ error: err });
    const total = countRows[0].total || 0;
    const sql = 'SELECT * FROM employees' + where + ' LIMIT ? OFFSET ?';
    const fetchParams = params.concat([limit, offset]);
    connection.query(sql, fetchParams, (err2, results) => {
      if (err2) return res.status(500).json({ error: err2 });
      res.json({ data: results, total });
    });
  });
});

// GET export filtered employees to CSV (same filters as /search)
app.get('/employees/export', (req, res) => {
  const { department, designation, join_date } = req.query;
  let sql = 'SELECT * FROM employees';
  const conditions = [];
  const params = [];
  // Use same matching rules as /employees/search
  if (department) { conditions.push('department LIKE ?'); params.push('%' + department + '%'); }
  if (designation) { conditions.push('designation LIKE ?'); params.push('%' + designation + '%'); }
  if (join_date) { conditions.push('DATE(join_date) = ?'); params.push(join_date); }

  if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');

  connection.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ error: err });

    const header = ['id','name','email','department','designation','join_date'];
    const csvRows = [header.join(',')];

    results.forEach(row => {
      const line = [
        escapeCSV(row.id),
        escapeCSV(row.name),
        escapeCSV(row.email),
        escapeCSV(row.department),
        escapeCSV(row.designation),
        escapeCSV(row.join_date)
      ].join(',');
      csvRows.push(line);
    });

    const csv = csvRows.join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="employees.csv"');
    res.send(csv);
  });
});

// START SERVER
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
