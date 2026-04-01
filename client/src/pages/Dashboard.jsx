import { useState, useContext, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import api from '../services/api';

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const [activeResume, setActiveResume] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [startingInterview, setStartingInterview] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  // Fetch active resume on load
  useEffect(() => {
    const fetchResume = async () => {
      try {
        const { data } = await api.get('/resume/active');
        setActiveResume(data);
      } catch (err) {
        // No active resume found, which is fine
        console.log('No active resume');
      }
    };
    fetchResume();
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.endsWith('.doc') && !file.name.endsWith('.docx')) {
      setUploadMessage('Error: Only PDF and DOC files are supported');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadMessage('Error: File size must be under 5MB');
      return;
    }

    setLoading(true);
    setUploadMessage('Parsing your resume with AI... this may take 10-15 seconds.');

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const { data } = await api.post('/resume/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setActiveResume(data.resume);
      setUploadMessage('Resume parsed successfully! 🎉');
    } catch (err) {
      setUploadMessage(err.response?.data?.message || 'Failed to upload/parse resume.');
    } finally {
      setLoading(false);
    }
  };

  const startInterview = async () => {
    if (!activeResume) return;
    setStartingInterview(true);
    try {
      // 1. Ask backend to generate initial questions via Gemini based on Resume
      const { data } = await api.post('/interview/start', {
        resumeId: activeResume._id,
        type: 'mixed',
        difficulty: 'mid'
      });
      // 2. Navigate to room with new interview ID
      navigate(`/interview/${data.interviewId}`);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to start interview');
      setStartingInterview(false);
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ color: 'var(--text-main)' }}>Dashboard</h1>
        <button 
          onClick={logout}
          style={{ padding: '0.5rem 1rem', background: 'rgba(239, 68, 68, 0.2)', color: 'var(--danger)', borderRadius: 'var(--radius-md)' }}
        >
          Logout
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '2rem', borderRadius: 'var(--radius-lg)', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between' }}>
        <div>
          <h3>Welcome, {user?.name}!</h3>
          <p style={{ color: 'var(--text-muted)' }}>Average Score: {user?.averageScore || 0}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        
        {/* Step 1: Resume Upload */}
        <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <h4>1. Resume Setup</h4>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: '0.5rem 0 1rem' }}>
            {activeResume 
              ? `Currently using: ${activeResume.originalFileName}` 
              : `Upload your resume to get personalized questions.`}
          </p>

          <input 
            type="file" 
            accept=".pdf,.doc,.docx"
            style={{ display: 'none' }}
            ref={fileInputRef}
            onChange={handleFileUpload}
          />
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            style={{ 
              padding: '0.5rem 1rem', 
              background: 'var(--bg-card-hover)', 
              color: 'white', 
              borderRadius: 'var(--radius-sm)',
              opacity: loading ? 0.7 : 1,
              width: '100%',
              marginBottom: '1rem'
            }}
          >
            {loading ? 'Processing...' : (activeResume ? 'Upload New Resume' : 'Upload PDF')}
          </button>
          
          {uploadMessage && (
            <div style={{ fontSize: '0.875rem', color: uploadMessage.includes('Error') || uploadMessage.includes('Failed') ? 'var(--danger)' : 'var(--success)' }}>
              {uploadMessage}
            </div>
          )}

          {activeResume?.parsedData && (
            <div style={{ marginTop: '1rem', background: 'var(--bg-dark)', padding: '1rem', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--primary)', marginBottom: '0.5rem' }}>AI EXtracted Profile:</div>
              <strong style={{ display: 'block', fontSize: '1rem' }}>{activeResume.parsedData.title || 'Role'}</strong>
              <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <strong>Top Skills:</strong> {activeResume.parsedData.skills?.slice(0, 5).map(s => s.name).join(', ')}
              </div>
            </div>
          )}
        </div>

        {/* Step 2: Start Interview */}
        <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)', borderTop: activeResume ? '2px solid var(--primary)' : '2px solid transparent' }}>
          <h4>2. Start Mock Interview</h4>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: '0.5rem 0 1rem' }}>
            Begin a session. The AI will generate questions explicitly tailored against your resume's claims to test your depth.
          </p>
          <button 
            onClick={startInterview}
            disabled={!activeResume || startingInterview}
            style={{ 
              padding: '0.75rem 1.5rem', 
              background: activeResume ? 'var(--primary)' : 'var(--bg-card-hover)', 
              color: activeResume ? 'white' : 'var(--text-muted)', 
              borderRadius: 'var(--radius-sm)',
              width: '100%',
              fontWeight: activeResume ? 'bold' : 'normal',
              cursor: activeResume && !startingInterview ? 'pointer' : 'not-allowed'
            }}
          >
            {startingInterview ? 'Generating personalized questions...' : (activeResume ? 'Start Interview Now' : 'Upload Resume First')}
          </button>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
