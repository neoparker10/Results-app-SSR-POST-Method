const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware to parse form data from POST requests
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Setup view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Database Setup ----------
const db = new sqlite3.Database('./results.db');
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS students (
      roll_number INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      english INTEGER,
      urdu INTEGER,
      spanish INTEGER
    )
  `);

  const students = [
    { roll: 101, name: 'Naveed', english: 85, urdu: 78, spanish: 92 },
    { roll: 102, name: 'Neo',    english: 95, urdu: 88, spanish: 91 },
    { roll: 103, name: 'Kevin',  english: 72, urdu: 69, spanish: 81 }
  ];

  students.forEach(s => {
    db.run(
      `INSERT OR IGNORE INTO students (roll_number, name, english, urdu, spanish)
       VALUES (?, ?, ?, ?, ?)`,
      [s.roll, s.name, s.english, s.urdu, s.spanish]
    );
  });
});

// ---------- Route to display the form (GET request) ----------
app.get('/results', (req, res) => {
  // Check if we have any flash data from a previous POST (we'll store in a simple way)
  const student = req.query.student ? JSON.parse(req.query.student) : null;
  const error = req.query.error || null;
  const lastRoll = req.query.lastRoll || '';
  
  res.render('results', { 
    student: student, 
    error: error, 
    lastRoll: lastRoll,
    method: 'POST'  // Tell the template to use POST method
  });
});

// ---------- Handle form submission (POST request) ----------
app.post('/results', (req, res) => {
  const roll = req.body.roll;  // Get from form body, not URL query
  
  console.log(`[POST] Received roll number: ${roll}`);  // For debugging
  
  // Validate roll number
  if (!roll) {
    return res.render('results', {
      student: null,
      error: 'Please enter a roll number.',
      lastRoll: '',
      method: 'POST'
    });
  }
  
  if (isNaN(roll)) {
    return res.render('results', {
      student: null,
      error: 'Please enter a valid numeric roll number.',
      lastRoll: roll,
      method: 'POST'
    });
  }
  
  // Query database
  const sql = `SELECT * FROM students WHERE roll_number = ?`;
  db.get(sql, [roll], (err, row) => {
    if (err) {
      console.error('Database error:', err);
      return res.render('results', {
        student: null,
        error: 'Database error occurred. Please try again.',
        lastRoll: roll,
        method: 'POST'
      });
    }
    
    if (!row) {
      return res.render('results', {
        student: null,
        error: `No student found with roll number ${roll}. Try 101, 102, or 103.`,
        lastRoll: roll,
        method: 'POST'
      });
    }
    
    // Calculate total and percentage
    const total = row.english + row.urdu + row.spanish;
    const percentage = (total / 300) * 100;
    
    const student = {
      rollNumber: row.roll_number,
      name: row.name,
      subjects: {
        english: row.english,
        urdu: row.urdu,
        spanish: row.spanish
      },
      total: total,
      percentage: percentage.toFixed(2)
    };
    
    // Render the same page with the student data
    res.render('results', {
      student: student,
      error: null,
      lastRoll: roll,
      method: 'POST'
    });
  });
});

app.listen(PORT, () => {
  console.log(`SSR app with POST method running at http://localhost:${PORT}`);
  console.log(`Open http://localhost:${PORT}/results`);
  console.log(`\n💡 Notice: The form uses POST - roll numbers won't appear in the URL!`);
});