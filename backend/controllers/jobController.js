const pool = require('../db');

const postJob = async (req, res) => {
  const companyId = req.user.id;
  const { title, description, min_cgpa, required_skills, package_lpa, location, deadline } = req.body;

  if (!title || !package_lpa || !deadline) {
    return res.status(400).json({ error: 'Title, package (LPA), and deadline are required.' });
  }

  try {
    await pool.query(
      `INSERT INTO jobs (company_id, title, description, min_cgpa, required_skills, package_lpa, location, deadline)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId, 
        title, 
        description || '', 
        min_cgpa !== undefined ? parseFloat(min_cgpa) : 0.00, 
        required_skills || '', 
        parseFloat(package_lpa), 
        location || '', 
        deadline
      ]
    );

    res.status(201).json({ message: 'Job posted successfully.' });
  } catch (err) {
    console.error('Error posting job:', err);
    res.status(500).json({ error: 'Failed to post job.' });
  }
};

const getAllJobs = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT j.id, j.title, j.description, j.min_cgpa, j.required_skills, j.package_lpa, j.location, j.deadline, j.status, u.name AS company_name
       FROM jobs j
       JOIN users u ON j.company_id = u.id
       ORDER BY j.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('Error fetching jobs:', err);
    res.status(500).json({ error: 'Failed to fetch jobs.' });
  }
};

const getEligibleJobs = async (req, res) => {
  const studentId = req.user.id;
  try {
    const [rows] = await pool.query(
      `SELECT * FROM student_eligible_jobs_view WHERE student_id = ?`,
      [studentId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Error fetching eligible jobs:', err);
    res.status(500).json({ error: 'Failed to fetch eligible jobs.' });
  }
};

module.exports = { postJob, getAllJobs, getEligibleJobs };
