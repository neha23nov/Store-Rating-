import React, { useEffect, useState } from 'react';
import api from '../api';

export default function StoreOwnerDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/stores/owner/dashboard')
      .then(({ data }) => setDashboard(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard.'));
  }, []);

  if (error) return <div className="page"><div className="error-banner">{error}</div></div>;
  if (!dashboard) return <div className="page"><p>Loading...</p></div>;

  return (
    <div className="page">
      <h2>{dashboard.store.name}</h2>
      <p>{dashboard.store.address}</p>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{dashboard.averageRating}</div>
          <div className="stat-label">Average Rating</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{dashboard.ratingCount}</div>
          <div className="stat-label">Total Ratings</div>
        </div>
      </div>

      <h3>Users Who Rated Your Store</h3>
      <table className="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Address</th>
            <th>Rating</th>
          </tr>
        </thead>
        <tbody>
          {dashboard.raters.map((r) => (
            <tr key={r.id}>
              <td>{r.name}</td>
              <td>{r.email}</td>
              <td>{r.address}</td>
              <td>{r.rating}</td>
            </tr>
          ))}
          {dashboard.raters.length === 0 && (
            <tr><td colSpan={4}>No ratings submitted yet.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
