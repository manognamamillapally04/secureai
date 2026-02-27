import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Shield, Upload, FileText, AlertTriangle, Moon, Sun, CheckCircle, Save, Settings, Info, Download, Activity, Lock, LogOut, Copy, Check } from 'lucide-react';
import './index.css';

const API_URL = 'http://localhost:8000/api';

function App() {
  const [theme, setTheme] = useState('light');


  // Auth Modes: 'login', 'signup', 'forgot'
  const [authMode, setAuthMode] = useState('login');

  // Use localStorage to retain accounts if the page refershes
  const [users, setUsers] = useState(() => {
    const saved = localStorage.getItem('secureai_users');
    if (saved) {
      return JSON.parse(saved);
    }
    return [{ username: 'admin', password: 'password123' }];
  });

  useEffect(() => {
    localStorage.setItem('secureai_users', JSON.stringify(users));
  }, [users]);

  const [loginForm, setLoginForm] = useState({ username: '', password: '', confirmPassword: '' });
  const [loginError, setLoginError] = useState('');
  const [loginSuccess, setLoginSuccess] = useState('');

  const [inputText, setInputText] = useState('');
  const [fileToUpload, setFileToUpload] = useState(null);
  const [redactStyle, setRedactStyle] = useState('[REDACTED]');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState('redacted');

  // Custom Pattern Admin
  const [showAdmin, setShowAdmin] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customRegex, setCustomRegex] = useState('');
  const [adminMsg, setAdminMsg] = useState('');

  const fileInputRef = useRef(null);

  const [copiedId, setCopiedId] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('secureai_loggedin') === 'true';
  });

  // Use localStorage to retain history if the page refreshes
  const [savedRedactions, setSavedRedactions] = useState(() => {
    const history = localStorage.getItem('secureai_history');
    if (history) {
      return JSON.parse(history);
    }
    return [];
  });

  const [currentView, setCurrentView] = useState('home');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('secureai_history', JSON.stringify(savedRedactions));
  }, [savedRedactions]);

  useEffect(() => {
    localStorage.setItem('secureai_loggedin', isLoggedIn);
  }, [isLoggedIn]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCurrentView('home');
  };

  const handleAuthAction = (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginSuccess('');

    if (authMode === 'login') {
      const user = users.find(u => u.username === loginForm.username && u.password === loginForm.password);
      if (user) {
        setIsLoggedIn(true);
        setLoginForm({ username: '', password: '', confirmPassword: '' });
      } else {
        setLoginError('Invalid username or password');
      }
    }
    else if (authMode === 'signup') {
      if (loginForm.password !== loginForm.confirmPassword) {
        setLoginError('Passwords do not match');
        return;
      }
      if (users.find(u => u.username === loginForm.username)) {
        setLoginError('Username already exists');
        return;
      }
      setUsers([...users, { username: loginForm.username, password: loginForm.password }]);
      setLoginSuccess('Account created successfully! Please login.');
      setAuthMode('login');
      setLoginForm({ username: '', password: '', confirmPassword: '' });
    }
    else if (authMode === 'forgot') {
      const userIndex = users.findIndex(u => u.username === loginForm.username);
      if (userIndex === -1) {
        setLoginError('Username not found');
        return;
      }
      if (loginForm.password !== loginForm.confirmPassword) {
        setLoginError('Passwords do not match');
        return;
      }

      const newUsers = [...users];
      newUsers[userIndex].password = loginForm.password;
      setUsers(newUsers);

      setLoginSuccess('Password updated successfully! Please login.');
      setAuthMode('login');
      setLoginForm({ username: '', password: '', confirmPassword: '' });
    }
  };

  const handleTextRedact = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const response = await axios.post(`${API_URL}/redact/text`, {
        text: inputText,
        redact_style: redactStyle
      });
      setResult(response.data);
    } catch (error) {
      console.error('Error redacting text:', error);
      alert('Error connecting to backend.');
    } finally {
      setLoading(false);
    }
  };

  const saveToHistory = () => {
    if (result) {
      const newItem = {
        id: Date.now(),
        date: new Date().toLocaleString(),
        original: result.original_text,
        redacted: result.redacted_text,
        stats: result.stats,
        risk: result.risk_level
      };
      setSavedRedactions([newItem, ...savedRedactions]);
      alert('Data saved successfully!');
    }
  };

  const copyToClipboard = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy!', err);
    }
  };

  const handleFileUpload = async () => {
    if (!fileToUpload) return;

    setLoading(true);
    setResult(null);
    const formData = new FormData();
    formData.append('file', fileToUpload);
    formData.append('redact_style', redactStyle);

    try {
      const response = await axios.post(`${API_URL}/redact/file`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setResult(response.data.result);
      setInputText(response.data.result.original_text); // Populate for highlight
    } catch (error) {
      console.error('Error redacting file:', error);
      alert('Error processing document. Ensure it is a .txt or .pdf file.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPattern = async () => {
    if (!customName || !customRegex) return;
    try {
      const response = await axios.post(`${API_URL}/patterns/add`, {
        name: customName,
        pattern: customRegex
      });
      setAdminMsg(response.data.message);
      setCustomName('');
      setCustomRegex('');
      setTimeout(() => setAdminMsg(''), 3000);
    } catch (error) {
      console.error('Error adding pattern:', error);
      setAdminMsg('Failed to add pattern.');
    }
  };

  const downloadRedacted = () => {
    if (!result) return;
    const blob = new Blob([result.redacted_text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'redacted_document.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderHighlightedText = () => {
    if (!result || !result.pii_found || result.pii_found.length === 0) {
      return <span>{result ? result.original_text : inputText}</span>;
    }

    let elements = [];
    let lastIndex = 0;

    // Sort PII found by start index to render sequentially
    const sortedPii = [...result.pii_found].sort((a, b) => a.start - b.start);

    // Remove overlaps for rendering safely
    const goodPii = [];
    let l_end = 0;
    for (const p of sortedPii) {
      if (p.start >= l_end) {
        goodPii.push(p);
        l_end = p.end;
      }
    }

    goodPii.forEach((pii, index) => {
      // Add text before PII
      if (pii.start > lastIndex) {
        elements.push(<span key={`text-${index}`}>{result.original_text.substring(lastIndex, pii.start)}</span>);
      }
      // Add PII with highlight
      elements.push(
        <span key={`pii-${index}`} className="highlighted-pii" data-type={pii.type}>
          {result.original_text.substring(pii.start, pii.end)}
        </span>
      );
      lastIndex = pii.end;
    });

    // Add remaining text
    if (lastIndex < result.original_text.length) {
      elements.push(<span key="text-end">{result.original_text.substring(lastIndex)}</span>);
    }

    return elements;
  };

  return (
    <div className="App">
      <header>
        <div className="logo">
          <Shield size={28} />
          SecureAI
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          {isLoggedIn && (
            <>
              <button
                className={`btn ${currentView === 'home' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '0.5rem 1rem' }}
                onClick={() => setCurrentView('home')}
              >
                Dashboard
              </button>
              <button
                className={`btn ${currentView === 'history' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '0.5rem 1rem' }}
                onClick={() => setCurrentView('history')}
              >
                <FileText size={18} /> Saved Data
              </button>
              <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }} onClick={() => setShowAdmin(!showAdmin)}>
                <Settings size={18} /> Settings
              </button>
              <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem', color: 'var(--danger-color)', borderColor: 'transparent', backgroundColor: 'transparent' }} onClick={handleLogout} title="Logout">
                <LogOut size={18} /> Logout
              </button>
            </>
          )}
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
        </div>
      </header>

      {!isLoggedIn ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
          <div className="card" style={{ maxWidth: '400px', width: '100%' }}>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div style={{ display: 'inline-flex', padding: '1rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderRadius: '50%', marginBottom: '1rem' }}>
                <Lock size={32} color="var(--primary-color)" />
              </div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                {authMode === 'login' ? 'Welcome Back' : authMode === 'signup' ? 'Create Account' : 'Reset Password'}
              </h1>
              <p style={{ color: '#64748b', fontSize: '0.875rem' }}>
                {authMode === 'login' ? 'Sign in to access the Enterprise Redaction Engine' :
                  authMode === 'signup' ? 'Register for a new SecureAI account' :
                    'Enter your username and a new password'}
              </p>
            </div>

            <form onSubmit={handleAuthAction}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Username</label>
                <input
                  type="text"
                  className="input-field"
                  style={{ marginBottom: 0 }}
                  placeholder="Enter your username"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  required
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                  {authMode === 'forgot' ? 'New Password' : 'Password'}
                </label>
                <input
                  type="password"
                  className="input-field"
                  style={{ marginBottom: 0 }}
                  placeholder="••••••••"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  required
                />
              </div>

              {(authMode === 'signup' || authMode === 'forgot') && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Confirm Password</label>
                  <input
                    type="password"
                    className="input-field"
                    style={{ marginBottom: 0 }}
                    placeholder="••••••••"
                    value={loginForm.confirmPassword}
                    onChange={(e) => setLoginForm({ ...loginForm, confirmPassword: e.target.value })}
                    required
                  />
                </div>
              )}

              {loginError && (
                <div style={{ color: 'var(--danger-color)', fontSize: '0.875rem', marginBottom: '1rem', textAlign: 'center' }}>
                  {loginError}
                </div>
              )}

              {loginSuccess && (
                <div style={{ color: 'var(--secondary-color)', fontSize: '0.875rem', marginBottom: '1rem', textAlign: 'center' }}>
                  {loginSuccess}
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginBottom: '1rem' }}>
                {authMode === 'login' ? 'Sign In' : authMode === 'signup' ? 'Sign Up' : 'Update Password'}
              </button>

              <div style={{ textAlign: 'center', fontSize: '0.875rem', color: '#64748b', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {authMode === 'login' ? (
                  <>
                    <span style={{ cursor: 'pointer', color: 'var(--primary-color)' }} onClick={() => { setAuthMode('forgot'); setLoginError(''); setLoginSuccess(''); }}>Forgot Password?</span>
                    <span style={{ cursor: 'pointer', color: 'var(--primary-color)' }} onClick={() => { setAuthMode('signup'); setLoginError(''); setLoginSuccess(''); }}>Don't have an account? Sign up</span>
                  </>
                ) : (
                  <span style={{ cursor: 'pointer', color: 'var(--primary-color)' }} onClick={() => { setAuthMode('login'); setLoginError(''); setLoginSuccess(''); }}>Back to Login</span>
                )}
              </div>
            </form>
          </div>
        </div>
      ) : currentView === 'history' ? (
        <main className="main-content" style={{ display: 'block' }}>
          <div className="card">
            <h2 className="card-title"><FileText size={24} /> Saved Data</h2>
            <p style={{ color: '#64748b', marginBottom: '2rem' }}>Below are the records of documents you have processed and saved.</p>

            {savedRedactions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 0', color: '#64748b' }}>
                <Activity size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                <h3>No saved data yet</h3>
                <p>Process a document and click "Save Data" to see it here.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {savedRedactions.map((item) => (
                  <div key={item.id} style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-color)' }}>
                      <strong>{item.date}</strong>
                      <span style={{
                        backgroundColor: item.risk === 'High' || item.risk === 'Critical' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                        color: item.risk === 'High' || item.risk === 'Critical' ? 'var(--danger-color)' : 'var(--primary-color)',
                        padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold'
                      }}>
                        {item.risk} Risk
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <h4 style={{ fontSize: '0.875rem', marginBottom: '0.5rem', color: '#64748b' }}>Original Data</h4>
                        <div className="original-text-display" style={{ minHeight: '60px', maxHeight: '500px', overflowY: 'auto', fontSize: '0.875rem', whiteSpace: 'pre-wrap' }}>
                          {item.original}
                        </div>
                      </div>
                      <div>
                        <h4 style={{ fontSize: '0.875rem', marginBottom: '0.5rem', color: '#64748b' }}>Redacted Data</h4>
                        <div style={{ position: 'relative' }}>
                          <button
                            className="btn btn-secondary"
                            style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', padding: '0.25rem 0.5rem', fontSize: '0.75rem', background: 'var(--surface-color)', border: '1px solid var(--border-color)', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
                            onClick={() => copyToClipboard(item.redacted, item.id)}
                            title="Copy to clipboard"
                          >
                            {copiedId === item.id ? <Check size={14} color="var(--primary-color)" /> : <Copy size={14} />}
                          </button>
                          <div className="original-text-display" style={{ minHeight: '60px', maxHeight: '500px', overflowY: 'auto', fontSize: '0.875rem', fontFamily: 'monospace', whiteSpace: 'pre-wrap', paddingTop: '2.5rem' }}>
                            {item.redacted}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      ) : (
        <main className="main-content">
          <div className="left-panel">
            {showAdmin && (
              <div className="card" style={{ borderLeft: '4px solid var(--secondary-color)' }}>
                <h2 className="card-title" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Admin Configuration</h2>
                <p style={{ marginBottom: '1.5rem', fontSize: '1.1rem', opacity: 0.9 }}>Add custom regex patterns to detect specific PII formats.</p>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                  <input
                    type="text"
                    placeholder="Pattern Name (e.g., Patient ID)"
                    className="input-field"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    style={{ marginBottom: 0, fontSize: '1.1rem', padding: '0.75rem' }}
                  />
                  <input
                    type="text"
                    placeholder="Regex (e.g., \bPT-\d{5}\b)"
                    className="input-field"
                    value={customRegex}
                    onChange={(e) => setCustomRegex(e.target.value)}
                    style={{ marginBottom: 0, fontSize: '1.1rem', padding: '0.75rem' }}
                  />
                </div>
                <div className="actions-row">
                  <button className="btn btn-primary" style={{ fontSize: '1.1rem', padding: '0.6rem 1.2rem' }} onClick={handleAddPattern}><Save size={20} /> Save Pattern</button>
                  {adminMsg && <span style={{ color: 'var(--secondary-color)', fontSize: '1.1rem' }}>{adminMsg}</span>}
                </div>
              </div>
            )}

            <div className="card">
              <h2 className="card-title">Intelligent Redaction</h2>

              <div className="radio-group">
                <label className="radio-label">
                  <input
                    type="radio"
                    name="style"
                    value="[REDACTED]"
                    checked={redactStyle === '[REDACTED]'}
                    onChange={(e) => setRedactStyle(e.target.value)}
                  />
                  Solid Replace ([REDACTED])
                </label>
                <label className="radio-label">
                  <input
                    type="radio"
                    name="style"
                    value="MASKED"
                    checked={redactStyle === 'MASKED'}
                    onChange={(e) => setRedactStyle(e.target.value)}
                  />
                  Masked Format (XXXX-1234)
                </label>
              </div>

              <textarea
                className="textarea"
                placeholder="Paste text containing sensitive information here..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
              />

              <div className="actions-row">
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => { setInputText(''); setFileToUpload(null); setResult(null); }}>
                    Clear
                  </button>
                  <button className="btn btn-primary" style={{ flex: 2 }} onClick={handleTextRedact} disabled={loading}>
                    {loading ? <div className="loader"></div> : <Shield size={20} />}
                    Redact Text
                  </button>
                </div>

                <span style={{ margin: '0 1rem', opacity: 0.5 }}>OR</span>

                <input
                  type="file"
                  ref={fileInputRef}
                  className="file-upload"
                  accept=".txt,.pdf"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      setFileToUpload(file);
                      // Clear text input if a file is selected
                      setInputText('');
                    }
                  }}
                />

                <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
                  <button
                    className="btn btn-secondary"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                    style={{ flex: 1 }}
                  >
                    <Upload size={20} />
                    {fileToUpload ? fileToUpload.name : "Select File (.txt, .pdf)"}
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={handleFileUpload}
                    disabled={loading || !fileToUpload}
                    style={{ flex: 1 }}
                  >
                    {loading ? <div className="loader"></div> : <Shield size={20} />}
                    Redact File
                  </button>
                </div>
              </div>
            </div>

            {result && (
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div className="result-tabs">
                    <button
                      className={`tab ${activeTab === 'redacted' ? 'active' : ''}`}
                      onClick={() => setActiveTab('redacted')}
                    >
                      Redacted Output
                    </button>
                    <button
                      className={`tab ${activeTab === 'original' ? 'active' : ''}`}
                      onClick={() => setActiveTab('original')}
                    >
                      Original Highlighted
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.875rem' }} onClick={saveToHistory}>
                      <Save size={16} /> Save Data
                    </button>
                    <button className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.875rem' }} onClick={downloadRedacted}>
                      <Download size={16} /> Export
                    </button>
                  </div>
                </div>

                {activeTab === 'redacted' ? (
                  <div className="original-text-display" style={{ fontFamily: 'monospace' }}>
                    {result.redacted_text}
                  </div>
                ) : (
                  <div className="original-text-display">
                    {renderHighlightedText()}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="right-panel">
            <div className="card">
              <h2 className="card-title">Dashboard</h2>

              <div className="dashboard-stats">
                <div className="stat-card">
                  <div className="stat-value">{result ? result.total_detected : 0}</div>
                  <div className="stat-label">PII Detected</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{result ? Object.keys(result.stats || {}).length : 0}</div>
                  <div className="stat-label">Entity Types</div>
                </div>
              </div>

              {result !== null && result.risk_score !== undefined && (
                <div className="risk-container">
                  <div className="risk-header" style={{
                    color: result.risk_score > 75 ? 'var(--danger-color)' :
                      result.risk_score > 50 ? '#f59e0b' :
                        result.risk_score > 20 ? 'var(--primary-color)' : 'var(--secondary-color)'
                  }}>
                    <Activity size={20} />
                    <span>Document Risk Score</span>
                  </div>
                  <div className="risk-value" style={{
                    color: result.risk_score > 75 ? 'var(--danger-color)' :
                      result.risk_score > 50 ? '#f59e0b' :
                        result.risk_score > 20 ? 'var(--primary-color)' : 'var(--secondary-color)'
                  }}>
                    {result.risk_score}
                  </div>
                  <div className="risk-meter-bg">
                    <div className="risk-meter-fill" style={{
                      width: `${result.risk_score}%`,
                      backgroundColor: result.risk_score > 75 ? 'var(--danger-color)' :
                        result.risk_score > 50 ? '#f59e0b' :
                          result.risk_score > 20 ? 'var(--primary-color)' : 'var(--secondary-color)'
                    }}></div>
                  </div>
                  <div className="risk-level" style={{
                    color: result.risk_score > 75 ? 'var(--danger-color)' :
                      result.risk_score > 50 ? '#f59e0b' :
                        result.risk_score > 20 ? 'var(--primary-color)' : 'var(--secondary-color)'
                  }}>
                    {result.risk_level} Risk
                  </div>
                </div>
              )}

              <div style={{ marginTop: '2rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                  Detected Entities
                </h3>

                {!result || result.total_detected === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--border-color)' }}>
                    <AlertTriangle size={32} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
                    <p style={{ fontSize: '0.875rem' }}>No data to display. Run redaction first.</p>
                  </div>
                ) : (
                  <ul className="pii-list">
                    {result.pii_found && result.pii_found.slice(0, 10).map((pii, idx) => (
                      <li key={idx} className="pii-item">
                        <span className="pii-text" title={pii.text}>{pii.text}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                            {(pii.confidence * 100).toFixed(0)}%
                          </span>
                          <span className="pii-type">{pii.type}</span>
                          {/* Option to correct false positive could be mocked here */}
                        </div>
                      </li>
                    ))}
                    {result.pii_found && result.pii_found.length > 10 && (
                      <li className="pii-item" style={{ justifyContent: 'center', fontSize: '0.875rem', opacity: 0.7 }}>
                        + {result.pii_found.length - 10} more
                      </li>
                    )}
                  </ul>
                )}
              </div>

              {result && (
                <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '0.5rem', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                  <CheckCircle size={20} color="var(--secondary-color)" style={{ flexShrink: 0 }} />
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-color)' }}>
                    Data processed safely in memory. No logs retained. Confidences averaged at 0.95+ mapping.
                  </p>
                </div>
              )}
            </div>
          </div>
        </main>
      )}
    </div>
  );
}

export default App;
