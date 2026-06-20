const pool = require('../db');

const applyForJob = async (req, res) => {
  const studentId = req.user.id;
  const { jobId } = req.body;

  if (!jobId) {
    return res.status(400).json({ error: 'Job ID is required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.query('CALL ApplyForJob(?, ?, @success, @message)', [studentId, jobId]);
    const [resultRows] = await connection.query('SELECT @success AS success, @message AS message');
    
    const { success, message } = resultRows[0];

    if (success === 0) {
      return res.status(400).json({ error: message });
    }

    res.json({ message });
  } catch (err) {
    console.error('Error applying for job via procedure:', err);
    res.status(500).json({ error: 'An error occurred while submitting your application.' });
  } finally {
    connection.release();
  }
};

const getStudentApplications = async (req, res) => {
  const studentId = req.user.id;
  try {
    const [rows] = await pool.query(
      `SELECT a.id, a.status, a.applied_at, j.title AS job_title, j.package_lpa, u.name AS company_name
       FROM applications a
       JOIN jobs j ON a.job_id = j.id
       JOIN users u ON j.company_id = u.id
       WHERE a.student_id = ?
       ORDER BY a.applied_at DESC`,
      [studentId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Error fetching student applications:', err);
    res.status(500).json({ error: 'Failed to fetch applications.' });
  }
};

const getCompanyApplications = async (req, res) => {
  const companyId = req.user.id;
  try {
    const [rows] = await pool.query(
      `SELECT a.id, a.status, a.applied_at, j.title AS job_title, j.package_lpa, u.name AS student_name, s.cgpa, s.skills, a.student_id, a.job_id
       FROM applications a
       JOIN jobs j ON a.job_id = j.id
       JOIN student_profiles s ON a.student_id = s.user_id
       JOIN users u ON s.user_id = u.id
       WHERE j.company_id = ?
       ORDER BY a.applied_at DESC`,
      [companyId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Error fetching company applications:', err);
    res.status(500).json({ error: 'Failed to fetch applications.' });
  }
};

const updateStatus = async (req, res) => {
  const { id } = req.params; 
  const { status } = req.body; 

  if (!status) {
    return res.status(400).json({ error: 'Status is required.' });
  }

  try {
    // Fires after_application_status_update trigger in DB!
    const [result] = await pool.query(
      `UPDATE applications SET status = ? WHERE id = ?`,
      [status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    res.json({ message: `Application status updated to ${status} successfully.` });
  } catch (err) {
    console.error('Error updating application status:', err);
    res.status(500).json({ error: 'Failed to update application status.' });
  }
};

const scheduleInterview = async (req, res) => {
  const { applicationId, interviewDate, locationOrLink } = req.body;

  if (!applicationId || !interviewDate || !locationOrLink) {
    return res.status(400).json({ error: 'Application ID, date/time, and location/link are required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query(
      `INSERT INTO interviews (application_id, interview_date, location_or_link, status)
       VALUES (?, ?, ?, 'scheduled')`,
      [applicationId, interviewDate, locationOrLink]
    );

    // Fires after_application_status_update trigger in DB!
    await connection.query(
      `UPDATE applications SET status = 'interview_scheduled' WHERE id = ?`,
      [applicationId]
    );

    await connection.commit();
    res.status(201).json({ message: 'Interview scheduled successfully.' });
  } catch (err) {
    await connection.rollback();
    console.error('Error scheduling interview:', err);
    res.status(500).json({ error: 'Failed to schedule interview.' });
  } finally {
    connection.release();
  }
};

const getInterviews = async (req, res) => {
  const userId = req.user.id;
  const role = req.user.role;

  try {
    let query = '';
    let params = [];

    if (role === 'student') {
      query = `
        SELECT i.id, i.interview_date, i.location_or_link, i.status, i.feedback, j.title AS job_title, u.name AS company_name
        FROM interviews i
        JOIN applications a ON i.application_id = a.id
        JOIN jobs j ON a.job_id = j.id
        JOIN users u ON j.company_id = u.id
        WHERE a.student_id = ?
        ORDER BY i.interview_date ASC
      `;
      params = [userId];
    } else if (role === 'company') {
      query = `
        SELECT i.id, i.interview_date, i.location_or_link, i.status, i.feedback, j.title AS job_title, u.name AS student_name
        FROM interviews i
        JOIN applications a ON i.application_id = a.id
        JOIN jobs j ON a.job_id = j.id
        JOIN student_profiles s ON a.student_id = s.user_id
        JOIN users u ON s.user_id = u.id
        WHERE j.company_id = ?
        ORDER BY i.interview_date ASC
      `;
      params = [userId];
    } else {
      query = `
        SELECT i.id, i.interview_date, i.location_or_link, i.status, i.feedback, j.title AS job_title, u1.name AS student_name, u2.name AS company_name
        FROM interviews i
        JOIN applications a ON i.application_id = a.id
        JOIN jobs j ON a.job_id = j.id
        JOIN users u1 ON a.student_id = u1.id
        JOIN users u2 ON j.company_id = u2.id
        ORDER BY i.interview_date ASC
      `;
    }

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching interviews:', err);
    res.status(500).json({ error: 'Failed to fetch interviews.' });
  }
};

module.exports = { applyForJob, getStudentApplications, getCompanyApplications, updateStatus, scheduleInterview, getInterviews };
