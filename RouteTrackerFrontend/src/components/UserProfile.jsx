import React, { useState, useEffect } from 'react';
import axios from 'axios';
import RouteDetails from './RouteDetails';
import './UserProfile.css';

const UserProfile = ({ userId, onBack }) => {
    const [user, setUser] = useState(null);
    const [routes, setRoutes] = useState([]);
    const [filteredRoutes, setFilteredRoutes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedRoute, setSelectedRoute] = useState(null);
    
    const [filters, setFilters] = useState({ 
        name: '', 
        start: '', 
        final: '' 
    });

    const token = localStorage.getItem('token');

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const userRes = await axios.get(`https://localhost:15001/api/users/${userId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setUser(userRes.data);

                const routesRes = await axios.get(`https://localhost:15001/api/users/routes/${userId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                
                const data = Array.isArray(routesRes.data) ? routesRes.data : [];
                setRoutes(data);
                setFilteredRoutes(data);
            } catch (err) {
                console.error("Error fetching profile or routes", err);
            } finally {
                setLoading(false);
            }
        };

        if (userId) fetchUserData();
    }, [userId, token]);

    useEffect(() => {
        const filtered = routes.filter(route => {
            const nameMatch = (route.route_name || "").toLowerCase().includes(filters.name.toLowerCase());
            const startMatch = (route.start_location || "").toLowerCase().includes(filters.start.toLowerCase());
            const finalMatch = (route.final_location || "").toLowerCase().includes(filters.final.toLowerCase());
            return nameMatch && startMatch && finalMatch;
        });
        setFilteredRoutes(filtered);
    }, [filters, routes]);

    if (selectedRoute) {
        return (
            <RouteDetails 
                route={selectedRoute} 
                onBack={() => setSelectedRoute(null)}
            />
        );
    }

    if (loading) return <div className="profile-loader">Loading profile...</div>;
    if (!user) return <div className="profile-loader">User not found.</div>;

    return (
        <div className="my-routes-container">
            <div className="routes-card">
                
                <div className="routes-header-inner">
                    <button className="back-btn" onClick={onBack}>← Back</button>
                    <h2 className="routes-title">User Profile</h2>
                </div>

                <div className="profile-main-info">
                    <div className="profile-avatar-large">{user.username?.charAt(0).toUpperCase()}</div>
                    <h3>{user.username}</h3>
                    <p className="profile-bio-text">{user.description}</p>
                </div>

                <div className="profile-stats-grid">
                    <div className="stat-box">
                        <span className="stat-label">Total Distance</span>
                        <div className="stat-value">{(user.totalDistance / 1000).toFixed(1)}<span>km</span></div>
                    </div>
                    <div className="stat-box">
                        <span className="stat-label">Max Speed</span>
                        <div className="stat-value">{user.maxSpeed || 0}<span>km/h</span></div>
                    </div>
                    <div className="stat-box">
                        <span className="stat-label">Positive Elev.</span>
                        <div className="stat-value">{Number(user.totalPositiveElevation || 0).toFixed(0)}<span>m</span></div>
                    </div>
                    <div className="stat-box">
                        <span className="stat-label">Negative Elev.</span>
                        <div className="stat-value">{Number(user.totalNegativeElevation || 0).toFixed(0)}<span>m</span></div>
                    </div>
                </div>

                <hr className="profile-divider" />

                <h3 className="section-subtitle">Ride History</h3>
                
                <div className="filters-grid">
                    <input 
                        type="text" 
                        placeholder="Route name" 
                        value={filters.name} 
                        onChange={(e) => setFilters({...filters, name: e.target.value})} 
                        className="filter-input" 
                    />
                    <input 
                        type="text" 
                        placeholder="Start location" 
                        value={filters.start} 
                        onChange={(e) => setFilters({...filters, start: e.target.value})} 
                        className="filter-input" 
                    />
                    <input 
                        type="text" 
                        placeholder="Final location" 
                        value={filters.final} 
                        onChange={(e) => setFilters({...filters, final: e.target.value})} 
                        className="filter-input" 
                    />
                </div>

                <div className="routes-list">
                    {filteredRoutes.length > 0 ? (
                        filteredRoutes.map(route => (
                            <div 
                                key={route.id} 
                                className={`route-card-item status-${route.status}`}
                                onClick={() => setSelectedRoute(route)}
                                style={{ cursor: 'pointer' }}
                            >
                                <div className="route-main">
                                    <div className="route-info">
                                        <h4>
                                            {route.route_name}
                                            <span className={`status-tag tag-${route.status}`}>{route.status}</span>
                                        </h4>
                                        <div className="route-date">
                                            {new Date(route.dateCreated || route.createdAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                    <div className="route-date" style={{ background: 'transparent', color: '#4ade80', fontWeight: 'bold' }}>
                                        {(route.distance / 1000).toFixed(2)} km
                                    </div>
                                </div>
                                <div className="route-path">
                                    {route.start_location} → {route.final_location}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="empty-state-box">No routes found for this user.</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UserProfile;