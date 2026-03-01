import React, { useState } from 'react';
import axios from 'axios';
import './Settings.css';

const Settings = ({ onBack }) => {
  const user = JSON.parse(localStorage.getItem('user')) || {};
  const token = localStorage.getItem('token');

  const [formData, setFormData] = useState({
    username: user.username || '',
    description: user.description || '',
    password: '',
    confirmPassword: ''
  });

  const [status, setStatus] = useState({ message: '', isError: false });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmitTrigger = (e) => {
    e.preventDefault();
    setStatus({ message: '', isError: false });

    if (formData.password && formData.password !== formData.confirmPassword) {
      return setStatus({ message: 'Passwords do not match!', isError: true });
    }
    
    setShowSaveConfirm(true);
  };

  const handleUpdate = async () => {
    try {
      const res = await axios.patch('https://localhost:15001/api/users', 
        {
          username: formData.username,
          description: formData.description,
          password: formData.password || undefined 
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      localStorage.setItem('user', JSON.stringify(res.data));
      setStatus({ message: 'Profile updated successfully!', isError: false });
      setShowSaveConfirm(false);
      
      setFormData(prev => ({ ...prev, password: '', confirmPassword: '' }));
    } catch (err) {
      let msg = err.response?.data === 'Korisničko ime je već zauzeto.' 
                ? 'Username is already taken.' 
                : 'Failed to update profile.';
      setStatus({ message: msg, isError: true });
      setShowSaveConfirm(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await axios.delete('https://localhost:15001/api/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      localStorage.clear();
      window.location.href = '/'; 
    } catch (err) {
      setStatus({ message: 'Failed to delete account.', isError: true });
    }
  };

  return (
    <div className="settings-container">
      <div className="settings-card">
        <div className="settings-header">
           <button className="back-btn" onClick={onBack}>← Back</button>
           <h2 className="settings-title">Account Settings</h2>
        </div>
        
        {status.message && (
          <div className={status.isError ? 'settings-error' : 'settings-success'}>
            {status.message}
          </div>
        )}

        <form className="settings-form" onSubmit={handleSubmitTrigger}>
          <div className="input-group">
            <label>Username</label>
            <input className="settings-input" name="username" value={formData.username} onChange={handleChange} />
          </div>

          <div className="input-group">
            <label>Description</label>
            <textarea className="settings-input textarea" name="description" value={formData.description} onChange={handleChange} placeholder="Your description" />
          </div>

          <div className="divider"></div>
          
          <div className="input-group">
            <label>New Password</label>
            <input className="settings-input" type="password" name="password" placeholder="New password" onChange={handleChange} />
          </div>

          <div className="input-group">
            <label>Confirm Password</label>
            <input className="settings-input" type="password" name="confirmPassword" placeholder="Confirm new password" onChange={handleChange} />
          </div>

          {!showSaveConfirm ? (
            <button className="save-btn" type="submit">Save Changes</button>
          ) : (
            <div className="save-confirm-box">
              <p>Confirm profile update?</p>
              <div className="save-actions">
                <button type="button" onClick={handleUpdate} className="save-final-btn">Yes, update</button>
                <button type="button" onClick={() => setShowSaveConfirm(false)} className="cancel-btn">Cancel</button>
              </div>
            </div>
          )}
        </form>

        <div className="delete-section">
          {!showDeleteConfirm ? (
            <button className="delete-init-btn" onClick={() => setShowDeleteConfirm(true)}>Delete Account</button>
          ) : (
            <div className="delete-confirm-box">
              <p>Are you sure? This action is permanent.</p>
              <div className="delete-actions">
                <button onClick={handleDeleteAccount} className="delete-final-btn">Delete Forever</button>
                <button onClick={() => setShowDeleteConfirm(false)} className="cancel-btn">Cancel</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;