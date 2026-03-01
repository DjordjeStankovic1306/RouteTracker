import React, { useState, useEffect } from 'react';
import axios from 'axios';
import UserProfile from './UserProfile';
import './OtherUsers.css';

const OtherUsers = ({ onBack }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [users, setUsers] = useState([]);
    const [followingIds, setFollowingIds] = useState(new Set());
    const [viewMode, setViewMode] = useState('search');
    const [hasSearched, setHasSearched] = useState(false);
    const [selectedUserId, setSelectedUserId] = useState(null);

    const token = localStorage.getItem('token');
    const currentUser = JSON.parse(localStorage.getItem('user')) || {};

    const fetchFollowing = async () => {
        try {
            const res = await axios.get('https://localhost:15001/api/users/following', {
                headers: { Authorization: `Bearer ${token}` }
            });
            const ids = new Set(res.data.map(u => u.id));
            setFollowingIds(ids);
            if (viewMode === 'following') setUsers(res.data);
        } catch (err) {
            console.error("Error fetching following list", err);
        }
    };

    useEffect(() => {
        setSearchTerm('');
        setHasSearched(false);
        if (viewMode === 'following') {
            fetchFollowing();
        } else {
            setUsers([]);
        }
    }, [viewMode]);

    const handleSearch = async (e) => {
        if (e) e.preventDefault();
        const url = searchTerm.trim() === "" 
            ? 'https://localhost:15001/api/users' 
            : `https://localhost:15001/api/users?username=${searchTerm}`;

        try {
            const res = await axios.get(url, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const filtered = res.data.filter(u => u.id !== currentUser.id);
            setUsers(filtered);
            setHasSearched(true);
        } catch (err) {
            setUsers([]);
        }
    };

    const handleFollowToggle = async (e, targetUser) => {
        e.stopPropagation();
        const isFollowing = followingIds.has(targetUser.id);
        const action = isFollowing ? 'unfollow' : 'follow';
        
        try {
            await axios.patch(`https://localhost:15001/api/users/${action}/${targetUser.id}`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            const newFollowing = new Set(followingIds);
            if (isFollowing) {
                newFollowing.delete(targetUser.id);
                if (viewMode === 'following') setUsers(users.filter(u => u.id !== targetUser.id));
            } else {
                newFollowing.add(targetUser.id);
            }
            setFollowingIds(newFollowing);
        } catch (err) {
            console.error(`Failed to ${action} user`, err);
        }
    };

    if (selectedUserId) {
        return <UserProfile userId={selectedUserId} onBack={() => setSelectedUserId(null)} />;
    }

    return (
        <div className="other-users-container">
            <div className="users-card">
                <div className="users-header">
                    <button className="back-btn" onClick={onBack}>← Back</button>
                    <h2 className="users-title">Community</h2>
                </div>

                <div className="users-tabs">
                    <button className={viewMode === 'search' ? 'tab-link active' : 'tab-link'} onClick={() => setViewMode('search')}>Search Riders</button>
                    <button className={viewMode === 'following' ? 'tab-link active' : 'tab-link'} onClick={() => setViewMode('following')}>Following</button>
                </div>

                {viewMode === 'search' && (
                    <form className="search-box-wrapper" onSubmit={handleSearch}>
                        <input type="text" placeholder="Find riders..." className="user-search-input" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                        <button type="submit" className="search-trigger-btn">Search</button>
                    </form>
                )}

                <div className="users-results-list">
                    {users.length > 0 ? (
                        users.map(u => (
                            <div key={u.id} className="user-mini-card clickable" onClick={() => setSelectedUserId(u.id)}>
                                <div className="user-main-info">
                                    <div className="user-avatar">{u.username.charAt(0).toUpperCase()}</div>
                                    <div className="user-details">
                                        <h4>{u.username}</h4>
                                        <p>{u.description || ""}</p>
                                    </div>
                                </div>
                                <button 
                                    className={followingIds.has(u.id) ? "mini-follow-btn unfollow" : "mini-follow-btn"}
                                    onClick={(e) => handleFollowToggle(e, u)}
                                >
                                    {followingIds.has(u.id) ? "Unfollow" : "Follow"}
                                </button>
                            </div>
                        ))
                    ) : (
                        <div className="empty-state-box">
                            {viewMode === 'search' && !hasSearched ? <p>Search to find users.</p> : <p>No results found.</p>}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OtherUsers;