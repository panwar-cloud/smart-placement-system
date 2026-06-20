import React, { useState, useEffect } from 'react';
import { request } from '../api';

export default function StudentDashboard({ user, token, onLogout }) {
  const [activeTab, setActiveTab] = useState('jobs');
  const [jobs, setJobs] = useState([]);
  const [eligibleJobs, setEligibleJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [rankings, setRankings] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState(user.profile.branch || 'Computer Science');
  const [profile, setProfile] = useState({
    name: user.name,
    cgpa: user.profile.cgpa,
    skills: user.profile.skills,
    branch: user.profile.branch,
    graduation_year: user.profile.graduation_year,
    resume_url: user.profile.resume_url || ''
  });
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const allJobsData = await request('/jobs', 'GET', null, token);
      setJobs(allJobsData);

      const eligibleJobsData = await request('/students/eligible-jobs', 'GET', null, token);
      setEligibleJobs(eligibleJobsData);

      const appsData = await request('/applications/student', 'GET', null, token);
      setApplications(appsData);

      const interviewsData = await request('/interviews', 'GET', null, token);
      setInterviews(interviewsData);

      const rankingsData = await request(`/students/rankings?branch=${selectedBranch}`, 'GET', null, token);
      setRankings(rankingsData);
    } catch (err) {
      console.error(err);
      showMsg('Failed to load data.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedBranch]);

  const showMsg = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  const handleApply = async (jobId) => {
    try {
      const res = await request('/applications', 'POST', { jobId }, token);
      showMsg(res.message || 'Application submitted successfully!', 'success');
      fetchData(); // Reload
    } catch (err) {
      showMsg(err.message, 'danger');
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      const res = await request('/students/profile', 'PUT', profile, token);
      showMsg(res.message || 'Profile updated successfully!', 'success');
      
      // Update local storage / user info if needed
      user.name = profile.name;
      user.profile.cgpa = profile.cgpa;
      user.profile.skills = profile.skills;
      user.profile.branch = profile.branch;
      user.profile.graduation_year = profile.graduation_year;
      user.profile.resume_url = profile.resume_url;
      localStorage.setItem('user', JSON.stringify(user));

      fetchData();
    } catch (err) {
      showMsg(err.message, 'danger');
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <div className="sidebar">
        <div className="logo-container">
          <div className="logo-icon">S</div>
          <div className="logo-text">SmartPlacement</div>
        </div>
        <div className="nav-links">
          <div 
            className={`nav-link ${activeTab === 'jobs' ? 'active' : ''}`}
            onClick={() => setActiveTab('jobs')}
          >
            📋 Job Listings
          </div>
          <div 
            className={`nav-link ${activeTab === 'applications' ? 'active' : ''}`}
            onClick={() => setActiveTab('applications')}
          >
            📤 My Applications
          </div>
          <div 
            className={`nav-link ${activeTab === 'interviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('interviews')}
          >
            🗓️ Interviews
          </div>
          <div 
            className={`nav-link ${activeTab === 'rankings' ? 'active' : ''}`}
            onClick={() => setActiveTab('rankings')}
          >
            🏆 Leaderboard / Rankings
          </div>
          <div 
            className={`nav-link ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            👤 Edit Profile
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

      {/* Main Content Pane */}
      <div className="main-content">
        <div className="dashboard-header">
          <div>
            <h1 className="dashboard-title">Student Dashboard</h1>
            <p style={{ color: 'var(--text-muted)' }}>Welcome back, {user.name}. Track and apply for your career opportunities.</p>
          </div>
          <div className="glass-panel" style={{ padding: '10px 20px', display: 'flex', gap: '20px', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status:</span>
              <div style={{ fontWeight: 'bold' }}>
                <span className={`badge badge-${user.profile.status || 'unplaced'}`}>
                  {user.profile.status || 'unplaced'}
                </span>
              </div>
            </div>
            <div style={{ width: '1px', height: '30px', background: 'var(--border-glass)' }}></div>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>CGPA:</span>
              <div style={{ fontWeight: 'bold', color: 'var(--text-purple)' }}>{profile.cgpa}</div>
            </div>
          </div>
        </div>

        {message.text && (
          <div style={{
            background: message.type === 'success' ? 'var(--accent-success-bg)' : 'var(--accent-danger-bg)',
            color: message.type === 'success' ? 'var(--accent-success)' : 'var(--accent-danger)',
            padding: '14px 20px',
            borderRadius: '12px',
            marginBottom: '30px',
            border: `1px solid ${message.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)'}`,
            display: 'flex',
            justifyContent: 'between',
            alignItems: 'center'
          }}>
            <span>{message.text}</span>
          </div>
        )}

        {loading && <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading placement system data...</div>}

        {!loading && (
          <>
            {/* JOBS TAB */}
            {activeTab === 'jobs' && (
              <div>
                <h2 style={{ marginBottom: '20px' }}>Active Job Postings</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
                  {jobs.map((job) => {
                    const isApplied = applications.some(app => app.job_title === job.title);
                    const isEligible = parseFloat(profile.cgpa) >= parseFloat(job.min_cgpa);
                    
                    return (
                      <div key={job.id} className="glass-panel list-item">
                        <div className="list-item-details">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                            <span className="list-item-title">{job.title}</span>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-purple)', fontWeight: 'bold' }}>
                              {job.company_name}
                            </span>
                          </div>
                          <div className="list-item-sub">
                            <span>📍 {job.location || 'Remote'}</span>
                            <span>💰 {job.package_lpa} LPA</span>
                            <span>🎓 Min CGPA: {job.min_cgpa}</span>
                            <span>📅 Deadline: {new Date(job.deadline).toLocaleDateString()}</span>
                          </div>
                          {job.description && (
                            <p style={{ fontSize: '0.875rem', marginTop: '10px', color: 'var(--text-muted)' }}>
                              {job.description}
                            </p>
                          )}
                          <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                            {job.required_skills.split(',').map((skill, i) => (
                              <span key={i} style={{ 
                                background: 'rgba(255, 255, 255, 0.04)', 
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                padding: '3px 8px',
                                borderRadius: '4px',
                                fontSize: '0.75rem'
                              }}>
                                {skill.trim()}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div>
                          {isApplied ? (
                            <button className="btn btn-outline" disabled>Applied</button>
                          ) : !isEligible ? (
                            <span className="badge badge-rejected" style={{ padding: '8px 12px' }}>
                              Ineligible (CGPA &lt; {job.min_cgpa})
                            </span>
                          ) : (
                            <button 
                              className="btn btn-primary"
                              onClick={() => handleApply(job.id)}
                            >
                              Apply Now
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {jobs.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No jobs posted yet.</p>}
                </div>
              </div>
            )}

            {/* APPLICATIONS TAB */}
            {activeTab === 'applications' && (
              <div>
                <h2 style={{ marginBottom: '20px' }}>Your Job Applications</h2>
                <div className="glass-panel" style={{ padding: '10px' }}>
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Job Title</th>
                          <th>Company</th>
                          <th>Salary Package</th>
                          <th>Applied On</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {applications.map((app) => (
                          <tr key={app.id}>
                            <td style={{ fontWeight: '600' }}>{app.job_title}</td>
                            <td style={{ color: 'var(--text-purple)' }}>{app.company_name}</td>
                            <td>{app.package_lpa} LPA</td>
                            <td>{new Date(app.applied_at).toLocaleDateString()}</td>
                            <td>
                              <span className={`badge badge-${app.status}`}>
                                {app.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {applications.length === 0 && (
                          <tr>
                            <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                              You haven't applied for any jobs yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* INTERVIEWS TAB */}
            {activeTab === 'interviews' && (
              <div>
                <h2 style={{ marginBottom: '20px' }}>Scheduled Interviews</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
                  {interviews.map((interview) => (
                    <div key={interview.id} className="glass-panel list-item">
                      <div className="list-item-details">
                        <span className="list-item-title">{interview.job_title} Interview</span>
                        <div className="list-item-sub" style={{ marginTop: '5px' }}>
                          <span>🏢 Company: {interview.company_name}</span>
                          <span>📅 Date: {new Date(interview.interview_date).toLocaleString()}</span>
                          <span>🔗 Link/Venue: <a href={interview.location_or_link} target="_blank" rel="noreferrer">{interview.location_or_link}</a></span>
                        </div>
                        {interview.feedback && (
                          <div style={{ marginTop: '15px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '6px' }}>
                            <strong>Feedback:</strong> {interview.feedback}
                          </div>
                        )}
                      </div>
                      <div>
                        <span className={`badge badge-${interview.status}`}>
                          {interview.status}
                        </span>
                      </div>
                    </div>
                  ))}
                  {interviews.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No interviews scheduled yet.</p>}
                </div>
              </div>
            )}

            {/* RANKINGS TAB */}
            {activeTab === 'rankings' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2>Student Rankings Leaderboard</h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Filter Branch:</span>
                    <select 
                      className="form-select" 
                      value={selectedBranch}
                      onChange={(e) => setSelectedBranch(e.target.value)}
                      style={{ padding: '6px 12px', width: '200px' }}
                    >
                      <option value="ALL">All Branches</option>
                      <option value="Computer Science">Computer Science</option>
                      <option value="Information Technology">Information Technology</option>
                      <option value="Electronics & Communication">Electronics & Communication</option>
                      <option value="Mechanical Engineering">Mechanical Engineering</option>
                      <option value="Civil Engineering">Civil Engineering</option>
                    </select>
                  </div>
                </div>

                <div className="glass-panel" style={{ padding: '10px' }}>
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Rank</th>
                          <th>Name</th>
                          <th>Branch</th>
                          <th>CGPA</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rankings.map((student, idx) => {
                          const isCurrentUser = student.name === user.name;
                          const rank = student.branch_rank || student.overall_rank;
                          return (
                            <tr key={idx} style={isCurrentUser ? { background: 'rgba(139, 92, 246, 0.08)' } : {}}>
                              <td style={{ fontWeight: 'bold', color: 'var(--primary)' }}>
                                #{rank}
                              </td>
                              <td style={{ fontWeight: isCurrentUser ? 'bold' : '500' }}>
                                {student.name} {isCurrentUser && '(You)'}
                              </td>
                              <td>{student.branch}</td>
                              <td style={{ fontWeight: 'bold' }}>{student.cgpa}</td>
                              <td>
                                <span className={`badge badge-${student.status === 'placed' ? 'placed' : 'unplaced'}`}>
                                  {student.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '12px' }}>
                  * Rankings are dynamically computed in the database using the SQL Window Function <code>DENSE_RANK() OVER (ORDER BY cgpa DESC)</code>.
                </p>
              </div>
            )}

            {/* EDIT PROFILE TAB */}
            {activeTab === 'profile' && (
              <div className="glass-panel" style={{ padding: '30px', maxWidth: '600px' }}>
                <h2 style={{ marginBottom: '20px' }}>Edit Profile</h2>
                <form onSubmit={handleProfileUpdate}>
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      required
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div className="form-group">
                      <label className="form-label">CGPA</label>
                      <input 
                        type="number" 
                        step="0.01"
                        max="10"
                        min="0"
                        className="form-input"
                        value={profile.cgpa}
                        onChange={(e) => setProfile({ ...profile, cgpa: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Graduation Year</label>
                      <input 
                        type="number" 
                        className="form-input"
                        value={profile.graduation_year}
                        onChange={(e) => setProfile({ ...profile, graduation_year: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Branch</label>
                    <select 
                      className="form-select"
                      value={profile.branch}
                      onChange={(e) => setProfile({ ...profile, branch: e.target.value })}
                    >
                      <option value="Computer Science">Computer Science</option>
                      <option value="Information Technology">Information Technology</option>
                      <option value="Electronics & Communication">Electronics & Communication</option>
                      <option value="Mechanical Engineering">Mechanical Engineering</option>
                      <option value="Civil Engineering">Civil Engineering</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Skills (comma-separated)</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={profile.skills}
                      onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
                      placeholder="e.g. React, Node.js, SQL"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Resume URL</label>
                    <input 
                      type="url" 
                      className="form-input"
                      value={profile.resume_url}
                      onChange={(e) => setProfile({ ...profile, resume_url: e.target.value })}
                      placeholder="https://drive.google.com/..."
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ marginTop: '10px' }}>
                    Save Changes
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
