import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Auth.css';

const Auth = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [status, setStatus] = useState({ message: '', isError: false });

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setFormData({
      username: '',
      email: '',
      password: '',
      confirmPassword: ''
    });
    setStatus({ message: '', isError: false });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ message: '', isError: false });

    const baseUrl = 'https://localhost:15001/api/users';

    try {
      if (isLogin) {
        const res = await axios.post(`${baseUrl}/login`, {
          email: formData.email,
          password: formData.password
        });
        
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        
        navigate('/dashboard');
        
      } else {
        if (formData.password !== formData.confirmPassword) {
          return setStatus({ message: 'Passwords do not match!', isError: true });
        }

        await axios.post(`${baseUrl}/register`, {
          username: formData.username,
          email: formData.email,
          password: formData.password
        });

        setStatus({ message: 'Registration successful! Please login.', isError: false });
        setIsLogin(true);
        setFormData({ username: '', email: '', password: '', confirmPassword: '' });
      }
    } catch (err) {
      let backendMessage = err.response?.data || 'An error occurred.';
      
      if (typeof backendMessage === 'object' && backendMessage.message) {
        backendMessage = backendMessage.message;
      }

      let displayMessage = backendMessage;

      setStatus({ message: displayMessage, isError: true });
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2 className="auth-title">{isLogin ? 'Sign In' : 'Create Account'}</h2>
        
        {status.message && (
          <div className={status.isError ? 'error-msg' : 'success-msg'}>
            {status.message}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {!isLogin && (
            <input 
              className="auth-input" 
              type="text" 
              name="username" 
              placeholder="Username" 
              value={formData.username}
              onChange={handleChange} 
              required 
            />
          )}
          <input 
            className="auth-input" 
            type="email" 
            name="email" 
            placeholder="Email Address" 
            value={formData.email}
            onChange={handleChange} 
            required 
          />
          <input 
            className="auth-input" 
            type="password" 
            name="password" 
            placeholder="Password" 
            value={formData.password}
            onChange={handleChange} 
            required 
          />
          {!isLogin && (
            <input 
              className="auth-input" 
              type="password" 
              name="confirmPassword" 
              placeholder="Confirm Password" 
              value={formData.confirmPassword}
              onChange={handleChange} 
              required 
            />
          )}
          <button className="auth-button" type="submit">
            {isLogin ? 'Login' : 'Register'}
          </button>
        </form>

        <p className="auth-switch-text" onClick={toggleMode}>
          {isLogin ? "Don't have an account? Register" : "Already have an account? Login"}
        </p>
      </div>
    </div>
  );
};

export default Auth;