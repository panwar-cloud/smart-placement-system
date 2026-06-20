const pool = require('../db');

const getProfile = async (req, res) => {
  const studentId = req.user.id;
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, s.cgpa, s.skills, s.branch, s.graduation_year, s.resume_url, s.status
       FROM users u
       JOIN student_profiles s ON u.id = s.user_id
       WHERE u.id = ?`,
      [studentId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Student profile not found.' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error('Error fetching student profile:', err);
    res.status(500).json({ error: 'Failed to fetch profile.' });
  }
};

const updateProfile = async (req, res) => {
  const studentId = req.user.id;
  const { name, cgpa, skills, branch, graduation_year, resume_url } = req.body;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    if (name) {
      await connection.query('UPDATE users SET name = ? WHERE id = ?', [name, studentId]);
    }

    await connection.query(
      `UPDATE student_profiles 
       SET cgpa = COALESCE(?, cgpa), 
           skills = COALESCE(?, skills), 
           branch = COALESCE(?, branch), 
           graduation_year = COALESCE(?, graduation_year), 
           resume_url = COALESCE(?, resume_url)
       WHERE user_id = ?`,
      [
        cgpa !== undefined ? parseFloat(cgpa) : null, 
        skills !== undefined ? skills : null, 
        branch !== undefined ? branch : null, 
        graduation_year !== undefined ? parseInt(graduation_year) : null, 
        resume_url !== undefined ? resume_url : null, 
        studentId
      ]
    );

    await connection.commit();
    res.json({ message: 'Profile updated successfully.' });
  } catch (err) {
    await connection.rollback();
    console.error('Error updating student profile:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  } finally {
    connection.release();
  }
};

const getRankings = async (req, res) => {
  const branch = req.query.branch || 'ALL';
  try {
    const [results] = await pool.query('CALL GetStudentRankings(?)', [branch]);
    res.json(results[0]);
  } catch (err) {
    console.error('Error calling GetStudentRankings:', err);
    res.status(500).json({ error: 'Failed to fetch student rankings.' });
  }
};

module.exports = { getProfile, updateProfile, getRankings };
