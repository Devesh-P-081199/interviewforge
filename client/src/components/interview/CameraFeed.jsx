import { useRef, useState, useEffect } from 'react';
import Webcam from 'react-webcam';
import * as faceapi from 'face-api.js';

const CameraFeed = ({ onConfidenceUpdate }) => {
  const webcamRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [currentConfidence, setCurrentConfidence] = useState(100);

  // Load models on mount
  useEffect(() => {
    const loadModels = async () => {
      try {
        const MODEL_URL = '/models';
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
        ]);
        setModelsLoaded(true);
      } catch (err) {
        console.error('Failed to load face-api models', err);
      }
    };
    loadModels();
  }, []);

  // Set up interval for analysis once models are loaded
  useEffect(() => {
    if (!modelsLoaded || !webcamRef.current) return;

    setAnalyzing(true);
    const interval = setInterval(async () => {
      if (webcamRef.current && webcamRef.current.video.readyState === 4) {
        const video = webcamRef.current.video;
        
        // Use tinyFaceDetector for performance
        const detection = await faceapi
          .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
          .withFaceExpressions();

        if (detection) {
          // Calculate an arbitrary "confidence" metric based on expressions
          // E.g., high neutral/happy = confident. High fear/sad = lower confidence
          const expr = detection.expressions;
          /* 
            Expressions usually include: neutral, happy, sad, angry, fearful, disgusted, surprised
            Since it's a mock metric:
            Confidence = (neutral * 0.7 + happy * 1.0 + surprised * 0.5) - (fearful * 1.0 + sad * 0.8 + angry * 0.5)
            Scale it cleanly between 0 and 100
          */
          let confidenceScore = 
            (expr.neutral * 0.7) + 
            (expr.happy * 1.0) - 
            (expr.fearful * 1.0) - 
            (expr.sad * 0.8);
          
          // Normalize between 0 and 1
          confidenceScore = Math.max(0, Math.min(1, confidenceScore + 0.3)); // Shift up slightly so baseline is ~80-90%
          const finalScore = Math.round(confidenceScore * 100);
          
          setCurrentConfidence(finalScore);
          
          // Send back to parent if callback provided
          if (onConfidenceUpdate) {
            onConfidenceUpdate(finalScore);
          }
        }
      }
    }, 2000); // Check every 2 seconds

    return () => clearInterval(interval);
  }, [modelsLoaded, onConfidenceUpdate]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#000' }}>
      <Webcam
        ref={webcamRef}
        audio={false}
        screenshotFormat="image/jpeg"
        videoConstraints={{ facingMode: "user" }}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
      
      {/* Overlay */}
      <div style={{
        position: 'absolute', top: '10px', left: '10px', right: '10px', display: 'flex', justifyContent: 'space-between', zIndex: 10
      }}>
        <div style={{ background: 'rgba(0,0,0,0.6)', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', color: modelsLoaded ? 'var(--success)' : 'var(--warning)' }}>
          {modelsLoaded ? 'AI Monitoring Active' : 'Loading AI Models...'}
        </div>
        
        {modelsLoaded && (
          <div style={{ background: 'rgba(0,0,0,0.6)', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>
            Confidence: <span style={{ color: currentConfidence > 70 ? 'var(--success)' : (currentConfidence > 40 ? 'var(--warning)' : 'var(--danger)') }}>{currentConfidence}%</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default CameraFeed;
