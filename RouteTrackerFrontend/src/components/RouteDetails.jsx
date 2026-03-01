import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    LineChart, Line, XAxis, YAxis, CartesianGrid, 
    Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import './RouteDetails.css';

const RouteDetails = ({ route, onBack }) => {
    const [chartData, setChartData] = useState([]);
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem('token');

    const formatDuration = (totalSeconds) => {
        if (!totalSeconds || isNaN(totalSeconds)) return "00:00:00";
        const hrs = Math.floor(totalSeconds / 3600);
        const mins = Math.floor((totalSeconds % 3600) / 60);
        const secs = totalSeconds % 60;
        return [hrs, mins, secs]
            .map(v => v < 10 ? "0" + v : v)
            .join(":");
    };

    const formatDistance = (m) => (Number(m || 0) / 1000).toFixed(2) + " km";
    const formatElevation = (m) => Number(m || 0).toFixed(1) + " m";

    useEffect(() => {
        const fetchChartData = async () => {
            try {
                const res = await axios.get(`https://localhost:15001/api/routes/data/${route.id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                
                const formattedData = res.data.map((item, index) => ({
                    time: (index + 1) * 5,
                    speed: item.speed,
                    heart_rate: item.heartRate || item.heart_rate,
                    elev_diff: item.elevDiff || item.elev_diff,
                    distance_diff: item.distanceDiff || item.distance_diff
                }));
                
                setChartData(formattedData);
            } catch (err) {
                console.error("Error fetching chart data", err);
            } finally {
                setLoading(false);
            }
        };

        if (route.id) fetchChartData();
    }, [route.id, token]);

    if (!route) return null;

    return (
        <div className="details-wrapper">
            <div className="details-card wide-card">
                
                <div className="details-header">
                    <button className="details-back-btn" onClick={onBack}>← Back</button>
                    <h3 className="details-title">{route.route_name}</h3>
                </div>

                <div className="details-form-grid three-columns">
                    <div className="details-group">
                        <label>Start Location</label>
                        <div className="details-readonly-field">{route.start_location}</div>
                    </div>
                    <div className="details-group">
                        <label>Final Location</label>
                        <div className="details-readonly-field">{route.final_location}</div>
                    </div>
                    <div className="details-group">
                        <label>Duration</label>
                        <div className="details-readonly-field">{formatDuration(route.duration)}</div>
                    </div>
                    <div className="details-group">
                        <label>Total Distance</label>
                        <div className="details-readonly-field">{formatDistance(route.distance)}</div>
                    </div>
                    <div className="details-group">
                        <label>Avg Speed</label>
                        <div className="details-readonly-field">
                            {Number(route.averageSpeed || route.average_speed || 0).toFixed(1)} km/h
                        </div>
                    </div>
                    <div className="details-group">
                        <label>Max Speed</label>
                        <div className="details-readonly-field">
                            {Number(route.maxSpeed || route.max_speed || 0).toFixed(1)} km/h
                        </div>
                    </div>
                    <div className="details-group">
                        <label>Avg Heart Rate</label>
                        <div className="details-readonly-field">
                            {Number(route.averageHeartRate || route.average_heart_rate || 0).toFixed(0)} bpm
                        </div>
                    </div>
                    <div className="details-group">
                        <label>Positive Elevation</label>
                        <div className="details-readonly-field">
                            {formatElevation(route.positiveElevation || route.positive_elevation)}
                        </div>
                    </div>
                    <div className="details-group">
                        <label>Negative Elevation</label>
                        <div className="details-readonly-field">
                            {formatElevation(route.negativeElevation || route.negative_elevation)}
                        </div>
                    </div>
                    <div className="details-group">
                        <label>Weather</label>
                        <div className="details-readonly-field">{route.weather_condition}</div>
                    </div>
                </div>

                <div className="chart-section">
                    <h4 className="chart-subtitle">Performance Over Time</h4>
                    {loading ? (
                        <div className="chart-loading">Loading telemetry data...</div>
                    ) : (
                        <div className="chart-container">
                            <ResponsiveContainer width="100%" height={400}>
                                <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#2d334a" vertical={false} />
                                    <XAxis 
                                        dataKey="time" 
                                        stroke="#64748b" 
                                        fontSize={12} 
                                        tickLine={false} 
                                        label={{ value: 'Seconds', position: 'insideBottomRight', offset: -5 }}
                                    />
                                    <YAxis yAxisId="left" stroke="#64748b" fontSize={12} />
                                    <YAxis yAxisId="right" orientation="right" stroke="#64748b" fontSize={12} />
                                    <Tooltip 
                                        labelFormatter={(value) => `Time: ${value}s`}
                                        contentStyle={{ backgroundColor: '#161b2c', border: '1px solid #2d334a', borderRadius: '8px' }}
                                        itemStyle={{ fontSize: '13px' }}
                                    />
                                    <Legend iconType="circle" />
                                    <Line yAxisId="left" type="monotone" dataKey="heart_rate" name="Heart Rate (bpm)" stroke="#f87171" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
                                    <Line yAxisId="left" type="monotone" dataKey="speed" name="Speed (km/h)" stroke="#38bdf8" strokeWidth={3} dot={false} />
                                    <Line yAxisId="right" type="step" dataKey="elev_diff" name="Elev Diff (m)" stroke="#4ade80" strokeWidth={2} dot={false} />
                                    <Line yAxisId="right" type="monotone" dataKey="distance_diff" name="Dist Diff (m)" stroke="#fbbf24" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default RouteDetails;