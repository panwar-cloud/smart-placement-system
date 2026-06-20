import React, { useState, useEffect } from 'react';
import { request } from '../api';

export default function CompanyDashboard({ user, token, onLogout }) {
  const [activeTab, setActiveTab] = useState('applicants');
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [interviews, setInterviews] = useState([]);
  
  // Job Post State
  const [newJob, setNewJob] = useState({
    title: '',
    description: '',
    min_cgpa: '',
    required_skills: '',
    package_lpa: '',
    location: '',
    deadline: ''
  });

  // Interview Modal State
  const [showModal, setShowModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [interviewData, setInterviewData] = useState({
    interviewDate: '',
    locationOrLink: ''
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const jobsData = await request('/jobs', 'GET', null, token);
      // Filter only this company's jobs
      const myJobs = jobsData.filter(j => j.company_name === user.name);
      setJobs(myJobs);

      const appsData = await request('/applications/company', 'GET', null, token);
      setApplicants(appsData);

      const interviewsData = await request('/interviews', 'GET', null, token);
      setInterviews(interviewsData);
    } catch (err) {
      console.error(err);
      showMsg('Failed to load company data.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showMsg = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    try {
      await request('/jobs', 'POST', newJob, token);
      showMsg('Job posted successfully!', 'success');
      setNewJob({
        title: '',
        description: '',
        min_cgpa: '',
        required_skills: '',
        package_lpa: '',
        location: '',
        deadline: ''
      });
      setActiveTab('applicants');
      fetchData();
    } catch (err) {
      showMsg(err.message, 'danger');
    }
  };

  const handleStatusChange = async (appId, newStatus) => {
    try {
      const res = await request(`/applications/${appId}/status`, 'PUT', { status: newStatus }, token);
      showMsg(res.message || 'Status updated!', 'success');
      fetchData();
    } catch (err) {
      showMsg(err.message, 'danger');
    }
  };

  const openInterviewModal = (app) => {
    setSelectedApp(app);
    setInterviewData({
      interviewDate: '',
      locationOrLink: ''
    });
    setShowModal(true);
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    try {
      await request('/interviews', 'POST', {
        applicationId: selectedApp.id,
        interviewDate: interviewData.interviewDate,
        locationOrLink: interviewData.locationOrLink
      }, token);
      showMsg('Interview scheduled successfully!', 'success');
      setShowModal(false);
      fetchData();
    } catch (err) {
      showMsg(err.message, 'danger');
    }
  };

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
            className={`nav-link ${activeTab === 'applicants' ? 'active' : ''}`}
            onClick={() => setActiveTab('applicants')}
          >
            👥 Candidate Applicants
          </div>
          <div 
            className={`nav-link ${activeTab === 'post-job' ? 'active' : ''}`}
            onClick={() => setActiveTab('post-job')}
          >
            💼 Post a New Job
          </div>
          <div 
            className={`nav-link ${activeTab === 'interviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('interviews')}
          >
            🗓️ Interviews Dashboard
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
            <h1 className="dashboard-title">Recruiter Dashboard</h1>
            <p style={{ color: 'var(--text-muted)' }}>Welcome, {user.name}. Manage postings, check eligibility, and schedule assessments.</p>
          </div>
        </div>

        {message.text && (
          <div style={{
            background: message.type === 'success' ? 'var(--accent-success-bg)' : 'var(--accent-danger-bg)',
            color: message.type === 'success' ? 'var(--accent-success)' : 'var(--accent-danger)',
            padding: '14px 20px',
            borderRadius: '12px',
            marginBottom: '30px',
            border: `1px solid ${message.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)'}`
          }}>
            {message.text}
          </div>
        )}

        {loading && <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading...</div>}

        {!loading && (
          <>
            {/* APPLICANTS TAB */}
            {activeTab === 'applicants' && (
              <div>
                <h2 style={{ marginBottom: '20px' }}>Job Applications Received</h2>
                <div className="glass-panel" style={{ padding: '10px' }}>
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Candidate</th>
                          <th>CGPA</th>
                          <th>Applied Job</th>
                          <th>Date</th>
                          <th>Current Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {applicants.map((app) => (
                          <tr key={app.id}>
                            <td>
                              <div style={{ fontWeight: '600' }}>{app.student_name}</div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                Skills: {app.skills || 'None'}
                              </div>
                            </td>
                            <td style={{ fontWeight: 'bold', color: 'var(--text-purple)' }}>{app.cgpa}</td>
                            <td>{app.job_title}</td>
                            <td>{new Date(app.applied_at).toLocaleDateString()}</td>
                            <td>
                              <span className={`badge badge-${app.status}`}>
                                {app.status}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                {app.status === 'applied' && (
                                  <>
                                    <button 
                                      className="btn btn-outline" 
                                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                      onClick={() => handleStatusChange(app.id, 'shortlisted')}
                                    >
                                      Shortlist
                                    </button>
                                    <button 
                                      className="btn btn-danger" 
                                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                      onClick={() => handleStatusChange(app.id, 'rejected')}
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                                {(app.status === 'shortlisted' || app.status === 'applied') && (
                                  <button 
                                    className="btn btn-secondary" 
                                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                    onClick={() => openInterviewModal(app)}
                                  >
                                    Schedule Interview
                                  </button>
                                )}
                                {app.status === 'interview_scheduled' && (
                                  <>
                                    <button 
                                      className="btn btn-primary" 
                                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                      onClick={() => handleStatusChange(app.id, 'offered')}
                                    >
                                      Offer Job
                                    </button>
                                    <button 
                                      className="btn btn-danger" 
                                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                      onClick={() => handleStatusChange(app.id, 'rejected')}
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                                {app.status === 'offered' && (
                                  <span style={{ fontSize: '0.85rem', color: 'var(--accent-success)', fontWeight: 'bold' }}>
                                    ✓ Placed Candidate
                                  </span>
                                )}
                                {app.status === 'rejected' && (
                                  <span style={{ fontSize: '0.85rem', color: 'var(--accent-danger)' }}>
                                    Rejected
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {applicants.length === 0 && (
                          <tr>
                            <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px' }}>
                              No applications received yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* POST JOB TAB */}
            {activeTab === 'post-job' && (
              <div className="glass-panel" style={{ padding: '30px', maxWidth: '650px' }}>
                <h2 style={{ marginBottom: '20px' }}>Create a New Job Posting</h2>
                <form onSubmit={handlePostJob}>
                  <div className="form-group">
                    <label className="form-label">Job Title</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      required
                      placeholder="e.g. Frontend Engineer Intern"
                      value={newJob.title}
                      onChange={(e) => setNewJob({ ...newJob, title: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Job Description</label>
                    <textarea 
                      className="form-input" 
                      rows="4"
                      placeholder="Describe the responsibilities and requirements..."
                      value={newJob.description}
                      onChange={(e) => setNewJob({ ...newJob, description: e.target.value })}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div className="form-group">
                      <label className="form-label">Salary Package (LPA)</label>
                      <input 
                        type="number" 
                        step="0.1" 
                        className="form-input" 
                        required
                        placeholder="e.g. 14.5"
                        value={newJob.package_lpa}
                        onChange={(e) => setNewJob({ ...newJob, package_lpa: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Minimum CGPA Required</label>
                      <input 
                        type="number" 
                        step="0.01" 
                        max="10"
                        min="0"
                        className="form-input" 
                        required
                        placeholder="e.g. 8.5"
                        value={newJob.min_cgpa}
                        onChange={(e) => setNewJob({ ...newJob, min_cgpa: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div className="form-group">
                      <label className="form-label">Location</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="e.g. Bangalore, Remote"
                        value={newJob.location}
                        onChange={(e) => setNewJob({ ...newJob, location: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Application Deadline</label>
                      <input 
                        type="date" 
                        className="form-input" 
                        required
                        value={newJob.deadline}
                        onChange={(e) => setNewJob({ ...newJob, deadline: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Required Skills (comma-separated)</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. React, Node.js, SQL"
                      value={newJob.required_skills}
                      onChange={(e) => setNewJob({ ...newJob, required_skills: e.target.value })}
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ marginTop: '10px' }}>
                    Publish Posting
                  </button>
                </form>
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
                        <span className="list-item-title">{interview.job_title} Assessment</span>
                        <div className="list-item-sub" style={{ marginTop: '5px' }}>
                          <span>🎓 Candidate: {interview.student_name}</span>
                          <span>📅 Time: {new Date(interview.interview_date).toLocaleString()}</span>
                          <span>🔗 Meeting Link: <a href={interview.location_or_link} target="_blank" rel="noreferrer">{interview.location_or_link}</a></span>
                        </div>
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
          </>
        )}
      </div>

      {/* Schedule Interview Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <div className="modal-header">
              <h3>Schedule Interview</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleScheduleInterview}>
              <div style={{ marginBottom: '15px' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Candidate:</span>
                <div style={{ fontWeight: 'bold' }}>{selectedApp?.student_name}</div>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Position:</span>
                <div style={{ fontWeight: 'bold' }}>{selectedApp?.job_title}</div>
              </div>
              
              <div className="form-group">
                <label className="form-label">Date and Time</label>
                <input 
                  type="datetime-local" 
                  className="form-input" 
                  required
                  value={interviewData.interviewDate}
                  onChange={(e) => setInterviewData({ ...interviewData, interviewDate: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Meeting URL (Google Meet / Zoom)</label>
                <input 
                  type="url" 
                  className="form-input" 
                  required
                  placeholder="https://meet.google.com/..."
                  value={interviewData.locationOrLink}
                  onChange={(e) => setInterviewData({ ...interviewData, locationOrLink: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-secondary">
                  Schedule & Shortlist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
