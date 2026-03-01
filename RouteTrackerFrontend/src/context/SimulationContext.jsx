import React, { createContext, useState, useEffect, useRef } from 'react';
import axios from 'axios';

export const SimulationContext = createContext();

export const SimulationProvider = ({ children }) => {
    const [activeRouteId, setActiveRouteId] = useState(null);
    const intervalRef = useRef(null);
    const coordsRef = useRef({ lat: 44.7866, lon: 20.4489 });

    const startSimulation = (routeId) => {
        setActiveRouteId(routeId);
    };

    const stopSimulation = () => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        setActiveRouteId(null);
    };

    useEffect(() => {
        const token = localStorage.getItem('token');

        if (activeRouteId && token) {
            intervalRef.current = setInterval(async () => {
                coordsRef.current.lat += (Math.random() - 0.5) * 0.0003;
                coordsRef.current.lon += (Math.random() - 0.5) * 0.0003;

                const mockData = {
                    lat: parseFloat(coordsRef.current.lat.toFixed(6)),
                    lon: parseFloat(coordsRef.current.lon.toFixed(6)),
                    distanceDiff: parseFloat((Math.random() * 20 + 5).toFixed(2)),
                    speed: Math.floor(Math.random() * 30) + 5,
                    heartRate: Math.floor(Math.random() * 20) + 135,
                    elevDiff: parseFloat((Math.random() * 1 - 0.5).toFixed(2))
                };

                try {
                    await axios.post(`https://localhost:15001/api/routes/data/${activeRouteId}`, mockData, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    console.log(`Background telemetry sent for route ${activeRouteId}`);
                } catch (err) {
                    console.error("Background telemetry failed", err);
                    if (err.response?.status === 401) stopSimulation();
                }
            }, 5000);
        }

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [activeRouteId]);

    return (
        <SimulationContext.Provider value={{ activeRouteId, startSimulation, stopSimulation }}>
            {children}
        </SimulationContext.Provider>
    );
};