import React, { useEffect, useState, useCallback } from 'react';
import api from '../api';

const EMPTY_FORM = { name: '', email: '', address: '', ownerId: '' };

export default function AdminStores() {
  const [stores, setStores] = useState([]);
  const [owners, setOwners] = useState([]);
  const [filters, setFilters] = useState({ name: '', email: '', address: '' });
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState('asc');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [error, setError] = useState('');

  const fetchStores = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/stores', { params: { ...filters, sortBy, sortDir } });
      setStores(data.stores);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load stores.');
    }
  }, [filters, sortBy, sortDir]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  useEffect(() => {
    api.get('/admin/store-owners').then(({ data }) => setOwners(data.storeOwners)).catch(() => {});
  }, [showForm]);

  const handleSort = (col) => {
    if (sortBy === col) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleAddStore = async (e) => {
    e.preventDefault();
    setFormErrors({});
    setError('');
    try {
      await api.post('/admin/stores', { ...form, ownerId: form.ownerId || null });
      setForm(EMPTY_FORM);
      setShowForm(false);
      fetchStores();
    } catch (err) {
      if (err.response?.data?.errors) setFormErrors(err.response.data.errors);
      else setError(err.response?.data?.message || 'Failed to create store.');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2>Stores</h2>
        <button onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'Add Store'}</button>
      </div>

      {showForm && (
        <form className="card inline-form" onSubmit={handleAddStore}>
          <label>
            Store Name
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            {formErrors.name && <span className="field-error">{formErrors.name}</span>}
          </label>
          <label>
            Email
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            {formErrors.email && <span className="field-error">{formErrors.email}</span>}
          </label>
          <label>
            Address
            <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            {formErrors.address && <span className="field-error">{formErrors.address}</span>}
          </label>
          <label>
            Store Owner (optional)
            <select value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })}>
              <option value="">None</option>
              {owners.map((o) => (
                <option key={o.id} value={o.id}>{o.name} ({o.email})</option>
              ))}
            </select>
            {formErrors.ownerId && <span className="field-error">{formErrors.ownerId}</span>}
          </label>
          <button type="submit">Create Store</button>
        </form>
      )}

      <div className="filters">
        <input placeholder="Filter by name" value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} />
        <input placeholder="Filter by email" value={filters.email} onChange={(e) => setFilters({ ...filters, email: e.target.value })} />
        <input placeholder="Filter by address" value={filters.address} onChange={(e) => setFilters({ ...filters, address: e.target.value })} />
      </div>

      {error && <div className="error-banner">{error}</div>}

      <table className="data-table">
        <thead>
          <tr>
            <th onClick={() => handleSort('name')}>Name {sortBy === 'name' && (sortDir === 'asc' ? '▲' : '▼')}</th>
            <th onClick={() => handleSort('email')}>Email {sortBy === 'email' && (sortDir === 'asc' ? '▲' : '▼')}</th>
            <th onClick={() => handleSort('address')}>Address {sortBy === 'address' && (sortDir === 'asc' ? '▲' : '▼')}</th>
            <th onClick={() => handleSort('overall_rating')}>Rating {sortBy === 'overall_rating' && (sortDir === 'asc' ? '▲' : '▼')}</th>
          </tr>
        </thead>
        <tbody>
          {stores.map((s) => (
            <tr key={s.id}>
              <td>{s.name}</td>
              <td>{s.email}</td>
              <td>{s.address}</td>
              <td>{s.overall_rating}</td>
            </tr>
          ))}
          {stores.length === 0 && (
            <tr><td colSpan={4}>No stores found.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
