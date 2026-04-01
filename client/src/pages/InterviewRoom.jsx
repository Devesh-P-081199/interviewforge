import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import CameraFeed from '../components/interview/CameraFeed';
import CodeEditor from '../components/interview/CodeEditor';

const InterviewRoom = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [interview, setInterview] = useState(null);
  const [code, setCode] = useState('// Write your solution here\n');
  const [loading, setLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const confidenceLog = useRef([]); // Stores periodic confidence metrics

  useEffect(() => {
    const fetchInterview = async () => {
      try {
        // Replace with your real GET endpoint: /api/interview/:id
        // Since we may not have built GET /id, let's assume it sends state. We can mock or use a route.
        // Wait, in Phase 1 I did build the interview routes! 
        const { data } = await api.get(`/interview/${id}`);
        setInterview(data);
        if (data.status === 'completed') {
          navigate(`/report/${id}`);
        }
      } catch (err) {
        console.error('Failed to load interview', err);
      } finally {
        setLoading(false);
      }
    };
    fetchInterview();
  }, [id, navigate]);

  const handleConfidenceUpdate = (score) => {
    confidenceLog.current.push({
      timestamp: new Date(),
      score
    });
    // Can optionally sync to backend periodically:
    // api.post(`/interview/${id}/confidence`, { score })
  };

  const submitAnswer = async () => {
    try {
       // Submit the current logic to the backend to get feedback & next question
       const res = await api.post(`/interview/${id}/answer`, {
         answer: code // passing code as the answer
       });
       setInterview(res.data);
       setCurrentQuestionIndex(i => i + 1);
       if (res.data.status === 'completed') {
          navigate(`/report/${id}`);
       } else {
          setCode('// Next question ready.\n');
       }
    } catch (err) {
       console.error(err);
    }
  };

  const endInterview = async () => {
    try {
      await api.post(`/interview/${id}/end`);
      navigate(`/report/${id}`);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div style={{ color: 'white', padding: '2rem' }}>Loading Interview Realm...</div>;
  if (!interview) return <div style={{ color: 'white', padding: '2rem' }}>Interview Session not found.</div>;

  const currentQ = interview.questions?.[currentQuestionIndex] || { text: 'Loading next challenge...' };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{ padding: '1rem', background: 'var(--bg-card)', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Live Technical Verification</h2>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <span style={{ color: 'var(--info)' }}>⏱️ Session Active</span>
          <button onClick={endInterview} style={{ padding: '0.5rem 1rem', background: 'var(--danger)', color: 'white', borderRadius: 'var(--radius-sm)', fontWeight: 'bold' }}>End & Get Feedback</button>
        </div>
      </header>

      {/* Main Split Interface */}
      <main style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        
        {/* Left Side: Code Editor */}
        <div style={{ flex: '1', borderRight: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column' }}>
          <CodeEditor code={code} setCode={setCode} language="javascript" />
        </div>

        {/* Right Side: AI Interviewer & Camera */}
        <div style={{ width: '400px', display: 'flex', flexDirection: 'column', background: 'var(--bg-card)' }}>
          {/* Camera Feed Area */}
          <div style={{ height: '260px', background: 'black', position: 'relative' }}>
             <CameraFeed onConfidenceUpdate={handleConfidenceUpdate} />
          </div>
          
          {/* AI Questions Area */}
          <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto' }}>
            <div style={{ marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--primary)', fontWeight: 'bold' }}>
                Question {currentQuestionIndex + 1} of {interview.questions?.length || '?'}
              </span>
              <h3 style={{ marginTop: '0.5rem', marginBottom: '1rem', lineHeight: '1.5', fontSize: '1.1rem' }}>
                {currentQ.text}
              </h3>
              
              <div style={{ marginTop: '2rem' }}>
                <button onClick={submitAnswer} style={{ width: '100%', padding: '0.75rem', background: 'var(--secondary)', color: 'white', borderRadius: 'var(--radius-md)', fontWeight: 'bold' }}>
                  Submit Answer & Continue
                </button>
              </div>

              <div style={{ marginTop: '1rem' }}>
                 <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                   Tips: Think out loud. Your facial confidence and logic are being evaluated simultaneously by Gemini.
                 </p>
              </div>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
};

export default InterviewRoom;
