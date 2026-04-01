import { useParams, Link } from 'react-router-dom';

const Report = () => {
  const { interviewId } = useParams();

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ color: 'var(--text-main)' }}>Interview Feedback Report</h1>
        <Link 
          to="/dashboard"
          style={{ padding: '0.5rem 1rem', background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-main)', borderRadius: 'var(--radius-md)' }}
        >
          Back to Dashboard
        </Link>
      </div>

      <div className="glass-panel" style={{ padding: '3rem', borderRadius: 'var(--radius-lg)', textAlign: 'center' }}>
        <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Score Overview</h2>
        <div style={{ fontSize: '4rem', fontWeight: 'bold', color: 'var(--success)' }}>
          82<span style={{ fontSize: '2rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>/100</span>
        </div>
        <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>
          Strong Hire Signal. Great performance on your technical concepts.
        </p>
        
        {/* Placeholder for detailed charts and breakdowns */}
        <div style={{ marginTop: '3rem', borderTop: '1px dashed rgba(255,255,255,0.1)', paddingTop: '2rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>[Radar Chart & Question Breakdown will load here]</p>
        </div>
      </div>
    </div>
  );
};

export default Report;
