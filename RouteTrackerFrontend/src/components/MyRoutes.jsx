import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import './MyRoutes.css';
import RouteDetails from './RouteDetails';
import { SimulationContext } from '../context/SimulationContext'

const MyRoutes = ({ onBack }) => {
    const { activeRouteId, startSimulation, stopSimulation } = useContext(SimulationContext);
    
    const [routes, setRoutes] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingRouteId, setEditingRouteId] = useState(null);
    const [routeToDelete, setRouteToDelete] = useState(null);
    const [statusModal, setStatusModal] = useState(null); 
    const [selectedRoute, setSelectedRoute] = useState(null);

    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user')) || {};

    const [filters, setFilters] = useState({ name: '', start: '', final: '' });
    const [formData, setFormData] = useState({
        route_name: '', start_location: '', final_location: '', weather_condition: ''
    });

    const isAnyRouteActive = activeRouteId !== null;

    const fetchRoutes = async () => {
        if (!user.id) return;
        try {
            const res = await axios.get(`https://localhost:15001/api/users/routes/${user.id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setRoutes(res.data);
        } catch (err) { console.error("Error fetching routes", err); }
    };

    useEffect(() => {
        fetchRoutes();
    }, []);

    const handleRouteClick = async (routeId) => {
        try {
            const res = await axios.get(`https://localhost:15001/api/routes/${routeId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSelectedRoute(res.data);
        } catch (err) { console.error("Error details", err); }
    };

    const handleStatusChange = async () => {
        if (!statusModal) return;
        const { routeId, nextStatus } = statusModal;

        try {
            await axios.patch(`https://localhost:15001/api/routes/${routeId}`, 
                { status: nextStatus }, 
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (nextStatus === 'active') {
                startSimulation(routeId);
            } else if (nextStatus === 'finished') {
                stopSimulation();
                try {
                    const userRes = await axios.get(`https://localhost:15001/api/users/${user.id}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    localStorage.setItem('user', JSON.stringify(userRes.data));
                } catch (e) { console.error("User refresh failed", e); }
            }

            setStatusModal(null);
            fetchRoutes();
        } catch (err) { console.error("Status update failed", err); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingRouteId) {
                await axios.patch(`https://localhost:15001/api/routes/${editingRouteId}`, formData, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            } else {
                await axios.post('https://localhost:15001/api/routes', { ...formData, status: 'created' }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            }
            closeForm();
            fetchRoutes();
        } catch (err) { console.error("Error saving route", err); }
    };

    const confirmDelete = async () => {
        if (!routeToDelete) return;
        try {
            await axios.delete(`https://localhost:15001/api/routes/${routeToDelete.id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (activeRouteId === routeToDelete.id) stopSimulation();
            
            const userRes = await axios.get(`https://localhost:15001/api/users/${user.id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            localStorage.setItem('user', JSON.stringify(userRes.data));

            setRouteToDelete(null);
            fetchRoutes();
        } catch (err) { console.error("Delete failed", err); }
    };

    const openEditForm = (route) => {
        setFormData({
            route_name: route.route_name,
            start_location: route.start_location,
            final_location: route.final_location,
            weather_condition: route.weather_condition
        });
        setEditingRouteId(route.id);
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingRouteId(null);
        setFormData({ route_name: '', start_location: '', final_location: '', weather_condition: '' });
    };

    const filteredRoutes = routes.filter(route => {
        return (
            route.route_name.toLowerCase().includes(filters.name.toLowerCase()) &&
            route.start_location.toLowerCase().includes(filters.start.toLowerCase()) &&
            route.final_location.toLowerCase().includes(filters.final.toLowerCase())
        );
    });

    if (selectedRoute) {
        return <RouteDetails route={selectedRoute} onBack={() => setSelectedRoute(null)} />;
    }

    return (
        <div className="my-routes-container">
            <div className="routes-card">
                <div className="routes-header-inner">
                    <button className="back-btn" onClick={onBack}>← Back</button>
                    <h2 className="routes-title">My Routes</h2>
                </div>

                <button className="new-route-btn" onClick={() => setShowForm(true)}>New Route</button>

                <div className="filters-grid">
                    <input type="text" placeholder="Name..." className="filter-input" value={filters.name} onChange={(e) => setFilters({...filters, name: e.target.value})} />
                    <input type="text" placeholder="Start..." className="filter-input" value={filters.start} onChange={(e) => setFilters({...filters, start: e.target.value})} />
                    <input type="text" placeholder="Final..." className="filter-input" value={filters.final} onChange={(e) => setFilters({...filters, final: e.target.value})} />
                </div>

                {showForm && (
                    <div className="create-route-modal">
                        <form className="create-route-form" onSubmit={handleSubmit}>
                            <h3>{editingRouteId ? 'Edit Route' : 'Plan New Ride'}</h3>
                            <input type="text" placeholder="Route Name" required value={formData.route_name} onChange={(e) => setFormData({...formData, route_name: e.target.value})} />
                            <input type="text" placeholder="Start Location" required value={formData.start_location} onChange={(e) => setFormData({...formData, start_location: e.target.value})} />
                            <input type="text" placeholder="Final Location" required value={formData.final_location} onChange={(e) => setFormData({...formData, final_location: e.target.value})} />
                            <select value={formData.weather_condition} onChange={(e) => setFormData({...formData, weather_condition: e.target.value})} required>
                                <option value="">Weather Condition</option>
                                <option value="Sunny">Sunny</option>
                                <option value="Cloudy">Cloudy</option>
                                <option value="Rainy">Rainy</option>
                                <option value="Windy">Windy</option>
                            </select>
                            <div className="form-actions">
                                <button type="button" className="cancel-btn" onClick={closeForm}>Cancel</button>
                                <button type="submit" className="save-btn">{editingRouteId ? 'Save Changes' : 'Create'}</button>
                            </div>
                        </form>
                    </div>
                )}

                {statusModal && (
                    <div className="create-route-modal">
                        <div className="create-route-form status-modal-box">
                            <h3>{statusModal.nextStatus === 'active' ? 'Start Journey?' : 'Finish Journey?'}</h3>
                            <p style={{color: '#94a3b8', textAlign: 'center', marginBottom: '20px'}}>
                                Confirm to {statusModal.nextStatus === 'active' ? 'start recording' : 'permanently stop'} this route.
                            </p>
                            <div className="form-actions">
                                <button className="cancel-btn" onClick={() => setStatusModal(null)}>Cancel</button>
                                <button className={`save-btn ${statusModal.nextStatus === 'active' ? 'btn-start' : 'btn-stop'}`} onClick={handleStatusChange}>Confirm</button>
                            </div>
                        </div>
                    </div>
                )}

                {routeToDelete && (
                    <div className="create-route-modal">
                        <div className="create-route-form delete-confirm-box">
                            <h3>Delete Route?</h3>
                            <p style={{color: '#94a3b8', textAlign: 'center', marginBottom: '20px'}}>
                                Are you sure you want to delete <strong>{routeToDelete.route_name}</strong>?
                            </p>
                            <div className="form-actions">
                                <button className="cancel-btn" onClick={() => setRouteToDelete(null)}>Go Back</button>
                                <button className="save-btn delete-final-btn" onClick={confirmDelete}>Delete Route</button>
                            </div>
                        </div>
                    </div>
                )}

                <div className="routes-list">
                    {filteredRoutes.length > 0 ? (
                        filteredRoutes.map(route => {
                            const isThisRouteActive = activeRouteId === route.id;
                            
                            return (
                                <div key={route.id} className={`route-card-item status-${route.status}`} onClick={() => handleRouteClick(route.id)} style={{ cursor: 'pointer' }}>
                                    <div className="route-main">
                                        <div className="route-info">
                                            <h4>{route.route_name} <span className={`status-tag tag-${route.status}`}>{route.status}</span></h4>
                                            <span className="route-date">{new Date(route.dateCreated).toLocaleDateString()}</span>
                                        </div>
                                        <div className="route-actions">
                                            {route.status === 'created' && (
                                                <button className="action-btn start-btn" onClick={(e) => { e.stopPropagation(); setStatusModal({ routeId: route.id, nextStatus: 'active' }); }} disabled={isAnyRouteActive}>Start</button>
                                            )}
                                            {route.status === 'active' && (
                                                <button className="action-btn stop-btn" onClick={(e) => { e.stopPropagation(); setStatusModal({ routeId: route.id, nextStatus: 'finished' }); }}>Stop</button>
                                            )}
                                            {route.status === 'created' && (
                                                <button className="action-btn edit" onClick={(e) => { e.stopPropagation(); openEditForm(route); }}>Edit</button>
                                            )}
                                            <button className="action-btn delete" onClick={(e) => { e.stopPropagation(); setRouteToDelete(route); }} disabled={route.status === 'active'}>Delete</button>
                                        </div>
                                    </div>
                                    <div className="route-path">{route.start_location} → {route.final_location}</div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="empty-state-box"><p>No routes match these filters.</p></div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MyRoutes;