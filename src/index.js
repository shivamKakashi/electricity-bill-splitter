import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { API_URL } from './api';

// The backend sleeps when idle (Render free plan) and takes up to a minute to
// wake, so start waking it as soon as anyone opens the site.
fetch(`${API_URL}/providers`).catch(() => {});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
    <App />
);
