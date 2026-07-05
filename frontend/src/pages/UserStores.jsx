import React, { useEffect, useState, useCallback } from 'react';
import api from '../api';
import StarRating from '../components/StarRating.jsx';

export default function UserStores() {
  const [stores, setStores] = useState([]);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState('asc');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/stores', { params: { search, sortBy, sortDir } });
      setStores(data.stores);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load stores.');
    } finally {
      setLoading(false);
    }
  }, [search, sortBy, sortDir]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  const handleSort = (col) => {
    if (sortBy === col) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleRate = async (storeId, rating) => {
    try {
      await api.post('/ratings', { storeId, rating });
      fetchStores();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit rating.');
    }
  };

  return (
    <div className="page">
      <h2>Browse Stores</h2>
      <input
        className="search-box"
        placeholder="Search by name or address..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {error && <div className="error-banner">{error}</div>}
      {loading ? (
        <p>Loading stores...</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('name')}>Store Name {sortBy === 'name' && (sortDir === 'asc' ? '▲' : '▼')}</th>
              <th onClick={() => handleSort('address')}>Address {sortBy === 'address' && (sortDir === 'asc' ? '▲' : '▼')}</th>
              <th onClick={() => handleSort('overall_rating')}>Overall Rating {sortBy === 'overall_rating' && (sortDir === 'asc' ? '▲' : '▼')}</th>
              <th>Your Rating</th>
            </tr>
          </thead>
          <tbody>
            {stores.map((s) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td>{s.address}</td>
                <td>{s.overall_rating} ({s.rating_count})</td>
                <td>
                  <StarRating value={s.my_rating || 0} onChange={(v) => handleRate(s.id, v)} />
                  {s.my_rating ? <span className="hint"> (tap to change)</span> : <span className="hint"> (tap to rate)</span>}
                </td>
              </tr>
            ))}
            {stores.length === 0 && (
              <tr>
                <td colSpan={4}>No stores found.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
