const pool = require('../db');

const getDashboardStats = async (req, res) => {
  try {
    const [viewStats] = await pool.query('SELECT * FROM placement_analytics_view');
    const stats = viewStats[0] || {
      total_students: 0,
      placed_students: 0,
      placement_percentage: 0.00,
      registered_companies: 0,
      total_jobs_posted: 0,
      average_package_lpa: 0.00,
      max_package_lpa: 0.00
    };

    const [branchStats] = await pool.query(
      `SELECT 
        branch, 
        COUNT(*) AS total_students,
        SUM(CASE WHEN status = 'placed' THEN 1 ELSE 0 END) AS placed_students,
        COALESCE(ROUND((SUM(CASE WHEN status = 'placed' THEN 1 ELSE 0 END) * 100.0) / COUNT(*), 2), 0.00) AS placement_percentage
       FROM student_profiles
       GROUP BY branch`
    );

    res.json({
      summary: stats,
      branchStats
    });
  } catch (err) {
    console.error('Error fetching admin dashboard stats:', err);
    res.status(500).json({ error: 'Failed to fetch dashboard stats.' });
  }
};

const getAuditLogs = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, event_type, details, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 50'
    );
    res.json(rows);
  } catch (err) {
    console.error('Error fetching audit logs:', err);
    res.status(500).json({ error: 'Failed to fetch system logs.' });
  }
};

module.exports = { getDashboardStats, getAuditLogs };
