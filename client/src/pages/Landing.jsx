import { Link } from 'react-router-dom';

const Landing = () => {
  return (
    <div style={{ padding: '2rem', textAlign: 'center' }}>
      <h1 style={{ fontSize: '3rem', color: 'var(--primary)', marginBottom: '1rem' }}>
        InterviewForge
      </h1>
      <p style={{ fontSize: '1.25rem', color: 'var(--text-muted)', marginBottom: '2rem' }}>
        AI-Powered Interview Preparation Platform
      </p>
      
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <Link 
          to="/login"
          style={{
            padding: '0.75rem 1.5rem',
            background: 'var(--bg-card)',
            color: 'var(--text-main)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(255,255,255,0.1)'
          }}
        >
          Login
        </Link>
        <Link 
          to="/register"
          style={{
            padding: '0.75rem 1.5rem',
            background: 'var(--primary)',
            color: 'white',
            borderRadius: 'var(--radius-md)',
            fontWeight: '600'
          }}
        >
          Get Started
        </Link>
      </div>
    </div>
  );
};

export default Landing;
