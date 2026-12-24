import React, { useEffect, useRef, useState } from 'react';
import { callAction } from '../services/apiClient';
import { storeAuthSession } from '../services/authStorage';

export default function AuthForm({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const mountedRef = useRef(true);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        await callAction('user-signup', {
          method: 'POST',
          params: { name, email, password }
        });

        if (!mountedRef.current) return;
        setMode('login');
        setPassword('');
        setNotice('Account created. Please log in with your email and password.');
        return;
      }

      const result = await callAction('user-login', {
        method: 'POST',
        params: { email, password }
      });

      if (!result?.token) {
        throw new Error('Login did not return an authentication token');
      }

      storeAuthSession(result.token, result.user);
      onAuthenticated(result.user);
    } catch (err) {
      if (mountedRef.current) {
        setError(err.message || 'Authentication failed');
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-glow auth-glow-one" />
      <div className="auth-glow auth-glow-two" />
      <div className="auth-card">
        <div className="auth-heading">
          <h1>{mode === 'signup' ? 'Signup' : 'Login'}</h1>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <label className="auth-field">
              <span>Name</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your full name"
                required
              />
            </label>
          )}
          <label className="auth-field">
            <span>Email address</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>
          <label className="auth-field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
            />
          </label>
          {notice && <p className="auth-message auth-success">{notice}</p>}
          {error && <p className="auth-message auth-error">{error}</p>}
          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'signup' ? 'Signup' : 'Login'}
          </button>
        </form>
        <p className="auth-switch">
          <button
            type="button"
            onClick={() => {
              setMode((current) => (current === 'login' ? 'signup' : 'login'));
              setError('');
              setNotice('');
            }}
          >
            {mode === 'login' ? 'Signup' : 'Login'}
          </button>
        </p>
      </div>
    </section>
  );
}
