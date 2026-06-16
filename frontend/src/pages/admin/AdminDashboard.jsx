import React, { useState, useEffect } from 'react';
import api from '../../services/api';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('kyc');
  const [kycList, setKycList] = useState([]);
  const [candidateKycList, setCandidateKycList] = useState([]);
  const [jobsList, setJobsList] = useState([]);
  const [complaintsList, setComplaintsList] = useState([]);
  const [employersList, setEmployersList] = useState([]);
  const [candidatesList, setCandidatesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Rejection Modals & Selections
  const [selectedKyc, setSelectedKyc] = useState(null);
  const [selectedCandidateKyc, setSelectedCandidateKyc] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [candidateRejectionReason, setCandidateRejectionReason] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobRejectionReason, setJobRejectionReason] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  
  const [selectedEmployerId, setSelectedEmployerId] = useState(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [selectedCandidateProfile, setSelectedCandidateProfile] = useState(null);

  // Search/Filters
  const [companySearch, setCompanySearch] = useState('');
  const [candidateSearch, setCandidateSearch] = useState('');
  const [candidateFilter, setCandidateFilter] = useState('pending'); // 'pending', 'verified', 'fake', 'all'

  // Fetch data
  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'kyc') {
        const response = await api.get('/kyc/pending');
        if (response.data.success) {
          setKycList(response.data.kyc_list);
        }
      } else if (activeTab === 'candidate_kyc') {
        const response = await api.get('/kyc/candidate/pending');
        if (response.data.success) {
          setCandidateKycList(response.data.kyc_list);
        }
      } else if (activeTab === 'jobs') {
        const response = await api.get('/jobs/pending');
        if (response.data.success) {
          setJobsList(response.data.jobs);
        }
      } else if (activeTab === 'complaints') {
        const response = await api.get('/reviews/complaints/pending');
        if (response.data.success) {
          setComplaintsList(response.data.complaints);
        }
      } else if (activeTab === 'companies') {
        const response = await api.get('/admin/employers');
        if (response.data.success) {
          setEmployersList(response.data.employers);
        }
      } else if (activeTab === 'candidates') {
        const response = await api.get('/admin/candidates');
        if (response.data.success) {
          setCandidatesList(response.data.candidates);
        }
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch dashboard records.');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  // Update Employer status/badge
  const handleUpdateEmployer = async (employerId, updates) => {
    try {
      const response = await api.post('/admin/employer/status', {
        employer_id: employerId,
        ...updates
      });
      if (response.data.success) {
        alert(response.data.message);
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating employer.');
    }
  };

  // Update Candidate status/badge
  const handleUpdateCandidate = async (candidateId, updates) => {
    try {
      const response = await api.post('/admin/candidate/status', {
        candidate_id: candidateId,
        ...updates
      });
      if (response.data.success) {
        alert(response.data.message);
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating candidate.');
    }
  };

  // Preview Candidate
  const handlePreviewCandidate = async (candId) => {
    setSelectedCandidateId(candId);
    setSelectedCandidateProfile(null);
    try {
      const response = await api.get(`/applications/candidate/profile/${candId}`);
      if (response.data.success) {
        setSelectedCandidateProfile(response.data.profile);
      }
    } catch (err) {
      alert('Failed to load candidate details.');
    }
  };

  // KYC Verification Handling
  const handleVerifyKyc = async (id, status, reason = '') => {
    try {
      const response = await api.post(`/kyc/verify/${id}`, { status, rejection_reason: reason });
      if (response.data.success) {
        alert(response.data.message);
        setSelectedKyc(null);
        setRejectionReason('');
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error processing request.');
    }
  };

  // Candidate KYC Verification Handling
  const handleVerifyCandidateKyc = async (id, status, reason = '') => {
    try {
      const response = await api.post(`/kyc/candidate/verify/${id}`, { status, rejection_reason: reason });
      if (response.data.success) {
        alert(response.data.message);
        setSelectedCandidateKyc(null);
        setCandidateRejectionReason('');
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error processing request.');
    }
  };

  // Job Approval Handling
  const handleVerifyJob = async (id, status, notes = '') => {
    try {
      const response = await api.post(`/jobs/verify/${id}`, { status, notes });
      if (response.data.success) {
        alert(response.data.message);
        setSelectedJob(null);
        setJobRejectionReason('');
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error processing request.');
    }
  };

  // Complaint Handling
  const handleResolveComplaint = async (id, status, notes) => {
    try {
      const response = await api.post(`/reviews/complaints/resolve/${id}`, { status, resolution_notes: notes });
      if (response.data.success) {
        alert(response.data.message);
        setSelectedComplaint(null);
        setResolutionNotes('');
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error resolving complaint.');
    }
  };

  // Filters
  const filteredEmployers = employersList.filter(emp => 
    (emp.company_name && emp.company_name.toLowerCase().includes(companySearch.toLowerCase())) ||
    emp.email.toLowerCase().includes(companySearch.toLowerCase())
  );

  const filteredCandidates = candidatesList.filter(cand => {
    const matchesSearch = cand.name.toLowerCase().includes(candidateSearch.toLowerCase()) ||
                          cand.email.toLowerCase().includes(candidateSearch.toLowerCase());
    if (!matchesSearch) return false;
    
    const isFake = cand.is_blocked && cand.admin_badge === 'Fake Student';
    const isReal = cand.is_verified;
    
    if (candidateFilter === 'pending') return !isReal && !isFake;
    if (candidateFilter === 'verified') return isReal;
    if (candidateFilter === 'fake') return isFake;
    return true;
  });

  return (
    <div className="main-content" style={{ width: '100%' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.2rem', fontWeight: '700' }}>Platform Control Dashboard</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Validate business entities, moderate spam job postings, and review complaints.</p>
      </header>

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '0.75rem', borderBottom: '1px solid var(--panel-border)', paddingBottom: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <button 
          onClick={() => setActiveTab('kyc')} 
          className={`btn ${activeTab === 'kyc' ? 'btn-primary' : 'btn-secondary'}`}
        >
          📄 Employer KYC Review ({kycList.length})
        </button>
        <button 
          onClick={() => setActiveTab('candidate_kyc')} 
          className={`btn ${activeTab === 'candidate_kyc' ? 'btn-primary' : 'btn-secondary'}`}
        >
          🎓 Candidate KYC Review ({candidateKycList.length})
        </button>
        <button 
          onClick={() => setActiveTab('jobs')} 
          className={`btn ${activeTab === 'jobs' ? 'btn-primary' : 'btn-secondary'}`}
        >
          💼 Job Moderation Queue ({jobsList.length})
        </button>
        <button 
          onClick={() => setActiveTab('complaints')} 
          className={`btn ${activeTab === 'complaints' ? 'btn-primary' : 'btn-secondary'}`}
        >
          🚨 Fraud Complaints ({complaintsList.length})
        </button>
        <button 
          onClick={() => setActiveTab('companies')} 
          className={`btn ${activeTab === 'companies' ? 'btn-primary' : 'btn-secondary'}`}
        >
          🏢 Registered Companies ({employersList.length})
        </button>
        <button 
          onClick={() => setActiveTab('candidates')} 
          className={`btn ${activeTab === 'candidates' ? 'btn-primary' : 'btn-secondary'}`}
        >
          🎓 Registered Candidates ({candidatesList.length})
        </button>
      </div>

      {error && <div style={{ color: 'var(--danger)', marginBottom: '1.5rem' }}>{error}</div>}

      {loading ? (
        <div className="loader-container">
          <div className="spinner"></div>
          <p>Fetching queue data...</p>
        </div>
      ) : (
        <>
          {/* KYC REVIEW PANEL */}
          {activeTab === 'kyc' && (
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <h3 style={{ marginBottom: '1.5rem' }}>Awaiting Verification Requests</h3>
              {kycList.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No pending KYC validation requests at this time.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Company Name</th>
                        <th>Email</th>
                        <th>GST Number</th>
                        <th>PAN Number</th>
                        <th>Certificate</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {kycList.map((kyc) => (
                        <tr key={kyc.id}>
                          <td><strong>{kyc.company_name}</strong></td>
                          <td>{kyc.email}</td>
                          <td><code>{kyc.gst_number}</code></td>
                          <td><code>{kyc.pan_number}</code></td>
                          <td>
                            <a 
                              href={`http://localhost:5000/${kyc.reg_certificate_path}`} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              style={{ color: 'var(--primary)', fontWeight: '500' }}
                            >
                              View Document ↗
                            </a>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button 
                                onClick={() => handleVerifyKyc(kyc.id, 'approved')} 
                                className="btn btn-success" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                              >
                                Approve
                              </button>
                              <button 
                                onClick={() => setSelectedKyc(kyc)} 
                                className="btn btn-danger" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                              >
                                Reject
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

          {/* CANDIDATE KYC REVIEW PANEL */}
          {activeTab === 'candidate_kyc' && (
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <h3 style={{ marginBottom: '1.5rem' }}>Awaiting Candidate Verification Requests</h3>
              {candidateKycList.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No pending Candidate validation requests at this time.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Candidate Name</th>
                        <th>Email</th>
                        <th>Aadhaar Number</th>
                        <th>Aadhaar Document</th>
                        <th>Degree Certificate</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {candidateKycList.map((kyc) => (
                        <tr key={kyc.id}>
                          <td><strong>{kyc.name}</strong></td>
                          <td>{kyc.email}</td>
                          <td><code>{kyc.aadhaar_number}</code></td>
                          <td>
                            <a 
                              href={`http://localhost:5000/${kyc.aadhaar_path}`} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              style={{ color: 'var(--primary)', fontWeight: '500' }}
                            >
                              View Aadhaar ↗
                            </a>
                          </td>
                          <td>
                            <a 
                              href={`http://localhost:5000/${kyc.degree_path}`} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              style={{ color: 'var(--primary)', fontWeight: '500' }}
                            >
                              View Degree ↗
                            </a>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button 
                                onClick={() => handleVerifyCandidateKyc(kyc.id, 'approved')} 
                                className="btn btn-success" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                              >
                                Approve
                              </button>
                              <button 
                                onClick={() => setSelectedCandidateKyc(kyc)} 
                                className="btn btn-danger" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                              >
                                Reject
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

          {/* JOB MODERATION PANEL */}
          {activeTab === 'jobs' && (
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <h3 style={{ marginBottom: '1.5rem' }}>Awaiting Job Moderation Queue</h3>
              {jobsList.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No jobs currently in moderation.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Job Info</th>
                        <th>Employer</th>
                        <th>Details</th>
                        <th>Risk Scan (AI)</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {jobsList.map((job) => (
                        <tr 
                          key={job.id} 
                          style={job.is_fraud_flagged ? { backgroundColor: 'rgba(239, 68, 68, 0.05)' } : {}}
                        >
                          <td>
                            <strong>{job.title}</strong>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                              {job.location} | {job.job_type} | {job.openings_count} Openings
                            </div>
                          </td>
                          <td>
                            <strong>{job.company_name}</strong>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{job.employer_email}</div>
                          </td>
                          <td style={{ maxWidth: '300px' }}>
                            <details style={{ cursor: 'pointer', fontSize: '0.85rem' }}>
                              <summary style={{ color: 'var(--primary)' }}>Show description</summary>
                              <div style={{ padding: '0.5rem 0', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
                                <strong>Description:</strong> {job.description}<br/>
                                <strong>Requirements:</strong> {job.requirements}<br/>
                                <strong>Salary:</strong> {job.salary_range || 'Not specified'}
                              </div>
                            </details>
                          </td>
                          <td>
                            {job.is_fraud_flagged ? (
                              <div>
                                <span className="badge badge-danger">⚠️ Risk: {Math.round(job.fraud_score * 100)}%</span>
                                <div style={{ fontSize: '0.75rem', color: '#fca5a5', marginTop: '4px', maxWidth: '220px' }}>
                                  Heuristic flagged spam triggers.
                                </div>
                              </div>
                            ) : (
                              <span className="badge badge-verified" style={{ animation: 'none' }}>Safe Scan</span>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button 
                                onClick={() => handleVerifyJob(job.id, 'approved')} 
                                className="btn btn-success" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                              >
                                Approve
                              </button>
                              <button 
                                onClick={() => setSelectedJob(job)} 
                                className="btn btn-danger" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                              >
                                Reject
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

          {/* COMPLAINTS PANEL */}
          {activeTab === 'complaints' && (
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <h3 style={{ marginBottom: '1.5rem' }}>Platform Dispute Tickets</h3>
              {complaintsList.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No open complaint tickets.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Complainant</th>
                        <th>Reporting Entity / Job</th>
                        <th>Ticket details</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {complaintsList.map((ticket) => (
                        <tr key={ticket.id}>
                          <td>
                            <strong>{ticket.reporter_name}</strong>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{ticket.reporter_email}</div>
                          </td>
                          <td>
                            {ticket.job_title ? (
                              <div>
                                💼 <strong>Job: {ticket.job_title}</strong>
                              </div>
                            ) : (
                              <div>
                                👤 <strong>User: {ticket.reported_name}</strong>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{ticket.reported_email}</div>
                              </div>
                            )}
                          </td>
                          <td>
                            <strong>{ticket.title}</strong>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{ticket.description}</p>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button 
                                onClick={() => setSelectedComplaint(ticket)} 
                                className="btn btn-primary" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', background: '#3b82f6' }}
                              >
                                Resolve
                              </button>
                              <button 
                                onClick={() => handleResolveComplaint(ticket.id, 'dismissed', 'Dismissed as invalid')} 
                                className="btn btn-secondary" 
                                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                              >
                                Dismiss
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

          {/* REGISTERED COMPANIES PANEL */}
          {activeTab === 'companies' && (
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h3 style={{ margin: 0 }}>Registered Corporate Members</h3>
                <input 
                  type="text" 
                  placeholder="🔍 Search company or email..." 
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  style={{ width: '250px', padding: '0.5rem 0.75rem', fontSize: '0.9rem' }}
                />
              </div>

              {filteredEmployers.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No registered employers matching your search.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Company Detail</th>
                        <th>Email</th>
                        <th>Modify Approval</th>
                        <th>Status Badge</th>
                        <th>Blocked State</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEmployers.map((emp) => (
                        <tr key={emp.id} style={emp.is_blocked ? { opacity: 0.5 } : {}}>
                          <td>
                            <strong>{emp.company_name || 'No corporate details'}</strong>
                            {emp.gst_number && <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>GST: <code>{emp.gst_number}</code></div>}
                          </td>
                          <td>{emp.email}</td>
                          <td>
                            <select
                              value={emp.verification_status || 'pending'}
                              onChange={(e) => handleUpdateEmployer(emp.id, { verification_status: e.target.value })}
                              style={{ padding: '0.35rem 0.6rem', borderRadius: '6px', background: 'var(--input-bg)', color: 'var(--text-primary)', border: '1px solid var(--panel-border)', fontSize: '0.85rem' }}
                            >
                              <option value="pending">Pending</option>
                              <option value="approved">Approved / Verified</option>
                              <option value="rejected">Rejected</option>
                            </select>
                          </td>
                          <td>
                            {emp.admin_badge ? (
                              <span className="badge badge-verified" style={{ background: 'var(--primary)', color: '#fff', animation: 'none' }}>🎖️ {emp.admin_badge}</span>
                            ) : (
                              <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>None</span>
                            )}
                          </td>
                          <td>
                            {emp.is_blocked ? (
                              <span className="badge badge-danger">Blocked</span>
                            ) : (
                              <span className="badge badge-verified" style={{ animation: 'none' }}>Active</span>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                              <button 
                                onClick={() => {
                                  const b = prompt("Enter custom badge (e.g. Star Recruiter, Top Brand) or leave empty to clear:", emp.admin_badge || "");
                                  if (b !== null) handleUpdateEmployer(emp.id, { admin_badge: b });
                                }}
                                className="btn btn-secondary"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                              >
                                Badge
                              </button>
                              <button 
                                onClick={() => handleUpdateEmployer(emp.id, { is_blocked: !emp.is_blocked })}
                                className={`btn ${emp.is_blocked ? 'btn-success' : 'btn-danger'}`}
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                              >
                                {emp.is_blocked ? 'Unblock' : 'Block'}
                              </button>
                              <button 
                                onClick={() => setSelectedEmployerId(selectedEmployerId === emp.id ? null : emp.id)}
                                className="btn btn-primary"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', background: '#3b82f6' }}
                              >
                                {selectedEmployerId === emp.id ? 'Hide Jobs' : 'View Jobs'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Employer Posted Jobs Expanded Sub-view */}
              {selectedEmployerId && (
                <div style={{ marginTop: '2.5rem', borderTop: '1px solid var(--panel-border)', paddingTop: '1.5rem' }}>
                  <h4>Jobs Posted by selected Employer:</h4>
                  {(() => {
                    const emp = employersList.find(e => e.id === selectedEmployerId);
                    if (!emp || emp.jobs.length === 0) {
                      return <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>This employer hasn't posted any jobs yet.</p>;
                    }
                    return (
                      <table className="data-table" style={{ marginTop: '1rem' }}>
                        <thead>
                          <tr>
                            <th>Job Title</th>
                            <th>Openings</th>
                            <th>Status</th>
                            <th>Posted On</th>
                          </tr>
                        </thead>
                        <tbody>
                          {emp.jobs.map(job => (
                            <tr key={job.id}>
                              <td><strong>{job.title}</strong></td>
                              <td>{job.openings_count}</td>
                              <td>{job.status.toUpperCase()}</td>
                              <td>{new Date(job.created_at).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* REGISTERED CANDIDATES PANEL (Verification review queue support) */}
          {activeTab === 'candidates' && (
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h3 style={{ margin: 0 }}>Registered Student Candidates</h3>
                <input 
                  type="text" 
                  placeholder="🔍 Search candidate or email..." 
                  value={candidateSearch}
                  onChange={(e) => setCandidateSearch(e.target.value)}
                  style={{ width: '250px', padding: '0.5rem 0.75rem', fontSize: '0.9rem' }}
                />
              </div>

              {/* Candidates Verification Queue Filter sub-tabs */}
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <button 
                  onClick={() => setCandidateFilter('pending')} 
                  className={`btn ${candidateFilter === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
                >
                  ⏳ Pending Verification ({candidatesList.filter(c => !c.is_verified && !(c.is_blocked && c.admin_badge === 'Fake Student')).length})
                </button>
                <button 
                  onClick={() => setCandidateFilter('verified')} 
                  className={`btn ${candidateFilter === 'verified' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
                >
                  ✓ Real Students ({candidatesList.filter(c => c.is_verified).length})
                </button>
                <button 
                  onClick={() => setCandidateFilter('fake')} 
                  className={`btn ${candidateFilter === 'fake' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
                >
                  ❌ Fake Students ({candidatesList.filter(c => c.is_blocked && c.admin_badge === 'Fake Student').length})
                </button>
                <button 
                  onClick={() => setCandidateFilter('all')} 
                  className={`btn ${candidateFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
                >
                  All Registered ({candidatesList.length})
                </button>
              </div>

              {filteredCandidates.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No registered candidates found matching the active filter.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Candidate Name</th>
                        <th>Email</th>
                        <th>Verification Status</th>
                        <th>Status Badge</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCandidates.map((cand) => {
                        const isFake = cand.is_blocked && cand.admin_badge === 'Fake Student';
                        const isReal = cand.is_verified;
                        
                        return (
                          <tr key={cand.id} style={cand.is_blocked ? { opacity: 0.6 } : {}}>
                            <td>
                              <strong 
                                onClick={() => handlePreviewCandidate(cand.id)}
                                style={{ color: 'var(--primary)', cursor: 'pointer', textDecoration: 'underline' }}
                                title="Click to view full Naukri profile"
                              >
                                🎓 {cand.name}
                              </strong>
                            </td>
                            <td>{cand.email}</td>
                            <td>
                              <select
                                value={isFake ? 'fake' : isReal ? 'real' : 'pending'}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === 'real') {
                                    handleUpdateCandidate(cand.id, {
                                      is_verified: true,
                                      is_blocked: false,
                                      admin_badge: cand.admin_badge === 'Fake Student' ? null : cand.admin_badge
                                    });
                                  } else if (val === 'fake') {
                                    handleUpdateCandidate(cand.id, {
                                      is_verified: false,
                                      is_blocked: true,
                                      admin_badge: 'Fake Student'
                                    });
                                  } else {
                                    handleUpdateCandidate(cand.id, {
                                      is_verified: false,
                                      is_blocked: false,
                                      admin_badge: cand.admin_badge === 'Fake Student' ? null : cand.admin_badge
                                    });
                                  }
                                }}
                                style={{ padding: '0.35rem 0.6rem', borderRadius: '6px', background: 'var(--input-bg)', color: 'var(--text-primary)', border: '1px solid var(--panel-border)', fontSize: '0.85rem' }}
                              >
                                <option value="pending">Pending</option>
                                <option value="real">Real Student</option>
                                <option value="fake">Fake Student</option>
                              </select>
                            </td>
                            <td>
                              {cand.admin_badge && cand.admin_badge !== 'Fake Student' ? (
                                <span className="badge badge-verified" style={{ background: 'var(--primary)', color: '#fff', animation: 'none' }}>🎖️ {cand.admin_badge}</span>
                              ) : cand.is_blocked && !isFake ? (
                                <span className="badge badge-danger">Blocked User</span>
                              ) : (
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>None</span>
                              )}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                <button 
                                  onClick={() => {
                                    const b = prompt("Enter custom badge (e.g. Star Talent, Fast Learner) or leave empty to clear:", cand.admin_badge && cand.admin_badge !== 'Fake Student' ? cand.admin_badge : "");
                                    if (b !== null) handleUpdateCandidate(cand.id, { admin_badge: b });
                                  }}
                                  className="btn btn-secondary"
                                  style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                                >
                                  Badge
                                </button>
                                <button 
                                  onClick={() => setSelectedCandidateId(selectedCandidateId === cand.id ? null : cand.id)}
                                  className="btn btn-primary"
                                  style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', background: '#3b82f6' }}
                                >
                                  {selectedCandidateId === cand.id ? 'Hide Apps' : 'View Apps'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Candidate Applications Expanded Sub-view */}
              {selectedCandidateId && (
                <div style={{ marginTop: '2.5rem', borderTop: '1px solid var(--panel-border)', paddingTop: '1.5rem' }}>
                  <h4>Job Applications Submitted by Candidate:</h4>
                  {(() => {
                    const cand = candidatesList.find(c => c.id === selectedCandidateId);
                    if (!cand || cand.applications.length === 0) {
                      return <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>This candidate hasn't applied to any jobs yet.</p>;
                    }
                    return (
                      <table className="data-table" style={{ marginTop: '1rem' }}>
                        <thead>
                          <tr>
                            <th>Job Title</th>
                            <th>Company Name</th>
                            <th>Status</th>
                            <th>Applied On</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cand.applications.map(app => (
                            <tr key={app.id}>
                              <td><strong>{app.job_title}</strong></td>
                              <td>{app.company_name}</td>
                              <td>{app.status.toUpperCase()}</td>
                              <td>{new Date(app.applied_at).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* KYC REJECTION MODAL */}
      {selectedKyc && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ marginBottom: '1rem' }}>Reject KYC Registration</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Provide the exact reasons why <strong>{selectedKyc.company_name}</strong>'s KYC was rejected (e.g. illegible documents, name mismatch).
            </p>
            <div className="form-group">
              <label>Rejection Reason</label>
              <textarea 
                rows="4" 
                value={rejectionReason} 
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Documents illegible..."
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
              <button onClick={() => setSelectedKyc(null)} className="btn btn-secondary">Cancel</button>
              <button 
                onClick={() => handleVerifyKyc(selectedKyc.id, 'rejected', rejectionReason)} 
                className="btn btn-danger"
                disabled={!rejectionReason.trim()}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CANDIDATE KYC REJECTION MODAL */}
      {selectedCandidateKyc && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ marginBottom: '1rem' }}>Reject Candidate Verification</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Provide the exact reasons why <strong>{selectedCandidateKyc.name}</strong>'s verification request was rejected.
            </p>
            <div className="form-group">
              <label>Rejection Reason</label>
              <textarea 
                rows="4" 
                value={candidateRejectionReason} 
                onChange={(e) => setCandidateRejectionReason(e.target.value)}
                placeholder="Degree certificate blurry / mismatch of details..."
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
              <button onClick={() => setSelectedCandidateKyc(null)} className="btn btn-secondary">Cancel</button>
              <button 
                onClick={() => handleVerifyCandidateKyc(selectedCandidateKyc.id, 'rejected', candidateRejectionReason)} 
                className="btn btn-danger"
                disabled={!candidateRejectionReason.trim()}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JOB REJECTION MODAL */}
      {selectedJob && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ marginBottom: '1rem' }}>Reject Job Posting</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Specify the moderation review logic for rejecting <strong>{selectedJob.title}</strong>.
            </p>
            <div className="form-group">
              <label>Notes / Rejection Reason</label>
              <textarea 
                rows="4" 
                value={jobRejectionReason} 
                onChange={(e) => setJobRejectionReason(e.target.value)}
                placeholder="Suspicious payment requests or incorrect location info..."
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
              <button onClick={() => setSelectedJob(null)} className="btn btn-secondary">Cancel</button>
              <button 
                onClick={() => handleVerifyJob(selectedJob.id, 'rejected', jobRejectionReason)} 
                className="btn btn-danger"
                disabled={!jobRejectionReason.trim()}
              >
                Reject Posting
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMPLAINT RESOLUTION MODAL */}
      {selectedComplaint && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ marginBottom: '1rem' }}>Resolve Complainant Dispute</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Log what actions were taken (e.g. suspended employer, deleted listing).
            </p>
            <div className="form-group">
              <label>Resolution Action Notes</label>
              <textarea 
                rows="4" 
                value={resolutionNotes} 
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Listing deleted and employer account flagged for review..."
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
              <button onClick={() => setSelectedComplaint(null)} className="btn btn-secondary">Cancel</button>
              <button 
                onClick={() => handleResolveComplaint(selectedComplaint.id, 'resolved', resolutionNotes)} 
                className="btn btn-primary"
                style={{ background: '#3b82f6' }}
                disabled={!resolutionNotes.trim()}
              >
                Resolve Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CANDIDATE PROFILE DETAILS MODAL (READ-ONLY NAUKRI VIEW) */}
      {selectedCandidateId && selectedCandidateProfile && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '850px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--panel-border)', paddingBottom: '1.5rem', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.4rem', fontWeight: '700', color: 'var(--primary)' }}>Read-Only Naukri Profile Preview</h3>
              <button 
                onClick={() => { setSelectedCandidateId(null); setSelectedCandidateProfile(null); }} 
                className="btn btn-secondary" 
                style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
              >
                ✕ Close Preview
              </button>
            </div>

            {/* Naukri-style Profile Header */}
            <div style={{ display: 'flex', gap: '2rem', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--panel-border)', marginBottom: '1.5rem' }}>
              <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: '#374151', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '3px solid var(--primary)', flexShrink: 0 }}>
                {selectedCandidateProfile.profile_pic_path ? (
                  <img 
                    src={`http://localhost:5000/${selectedCandidateProfile.profile_pic_path}`} 
                    alt="Profile Pic" 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{ fontSize: '3rem' }}>👤</span>
                )}
              </div>
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: '1.8rem', fontWeight: '700', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {selectedCandidateProfile.name}
                  {selectedCandidateProfile.admin_badge && (
                    <span className="badge badge-verified" style={{ background: 'var(--primary)', color: '#fff', animation: 'none', fontSize: '0.75rem' }}>
                      🎖️ {selectedCandidateProfile.admin_badge}
                    </span>
                  )}
                  {selectedCandidateProfile.is_verified ? (
                    <span className="badge badge-verified" style={{ fontSize: '0.75rem', animation: 'none' }}>✓ Approved Student</span>
                  ) : (
                    <span className="badge badge-pending" style={{ fontSize: '0.75rem' }}>Pending Verification</span>
                  )}
                </h2>
                <p style={{ fontSize: '1.05rem', color: 'var(--accent)', fontWeight: '500', marginTop: '0.25rem' }}>
                  {selectedCandidateProfile.headline || 'No headline set'}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.5rem', marginTop: '1rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  <div>📧 {selectedCandidateProfile.email}</div>
                  <div>📞 {selectedCandidateProfile.phone || 'No phone set'}</div>
                  <div>📍 Location: {selectedCandidateProfile.current_location || 'Not set'}</div>
                  <div>✈️ Preferred: {selectedCandidateProfile.preferred_location || 'Not set'}</div>
                  <div>💰 Expected Salary: {selectedCandidateProfile.preferred_salary || 'Not specified'}</div>
                  <div>💼 Experience: {selectedCandidateProfile.experience_years} Years</div>
                </div>
              </div>
            </div>

            {/* Profile Content Body */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              {selectedCandidateProfile.summary && (
                <div style={{ background: 'rgba(255,255,255,0.01)', padding: '1.2rem', borderRadius: '12px', border: '1px solid var(--panel-border)' }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>Profile Summary</h4>
                  <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6' }}>{selectedCandidateProfile.summary}</p>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ background: 'rgba(255,255,255,0.01)', padding: '1.2rem', borderRadius: '12px', border: '1px solid var(--panel-border)' }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>Education Details</h4>
                  <p style={{ fontSize: '0.95rem' }}><strong>Highest Degree:</strong> {selectedCandidateProfile.education || 'Not specified'}</p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.01)', padding: '1.2rem', borderRadius: '12px', border: '1px solid var(--panel-border)' }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>Key Skills & Languages</h4>
                  <div style={{ marginBottom: '0.5rem' }}>
                    {selectedCandidateProfile.skills ? (
                      selectedCandidateProfile.skills.split(',').map((skill, index) => (
                        <span key={index} className="skill-tag">{skill.trim()}</span>
                      ))
                    ) : (
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>None specified</span>
                    )}
                  </div>
                  <p style={{ fontSize: 0.95, color: 'var(--text-secondary)' }}><strong>Languages:</strong> {selectedCandidateProfile.languages || 'None specified'}</p>
                </div>
              </div>

              {selectedCandidateProfile.internships && (
                <div style={{ background: 'rgba(255,255,255,0.01)', padding: '1.2rem', borderRadius: '12px', border: '1px solid var(--panel-border)' }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>Internships & Experience</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {selectedCandidateProfile.internships.split('\n\n').map((item, idx) => (
                      <p key={idx} style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                        {item}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {selectedCandidateProfile.projects && (
                <div style={{ background: 'rgba(255,255,255,0.01)', padding: '1.2rem', borderRadius: '12px', border: '1px solid var(--panel-border)' }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>Key Projects</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {selectedCandidateProfile.projects.split('\n\n').map((item, idx) => (
                      <p key={idx} style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                        {item}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {selectedCandidateProfile.certifications && (
                <div style={{ background: 'rgba(255,255,255,0.01)', padding: '1.2rem', borderRadius: '12px', border: '1px solid var(--panel-border)' }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>Certifications</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {selectedCandidateProfile.certifications.split('\n\n').map((item, idx) => (
                      <p key={idx} style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                        🏅 {item}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* PDF Resume Viewer */}
              {selectedCandidateProfile.resume_path ? (
                <div style={{ marginTop: '1rem', borderTop: '1px solid var(--panel-border)', paddingTop: '1.5rem' }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '1rem' }}>Resume Document Viewer</h4>
                  {selectedCandidateProfile.resume_path.toLowerCase().endsWith('.pdf') ? (
                    <iframe 
                      src={`http://localhost:5000/${selectedCandidateProfile.resume_path}`}
                      width="100%" 
                      height="500px" 
                      style={{ border: '1px solid var(--panel-border)', borderRadius: '8px', background: '#fff' }}
                      title="Resume Preview Panel"
                    />
                  ) : (
                    <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--panel-border)' }}>
                      <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>Inline viewing is only supported for PDF files.</p>
                      <a href={`http://localhost:5000/${selectedCandidateProfile.resume_path}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                        Download Word Document 📥
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>No resume document has been uploaded yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
