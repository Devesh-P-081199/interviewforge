import { useRef, useState } from 'react';
import Editor from '@monaco-editor/react';

const CodeEditor = ({ code, setCode, language = 'javascript' }) => {
  const editorRef = useRef(null);
  const [output, setOutput] = useState('');

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
  };

  const runCode = () => {
    if (language !== 'javascript') {
      setOutput(`Execution for ${language} is not supported in the browser yet.`);
      return;
    }

    try {
      // Capture console logs
      const logMemory = [];
      const originalLog = console.log;
      console.log = (...args) => {
        logMemory.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' '));
      };

      // Safely evaluate code
      // eslint-disable-next-line
      const fn = new Function(code);
      fn();

      // Restore console.log
      console.log = originalLog;
      
      setOutput(logMemory.length ? logMemory.join('\n') : 'Code executed successfully with no output.');
    } catch (err) {
      setOutput(`Error: ${err.message}`);
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '0.75rem 1rem', background: '#1e1e1e', borderBottom: '1px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: '#fff', fontSize: '0.875rem' }}>main.{language === 'javascript' ? 'js' : language}</span>
        <button 
          onClick={runCode}
          style={{ padding: '0.4rem 1rem', background: 'var(--primary)', color: 'white', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem', fontWeight: 'bold' }}
        >
          ▶ Run Code
        </button>
      </div>
      
      {/* Editor Space */}
      <div style={{ flex: 2, borderBottom: '1px solid #333' }}>
        <Editor
          height="100%"
          defaultLanguage={language}
          theme="vs-dark"
          value={code}
          onChange={(value) => setCode(value)}
          onMount={handleEditorDidMount}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            padding: { top: 16 },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
          }}
        />
      </div>

      {/* Output Panel */}
      <div style={{ flex: 1, background: '#121212', color: '#e0e0e0', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '0.5rem 1rem', borderBottom: '1px solid #333', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)' }}>
          Output Terminal
        </div>
        <div style={{ padding: '1rem', flex: 1, overflowY: 'auto', fontFamily: 'monospace', whiteSpace: 'pre-wrap', fontSize: '0.875rem' }}>
          {output || <span style={{ color: '#666' }}>Run your code to see output here...</span>}
        </div>
      </div>
    </div>
  );
};

export default CodeEditor;
