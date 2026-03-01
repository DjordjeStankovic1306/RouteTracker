import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Settings from './Settings';
import OtherUsers from './OtherUsers';
import MyRoutes from './MyRoutes';
import './Dashboard.css';

const Dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('home');
  const user = JSON.parse(localStorage.getItem('user')) || {};

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="bento-grid">
            <div className="bento-item">
              <span className="label">Total Distance</span>
              <div className="value">{(user.totalDistance / 1000).toFixed(2)}<span>km</span></div>
            </div>
            <div className="bento-item">
              <span className="label">Max Speed</span>
              <div className="value">{user.maxSpeed.toFixed(2)}<span>km/h</span></div>
            </div>
            <div className="bento-item">
              <span className="label">Positive Elevation</span>
              <div className="value">{user.totalPositiveElevation.toFixed(2)}<span>m</span></div>
            </div>
            <div className="bento-item">
              <span className="label">Negative Elevation</span>
              <div className="value">{user.totalNegativeElevation.toFixed(2)}<span>m</span></div>
            </div>
          </div>
        );
      case 'my-routes':
        return <MyRoutes onBack={() => setActiveTab('home')} />;
      case 'users':
        return <OtherUsers onBack={() => setActiveTab('home')} />;
      case 'settings':
        return <Settings onBack={() => setActiveTab('home')} />;
      default:
        return null;
    }
  };

  return (
    <div className="dashboard-wrapper">
      <header className="top-profile-bar">
        <div className="user-identity">
          <img src="/RouteTracker.png" alt="Logo" className="logo-vibe" />
          <div className="user-text">
            <h1>{user.username}</h1>
            <p className="description-text">{user.description}</p>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        {renderContent()}
      </main>

      {activeTab === 'home' && (
        <nav className="floating-dock">
          <button className="dock-item" onClick={() => setActiveTab('my-routes')}>My Routes</button>
          <button className="dock-item" onClick={() => setActiveTab('users')}>Other Users</button>
          <button className="dock-item" onClick={() => setActiveTab('settings')}>Settings</button>
          <div className="dock-sep"></div>
          <button onClick={handleLogout} className="dock-item logout-dock">Logout</button>
        </nav>
      )}
    </div>
  );
};

export default Dashboard;