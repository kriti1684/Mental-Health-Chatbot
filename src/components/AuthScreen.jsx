import { useState } from 'react';
import { login, register } from '../services/auth';

export default function AuthScreen({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!username.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    try {
      let data;
      if (isLogin) {
        data = await login(username, password);
      } else {
        data = await register(username, password);
      }
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth__wrapper">
      <div className="auth__container">
        
        <div className="auth__header">
          <div className="app__logo-icon auth__logo-icon">💬</div>
          <h2 className="auth__title">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="auth__subtitle">
            {isLogin ? 'Log in to continue your mental wellness journey.' : 'Join us to start tracking your mental wellness.'}
          </p>
        </div>

        {error && <div className="auth__error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth__form">
          <div className="auth__input-group">
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              autoComplete="username"
              disabled={loading}
            />
          </div>

          <div className="auth__input-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              disabled={loading}
            />
          </div>

          <button 
            type="submit" 
            className="auth__submit-btn" 
            disabled={loading}
          >
            {loading ? <span className="auth__spinner" /> : (isLogin ? 'Log In' : 'Sign Up')}
          </button>
        </form>

        <div className="auth__footer">
          <p>
            {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
            <button 
              type="button" 
              className="auth__switch-btn"
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
            >
              {isLogin ? 'Sign up' : 'Log in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
