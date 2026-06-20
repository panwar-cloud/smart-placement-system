const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const register = async (req, res) => {
  const { 
    name, 
    email, 
    password, 
    role, 
    cgpa, 
    branch, 
    graduation_year, 
    skills,
    website, 
    industry, 
    description, 
    location 
  } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Name, email, password, and role are required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Check if user exists
    const [existingUsers] = await connection.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUsers.length > 0) {
      await connection.rollback();
      return res.status(400).json({ error: 'User with this email already exists.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const [userResult] = await connection.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashedPassword, role]
    );
    const userId = userResult.insertId;

    if (role === 'student') {
      const parsedCgpa = parseFloat(cgpa) || 0.00;
      const parsedGradYear = parseInt(graduation_year) || new Date().getFullYear();
      await connection.query(
        'INSERT INTO student_profiles (user_id, cgpa, skills, branch, graduation_year, status) VALUES (?, ?, ?, ?, ?, "unplaced")',
        [userId, parsedCgpa, skills || '', branch || 'Computer Science', parsedGradYear]
      );
    } else if (role === 'company') {
      await connection.query(
        'INSERT INTO company_profiles (user_id, website, industry, description, location) VALUES (?, ?, ?, ?, ?)',
        [userId, website || '', industry || '', description || '', location || '']
      );
    }

    await connection.commit();
    res.status(201).json({ message: 'User registered successfully.' });
  } catch (err) {
    await connection.rollback();
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Registration failed due to a server error.' });
  } finally {
    connection.release();
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const user = users[0];
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    let profileDetails = {};
    if (user.role === 'student') {
      const [profiles] = await pool.query('SELECT * FROM student_profiles WHERE user_id = ?', [user.id]);
      if (profiles.length > 0) profileDetails = profiles[0];
    } else if (user.role === 'company') {
      const [profiles] = await pool.query('SELECT * FROM company_profiles WHERE user_id = ?', [user.id]);
      if (profiles.length > 0) profileDetails = profiles[0];
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'supersecretplacementkey123',
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        profile: profileDetails
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed due to a server error.' });
  }
};

module.exports = { register, login };
