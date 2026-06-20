import React, { useState, useEffect } from 'react';
import { request } from '../api';

export default function AdminDashboard({ user, token, onLogout }) {
  const [activeTab, setActiveTab] = useState('analytics');
  const [stats, setStats] = useState({
    summary: {
      total_students: 0,
      placed_students: 0,
      placement_percentage: 0,
      registered_companies: 0,
      total_jobs_posted: 0,
      average_package_lpa: 0,
      max_package_lpa: 0
    },
    branchStats: []
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const statsData = await request('/admin/stats', 'GET', null, token);
      setStats(statsData);

      const logsData = await request('/admin/audit-logs', 'GET', null, token);
      setAuditLogs(logsData);
    } catch (err) {
      console.error(err);
      setMessage('Failed to load admin metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="app-container">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="logo-container">
          <div className="logo-icon">S</div>
          <div className="logo-text">SmartPlacement</div>
        </div>
        <div className="nav-links">
          <div 
            className={`nav-link ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            📊 Placement Analytics
          </div>
          <div 
            className={`nav-link ${activeTab === 'audit-logs' ? 'active' : ''}`}
            onClick={() => setActiveTab('audit-logs')}
          >
            🛠️ Database Audit Logs
          </div>
        </div>

        <div className="user-profile-section">
          <div className="user-info">
            <span className="user-name">{user.name}</span>
            <span className="user-role">{user.role}</span>
          </div>
          <button 
            className="btn btn-outline" 
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
            onClick={onLogout}
          >
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        <div className="dashboard-header">
          <div>
            <h1 className="dashboard-title">Placement Officer Dashboard</h1>
            <p style={{ color: 'var(--text-muted)' }}>Welcome back, Administrator. Oversee placement operations, views, and system logs.</p>
          </div>
          <button className="btn btn-outline" onClick={fetchData}>
            🔄 Refresh System
          </button>
        </div>

        {message && (
          <div style={{
            background: 'var(--accent-danger-bg)',
            color: 'var(--accent-danger)',
            padding: '14px 20px',
            borderRadius: '12px',
            marginBottom: '30px'
          }}>
            {message}
          </div>
        )}

        {loading && <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading system statistics...</div>}

        {!loading && (
          <>
            {/* ANALYTICS TAB */}
            {activeTab === 'analytics' && (
              <div>
                {/* Stats Widgets */}
                <div className="stats-grid">
                  <div className="glass-panel stat-card">
                    <div className="stat-header">
                      <span>Total Students</span>
                      <span>🎓</span>
                    </div>
                    <div className="stat-val">{stats.summary.total_students}</div>
                    <div className="stat-desc">Registered candidates</div>
                  </div>

                  <div className="glass-panel stat-card">
                    <div className="stat-header">
                      <span>Placed Students</span>
                      <span>✓</span>
                    </div>
                    <div className="stat-val" style={{ color: 'var(--accent-success)' }}>
                      {stats.summary.placed_students}
                    </div>
                    <div className="stat-desc">Offers accepted</div>
                  </div>

                  <div className="glass-panel stat-card">
                    <div className="stat-header">
                      <span>Placement Rate</span>
                      <span>📈</span>
                    </div>
                    <div className="stat-val" style={{ color: 'var(--secondary)' }}>
                      {stats.summary.placement_percentage}%
                    </div>
                    <div className="stat-desc">System placement ratio</div>
                  </div>

                  <div className="glass-panel stat-card">
                    <div className="stat-header">
                      <span>Avg Package</span>
                      <span>💰</span>
                    </div>
                    <div className="stat-val">{stats.summary.average_package_lpa}</div>
                    <div className="stat-desc">LPA (Average salary)</div>
                  </div>

                  <div className="glass-panel stat-card">
                    <div className="stat-header">
                      <span>Max Package</span>
                      <span>🔥</span>
                    </div>
                    <div className="stat-val" style={{ color: 'var(--accent-warning)' }}>
                      {stats.summary.max_package_lpa}
                    </div>
                    <div className="stat-desc">LPA (Highest salary)</div>
                  </div>
                </div>

                {/* Main Content Layout */}
                <div className="content-grid">
                  {/* Branch Breakdown Table */}
                  <div className="glass-panel" style={{ padding: '24px' }}>
                    <h3 style={{ marginBottom: '15px' }}>Branch Wise Placement Stats</h3>
                    <div className="table-container">
                      <table className="custom-table">
                        <thead>
                          <tr>
                            <th>Branch / Department</th>
                            <th>Total Students</th>
                            <th>Placed Candidates</th>
                            <th>Placement %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stats.branchStats.map((branch, idx) => (
                            <tr key={idx}>
                              <td style={{ fontWeight: '600' }}>{branch.branch}</td>
                              <td>{branch.total_students}</td>
                              <td style={{ color: 'var(--accent-success)', fontWeight: '500' }}>
                                {branch.placed_students}
                              </td>
                              <td style={{ fontWeight: 'bold' }}>{branch.placement_percentage}%</td>
                            </tr>
                          ))}
                          {stats.branchStats.length === 0 && (
                            <tr>
                              <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                                No student profile data registered.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '15px' }}>
                      * Placement analytics and averages are dynamically compiled via the <code>placement_analytics_view</code> database View.
                    </p>
                  </div>

                  {/* Audit Logs Sidebar Quickview */}
                  <div className="glass-panel" style={{ padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                      <h3>System Audit Log</h3>
                      <button 
                        className="btn btn-outline" 
                        style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                        onClick={() => setActiveTab('audit-logs')}
                      >
                        View Full Logs
                      </button>
                    </div>
                    
                    <div className="audit-log-timeline" style={{ maxHeight: '300px' }}>
                      {auditLogs.slice(0, 5).map((log) => (
                        <div key={log.id} className="audit-log-item">
                          <div className="audit-log-header">
                            <span className="audit-log-type">{log.event_type}</span>
                            <span className="audit-log-time">{new Date(log.created_at).toLocaleTimeString()}</span>
                          </div>
                          <div className="audit-log-desc">{log.details}</div>
                        </div>
                      ))}
                      {auditLogs.length === 0 && (
                        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>
                          No audit logs recorded yet.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* AUDIT LOGS TAB */}
            {activeTab === 'audit-logs' && (
              <div>
                <h2 style={{ marginBottom: '10px' }}>Database Audit Trail (ADBMS Triggers)</h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '25px' }}>
                  The timeline below shows database events logged automatically by database-level <code>AFTER UPDATE</code> and <code>AFTER INSERT</code> triggers.
                </p>

                <div className="glass-panel" style={{ padding: '30px' }}>
                  <div className="audit-log-timeline" style={{ maxHeight: '600px' }}>
                    {auditLogs.map((log) => (
                      <div key={log.id} className="audit-log-item" style={{ borderLeftColor: 
                        log.event_type === 'STUDENT_PLACED' ? 'var(--accent-success)' :
                        log.event_type === 'NEW_APPLICATION' ? 'var(--accent-info)' :
                        log.event_type === 'APPLICATION_STATUS_UPDATE' ? 'var(--accent-warning)' :
                        'var(--primary)'
                      }}>
                        <div className="audit-log-header">
                          <span className="audit-log-type" style={{ color: 
                            log.event_type === 'STUDENT_PLACED' ? 'var(--accent-success)' :
                            log.event_type === 'NEW_APPLICATION' ? 'var(--accent-info)' :
                            log.event_type === 'APPLICATION_STATUS_UPDATE' ? 'var(--accent-warning)' :
                            'var(--text-purple)'
                          }}>
                            {log.event_type}
                          </span>
                          <span className="audit-log-time">
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                        <div className="audit-log-desc" style={{ fontSize: '0.95rem', fontWeight: '500' }}>
                          {log.details}
                        </div>
                      </div>
                    ))}
                    {auditLogs.length === 0 && (
                      <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>
                        No audit events logged.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
