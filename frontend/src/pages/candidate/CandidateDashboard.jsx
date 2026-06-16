import React, { useState, useEffect, useContext, useRef } from 'react';
import api from '../../services/api';
import { AuthContext } from '../../context/AuthContext';

const CandidateDashboard = () => {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('jobs'); // 'jobs', 'profile', 'applications', 'complaint', 'verification'
  
  // Candidate KYC states
  const [kycDetails, setKycDetails] = useState(null);
  const [kycStatus, setKycStatus] = useState('not_submitted'); // 'not_submitted', 'pending', 'approved', 'rejected'
  const [kycRejectionReason, setKycRejectionReason] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [aadhaarFile, setAadhaarFile] = useState(null);
  const [degreeFile, setDegreeFile] = useState(null);
  const [kycLoading, setKycLoading] = useState(false);
  const [kycSubmitError, setKycSubmitError] = useState('');
  const [kycFormStep, setKycFormStep] = useState(1); // 1: Intro/Info, 2: Aadhaar upload, 3: Degree upload

  // DigiLocker states
  const [showDigiLocker, setShowDigiLocker] = useState(false);
  const [digiLockerStep, setDigiLockerStep] = useState(1); // 1: Aadhaar input, 2: OTP input, 3: Consent
  const [digiLockerAadhaar, setDigiLockerAadhaar] = useState('');
  const [digiLockerMobile, setDigiLockerMobile] = useState('');
  const [digiLockerOtp, setDigiLockerOtp] = useState('');
  const [digiLockerConsent, setDigiLockerConsent] = useState(false);
  const [digiLockerError, setDigiLockerError] = useState('');


  
  // Job Search State
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [applyError, setApplyError] = useState('');
  
  // Profile State
  const [skills, setSkills] = useState('');
  const [experience, setExperience] = useState('0');
  const [education, setEducation] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [profileResumePath, setProfileResumePath] = useState('');
  
  // Naukri Profile State additions
  const [headline, setHeadline] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [preferredSalary, setPreferredSalary] = useState('');
  const [summary, setSummary] = useState('');
  const [languages, setLanguages] = useState('');
  const [projects, setProjects] = useState('');
  const [certifications, setCertifications] = useState('');
  const [internships, setInternships] = useState('');
  const [phone, setPhone] = useState('');
  const [profilePicFile, setProfilePicFile] = useState(null);
  const [profilePicPath, setProfilePicPath] = useState('');
  
  // Modal Edit Selection
  const [activeEditModal, setActiveEditModal] = useState(null); // 'header', 'summary', 'skills', 'education', 'internships', 'projects', 'certifications', 'languages', 'resume', 'photo'
  
  // Temporary states for multi-entry items inside modals
  const [modalSkillsList, setModalSkillsList] = useState([]);
  const [newSkillInput, setNewSkillInput] = useState('');
  const [modalLanguagesList, setModalLanguagesList] = useState([]);
  const [newLanguageInput, setNewLanguageInput] = useState('');
  const [modalProjectsList, setModalProjectsList] = useState(['']);
  const [modalInternshipsList, setModalInternshipsList] = useState(['']);
  const [modalCertificationsList, setModalCertificationsList] = useState(['']);
  
  // Applications State
  const [applications, setApplications] = useState([]);
  
  // Complaint State
  const [complaintTitle, setComplaintTitle] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [complaintJobId, setComplaintJobId] = useState('');

  // General States
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  // Refs for scrolling to sections
  const sectionsRef = {
    header: useRef(null),
    resume: useRef(null),
    summary: useRef(null),
    skills: useRef(null),
    education: useRef(null),
    internships: useRef(null),
    projects: useRef(null),
    certifications: useRef(null),
    languages: useRef(null)
  };

  // Fetch job listings
  const fetchJobs = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/jobs/active', {
        params: { search, location, job_type: jobType }
      });
      if (response.data.success) {
        setJobs(response.data.jobs);
      }
    } catch (err) {
      setError('Failed to load job listings.');
    }
    setLoading(false);
  };

  // Fetch Candidate Profile
  const fetchProfile = async () => {
    setLoading(true);
    try {
      const response = await api.get('/applications/candidate/profile');
      if (response.data.success) {
        const prof = response.data.profile;
        setSkills(prof.skills || '');
        setExperience(prof.experience_years?.toString() || '0');
        setEducation(prof.education || '');
        setPortfolioUrl(prof.portfolio_url || '');
        setProfileResumePath(prof.resume_path || '');
        
        // Naukri profile updates
        setHeadline(prof.headline || '');
        setCurrentLocation(prof.current_location || '');
        setPreferredLocation(prof.preferred_location || '');
        setPreferredSalary(prof.preferred_salary || '');
        setSummary(prof.summary || '');
        setLanguages(prof.languages || '');
        setProjects(prof.projects || '');
        setCertifications(prof.certifications || '');
        setInternships(prof.internships || '');
        setPhone(prof.phone || '');
        setProfilePicPath(prof.profile_pic_path || '');
      }
    } catch (err) {
      console.error("Error fetching candidate profile:", err);
    }
    setLoading(false);
  };

  // Fetch My Applications
  const fetchMyApplications = async () => {
    setLoading(true);
    try {
      const response = await api.get('/applications/my-applications');
      if (response.data.success) {
        setApplications(response.data.applications);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  // Fetch Candidate KYC status
  const fetchKycStatus = async () => {
    setKycLoading(true);
    try {
      const response = await api.get('/kyc/candidate/status');
      if (response.data.success) {
        if (response.data.status === 'not_submitted') {
          setKycStatus('not_submitted');
          setKycDetails(null);
        } else {
          setKycStatus(response.data.kyc.verification_status);
          setKycDetails(response.data.kyc);
          setKycRejectionReason(response.data.kyc.rejection_reason || '');
          setAadhaarNumber(response.data.kyc.aadhaar_number || '');
        }
      }
    } catch (err) {
      console.error("Error fetching candidate KYC status:", err);
    }
    setKycLoading(false);
  };

  const handleKycSubmit = async (e) => {
    e.preventDefault();
    setKycSubmitError('');
    setActionLoading(true);

    if (aadhaarNumber.length !== 12 || !/^\d+$/.test(aadhaarNumber)) {
      setKycSubmitError('Aadhaar number must be exactly 12 digits.');
      setActionLoading(false);
      return;
    }
    if (!aadhaarFile) {
      setKycSubmitError('Please select your Aadhaar card document.');
      setActionLoading(false);
      return;
    }
    if (!degreeFile) {
      setKycSubmitError('Please select your Degree certificate document.');
      setActionLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append('aadhaar_number', aadhaarNumber);
    formData.append('aadhaar_file', aadhaarFile);
    formData.append('degree_file', degreeFile);

    try {
      const response = await api.post('/kyc/candidate/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (response.data.success) {
        alert(response.data.message);
        setAadhaarFile(null);
        setDegreeFile(null);
        setKycFormStep(1);
        await fetchKycStatus();
      }
    } catch (err) {
      setKycSubmitError(err.response?.data?.message || 'Failed to submit verification details.');
    }
    setActionLoading(false);
  };

  const handleDigiLockerSubmit = async () => {
    setDigiLockerError('');
    setActionLoading(true);

    if (digiLockerAadhaar.length !== 12 || !/^\d+$/.test(digiLockerAadhaar)) {
      setDigiLockerError('Aadhaar number must be exactly 12 digits.');
      setActionLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append('aadhaar_number', digiLockerAadhaar);
    formData.append('is_digilocker', 'true');

    try {
      const response = await api.post('/kyc/candidate/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (response.data.success) {
        alert("Retrieved and submitted successfully via DigiLocker!");
        setShowDigiLocker(false);
        setDigiLockerStep(1);
        setDigiLockerAadhaar('');
        setDigiLockerMobile('');
        setDigiLockerOtp('');
        setDigiLockerConsent(false);
        await fetchKycStatus();
      }
    } catch (err) {
      setDigiLockerError(err.response?.data?.message || 'DigiLocker fetch failed.');
    }
    setActionLoading(false);
  };


  useEffect(() => {
    fetchProfile();
    fetchKycStatus();
  }, []);

  useEffect(() => {
    if (activeTab === 'jobs') fetchJobs();
    if (activeTab === 'profile') fetchProfile();
    if (activeTab === 'applications') fetchMyApplications();
    if (activeTab === 'verification') fetchKycStatus();
  }, [activeTab]);

  // Sync multi-entry states when modals open
  useEffect(() => {
    if (activeEditModal === 'skills') {
      setModalSkillsList(skills ? skills.split(',').map(s => s.trim()).filter(Boolean) : []);
      setNewSkillInput('');
    }
    if (activeEditModal === 'languages') {
      setModalLanguagesList(languages ? languages.split(',').map(l => l.trim()).filter(Boolean) : []);
      setNewLanguageInput('');
    }
    if (activeEditModal === 'projects') {
      setModalProjectsList(projects ? projects.split('\n\n').filter(Boolean) : ['']);
    }
    if (activeEditModal === 'internships') {
      setModalInternshipsList(internships ? internships.split('\n\n').filter(Boolean) : ['']);
    }
    if (activeEditModal === 'certifications') {
      setModalCertificationsList(certifications ? certifications.split('\n\n').filter(Boolean) : ['']);
    }
  }, [activeEditModal]);

  // Handle Search submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchJobs();
  };

  // Calculate profile completeness score
  const calculateCompleteness = () => {
    let score = 0;
    if (profilePicPath) score += 15;
    if (profileResumePath) score += 15;
    if (headline) score += 10;
    if (phone) score += 10;
    if (education) score += 10;
    if (currentLocation) score += 10;
    if (skills) score += 10;
    if (summary) score += 10;
    if (projects || internships) score += 10;
    return score;
  };

  // Save Modal Content
  const handleSaveModal = async (e) => {
    e.preventDefault();
    setError('');
    setActionLoading(true);

    let finalSkills = skills;
    let finalLanguages = languages;
    let finalProjects = projects;
    let finalInternships = internships;
    let finalCertifications = certifications;

    if (activeEditModal === 'skills') {
      finalSkills = modalSkillsList.join(', ');
      setSkills(finalSkills);
    }
    if (activeEditModal === 'languages') {
      finalLanguages = modalLanguagesList.join(', ');
      setLanguages(finalLanguages);
    }
    if (activeEditModal === 'projects') {
      finalProjects = modalProjectsList.filter(p => p.trim()).join('\n\n');
      setProjects(finalProjects);
    }
    if (activeEditModal === 'internships') {
      finalInternships = modalInternshipsList.filter(i => i.trim()).join('\n\n');
      setInternships(finalInternships);
    }
    if (activeEditModal === 'certifications') {
      finalCertifications = modalCertificationsList.filter(c => c.trim()).join('\n\n');
      setCertifications(finalCertifications);
    }

    const formData = new FormData();
    formData.append('skills', activeEditModal === 'skills' ? finalSkills : skills);
    formData.append('experience_years', experience);
    formData.append('education', education);
    formData.append('portfolio_url', portfolioUrl);
    formData.append('headline', headline);
    formData.append('current_location', currentLocation);
    formData.append('preferred_location', preferredLocation);
    formData.append('preferred_salary', preferredSalary);
    formData.append('summary', summary);
    formData.append('languages', activeEditModal === 'languages' ? finalLanguages : languages);
    formData.append('projects', activeEditModal === 'projects' ? finalProjects : projects);
    formData.append('certifications', activeEditModal === 'certifications' ? finalCertifications : certifications);
    formData.append('internships', activeEditModal === 'internships' ? finalInternships : internships);
    formData.append('phone', phone);

    if (resumeFile) {
      formData.append('resume', resumeFile);
    }
    if (profilePicFile) {
      formData.append('profile_pic', profilePicFile);
    }

    try {
      const response = await api.put('/applications/candidate/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (response.data.success) {
        alert("Profile details saved successfully.");
        if (response.data.resume_path) {
          setProfileResumePath(response.data.resume_path);
        }
        if (response.data.profile_pic_path) {
          setProfilePicPath(response.data.profile_pic_path);
        }
        setResumeFile(null);
        setProfilePicFile(null);
        await fetchProfile();
        setActiveEditModal(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error updating profile.');
    }
    setActionLoading(false);
  };

  // Job Application Submission
  const handleApply = async (e) => {
    e.preventDefault();
    setApplyError('');

    if (!profileResumePath) {
      setApplyError('Please upload a resume in the "Profile Setup" panel before applying.');
      return;
    }

    setActionLoading(true);
    try {
      const response = await api.post(`/applications/apply/${selectedJob.id}`, {
        cover_letter: coverLetter
      });
      if (response.data.success) {
        alert(response.data.message);
        setSelectedJob(null);
        setCoverLetter('');
        setActiveTab('applications');
      }
    } catch (err) {
      setApplyError(err.response?.data?.message || 'Failed to submit application.');
    }
    setActionLoading(false);
  };

  // Complaint Submission
  const handleComplaint = async (e) => {
    e.preventDefault();
    setError('');
    if (!complaintTitle || !complaintDesc) {
      setError('Title and description are required.');
      return;
    }

    setActionLoading(true);
    try {
      const response = await api.post('/reviews/complaint', {
        title: complaintTitle,
        description: complaintDesc,
        job_id: complaintJobId || null
      });
      if (response.data.success) {
        alert(response.data.message);
        setComplaintTitle('');
        setComplaintDesc('');
        setComplaintJobId('');
        setActiveTab('jobs');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit complaint.');
    }
    setActionLoading(false);
  };

  // Helper to render tracking steps mapping
  const getStepIndex = (status) => {
    switch (status) {
      case 'applied': return 1;
      case 'under_review': return 2;
      case 'interviewing': return 3;
      case 'offered': return 4;
      case 'rejected': return 4;
      default: return 1;
    }
  };

  // Scroll helper for quicklinks
  const scrollToSection = (secName) => {
    if (sectionsRef[secName] && sectionsRef[secName].current) {
      sectionsRef[secName].current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // SVG circle calculations for progress ring
  const completeness = calculateCompleteness();
  const radius = 21;
  const strokeWidth = 2.5;
  const normalizedRadius = radius - strokeWidth * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (completeness / 100) * circumference;

  return (
    <div className="main-content" style={{ width: '100%' }}>
      {/* Header Container with Title on Left, Profile Setup Widget on Right */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: '700' }}>Candidate Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Find verified careers, update your credentials, and track your application status.</p>
        </div>
        
        {/* Top-Right Profile Setup Widget */}
        <div 
          onClick={() => { setActiveTab('profile'); }}
          className={`glass-panel ${activeTab === 'profile' ? 'active' : ''}`}
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '1rem', 
            padding: '0.6rem 1.2rem', 
            borderRadius: '30px', 
            cursor: 'pointer', 
            border: activeTab === 'profile' ? '1.5px solid var(--primary)' : '1px solid var(--panel-border)',
            boxShadow: activeTab === 'profile' ? '0 0 15px rgba(99, 102, 241, 0.25)' : 'var(--card-shadow)',
            transition: 'var(--transition-smooth)'
          }}
          title="Go to Profile Setup"
        >
          <div style={{ position: 'relative', width: '42px', height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="42" height="42" style={{ transform: 'rotate(-90deg)', position: 'absolute' }}>
              <circle
                stroke="rgba(255,255,255,0.05)"
                fill="transparent"
                strokeWidth="2.5"
                r="18"
                cx="21"
                cy="21"
              />
              <circle
                stroke="var(--accent)"
                fill="transparent"
                strokeWidth="2.5"
                strokeDasharray={`${2 * 18 * Math.PI}`}
                strokeDashoffset={`${2 * 18 * Math.PI - (completeness / 100) * 2 * 18 * Math.PI}`}
                r="18"
                cx="21"
                cy="21"
              />
            </svg>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', overflow: 'hidden', zIndex: 1, background: '#374151', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {profilePicPath ? (
                <img src={`http://localhost:5000/${profilePicPath}`} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: '1rem' }}>👤</span>
              )}
            </div>
          </div>
          <div>
            <div style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-primary)' }}>Profile Setup</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 'bold' }}>{completeness}% Completed</div>
          </div>
        </div>
      </div>

      {/* Main Tab Controls (Profile Setup tab removed) */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--panel-border)', paddingBottom: '1rem', marginBottom: '2rem' }}>
        <button onClick={() => setActiveTab('jobs')} className={`btn ${activeTab === 'jobs' ? 'btn-primary' : 'btn-secondary'}`}>
          🔍 Browse Jobs
        </button>
        <button onClick={() => setActiveTab('applications')} className={`btn ${activeTab === 'applications' ? 'btn-primary' : 'btn-secondary'}`}>
          📨 My Applications
        </button>
        <button onClick={() => setActiveTab('complaint')} className={`btn ${activeTab === 'complaint' ? 'btn-primary' : 'btn-secondary'}`}>
          🚨 Report Scams
        </button>
        <button onClick={() => setActiveTab('verification')} className={`btn ${activeTab === 'verification' ? 'btn-primary' : 'btn-secondary'}`}>
          🛡️ Get Verified {kycStatus === 'approved' && '✓'}
        </button>
      </div>

      {error && <div style={{ color: 'var(--danger)', marginBottom: '1.5rem' }}>{error}</div>}

      {loading ? (
        <div className="loader-container">
          <div className="spinner"></div>
          <p>Fetching data...</p>
        </div>
      ) : (
        <>
          {/* BROWSE JOBS TAB */}
          {activeTab === 'jobs' && (
            <div>
              {/* Search Filters */}
              <form onSubmit={handleSearchSubmit} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
                <input 
                  type="text" 
                  placeholder="Title, Company, Skills..." 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ flex: 2, minWidth: '200px' }}
                />
                <input 
                  type="text" 
                  placeholder="Location (e.g. Remote, Mumbai)" 
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  style={{ flex: 1, minWidth: '150px' }}
                />
                <select value={jobType} onChange={(e) => setJobType(e.target.value)} style={{ flex: 1, minWidth: '150px' }}>
                  <option value="">All Job Types</option>
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="contract">Contract</option>
                  <option value="remote">Remote</option>
                </select>
                <button type="submit" className="btn btn-primary" style={{ padding: '0 2rem' }}>
                  Search
                </button>
              </form>

              {/* Jobs Grid */}
              {jobs.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>No jobs match your search queries.</p>
              ) : (
                <div className="jobs-grid">
                  {jobs.map((job) => (
                    <div key={job.id} className="glass-panel job-card">
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                          <span className="badge badge-verified" style={{ animation: 'none', background: 'rgba(99,102,241,0.15)', color: 'var(--primary)', borderColor: 'rgba(99,102,241,0.3)' }}>
                            {job.job_type.toUpperCase()}
                          </span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {new Date(job.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <h4 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '0.25rem' }}>{job.title}</h4>
                        <h5 style={{ color: 'var(--accent)', fontWeight: '500', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          🏢 {job.company_name} <span className="badge badge-verified" style={{ animation: 'none', fontSize: '0.7rem', padding: '0.1rem 0.4rem' }}>✓ Verified</span>
                        </h5>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {job.description}
                        </p>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', borderTop: '1px solid var(--panel-border)', paddingTop: '1rem' }}>
                        <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>
                          💰 {job.salary_range || 'Salary Undisclosed'}
                        </span>
                        {job.has_applied ? (
                          <button className="btn btn-secondary" disabled style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', cursor: 'not-allowed', opacity: 0.6 }}>
                            Already Applied
                          </button>
                        ) : (
                          <button onClick={() => { setSelectedJob(job); setApplyError(''); }} className="btn btn-primary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
                            Details & Apply
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* HIGH-FIDELITY NAUKRI PROFILE SETUP TAB (Triggered ONLY via Profile Setup widget) */}
          {activeTab === 'profile' && (
            <div>
              {/* Naukri Header Block */}
              <div ref={sectionsRef.header} className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', display: 'flex', gap: '2rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', width: '110px', height: '110px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="108" height="108" style={{ transform: 'rotate(-90deg)', position: 'absolute' }}>
                    <circle stroke="rgba(255,255,255,0.05)" fill="transparent" strokeWidth="5" r="46" cx="54" cy="54" />
                    <circle stroke="var(--accent)" fill="transparent" strokeWidth="5" strokeDasharray={`${2 * 46 * Math.PI}`} strokeDashoffset={`${2 * 46 * Math.PI - (completeness / 100) * 2 * 46 * Math.PI}`} r="46" cx="54" cy="54" />
                  </svg>
                  
                  <div 
                    onClick={() => setActiveEditModal('photo')}
                    style={{ width: '84px', height: '84px', borderRadius: '50%', background: '#374151', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '2px solid var(--panel-border)', cursor: 'pointer', zIndex: 1 }}
                    title="Click to change profile picture"
                  >
                    {profilePicPath ? (
                      <img src={`http://localhost:5000/${profilePicPath}`} alt="Candidate Photo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ fontSize: '2.5rem' }}>👤</span>
                    )}
                  </div>
                  
                  <div style={{ position: 'absolute', bottom: '-4px', background: 'var(--accent)', color: '#fff', fontSize: '0.75rem', fontWeight: 'bold', padding: '0.1rem 0.4rem', borderRadius: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.3)', zIndex: 2 }}>
                    {completeness}%
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: '250px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <h2 style={{ fontSize: '1.8rem', fontWeight: '700', margin: 0 }}>{user?.name}</h2>
                    {user?.admin_badge && (
                      <span className="badge badge-verified" style={{ background: 'var(--primary)', color: '#fff', animation: 'none', fontSize: '0.75rem' }}>
                        🎖️ {user.admin_badge}
                      </span>
                    )}
                    {user?.is_verified ? (
                      <span className="badge badge-verified" style={{ fontSize: '0.75rem', animation: 'none' }}>✓ Approved</span>
                    ) : (
                      <span className="badge badge-pending" style={{ fontSize: '0.75rem' }}>Pending Approval</span>
                    )}
                  </div>
                  <p style={{ fontSize: '1.1rem', color: 'var(--accent)', fontWeight: '500', marginTop: '0.25rem' }}>
                    {headline || 'Describe yourself with a profile headline'}
                  </p>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem', marginTop: '1rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    <div>📧 {user?.email}</div>
                    <div>📞 {phone || 'Add phone number'}</div>
                    <div>📍 Location: {currentLocation || 'Add current location'}</div>
                    <div>✈️ Preferred: {preferredLocation || 'Add preferred locations'}</div>
                    <div>💰 Expected: {preferredSalary || 'Add expected salary'}</div>
                    <div>💼 Experience: {experience} Years</div>
                  </div>
                </div>

                <button onClick={() => setActiveEditModal('header')} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                  ✏️ Edit Profile Info
                </button>
              </div>

              {/* Two-Column Grid Setup */}
              <div className="naukri-profile-grid">
                
                {/* Left side quick links sidebar */}
                <div className="naukri-profile-sidebar">
                  <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)', marginBottom: '0.5rem', paddingLeft: '0.5rem' }}>Quick Links</strong>
                  <button onClick={() => scrollToSection('resume')} className="naukri-sidebar-btn">📄 Resume Doc</button>
                  <button onClick={() => scrollToSection('summary')} className="naukri-sidebar-btn">📝 Profile Summary</button>
                  <button onClick={() => scrollToSection('skills')} className="naukri-sidebar-btn">⚡ Key Skills</button>
                  <button onClick={() => scrollToSection('education')} className="naukri-sidebar-btn">🎓 Education & Exp</button>
                  <button onClick={() => scrollToSection('internships')} className="naukri-sidebar-btn">💼 Internships</button>
                  <button onClick={() => scrollToSection('projects')} className="naukri-sidebar-btn">💡 Key Projects</button>
                  <button onClick={() => scrollToSection('certifications')} className="naukri-sidebar-btn">📜 Certifications</button>
                  <button onClick={() => scrollToSection('languages')} className="naukri-sidebar-btn">🗣️ Languages Known</button>
                </div>

                {/* Right side profile visual cards */}
                <div className="naukri-profile-main-content">
                  
                  {/* Resume Card */}
                  <div ref={sectionsRef.resume} className="profile-section-card">
                    <div className="profile-section-header">
                      <h3>📄 Resume Attachment</h3>
                      <button onClick={() => setActiveEditModal('resume')} className="edit-icon-btn" title="Edit Resume">✏️</button>
                    </div>
                    {profileResumePath ? (
                      <div>
                        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
                          Your resume is currently uploaded and live on the marketplace.
                        </p>
                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', alignItems: 'center' }}>
                          <a href={`http://localhost:5000/${profileResumePath}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
                            Download Resume 📥
                          </a>
                        </div>
                        {profileResumePath.toLowerCase().endsWith('.pdf') && (
                          <div style={{ marginTop: '1.5rem' }}>
                            <iframe 
                              src={`http://localhost:5000/${profileResumePath}`}
                              width="100%" 
                              height="400px" 
                              style={{ border: '1px solid var(--panel-border)', borderRadius: '8px', background: '#fff' }}
                              title="Resume Preview Panel"
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>No resume has been uploaded yet. Upload a PDF file to begin applying to jobs.</p>
                    )}
                  </div>

                  {/* Profile Summary Card */}
                  <div ref={sectionsRef.summary} className="profile-section-card">
                    <div className="profile-section-header">
                      <h3>📝 Profile Summary</h3>
                      <button onClick={() => setActiveEditModal('summary')} className="edit-icon-btn" title="Edit Summary">✏️</button>
                    </div>
                    {summary ? (
                      <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6' }}>{summary}</p>
                    ) : (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontStyle: 'italic' }}>Add a summary describing your career achievements and key skillsets.</p>
                    )}
                  </div>

                  {/* Key Skills Card */}
                  <div ref={sectionsRef.skills} className="profile-section-card">
                    <div className="profile-section-header">
                      <h3>⚡ Key Skills</h3>
                      <button onClick={() => setActiveEditModal('skills')} className="edit-icon-btn" title="Edit Skills">✏️</button>
                    </div>
                    {skills ? (
                      <div style={{ flexWrap: 'wrap', display: 'flex' }}>
                        {skills.split(',').map((skill, index) => (
                          <span key={index} className="skill-tag">{skill.trim()}</span>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontStyle: 'italic' }}>List your key technical skillsets.</p>
                    )}
                  </div>

                  {/* Education & Experience Card */}
                  <div ref={sectionsRef.education} className="profile-section-card">
                    <div className="profile-section-header">
                      <h3>🎓 Education & Experience Details</h3>
                      <button onClick={() => setActiveEditModal('education')} className="edit-icon-btn" title="Edit Education">✏️</button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                      <div>
                        <label>Highest Education Qualification</label>
                        <p style={{ fontSize: '1rem', fontWeight: '500', marginTop: '0.2rem' }}>{education || 'Not specified'}</p>
                      </div>
                      <div>
                        <label>Total Professional Experience</label>
                        <p style={{ fontSize: '1rem', fontWeight: '500', marginTop: '0.2rem' }}>{experience} Years</p>
                      </div>
                      {portfolioUrl && (
                        <div>
                          <label>Portfolio Link</label>
                          <p style={{ fontSize: '1rem', fontWeight: '500', marginTop: '0.2rem' }}>
                            <a href={portfolioUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)', textDecoration: 'none' }}>
                              {portfolioUrl} ↗
                            </a>
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Internships Card */}
                  <div ref={sectionsRef.internships} className="profile-section-card">
                    <div className="profile-section-header">
                      <h3>💼 Work Experience & Internships</h3>
                      <button onClick={() => setActiveEditModal('internships')} className="edit-icon-btn" title="Edit Internships">✏️</button>
                    </div>
                    {internships ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {internships.split('\n\n').map((item, idx) => (
                          <div key={idx} style={{ paddingBottom: '1rem', borderBottom: idx < internships.split('\n\n').length - 1 ? '1px solid var(--panel-border)' : 'none' }}>
                            <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.5' }}>{item}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontStyle: 'italic' }}>Add details of your previous internships and roles.</p>
                    )}
                  </div>

                  {/* Projects Card */}
                  <div ref={sectionsRef.projects} className="profile-section-card">
                    <div className="profile-section-header">
                      <h3>💡 Key Projects</h3>
                      <button onClick={() => setActiveEditModal('projects')} className="edit-icon-btn" title="Edit Projects">✏️</button>
                    </div>
                    {projects ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {projects.split('\n\n').map((item, idx) => (
                          <div key={idx} style={{ paddingBottom: '1rem', borderBottom: idx < projects.split('\n\n').length - 1 ? '1px solid var(--panel-border)' : 'none' }}>
                            <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.5' }}>{item}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontStyle: 'italic' }}>Describe your projects, tech stacks, and source links.</p>
                    )}
                  </div>

                  {/* Certifications Card */}
                  <div ref={sectionsRef.certifications} className="profile-section-card">
                    <div className="profile-section-header">
                      <h3>📜 Certifications</h3>
                      <button onClick={() => setActiveEditModal('certifications')} className="edit-icon-btn" title="Edit Certifications">✏️</button>
                    </div>
                    {certifications ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {certifications.split('\n\n').map((item, idx) => (
                          <div key={idx} style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                            🏅 {item}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontStyle: 'italic' }}>List any certifications you have acquired.</p>
                    )}
                  </div>

                  {/* Languages Card */}
                  <div ref={sectionsRef.languages} className="profile-section-card">
                    <div className="profile-section-header">
                      <h3>🗣️ Languages Known</h3>
                      <button onClick={() => setActiveEditModal('languages')} className="edit-icon-btn" title="Edit Languages">✏️</button>
                    </div>
                    {languages ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {languages.split(',').map((lang, index) => (
                          <span key={index} className="badge badge-secondary" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)' }}>{lang.trim()}</span>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontStyle: 'italic' }}>List the languages you speak and write.</p>
                    )}
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* MY APPLICATIONS TAB WITH STEP PIPELINE */}
          {activeTab === 'applications' && (
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <h3 style={{ marginBottom: '1.5rem' }}>Your Job Applications Tracker</h3>
              {applications.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>You haven't applied to any job postings yet.</p>
              ) : (
                applications.map((app) => {
                  const currentStep = getStepIndex(app.status);
                  return (
                    <div key={app.id} style={{ borderBottom: '1px solid var(--panel-border)', paddingBottom: '2.5rem', marginBottom: '2.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                        <div>
                          <h4 style={{ fontSize: '1.2rem', fontWeight: '600' }}>{app.job_title}</h4>
                          <h5 style={{ color: 'var(--accent)' }}>🏢 {app.company_name}</h5>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Applied on: {new Date(app.applied_at).toLocaleDateString()}</span>
                          <div>
                            {app.status === 'offered' && <span className="badge badge-verified">OFFER RECEIVED 🎉</span>}
                            {app.status === 'rejected' && <span className="badge badge-danger">APPLICATION CLOSED</span>}
                            {app.status !== 'offered' && app.status !== 'rejected' && (
                              <span className="badge badge-pending">
                                {app.status === 'interviewing' ? 'INTERVIEW SCHEDULED' : app.status.replace('_', ' ').toUpperCase()}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Status Tracker Pipeline Visualizer */}
                      <div className="status-tracker">
                        <div className={`tracker-step ${currentStep >= 1 ? 'completed' : ''}`}>
                          <div className="step-node">1</div>
                          <span className="step-label">Applied</span>
                        </div>
                        <div className={`tracker-step ${currentStep >= 2 ? (app.status === 'rejected' && currentStep === 2 ? 'active' : 'completed') : ''}`}>
                          <div className="step-node">2</div>
                          <span className="step-label">In Review</span>
                        </div>
                        <div className={`tracker-step ${currentStep >= 3 ? (app.status === 'rejected' && currentStep === 3 ? 'active' : 'completed') : ''}`}>
                          <div className="step-node">3</div>
                          <span className="step-label">Interview Scheduled</span>
                        </div>
                        <div className={`tracker-step ${app.status === 'offered' ? 'completed' : app.status === 'rejected' ? 'active' : ''}`}>
                          <div className="step-node">
                            {app.status === 'rejected' ? '✗' : app.status === 'offered' ? '✓' : '4'}
                          </div>
                          <span className="step-label">
                            {app.status === 'rejected' ? 'Rejected' : app.status === 'offered' ? 'Offered' : 'Offer Details'}
                          </span>
                        </div>
                      </div>

                      {/* Recruiter Feedback Comments */}
                      {app.feedback && (
                        <div style={{ marginTop: '1rem', background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', borderLeft: '3px solid var(--primary)' }}>
                          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 'bold' }}>Feedback / Next Steps from Recruiter:</label>
                          <p style={{ color: 'var(--text-primary)', marginTop: '0.25rem', fontSize: '0.95rem' }}>"{app.feedback}"</p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* REPORT SPAM / COMPLAINTS TAB */}
          {activeTab === 'complaint' && (
            <div className="glass-panel" style={{ padding: '2.5rem', maxWidth: '600px', margin: '0 auto' }}>
              <h3 style={{ marginBottom: '1.5rem' }}>Report Job Scam / Employer Fraud</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                If you encounter job postings demanding advance payment, offering fake certificates, or engaging in suspicious recruitment behavior, please lodge a ticket.
              </p>

              <form onSubmit={handleComplaint}>
                <div className="form-group">
                  <label>Select Job Posting (Optional)</label>
                  <select value={complaintJobId} onChange={(e) => setComplaintJobId(e.target.value)}>
                    <option value="">Not specific to a job / Generic complaint</option>
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>{j.title} at {j.company_name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Complaint Title</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Fraudulent recruitment fee demand" 
                    value={complaintTitle}
                    onChange={(e) => setComplaintTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Description of Incident</label>
                  <textarea 
                    rows="5" 
                    placeholder="Describe exactly what happened. Attach links or details if relevant..." 
                    value={complaintDesc}
                    onChange={(e) => setComplaintDesc(e.target.value)}
                    required
                  />
                </div>

                <button 
                  type="submit" 
                  className="btn btn-danger" 
                  style={{ width: '100%', marginTop: '1rem' }}
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Submitting dispute ticket...' : 'File Investigation Ticket'}
                </button>
              </form>
            </div>
          )}

          {/* VERIFICATION CENTER TAB */}
          {activeTab === 'verification' && (
            <div className="glass-panel" style={{ padding: '2.5rem', maxWidth: '800px', margin: '0 auto' }}>
              <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '1.8rem', fontWeight: '700', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  🛡️ Student Trust Verification
                </h2>
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                  Verify your identity and degree to unlock a verified badge and gain credibility with top employers.
                </p>
              </div>

              {/* Progress Pipeline Visualization */}
              <div className="status-tracker" style={{ marginBottom: '3rem' }}>
                <div className={`tracker-step ${kycStatus !== 'not_submitted' ? 'completed' : kycFormStep >= 1 ? 'active' : ''}`}>
                  <div className="step-node">1</div>
                  <span className="step-label">Get Verified</span>
                </div>
                <div className={`tracker-step ${kycStatus === 'approved' || kycStatus === 'pending' || kycStatus === 'rejected' ? 'completed' : kycFormStep >= 2 ? 'active' : ''}`}>
                  <div className="step-node">2</div>
                  <span className="step-label">Upload Aadhaar</span>
                </div>
                <div className={`tracker-step ${kycStatus === 'approved' || kycStatus === 'pending' || kycStatus === 'rejected' ? 'completed' : kycFormStep >= 3 ? 'active' : ''}`}>
                  <div className="step-node">3</div>
                  <span className="step-label">Upload Degree</span>
                </div>
                <div className={`tracker-step ${kycStatus === 'approved' ? 'completed' : kycStatus === 'pending' ? 'active' : ''}`}>
                  <div className="step-node">4</div>
                  <span className="step-label">Admin Review</span>
                </div>
                <div className={`tracker-step ${kycStatus === 'approved' ? 'completed' : ''}`}>
                  <div className="step-node">5</div>
                  <span className="step-label">Verified Badge</span>
                </div>
              </div>

              {kycSubmitError && (
                <div style={{ color: 'var(--danger)', background: 'rgba(239,68,68,0.1)', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                  ⚠️ {kycSubmitError}
                </div>
              )}

              {/* Not Submitted View (Upload Form) */}
              {kycStatus === 'not_submitted' && (
                <form onSubmit={handleKycSubmit}>
                  {kycFormStep === 1 && (
                    <div style={{ animation: 'fadeIn 0.5s ease' }}>
                      <div className="glass-panel" style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.01)', border: '1px dashed var(--panel-border)', marginBottom: '1.5rem' }}>
                        <h4 style={{ color: 'var(--accent)', marginBottom: '0.75rem' }}>Why verify your profile?</h4>
                        <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.95rem' }}>
                          <li><strong>Stand out to recruiters:</strong> Verified student profiles receive 4x more employer engagement.</li>
                          <li><strong>Unlock premium applications:</strong> Some employers only accept candidates with a verified badge.</li>
                          <li><strong>Zero-delay check:</strong> Your verification is routed to a specialized moderation queue.</li>
                        </ul>
                      </div>

                      <div className="glass-panel" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, rgba(59,130,246,0.05) 0%, rgba(99,102,241,0.05) 100%)', border: '1.5px solid rgba(59,130,246,0.2)', borderRadius: '12px', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                          <h4 style={{ color: '#3b82f6', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            ⚡ Instant DigiLocker Fetch
                          </h4>
                          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                            Retrieve and verify Aadhaar and Degree records instantly from DigiLocker. No manual upload required.
                          </p>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => {
                            setDigiLockerStep(1);
                            setDigiLockerError('');
                            setShowDigiLocker(true);
                          }}
                          className="btn btn-primary"
                          style={{ background: '#3b82f6', boxShadow: '0 4px 15px rgba(59,130,246,0.2)' }}
                        >
                          Retrieve via DigiLocker ➔
                        </button>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', margin: '2rem 0', gap: '1rem' }}>
                        <div style={{ flex: 1, height: '1px', background: 'var(--panel-border)' }}></div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 'bold' }}>Or Verify Manually</span>
                        <div style={{ flex: 1, height: '1px', background: 'var(--panel-border)' }}></div>
                      </div>

                      <div className="form-group">
                        <label>Enter Aadhaar Card Number (12 Digits)</label>
                        <input 
                          type="text" 
                          maxLength="12"
                          placeholder="e.g. 123456789012" 
                          value={aadhaarNumber}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '');
                            setAadhaarNumber(val);
                          }}
                          required
                        />
                        <small style={{ color: 'var(--text-secondary)' }}>We securely match your Aadhaar credentials for verification purposes only.</small>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                        <button 
                          type="button" 
                          onClick={() => {
                            if (aadhaarNumber.length !== 12) {
                              setKycSubmitError('Aadhaar number must be exactly 12 digits.');
                            } else {
                              setKycSubmitError('');
                              setKycFormStep(2);
                            }
                          }} 
                          className="btn btn-primary"
                        >
                          Next Step: Aadhaar Upload ➔
                        </button>
                      </div>
                    </div>
                  )}

                  {kycFormStep === 2 && (
                    <div style={{ animation: 'fadeIn 0.5s ease' }}>
                      <h4 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>Step 2: Upload Aadhaar Card</h4>
                      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                        Please upload a clear PDF file or photo of your Aadhaar Card (front side). Format allowed: PDF, PNG, JPG, JPEG. Max size: 16MB.
                      </p>

                      <div className="form-group">
                        <label>Select Aadhaar Document</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                          <input 
                            type="file" 
                            accept=".pdf,image/*"
                            onChange={(e) => {
                              setAadhaarFile(e.target.files[0]);
                              setKycSubmitError('');
                            }}
                            required
                          />
                          {aadhaarFile && (
                            <div style={{ fontSize: '0.85rem', color: 'var(--accent)', background: 'rgba(16,185,129,0.08)', padding: '0.5rem 1rem', borderRadius: '6px' }}>
                              ✓ Selected file: <strong>{aadhaarFile.name}</strong> ({Math.round(aadhaarFile.size / 1024)} KB)
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
                        <button type="button" onClick={() => setKycFormStep(1)} className="btn btn-secondary">
                          ⬅ Back
                        </button>
                        <button 
                          type="button" 
                          onClick={() => {
                            if (!aadhaarFile) {
                              setKycSubmitError('Please select your Aadhaar card document.');
                            } else {
                              setKycSubmitError('');
                              setKycFormStep(3);
                            }
                          }} 
                          className="btn btn-primary"
                        >
                          Next Step: Degree Upload ➔
                        </button>
                      </div>
                    </div>
                  )}

                  {kycFormStep === 3 && (
                    <div style={{ animation: 'fadeIn 0.5s ease' }}>
                      <h4 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>Step 3: Upload Degree Certificate</h4>
                      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                        Please upload your highest education degree certificate, provisional certificate, or semester marksheet. Format allowed: PDF, PNG, JPG, JPEG.
                      </p>

                      <div className="form-group">
                        <label>Select Degree Certificate</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                          <input 
                            type="file" 
                            accept=".pdf,image/*"
                            onChange={(e) => {
                              setDegreeFile(e.target.files[0]);
                              setKycSubmitError('');
                            }}
                            required
                          />
                          {degreeFile && (
                            <div style={{ fontSize: '0.85rem', color: 'var(--accent)', background: 'rgba(16,185,129,0.08)', padding: '0.5rem 1rem', borderRadius: '6px' }}>
                              ✓ Selected file: <strong>{degreeFile.name}</strong> ({Math.round(degreeFile.size / 1024)} KB)
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
                        <button type="button" onClick={() => setKycFormStep(2)} className="btn btn-secondary">
                          ⬅ Back
                        </button>
                        <button 
                          type="submit" 
                          className="btn btn-success" 
                          disabled={actionLoading}
                        >
                          {actionLoading ? 'Submitting...' : 'Submit Verification Request 🚀'}
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              )}

              {/* Pending Verification View */}
              {kycStatus === 'pending' && (
                <div style={{ textAlign: 'center', padding: '1rem 0', animation: 'fadeIn 0.5s ease' }}>
                  <div style={{ fontSize: '3.5rem', marginBottom: '1rem', animation: 'pulse 2s infinite' }}>⏳</div>
                  <h3 style={{ fontSize: '1.4rem', fontWeight: '600', marginBottom: '0.5rem' }}>Verification Under Review</h3>
                  <p style={{ color: 'var(--text-secondary)', maxWidth: '550px', margin: '0 auto 1.5rem auto', fontSize: '0.95rem', lineHeight: '1.6' }}>
                    Your Aadhaar credentials and Degree certificate have been successfully uploaded and are in the review queue. A platform administrator will evaluate them shortly.
                  </p>

                  <div className="glass-panel" style={{ padding: '1.5rem', maxWidth: '500px', margin: '0 auto', textAlign: 'left', background: 'rgba(255,255,255,0.01)' }}>
                    <h4 style={{ fontSize: '1rem', color: 'var(--primary)', marginBottom: '0.75rem', borderBottom: '1px solid var(--panel-border)', paddingBottom: '0.5rem' }}>Submitted Information:</h4>
                    <div style={{ fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--text-secondary)' }}>
                      <div>Aadhaar Number: <code style={{ color: 'var(--text-primary)' }}>XXXX-XXXX-{aadhaarNumber.slice(-4)}</code></div>
                      <div>
                        Aadhaar Document: <a href={`http://localhost:5000/${kycDetails?.aadhaar_path}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)', fontWeight: '500' }}>View Aadhaar ↗</a>
                      </div>
                      <div>
                        Degree Document: <a href={`http://localhost:5000/${kycDetails?.degree_path}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)', fontWeight: '500' }}>View Certificate ↗</a>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Rejected Verification View */}
              {kycStatus === 'rejected' && (
                <div style={{ animation: 'fadeIn 0.5s ease' }}>
                  <div className="glass-panel" style={{ padding: '2rem', border: '1.5px solid var(--danger)', background: 'rgba(239,68,68,0.03)', borderRadius: '12px', textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>❌</div>
                    <h3 style={{ color: 'var(--danger)', fontSize: '1.4rem', fontWeight: '700', marginBottom: '0.5rem' }}>Verification Application Rejected</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', maxWidth: '600px', margin: '0 auto 1.5rem auto' }}>
                      We were unable to verify your identity or academic records based on the uploaded documents.
                    </p>
                    
                    <div style={{ display: 'inline-block', textAlign: 'left', background: 'rgba(0,0,0,0.2)', padding: '1rem 1.5rem', borderRadius: '8px', borderLeft: '4px solid var(--danger)', maxWidth: '500px', width: '100%', marginBottom: '1.5rem' }}>
                      <strong style={{ fontSize: '0.85rem', color: 'var(--danger)' }}>Rejection Reason specified by Admin:</strong>
                      <p style={{ marginTop: '0.25rem', fontSize: '0.95rem', color: 'var(--text-primary)', fontStyle: 'italic' }}>
                        "{kycRejectionReason || 'No details specified.'}"
                      </p>
                    </div>

                    <div>
                      <button 
                        onClick={() => {
                          setKycStatus('not_submitted');
                          setKycFormStep(1);
                        }} 
                        className="btn btn-danger"
                      >
                        🔄 Re-submit Verification Documents
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Approved / Verified View */}
              {kycStatus === 'approved' && (
                <div style={{ textAlign: 'center', padding: '2rem 0', animation: 'fadeIn 0.6s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  <div className="verified-animation" style={{ position: 'relative', display: 'inline-block', marginBottom: '1.5rem' }}>
                    <div style={{ fontSize: '5rem', filter: 'drop-shadow(0 0 20px rgba(16,185,129,0.4))' }}>🎖️</div>
                    <div style={{ position: 'absolute', bottom: '0', right: '0', background: 'var(--accent)', color: '#fff', borderRadius: '50%', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', border: '3px solid var(--panel-bg)', fontWeight: 'bold' }}>✓</div>
                  </div>
                  
                  <h3 style={{ fontSize: '1.8rem', fontWeight: '700', color: 'var(--accent)', marginBottom: '0.5rem' }}>Congratulations! You are Verified</h3>
                  <p style={{ color: 'var(--text-secondary)', maxWidth: '550px', margin: '0 auto 2rem auto', fontSize: '0.95rem', lineHeight: '1.6' }}>
                    Your Trust Profile has been approved by our administrators. You have been awarded the golden <strong>Verified Student</strong> badge, giving you top priority list status and premium application support.
                  </p>

                  <div className="glass-panel" style={{ padding: '2rem', maxWidth: '420px', margin: '0 auto', background: 'linear-gradient(135deg, rgba(16,185,129,0.05) 0%, rgba(99,102,241,0.05) 100%)', border: '1.5px solid var(--accent)', borderRadius: '16px', boxShadow: '0 10px 30px rgba(16,185,129,0.1)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', textAlign: 'left' }}>
                      <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: '#374151', overflow: 'hidden', border: '2px solid var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {profilePicPath ? (
                          <img src={`http://localhost:5000/${profilePicPath}`} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <span style={{ fontSize: '1.5rem' }}>👤</span>
                        )}
                      </div>
                      <div>
                        <h4 style={{ fontWeight: '700', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{user?.name}</h4>
                        <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.2rem' }}>
                          <span className="badge badge-verified" style={{ fontSize: '0.7rem', padding: '0.1rem 0.5rem', animation: 'none' }}>✓ Verified Student</span>
                        </div>
                      </div>
                    </div>
                    
                    <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--panel-border)', paddingTop: '1rem', textAlign: 'left', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <div>Aadhaar: <code style={{ color: 'var(--text-primary)' }}>XXXX-XXXX-{aadhaarNumber.slice(-4)}</code></div>
                      <div style={{ marginTop: '0.25rem' }}>Verified At: <span style={{ color: 'var(--text-primary)' }}>{kycDetails?.verified_at ? new Date(kycDetails.verified_at).toLocaleDateString() : 'N/A'}</span></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* JOB DETAIL & APPLY MODAL */}
      {selectedJob && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
              <div>
                <h3 style={{ fontSize: '1.6rem', fontWeight: '700' }}>{selectedJob.title}</h3>
                <h4 style={{ color: 'var(--accent)', marginTop: '0.25rem' }}>🏢 {selectedJob.company_name}</h4>
              </div>
              <button onClick={() => setSelectedJob(null)} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem' }}>
                ✕ Close
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Location:</span>
                <p style={{ fontWeight: '500' }}>{selectedJob.location}</p>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Type:</span>
                <p style={{ fontWeight: '500' }}>{selectedJob.job_type.toUpperCase()}</p>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Openings:</span>
                <p style={{ fontWeight: '500' }}>{selectedJob.openings_count || '1'} Openings</p>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Salary Range:</span>
                <p style={{ fontWeight: '500' }}>{selectedJob.salary_range || 'Not specified'}</p>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <h5 style={{ fontWeight: '600', marginBottom: '0.5rem' }}>Job Description:</h5>
              <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>{selectedJob.description}</p>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <h5 style={{ fontWeight: '600', marginBottom: '0.5rem' }}>Job Requirements:</h5>
              <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>{selectedJob.requirements}</p>
            </div>

            {/* Apply Action Block */}
            <div style={{ borderTop: '1px solid var(--panel-border)', paddingTop: '1.5rem' }}>
              <h4 style={{ marginBottom: '1rem' }}>Apply for this Role</h4>
              
              {selectedJob.has_applied ? (
                <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid var(--accent)', color: '#a7f3d0', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.9rem' }}>
                  ✓ You have already applied for this job.
                </div>
              ) : !profileResumePath ? (
                <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid var(--warning)', color: '#fcd34d', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.9rem' }}>
                  ⚠️ You must upload a resume in the <strong>Profile Setup</strong> widget before you can apply.
                </div>
              ) : (
                <form onSubmit={handleApply}>
                  {applyError && (
                    <div style={{ color: '#ff6b6b', background: 'rgba(239,68,68,0.1)', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem' }}>
                      {applyError}
                    </div>
                  )}
                  <div className="form-group">
                    <label>Cover Letter / Summary Statement</label>
                    <textarea 
                      rows="4" 
                      placeholder="Explain why you are a great fit for this role..." 
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      required
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    <button type="button" onClick={() => setSelectedJob(null)} className="btn btn-secondary">
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                      {actionLoading ? 'Submitting...' : 'Submit Application 🚀'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OVERLAY EDITING MODALS */}
      {activeEditModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '650px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--panel-border)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
              <h3 style={{ textTransform: 'capitalize', color: 'var(--primary)' }}>Edit {activeEditModal.replace('_', ' ')}</h3>
              <button onClick={() => setActiveEditModal(null)} className="btn btn-secondary" style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}>✕</button>
            </div>

            <form onSubmit={handleSaveModal}>
              {/* Header Modal */}
              {activeEditModal === 'header' && (
                <div>
                  <div className="form-group">
                    <label>Profile Headline</label>
                    <input 
                      type="text" 
                      value={headline} 
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="e.g. B.Tech Computer Science graduate looking for Front-End Roles"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Mobile Phone Number</label>
                    <input 
                      type="tel" 
                      value={phone} 
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 9876543210"
                      required
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label>Current Location</label>
                      <input 
                        type="text" 
                        value={currentLocation} 
                        onChange={(e) => setCurrentLocation(e.target.value)}
                        placeholder="Hyderabad, India"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Preferred Locations</label>
                      <input 
                        type="text" 
                        value={preferredLocation} 
                        onChange={(e) => setPreferredLocation(e.target.value)}
                        placeholder="Remote / Bengaluru"
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Expected Expected Salary</label>
                    <input 
                      type="text" 
                      value={preferredSalary} 
                      onChange={(e) => setPreferredSalary(e.target.value)}
                      placeholder="e.g. ₹6L - ₹8L LPA"
                      required
                    />
                  </div>
                </div>
              )}

              {/* Summary Modal */}
              {activeEditModal === 'summary' && (
                <div className="form-group">
                  <label>Professional Profile Summary</label>
                  <textarea 
                    rows="6" 
                    value={summary} 
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Write a brief description of your key achievements, focus areas, and skill summaries..."
                  />
                </div>
              )}

              {/* Skills Modal (List editor with Add and Remove tag functions) */}
              {activeEditModal === 'skills' && (
                <div>
                  <label style={{ marginBottom: '0.5rem', display: 'block' }}>Key Technical Skills</label>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--panel-border)', minHeight: '60px', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {modalSkillsList.length === 0 ? (
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontStyle: 'italic' }}>No skills added. Add skills below.</span>
                    ) : (
                      modalSkillsList.map((skill, index) => (
                        <span key={index} className="skill-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', paddingRight: '0.5rem' }}>
                          {skill}
                          <span onClick={() => setModalSkillsList(modalSkillsList.filter((_, i) => i !== index))} style={{ cursor: 'pointer', color: 'var(--danger)', fontWeight: 'bold', marginLeft: '4px' }}>✕</span>
                        </span>
                      ))
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input 
                      type="text"
                      placeholder="e.g. React"
                      value={newSkillInput}
                      onChange={(e) => setNewSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newSkillInput.trim() && !modalSkillsList.includes(newSkillInput.trim())) {
                            setModalSkillsList([...modalSkillsList, newSkillInput.trim()]);
                            setNewSkillInput('');
                          }
                        }
                      }}
                      style={{ flex: 1 }}
                    />
                    <button 
                      type="button" 
                      onClick={() => {
                        if (newSkillInput.trim() && !modalSkillsList.includes(newSkillInput.trim())) {
                          setModalSkillsList([...modalSkillsList, newSkillInput.trim()]);
                          setNewSkillInput('');
                        }
                      }}
                      className="btn btn-primary"
                      style={{ padding: '0 1.25rem' }}
                    >
                      ➕ Add
                    </button>
                  </div>
                </div>
              )}

              {/* Education & Experience Modal */}
              {activeEditModal === 'education' && (
                <div>
                  <div className="form-group">
                    <label>Highest Qualification Degree</label>
                    <input 
                      type="text" 
                      value={education} 
                      onChange={(e) => setEducation(e.target.value)}
                      placeholder="B.Tech Computer Science"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Total Experience (Years)</label>
                    <input 
                      type="number" 
                      value={experience} 
                      onChange={(e) => setExperience(e.target.value)}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Portfolio Link (Github / Behance)</label>
                    <input 
                      type="url" 
                      value={portfolioUrl} 
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      placeholder="https://github.com/my-profile"
                    />
                  </div>
                </div>
              )}

              {/* Internships Modal (Multi-entry with + Add and Remove buttons) */}
              {activeEditModal === 'internships' && (
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem' }}>Work History & Internships</label>
                  {modalInternshipsList.map((internship, index) => (
                    <div key={index} className="glass-panel" style={{ padding: '1rem', marginBottom: '1.25rem', position: 'relative' }}>
                      {modalInternshipsList.length > 1 && (
                        <button 
                          type="button" 
                          onClick={() => setModalInternshipsList(modalInternshipsList.filter((_, i) => i !== index))}
                          style={{ position: 'absolute', top: '10px', right: '10px', background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          ✕ Remove
                        </button>
                      )}
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Role & Description #{index + 1}</label>
                        <textarea 
                          rows="4" 
                          value={internship}
                          onChange={(e) => {
                            const updated = [...modalInternshipsList];
                            updated[index] = e.target.value;
                            setModalInternshipsList(updated);
                          }}
                          placeholder="e.g. Software Engineer Intern at Google (Jan 2026 - Present) - Developed key marketplace dashboard models..."
                          required
                        />
                      </div>
                    </div>
                  ))}
                  <button 
                    type="button" 
                    onClick={() => setModalInternshipsList([...modalInternshipsList, ''])}
                    className="btn btn-secondary"
                    style={{ width: '100%', borderStyle: 'dashed', borderColor: 'var(--primary)' }}
                  >
                    ➕ Add Another Internship / Work Experience
                  </button>
                </div>
              )}

              {/* Projects Modal (Multi-entry with + Add and Remove buttons) */}
              {activeEditModal === 'projects' && (
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem' }}>Key Projects</label>
                  {modalProjectsList.map((project, index) => (
                    <div key={index} className="glass-panel" style={{ padding: '1rem', marginBottom: '1.25rem', position: 'relative' }}>
                      {modalProjectsList.length > 1 && (
                        <button 
                          type="button" 
                          onClick={() => setModalProjectsList(modalProjectsList.filter((_, i) => i !== index))}
                          style={{ position: 'absolute', top: '10px', right: '10px', background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          ✕ Remove
                        </button>
                      )}
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Project Details #{index + 1}</label>
                        <textarea 
                          rows="4" 
                          value={project}
                          onChange={(e) => {
                            const updated = [...modalProjectsList];
                            updated[index] = e.target.value;
                            setModalProjectsList(updated);
                          }}
                          placeholder="e.g. AI Fraud Shield - Python, Flask, React. Built tf-idf heuristic filter to evaluate spam scores..."
                          required
                        />
                      </div>
                    </div>
                  ))}
                  <button 
                    type="button" 
                    onClick={() => setModalProjectsList([...modalProjectsList, ''])}
                    className="btn btn-secondary"
                    style={{ width: '100%', borderStyle: 'dashed', borderColor: 'var(--primary)' }}
                  >
                    ➕ Add Another Project
                  </button>
                </div>
              )}

              {/* Certifications Modal (Multi-entry list) */}
              {activeEditModal === 'certifications' && (
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem' }}>Professional Certifications</label>
                  {modalCertificationsList.map((cert, index) => (
                    <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', alignItems: 'center' }}>
                      <input 
                        type="text" 
                        value={cert} 
                        onChange={(e) => {
                          const updated = [...modalCertificationsList];
                          updated[index] = e.target.value;
                          setModalCertificationsList(updated);
                        }}
                        placeholder="e.g. AWS Certified Solutions Architect"
                        style={{ flex: 1 }}
                        required
                      />
                      {modalCertificationsList.length > 1 && (
                        <button 
                          type="button" 
                          onClick={() => setModalCertificationsList(modalCertificationsList.filter((_, i) => i !== index))}
                          className="btn btn-danger"
                          style={{ padding: '0.5rem 0.75rem' }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                  <button 
                    type="button" 
                    onClick={() => setModalCertificationsList([...modalCertificationsList, ''])}
                    className="btn btn-secondary"
                    style={{ width: '100%', marginTop: '0.5rem', borderStyle: 'dashed', borderColor: 'var(--primary)' }}
                  >
                    ➕ Add Another Certification
                  </button>
                </div>
              )}

              {/* Languages Modal (List Editor) */}
              {activeEditModal === 'languages' && (
                <div>
                  <label style={{ marginBottom: '0.5rem', display: 'block' }}>Languages Spoken / Written</label>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--panel-border)', minHeight: '60px', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {modalLanguagesList.length === 0 ? (
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontStyle: 'italic' }}>No languages added. Add languages below.</span>
                    ) : (
                      modalLanguagesList.map((lang, index) => (
                        <span key={index} className="badge badge-secondary" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', paddingRight: '0.5rem' }}>
                          {lang}
                          <span onClick={() => setModalLanguagesList(modalLanguagesList.filter((_, i) => i !== index))} style={{ cursor: 'pointer', color: 'var(--danger)', fontWeight: 'bold', marginLeft: '4px' }}>✕</span>
                        </span>
                      ))
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input 
                      type="text"
                      placeholder="e.g. English"
                      value={newLanguageInput}
                      onChange={(e) => setNewLanguageInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newLanguageInput.trim() && !modalLanguagesList.includes(newLanguageInput.trim())) {
                            setModalLanguagesList([...modalLanguagesList, newLanguageInput.trim()]);
                            setNewLanguageInput('');
                          }
                        }
                      }}
                      style={{ flex: 1 }}
                    />
                    <button 
                      type="button" 
                      onClick={() => {
                        if (newLanguageInput.trim() && !modalLanguagesList.includes(newLanguageInput.trim())) {
                          setModalLanguagesList([...modalLanguagesList, newLanguageInput.trim()]);
                          setNewLanguageInput('');
                        }
                      }}
                      className="btn btn-primary"
                      style={{ padding: '0 1.25rem' }}
                    >
                      ➕ Add
                    </button>
                  </div>
                </div>
              )}

              {/* Resume Upload Modal */}
              {activeEditModal === 'resume' && (
                <div className="form-group">
                  <label>Select Resume File (PDF, DOCX)</label>
                  <input 
                    type="file" 
                    onChange={(e) => setResumeFile(e.target.files[0])}
                    required
                  />
                </div>
              )}

              {/* Photo Upload Modal */}
              {activeEditModal === 'photo' && (
                <div className="form-group">
                  <label>Select Profile Image (JPG, PNG)</label>
                  <input 
                    type="file" 
                    onChange={(e) => setProfilePicFile(e.target.files[0])}
                    accept="image/*"
                    required
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', borderTop: '1px solid var(--panel-border)', paddingTop: '1.25rem', marginTop: '1.25rem' }}>
                <button type="button" onClick={() => setActiveEditModal(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Saving changes...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* DIGILOCKER SIMULATED MODAL */}
      {showDigiLocker && (
        <div className="modal-overlay" style={{ zIndex: 1500 }}>
          <div className="modal-content" style={{ maxWidth: '500px', border: '1px solid rgba(59,130,246,0.3)', boxShadow: '0 25px 50px -12px rgba(59,130,246,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--panel-border)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.5rem' }}>⚡</span>
                <h3 style={{ margin: 0, color: '#3b82f6', fontWeight: '700' }}>DigiLocker Verification</h3>
              </div>
              <button 
                onClick={() => {
                  setShowDigiLocker(false);
                  setDigiLockerStep(1);
                  setDigiLockerAadhaar('');
                  setDigiLockerMobile('');
                  setDigiLockerOtp('');
                  setDigiLockerConsent(false);
                  setDigiLockerError('');
                }} 
                className="btn btn-secondary" 
                style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}
                disabled={actionLoading}
              >
                ✕
              </button>
            </div>

            {digiLockerError && (
              <div style={{ color: 'var(--danger)', background: 'rgba(239,68,68,0.08)', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' }}>
                ⚠️ {digiLockerError}
              </div>
            )}

            {/* Step 1: Sign In */}
            {digiLockerStep === 1 && (
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                  Enter your 12-digit Aadhaar Card number and Aadhaar-linked mobile number to request an SMS OTP verification code.
                </p>
                <div className="form-group">
                  <label>Aadhaar Card Number</label>
                  <input 
                    type="text" 
                    maxLength="12"
                    placeholder="e.g. 123456789012" 
                    value={digiLockerAadhaar}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setDigiLockerAadhaar(val);
                    }}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginTop: '1rem' }}>
                  <label>Aadhaar-Linked Mobile Number</label>
                  <input 
                    type="text" 
                    maxLength="10"
                    placeholder="e.g. 9876543210" 
                    value={digiLockerMobile}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setDigiLockerMobile(val);
                    }}
                    required
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.5rem' }}>
                  <button 
                    type="button" 
                    onClick={() => setShowDigiLocker(false)} 
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button 
                    type="button" 
                    disabled={actionLoading}
                    onClick={async () => {
                      if (digiLockerAadhaar.length !== 12) {
                        setDigiLockerError('Aadhaar number must be exactly 12 digits.');
                        return;
                      }
                      if (digiLockerMobile.length !== 10) {
                        setDigiLockerError('Mobile number must be exactly 10 digits.');
                        return;
                      }
                      setDigiLockerError('');
                      setActionLoading(true);
                      try {
                        const response = await api.post('/kyc/candidate/send-otp', {
                          aadhaar_number: digiLockerAadhaar,
                          phone_number: digiLockerMobile
                        });
                        if (response.data.success) {
                          setDigiLockerStep(2);
                        }
                      } catch (err) {
                        setDigiLockerError(err.response?.data?.message || 'Failed to send SMS OTP.');
                      }
                      setActionLoading(false);
                    }} 
                    className="btn btn-primary"
                    style={{ background: '#3b82f6' }}
                  >
                    {actionLoading ? 'Sending...' : 'Send OTP ➔'}
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: OTP Verification */}
            {digiLockerStep === 2 && (
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
                  An SMS OTP code has been sent to your Aadhaar-linked mobile number ending in <strong>{digiLockerMobile.slice(-4)}</strong>.
                </p>
                <div style={{ background: 'rgba(59,130,246,0.08)', padding: '0.5rem 1rem', borderRadius: '6px', fontSize: '0.8rem', color: '#60a5fa', marginBottom: '1.25rem' }}>
                  💡 <strong>Note:</strong> Enter the verification code received on your phone.
                </div>
                <div className="form-group">
                  <label>Enter 6-Digit OTP</label>
                  <input 
                    type="text" 
                    maxLength="6"
                    placeholder="Enter code" 
                    value={digiLockerOtp}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setDigiLockerOtp(val);
                    }}
                    required
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginTop: '1.5rem' }}>
                  <button 
                    type="button" 
                    disabled={actionLoading}
                    onClick={() => {
                      setDigiLockerStep(1);
                      setDigiLockerOtp('');
                      setDigiLockerError('');
                    }} 
                    className="btn btn-secondary"
                  >
                    ⬅ Back
                  </button>
                  <button 
                    type="button" 
                    disabled={actionLoading}
                    onClick={async () => {
                      if (digiLockerOtp.length !== 6) {
                        setDigiLockerError('OTP code must be exactly 6 digits.');
                        return;
                      }
                      setDigiLockerError('');
                      setActionLoading(true);
                      try {
                        const response = await api.post('/kyc/candidate/verify-otp', {
                          otp: digiLockerOtp,
                          aadhaar_number: digiLockerAadhaar
                        });
                        if (response.data.success) {
                          setDigiLockerStep(3);
                        }
                      } catch (err) {
                        setDigiLockerError(err.response?.data?.message || 'Invalid verification OTP.');
                      }
                      setActionLoading(false);
                    }} 
                    className="btn btn-primary"
                    style={{ background: '#3b82f6' }}
                  >
                    {actionLoading ? 'Verifying...' : 'Verify OTP ➔'}
                  </button>
                </div>
              </div>
            )}
            {/* Step 3: Consent and Fetch */}
            {digiLockerStep === 3 && (
              <div>
                <h4 style={{ color: 'var(--text-primary)', marginBottom: '0.75rem', fontSize: '0.95rem' }}>Consent Request</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem', lineHeight: '1.5' }}>
                  TalentTrust requests access to pull the following files from your verified DigiLocker vault:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.9rem' }}>
                    <span>📄</span> <strong>Aadhaar Card</strong> (Issued by UIDAI)
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.9rem' }}>
                    <span>🎓</span> <strong>Degree / Provisional Certificate</strong> (Issued by University/Board)
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                  <input 
                    type="checkbox" 
                    id="consentCheckbox"
                    checked={digiLockerConsent}
                    onChange={(e) => setDigiLockerConsent(e.target.checked)}
                    style={{ marginTop: '3px', cursor: 'pointer' }}
                  />
                  <label htmlFor="consentCheckbox" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', cursor: 'pointer', userSelect: 'none', lineHeight: '1.4' }}>
                    I hereby authorize TalentTrust to securely download and attach my Aadhaar card and Degree certificate to my verification file.
                  </label>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginTop: '1.5rem' }}>
                  <button 
                    type="button" 
                    onClick={() => {
                      setDigiLockerStep(2);
                      setDigiLockerConsent(false);
                      setDigiLockerError('');
                    }} 
                    className="btn btn-secondary"
                    disabled={actionLoading}
                  >
                    ⬅ Back
                  </button>
                  <button 
                    type="button" 
                    onClick={handleDigiLockerSubmit} 
                    className="btn btn-success"
                    disabled={!digiLockerConsent || actionLoading}
                    style={{ background: '#10b981', boxShadow: '0 4px 15px rgba(16,185,129,0.2)' }}
                  >
                    {actionLoading ? 'Fetching Documents...' : 'Authorize & Fetch ⚡'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

};

export default CandidateDashboard;
