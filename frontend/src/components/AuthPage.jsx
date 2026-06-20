import React, { useState } from 'react';
import { request } from '../api';

export default function AuthPage({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState('student'); // student, company
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    cgpa: '',
    branch: 'Computer Science',
    graduation_year: '2026',
    skills: '',
    website: '',
    industry: '',
    description: '',
    location: ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (isLogin) {
        // Login API Call
        const data = await request('/auth/login', 'POST', {
          email: formData.email,
          password: formData.password
        });
        onLoginSuccess(data.token, data.user);
      } else {
        // Registration API Call
        const registerPayload = {
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role,
          ...(role === 'student' ? {
            cgpa: formData.cgpa,
            branch: formData.branch,
            graduation_year: formData.graduation_year,
            skills: formData.skills
          } : {
            website: formData.website,
            industry: formData.industry,
            description: formData.description,
            location: formData.location
          })
        };

        const data = await request('/auth/register', 'POST', registerPayload);
        setSuccess('Registration successful! Please login.');
        setIsLogin(true);
        // Clear password
        setFormData(prev => ({ ...prev, password: '' }));
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card glass-panel">
        <div className="auth-header">
          <div className="logo-container" style={{ justifyContent: 'center' }}>
            <div className="logo-icon">S</div>
            <div className="logo-text">SmartPlacement</div>
          </div>
          <h2 className="auth-title">{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
          <p style={{ color: 'var(--text-muted)' }}>
            {isLogin ? 'Sign in to access your placement dashboard' : 'Join the placement cell system'}
          </p>
        </div>

        <div className="auth-tabs">
          <div 
            className={`auth-tab ${isLogin ? 'active' : ''}`} 
            onClick={() => { setIsLogin(true); setError(''); }}
          >
            Sign In
          </div>
          <div 
            className={`auth-tab ${!isLogin ? 'active' : ''}`} 
            onClick={() => { setIsLogin(false); setError(''); }}
          >
            Register
          </div>
        </div>

        {error && (
          <div style={{
            background: 'var(--accent-danger-bg)',
            color: 'var(--accent-danger)',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '0.9rem',
            border: '1px solid rgba(244, 63, 94, 0.2)'
          }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{
            background: 'var(--accent-success-bg)',
            color: 'var(--accent-success)',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '0.9rem',
            border: '1px solid rgba(16, 185, 129, 0.2)'
          }}>
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label className="form-label">I am a:</label>
              <select 
                className="form-select" 
                value={role} 
                onChange={(e) => setRole(e.target.value)}
                style={{ marginBottom: '15px' }}
              >
                <option value="student">Student / Candidate</option>
                <option value="company">Recruiter / Company</option>
              </select>
            </div>
          )}

          {!isLogin && (
            <div className="form-group">
              <label className="form-label">Full Name / Company Name</label>
              <input 
                type="text" 
                name="name" 
                className="form-input" 
                required 
                value={formData.name} 
                onChange={handleChange}
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input 
              type="email" 
              name="email" 
              className="form-input" 
              required 
              value={formData.email} 
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input 
              type="password" 
              name="password" 
              className="form-input" 
              required 
              value={formData.password} 
              onChange={handleChange}
            />
          </div>

          {/* Student Specific Fields */}
          {!isLogin && role === 'student' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label className="form-label">CGPA</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    max="10" 
                    min="0"
                    name="cgpa" 
                    className="form-input" 
                    required 
                    placeholder="e.g. 9.15"
                    value={formData.cgpa} 
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Graduation Year</label>
                  <input 
                    type="number" 
                    name="graduation_year" 
                    className="form-input" 
                    required 
                    value={formData.graduation_year} 
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Branch</label>
                <select 
                  name="branch" 
                  className="form-select" 
                  value={formData.branch} 
                  onChange={handleChange}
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
                  name="skills" 
                  className="form-input" 
                  placeholder="e.g. React, Node.js, SQL" 
                  value={formData.skills} 
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          {/* Company Specific Fields */}
          {!isLogin && role === 'company' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label className="form-label">Industry</label>
                  <input 
                    type="text" 
                    name="industry" 
                    className="form-input" 
                    placeholder="e.g. Tech, Finance" 
                    value={formData.industry} 
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input 
                    type="text" 
                    name="location" 
                    className="form-input" 
                    placeholder="e.g. Bangalore" 
                    value={formData.location} 
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Website URL</label>
                <input 
                  type="url" 
                  name="website" 
                  className="form-input" 
                  placeholder="e.g. https://company.com" 
                  value={formData.website} 
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Brief Description</label>
                <textarea 
                  name="description" 
                  className="form-input" 
                  rows="3" 
                  placeholder="Tell us about the company..." 
                  value={formData.description} 
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
            {isLogin ? 'Sign In' : 'Register Account'}
          </button>
        </form>

        <div className="auth-footer">
          <p>Demo accounts for testing:</p>
          <p style={{ fontFamily: 'monospace', fontSize: '0.8rem', marginTop: '5px' }}>
            Student: rahul@gmail.com / password123<br />
            Company: google@placement.com / password123<br />
            Admin: admin@placement.com / password123
          </p>
        </div>
      </div>
    </div>
  );
}
