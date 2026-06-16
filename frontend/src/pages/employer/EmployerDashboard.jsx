import React, { useState, useEffect, useContext } from 'react';
import api from '../../services/api';
import { AuthContext } from '../../context/AuthContext';

const EmployerDashboard = () => {
  const { user, updateVerificationStatus } = useContext(AuthContext);
  const [kycStatus, setKycStatus] = useState('not_submitted');
  const [kycData, setKycData] = useState(null);
  
  // KYC Upload form state
  const [companyName, setCompanyName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [regFile, setRegFile] = useState(null);
  
  // Job Post form state
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobRequirements, setJobRequirements] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [salaryRange, setSalaryRange] = useState('');
  const [jobType, setJobType] = useState('full-time');
  const [openingsCount, setOpeningsCount] = useState('1');

  // Preview Candidate Profile state
  const [previewCandidateId, setPreviewCandidateId] = useState(null);
  const [previewCandidateProfile, setPreviewCandidateProfile] = useState(null);
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  
  // Dashboard navigation & lists
  const [activeSubTab, setActiveSubTab] = useState('my-jobs'); // 'my-jobs', 'post-job'
  const [myJobs, setMyJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [selectedJobTitle, setSelectedJobTitle] = useState('');
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  // Status updating states
  const [feedbackText, setFeedbackText] = useState({});

  const fetchKycStatus = async () => {
    try {
      const response = await api.get('/kyc/status');
      if (response.data.success) {
        if (response.data.status === 'not_submitted') {
          setKycStatus('not_submitted');
        } else {
          setKycStatus(response.data.kyc.verification_status);
          setKycData(response.data.kyc);
          setCompanyName(response.data.kyc.company_name || '');
          if (response.data.kyc.verification_status === 'approved') {
            updateVerificationStatus(true);
          }
        }
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch KYC status.');
    }
  };

  const fetchMyJobs = async () => {
    try {
      const response = await api.get('/jobs/my-jobs');
      if (response.data.success) {
        setMyJobs(response.data.jobs);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchKycStatus();
      setLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (kycStatus === 'approved') {
      fetchMyJobs();
    }
  }, [kycStatus, activeSubTab]);

  // Handle KYC Upload
  const handleKycSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!companyName || !gstNumber || !panNumber || !regFile) {
      setError('Please fill all fields and select the certificate file.');
      return;
    }

    if (gstNumber.length !== 15) {
      setError('GST Number must be exactly 15 characters.');
      return;
    }

    if (panNumber.length !== 10) {
      setError('PAN Number must be exactly 10 characters.');
      return;
    }

    const formData = new FormData();
    formData.append('company_name', companyName);
    formData.append('gst_number', gstNumber);
    formData.append('pan_number', panNumber);
    formData.append('reg_certificate', regFile);

    setActionLoading(true);
    try {
      const response = await api.post('/kyc/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      if (response.data.success) {
        alert(response.data.message);
        await fetchKycStatus();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error uploading KYC files.');
    }
    setActionLoading(false);
  };

  // Handle Job Post
  const handlePostJob = async (e) => {
    e.preventDefault();
    setError('');

    if (!jobTitle || !jobDescription || !jobRequirements || !jobLocation || !jobType) {
      setError('All fields except salary range are required.');
      return;
    }

    setActionLoading(true);
    try {
      const response = await api.post('/jobs/create', {
        title: jobTitle,
        description: jobDescription,
        requirements: jobRequirements,
        location: jobLocation,
        salary_range: salaryRange,
        job_type: jobType,
        openings_count: openingsCount
      });

      if (response.data.success) {
        alert(response.data.message);
        // Reset form
        setJobTitle('');
        setJobDescription('');
        setJobRequirements('');
        setJobLocation('');
        setSalaryRange('');
        setJobType('full-time');
        setOpeningsCount('1');
        setActiveSubTab('my-jobs');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error posting job.');
    }
    setActionLoading(false);
  };

  // Handle Delete Job
  const handleDeleteJob = async (jobId) => {
    if (!window.confirm("Are you sure you want to remove this job posting? This will delete all its applications.")) {
      return;
    }
    try {
      const response = await api.delete(`/jobs/${jobId}`);
      if (response.data.success) {
        alert(response.data.message);
        fetchMyJobs();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting job.');
    }
  };

  // Preview Candidate Profile
  const handlePreviewCandidate = async (candId, appObj) => {
    setPreviewCandidateId(candId);
    setPreviewCandidateProfile(null);
    setSelectedApplicant(appObj);
    try {
      const response = await api.get(`/applications/candidate/profile/${candId}`);
      if (response.data.success) {
        setPreviewCandidateProfile(response.data.profile);
      }
    } catch (err) {
      alert('Failed to load candidate profile details.');
    }
  };

  // View Applicants
  const handleViewApplicants = async (jobId, title) => {
    setSelectedJobId(jobId);
    setSelectedJobTitle(title);
    setError('');
    setLoading(true);
    setPreviewCandidateId(null);
    setPreviewCandidateProfile(null);
    setSelectedApplicant(null);
    try {
      const response = await api.get(`/applications/job/${jobId}`);
      if (response.data.success) {
        setApplicants(response.data.applicants);
        // Pre-select first applicant if exists
        if (response.data.applicants.length > 0) {
          const firstApp = response.data.applicants[0];
          handlePreviewCandidate(firstApp.candidate_id, firstApp);
        }
      }
    } catch (err) {
      setError('Failed to fetch applicants.');
    }
    setLoading(false);
  };

  // Update Application Status
  const handleUpdateStatus = async (appId, newStatus) => {
    const feedback = feedbackText[appId] || '';
    try {
      const response = await api.post(`/applications/status/${appId}`, {
        status: newStatus,
        feedback: feedback
      });
      if (response.data.success) {
        alert('Application status updated successfully.');
        // Refresh applicant list
        const updatedApplicants = applicants.map(app => 
          app.application_id === appId ? { ...app, status: newStatus, feedback: feedback } : app
        );
        setApplicants(updatedApplicants);
        if (selectedApplicant && selectedApplicant.application_id === appId) {
          setSelectedApplicant({ ...selectedApplicant, status: newStatus, feedback: feedback });
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update application status.');
    }
  };

  if (loading && kycStatus === 'not_submitted') {
    return (
      <div className="loader-container">
        <div className="spinner"></div>
        <p>Verifying company credentials...</p>
      </div>
    );
  }

  return (
    <div className="main-content" style={{ width: '100%' }}>
      {/* Header Container with Title on Left, Corporate Profile Widget on Right */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: '700' }}>Employer Workspace</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage your corporate postings, verify business credentials, and handle job applications.</p>
        </div>
        
        {/* Top-Right Corporate Profile Widget */}
        <div 
          onClick={() => {
            if (kycStatus === 'approved') {
              setActiveSubTab('profile');
              setSelectedJobId(null);
            }
          }}
          className={`glass-panel ${activeSubTab === 'profile' ? 'active' : ''}`}
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '1rem', 
            padding: '0.6rem 1.2rem', 
            borderRadius: '30px', 
            cursor: kycStatus === 'approved' ? 'pointer' : 'default',
            border: activeSubTab === 'profile' ? '1.5px solid var(--primary)' : '1px solid var(--panel-border)',
            boxShadow: activeSubTab === 'profile' ? '0 0 15px rgba(99, 102, 241, 0.25)' : 'var(--card-shadow)',
            transition: 'var(--transition-smooth)'
          }}
          title={kycStatus === 'approved' ? "Go to Corporate Profile" : "Corporate Recruiter Profile"}
        >
          <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '1.1rem' }}>
            {companyName ? companyName.charAt(0).toUpperCase() : (user?.name ? user.name.charAt(0).toUpperCase() : '🏢')}
          </div>
          <div>
            <div style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              {companyName || 'Corporate Member'}
            </div>
            <div style={{ fontSize: '0.75rem', color: kycStatus === 'approved' ? 'var(--accent)' : 'var(--warning)', fontWeight: 'bold' }}>
              {kycStatus === 'approved' ? '✓ Verified Employer' : '⚠️ Verification Pending'}
            </div>
          </div>
        </div>
      </div>

      {/* 1. BLOCKED STATE: AWAITING KYC */}
      {kycStatus !== 'approved' && (
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          {kycStatus === 'pending' && (
            <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', borderLeft: '4px solid var(--warning)' }}>
              <h2>📄 Verification Pending</h2>
              <p style={{ color: 'var(--text-secondary)', marginTop: '1rem', lineHeight: '1.6' }}>
                Your business details (GST: <code>{kycData?.gst_number}</code>, Company: {kycData?.company_name}) have been submitted.
                The system administrators are currently reviewing your documents.
                You will be granted a <strong>Verified Employer</strong> badge and allowed to post listings once approved.
              </p>
            </div>
          )}

          {kycStatus === 'rejected' && (
            <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', borderLeft: '4px solid var(--danger)' }}>
              <h2 style={{ color: '#ff6b6b' }}>❌ Verification Rejected</h2>
              <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                <strong>Rejection Reason from Admin:</strong>
              </p>
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '1rem', borderRadius: '8px', margin: '1rem 0', fontStyle: 'italic' }}>
                "{kycData?.rejection_reason}"
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Please review the comments above, correct any mistakes, and re-submit your documentation below.
              </p>
            </div>
          )}

          {(kycStatus === 'not_submitted' || kycStatus === 'rejected') && (
            <div className="glass-panel" style={{ padding: '2.5rem' }}>
              <h2 style={{ marginBottom: '1.5rem' }}>Verify Business Entity</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem', lineHeight: '1.5' }}>
                To maintain a trusted environment, only verified organizations can post jobs.
                Please upload details matching your official registration.
              </p>

              {error && <div style={{ color: '#ff6b6b', background: 'rgba(239,68,68,0.1)', padding: '0.75rem', borderRadius: '8px', marginBottom: '1.5rem' }}>{error}</div>}

              <form onSubmit={handleKycSubmit}>
                <div className="form-group">
                  <label>Official Company Name</label>
                  <input 
                    type="text" 
                    placeholder="Acme Corporation" 
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>15-Digit GSTIN Number</label>
                  <input 
                    type="text" 
                    placeholder="22AAAAA0000A1Z5" 
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                    maxLength="15"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>10-Digit Company PAN</label>
                  <input 
                    type="text" 
                    placeholder="ABCDE1234F" 
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                    maxLength="10"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Registration Certificate (PDF, PNG, JPG)</label>
                  <input 
                    type="file" 
                    onChange={(e) => setRegFile(e.target.files[0])}
                    required
                  />
                </div>

                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ width: '100%', marginTop: '1rem' }}
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Uploading details...' : 'Submit KYC Documents'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* 2. VERIFIED STATE: FULL WORKSPACE */}
      {kycStatus === 'approved' && (
        <>
          {/* Sub Navigation */}
          {!selectedJobId && (
            <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--panel-border)', paddingBottom: '1rem', marginBottom: '2rem' }}>
              <button 
                onClick={() => { setActiveSubTab('my-jobs'); setSelectedJobId(null); }} 
                className={`btn ${activeSubTab === 'my-jobs' && !selectedJobId ? 'btn-primary' : 'btn-secondary'}`}
              >
                💼 Active Job Postings
              </button>
              <button 
                onClick={() => { setActiveSubTab('post-job'); setSelectedJobId(null); }} 
                className={`btn ${activeSubTab === 'post-job' ? 'btn-primary' : 'btn-secondary'}`}
              >
                ➕ Post New Listing
              </button>
              <button 
                onClick={() => { setActiveSubTab('profile'); setSelectedJobId(null); }} 
                className={`btn ${activeSubTab === 'profile' ? 'btn-primary' : 'btn-secondary'}`}
              >
                🏢 Corporate Profile
              </button>
            </div>
          )}

          {error && <div style={{ color: 'var(--danger)', marginBottom: '1.5rem' }}>{error}</div>}

          {/* MY JOBS LIST */}
          {activeSubTab === 'my-jobs' && !selectedJobId && (
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <h3 style={{ marginBottom: '1.5rem' }}>Your Job Listings</h3>
              {myJobs.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>You haven't posted any jobs yet.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Job Title</th>
                        <th>Location</th>
                        <th>Job Type</th>
                        <th>Openings</th>
                        <th>Mod Status</th>
                        <th>AI Scam Risk</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myJobs.map((job) => (
                        <tr key={job.id}>
                          <td><strong>{job.title}</strong></td>
                          <td>{job.location}</td>
                          <td>{job.job_type}</td>
                          <td><strong>{job.openings_count}</strong></td>
                          <td>
                            {job.status === 'approved' && <span className="badge badge-verified" style={{ animation: 'none' }}>Live</span>}
                            {job.status === 'pending_approval' && <span className="badge badge-pending">In Moderation</span>}
                            {job.status === 'rejected' && <span className="badge badge-danger">Rejected</span>}
                          </td>
                          <td>
                            {job.is_fraud_flagged ? (
                              <span style={{ color: 'var(--danger)' }}>⚠️ {Math.round(job.fraud_score * 100)}%</span>
                            ) : (
                              <span style={{ color: 'var(--accent)' }}>✓ Clear</span>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.25rem' }}>
                              <button 
                                onClick={() => handleViewApplicants(job.id, job.title)} 
                                className="btn btn-secondary" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                              >
                                Review Applications
                              </button>
                              <button 
                                onClick={() => handleDeleteJob(job.id)} 
                                className="btn btn-danger" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                              >
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* VIEW APPLICANTS IN SIDE-BY-SIDE SPLIT WORKSPACE */}
          {selectedJobId && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <button onClick={() => setSelectedJobId(null)} className="btn btn-secondary">
                  ← Back to Listings
                </button>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '600' }}>Applications for: <span style={{ color: 'var(--primary)' }}>{selectedJobTitle}</span></h2>
              </div>

              {applicants.length === 0 ? (
                <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center' }}>
                  <p style={{ color: 'var(--text-secondary)' }}>No candidates have applied to this posting yet.</p>
                </div>
              ) : (
                <div className="split-workspace">
                  {/* Left Column: Applicants List */}
                  <div className="split-list-panel">
                    <div className="split-list-header">
                      <strong style={{ fontSize: '0.95rem' }}>Applicants ({applicants.length})</strong>
                    </div>
                    <div className="split-list-items">
                      {applicants.map((app) => (
                        <div 
                          key={app.application_id}
                          onClick={() => handlePreviewCandidate(app.candidate_id, app)}
                          className={`split-list-card glass-panel ${previewCandidateId === app.candidate_id ? 'active' : ''}`}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.35rem' }}>
                            <strong style={{ fontSize: '0.95rem' }}>{app.candidate_name}</strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              {new Date(app.applied_at).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
                            </span>
                          </div>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {app.candidate_email}
                          </p>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                              Exp: {app.experience_years} yrs
                            </span>
                            <span className={`badge ${app.status === 'offered' ? 'badge-verified' : app.status === 'rejected' ? 'badge-danger' : 'badge-pending'}`} style={{ fontSize: '0.7rem', padding: '0.15rem 0.5rem' }}>
                              {app.status === 'interviewing' ? 'Interview' : app.status === 'under_review' ? 'Review' : app.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Detailed Candidate View & Resume Viewer */}
                  <div className="split-detail-panel glass-panel">
                    {previewCandidateId && previewCandidateProfile ? (
                      <div>
                        {/* Candidate Naukri-style Profile Header */}
                        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', borderBottom: '1px solid var(--panel-border)', paddingBottom: '1.5rem', marginBottom: '1.5rem' }}>
                          <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: '#374151', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '3px solid var(--primary)', flexShrink: 0 }}>
                            {previewCandidateProfile.profile_pic_path ? (
                              <img 
                                src={`http://localhost:5000/${previewCandidateProfile.profile_pic_path}`} 
                                alt="Profile Avatar" 
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : (
                              <span style={{ fontSize: '2.5rem' }}>👤</span>
                            )}
                          </div>
                          <div style={{ flex: 1 }}>
                            <h3 style={{ fontSize: '1.4rem', fontWeight: '700', margin: 0 }}>
                              {previewCandidateProfile.name}
                              {previewCandidateProfile.admin_badge && (
                                <span className="badge badge-verified" style={{ marginLeft: '10px', background: 'var(--primary)', color: '#fff', animation: 'none', fontSize: '0.75rem' }}>
                                  🎖️ {previewCandidateProfile.admin_badge}
                                </span>
                              )}
                            </h3>
                            <p style={{ fontSize: '0.95rem', color: 'var(--accent)', fontWeight: '500', marginTop: '0.15rem' }}>
                              {previewCandidateProfile.headline || 'Seeking Opportunities'}
                            </p>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.35rem', marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                              <div>📞 {previewCandidateProfile.phone || 'No phone'}</div>
                              <div>📍 {previewCandidateProfile.current_location || 'Not set'} (Prefers: {previewCandidateProfile.preferred_location || 'Not set'})</div>
                              <div>💰 Expected: {previewCandidateProfile.preferred_salary || 'Not set'}</div>
                              <div>🎓 Education: {previewCandidateProfile.education || 'Not set'}</div>
                            </div>
                          </div>
                        </div>

                        {/* Profile Summary */}
                        {previewCandidateProfile.summary && (
                          <div style={{ marginBottom: '1.25rem' }}>
                            <label style={{ fontWeight: '600', color: 'var(--primary)' }}>Profile Summary</label>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                              {previewCandidateProfile.summary}
                            </p>
                          </div>
                        )}

                        {/* Experience Details */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                          <div>
                            <label style={{ fontWeight: '600', color: 'var(--primary)' }}>Key Skills</label>
                            <div style={{ marginTop: '0.35rem' }}>
                              {previewCandidateProfile.skills ? (
                                previewCandidateProfile.skills.split(',').map((s, i) => (
                                  <span key={i} className="skill-tag">{s.trim()}</span>
                                ))
                              ) : (
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Not specified</span>
                              )}
                            </div>
                          </div>
                          <div>
                            <label style={{ fontWeight: '600', color: 'var(--primary)' }}>Languages & Portfolio</label>
                            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                              <strong>Languages:</strong> {previewCandidateProfile.languages || 'Not specified'}
                            </p>
                            {previewCandidateProfile.portfolio_url && (
                              <p style={{ fontSize: '0.9rem', marginTop: '0.25rem' }}>
                                <strong>Portfolio:</strong> <a href={previewCandidateProfile.portfolio_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)' }}>View ↗</a>
                              </p>
                            )}
                          </div>
                        </div>

                        {previewCandidateProfile.internships && (
                          <div style={{ marginBottom: '1.25rem' }}>
                            <label style={{ fontWeight: '600', color: 'var(--primary)' }}>Internships & Work History</label>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
                              {previewCandidateProfile.internships.split('\n\n').map((item, idx) => (
                                <p key={idx} style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                                  {item}
                                </p>
                              ))}
                            </div>
                          </div>
                        )}

                        {previewCandidateProfile.projects && (
                          <div style={{ marginBottom: '1.25rem' }}>
                            <label style={{ fontWeight: '600', color: 'var(--primary)' }}>Key Projects</label>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
                              {previewCandidateProfile.projects.split('\n\n').map((item, idx) => (
                                <p key={idx} style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                                  {item}
                                </p>
                              ))}
                            </div>
                          </div>
                        )}

                        {previewCandidateProfile.certifications && (
                          <div style={{ marginBottom: '1.25rem' }}>
                            <label style={{ fontWeight: '600', color: 'var(--primary)' }}>Certifications</label>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem' }}>
                              {previewCandidateProfile.certifications.split('\n\n').map((item, idx) => (
                                <p key={idx} style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                  🏅 {item}
                                </p>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Cover Letter */}
                        {selectedApplicant && selectedApplicant.cover_letter && (
                          <div style={{ marginBottom: '1.5rem', background: 'rgba(99,102,241,0.03)', padding: '1rem', borderLeft: '3px solid var(--primary)', borderRadius: '4px' }}>
                            <label style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '0.95rem' }}>Cover Letter / Application Notes</label>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.35rem', whiteSpace: 'pre-wrap' }}>
                              "{selectedApplicant.cover_letter}"
                            </p>
                          </div>
                        )}

                        {/* Resume Inline PDF Viewer */}
                        {previewCandidateProfile.resume_path ? (
                          <div style={{ borderTop: '1px solid var(--panel-border)', paddingTop: '1.25rem', marginBottom: '1.5rem' }}>
                            <label style={{ fontWeight: '600', color: 'var(--primary)', display: 'block', marginBottom: '0.5rem' }}>Resume Document Viewer</label>
                            {previewCandidateProfile.resume_path.toLowerCase().endsWith('.pdf') ? (
                              <iframe 
                                src={`http://localhost:5000/${previewCandidateProfile.resume_path}`}
                                width="100%" 
                                height="450px" 
                                style={{ border: '1px solid var(--panel-border)', borderRadius: '8px', background: '#fff' }}
                                title="Recruiter Resume Preview"
                              />
                            ) : (
                              <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--panel-border)' }}>
                                <p style={{ color: 'var(--text-secondary)', marginBottom: '0.75rem', fontSize: '0.9rem' }}>Inline viewing is only supported for PDF files.</p>
                                <a href={`http://localhost:5000/${previewCandidateProfile.resume_path}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ padding: '0.4rem 1rem', fontSize: '0.8rem' }}>
                                  Download Word Document 📥
                                </a>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p style={{ color: 'var(--text-secondary)', margin: '1.5rem 0' }}>No resume uploaded.</p>
                        )}

                        {/* Application Status Controls */}
                        {selectedApplicant && (
                          <div style={{ borderTop: '1px solid var(--panel-border)', paddingTop: '1.25rem' }}>
                            <div className="form-group">
                              <label style={{ fontWeight: '600' }}>Reviewer Comments / Application Feedback</label>
                              <input 
                                type="text" 
                                placeholder="Enter interview instructions, feedback, or rejection reasons..." 
                                value={feedbackText[selectedApplicant.application_id] || selectedApplicant.feedback || ''}
                                onChange={(e) => setFeedbackText({
                                  ...feedbackText,
                                  [selectedApplicant.application_id]: e.target.value
                                })}
                                style={{ width: '100%' }}
                              />
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <button 
                                onClick={() => handleUpdateStatus(selectedApplicant.application_id, 'under_review')} 
                                className={`btn ${selectedApplicant.status === 'under_review' ? 'btn-primary' : 'btn-secondary'}`}
                                disabled={selectedApplicant.status === 'under_review'}
                                style={{ flex: 1, padding: '0.5rem', fontSize: '0.85rem', opacity: selectedApplicant.status === 'under_review' ? 0.6 : 1, cursor: selectedApplicant.status === 'under_review' ? 'not-allowed' : 'pointer' }}
                              >
                                {selectedApplicant.status === 'under_review' ? '✓ Under Review' : 'Mark Under Review'}
                              </button>
                              <button 
                                onClick={() => handleUpdateStatus(selectedApplicant.application_id, 'interviewing')} 
                                className={`btn ${selectedApplicant.status === 'interviewing' ? 'btn-primary' : 'btn-secondary'}`}
                                disabled={selectedApplicant.status === 'interviewing'}
                                style={{ flex: 1, padding: '0.5rem', fontSize: '0.85rem', borderColor: 'var(--primary)', color: selectedApplicant.status === 'interviewing' ? '#fff' : 'var(--primary)', opacity: selectedApplicant.status === 'interviewing' ? 0.6 : 1, cursor: selectedApplicant.status === 'interviewing' ? 'not-allowed' : 'pointer' }}
                              >
                                {selectedApplicant.status === 'interviewing' ? '✓ Interview Scheduled' : 'Schedule Interview'}
                              </button>
                              <button 
                                onClick={() => handleUpdateStatus(selectedApplicant.application_id, 'offered')} 
                                className="btn btn-success" 
                                disabled={selectedApplicant.status === 'offered'}
                                style={{ flex: 1, padding: '0.5rem', fontSize: '0.85rem', opacity: selectedApplicant.status === 'offered' ? 0.5 : 1, cursor: selectedApplicant.status === 'offered' ? 'not-allowed' : 'pointer' }}
                              >
                                {selectedApplicant.status === 'offered' ? '✓ Offer Extended' : 'Extend Job Offer'}
                              </button>
                              <button 
                                onClick={() => handleUpdateStatus(selectedApplicant.application_id, 'rejected')} 
                                className="btn btn-danger" 
                                disabled={selectedApplicant.status === 'rejected'}
                                style={{ flex: 1, padding: '0.5rem', fontSize: '0.85rem', opacity: selectedApplicant.status === 'rejected' ? 0.5 : 1, cursor: selectedApplicant.status === 'rejected' ? 'not-allowed' : 'pointer' }}
                              >
                                {selectedApplicant.status === 'rejected' ? '✓ Candidate Rejected' : 'Reject Candidate'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                        <span style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>👤</span>
                        <p>Select an applicant from the left list to review their details.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* POST JOB PORTAL */}
          {activeSubTab === 'post-job' && (
            <div className="glass-panel" style={{ padding: '2.5rem', maxWidth: '800px', margin: '0 auto' }}>
              <h3 style={{ marginBottom: '1.5rem' }}>Post a New Job Opportunity</h3>
              
              <form onSubmit={handlePostJob}>
                <div className="form-group">
                  <label>Job Title</label>
                  <input 
                    type="text" 
                    placeholder="Senior React Developer" 
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                  <div className="form-group">
                    <label>Location</label>
                    <input 
                      type="text" 
                      placeholder="Remote / Mumbai / San Francisco" 
                      value={jobLocation}
                      onChange={(e) => setJobLocation(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Job Type</label>
                    <select value={jobType} onChange={(e) => setJobType(e.target.value)} required>
                      <option value="full-time">Full-time</option>
                      <option value="part-time">Part-time</option>
                      <option value="contract">Contract</option>
                      <option value="remote">Remote</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                  <div className="form-group">
                    <label>Salary Range (Optional)</label>
                    <input 
                      type="text" 
                      placeholder="e.g. $80,000 - $100,000 / ₹12 - ₹15 LPA" 
                      value={salaryRange}
                      onChange={(e) => setSalaryRange(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Number of Openings</label>
                    <input 
                      type="number" 
                      value={openingsCount}
                      onChange={(e) => setOpeningsCount(e.target.value)}
                      min="1"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Job Description</label>
                  <textarea 
                    rows="6" 
                    placeholder="Write detailed responsibilities, daily operations..." 
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Job Requirements & Skills</label>
                  <textarea 
                    rows="4" 
                    placeholder="Write requirements (e.g. 3+ years React, Redux, JWT...)" 
                    value={jobRequirements}
                    onChange={(e) => setJobRequirements(e.target.value)}
                    required
                  />
                </div>

                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: '1rem 0' }}>
                  ⚠️ Note: Your post will run through the AI scam detector checks first. If flagged for suspicious keyword signals, it will wait in moderation manual review before going live.
                </p>

                 <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ width: '100%', marginTop: '1rem' }}
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Scanning and posting...' : 'Post Job Listing'}
                </button>
              </form>
            </div>
          )}

          {/* CORPORATE PROFILE VIEW */}
          {activeSubTab === 'profile' && kycData && (
            <div className="glass-panel" style={{ padding: '2.5rem', maxWidth: '800px', margin: '0 auto' }}>
              <div style={{ display: 'flex', gap: '2rem', alignItems: 'center', borderBottom: '1px solid var(--panel-border)', paddingBottom: '1.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                <div style={{ width: '90px', height: '90px', borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '2.5rem', border: '3px solid var(--primary)', boxShadow: '0 0 15px rgba(99, 102, 241, 0.2)' }}>
                  {companyName ? companyName.charAt(0).toUpperCase() : '🏢'}
                </div>
                <div style={{ flex: 1, minWidth: '250px' }}>
                  <h2 style={{ fontSize: '1.8rem', fontWeight: '700', margin: 0 }}>{companyName}</h2>
                  <p style={{ fontSize: '1rem', color: 'var(--accent)', fontWeight: '500', marginTop: '0.25rem' }}>
                    🏢 Verified Business Partner
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                    <span className="badge badge-verified" style={{ animation: 'none', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent)', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
                      ✓ KYC Approved
                    </span>
                    <span className="badge badge-verified" style={{ animation: 'none', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--primary)', borderColor: 'rgba(99, 102, 241, 0.3)' }}>
                      Verified Employer
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                <div className="profile-section-card" style={{ margin: 0 }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '1rem', fontSize: '1.1rem' }}>Business Registration Info</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Official Company Name</span>
                      <p style={{ fontWeight: '500', marginTop: '0.15rem' }}>{kycData.company_name}</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Recruiter / Contact Email</span>
                      <p style={{ fontWeight: '500', marginTop: '0.15rem' }}>{user?.email}</p>
                    </div>
                  </div>
                </div>

                <div className="profile-section-card" style={{ margin: 0 }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '1rem', fontSize: '1.1rem' }}>Tax & Identity Credentials</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>GSTIN Number</span>
                      <p style={{ fontWeight: '500', marginTop: '0.15rem' }}><code>{kycData.gst_number}</code></p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Company PAN</span>
                      <p style={{ fontWeight: '500', marginTop: '0.15rem' }}><code>{kycData.pan_number}</code></p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Certificate Document Viewer */}
              {kycData.reg_certificate_path ? (
                <div style={{ borderTop: '1px solid var(--panel-border)', paddingTop: '1.5rem' }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '1rem', fontSize: '1.1rem' }}>Uploaded Registration Certificate</h4>
                  <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'center' }}>
                    <a 
                      href={`http://localhost:5000/${kycData.reg_certificate_path}`} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn btn-secondary" 
                      style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
                    >
                      View in New Tab ↗
                    </a>
                  </div>
                  {kycData.reg_certificate_path.toLowerCase().endsWith('.pdf') ? (
                    <iframe 
                      src={`http://localhost:5000/${kycData.reg_certificate_path}`}
                      width="100%" 
                      height="450px" 
                      style={{ border: '1px solid var(--panel-border)', borderRadius: '8px', background: '#fff' }}
                      title="Registration Certificate Preview"
                    />
                  ) : (
                    <div style={{ border: '1px solid var(--panel-border)', borderRadius: '8px', padding: '1rem', background: 'rgba(255,255,255,0.01)', textAlign: 'center' }}>
                      <img 
                        src={`http://localhost:5000/${kycData.reg_certificate_path}`} 
                        alt="Registration Certificate" 
                        style={{ maxWidth: '100%', maxHeight: '400px', borderRadius: '4px' }} 
                      />
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ color: 'var(--text-secondary)', marginTop: '1.5rem' }}>No registration certificate uploaded.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default EmployerDashboard;
