import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const EMPTY_FORM = { name: '', email: '', address: '', password: '', role: 'NORMAL' };

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ name: '', email: '', address: '', role: '' });
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState('asc');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [error, setError] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/users', { params: { ...filters, sortBy, sortDir } });
      setUsers(data.users);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    }
  }, [filters, sortBy, sortDir]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSort = (col) => {
    if (sortBy === col) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setFormErrors({});
    setError('');
    try {
      await api.post('/admin/users', form);
      setForm(EMPTY_FORM);
      setShowForm(false);
      fetchUsers();
    } catch (err) {
      if (err.response?.data?.errors) setFormErrors(err.response.data.errors);
      else setError(err.response?.data?.message || 'Failed to create user.');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2>Users</h2>
        <button onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'Add User'}</button>
      </div>

      {showForm && (
        <form className="card inline-form" onSubmit={handleAddUser}>
          <label>
            Name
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
            Password
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            {formErrors.password && <span className="field-error">{formErrors.password}</span>}
          </label>
          <label>
            Role
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="NORMAL">Normal User</option>
              <option value="ADMIN">System Administrator</option>
              <option value="STORE_OWNER">Store Owner</option>
            </select>
          </label>
          <button type="submit">Create User</button>
        </form>
      )}

      <div className="filters">
        <input placeholder="Filter by name" value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} />
        <input placeholder="Filter by email" value={filters.email} onChange={(e) => setFilters({ ...filters, email: e.target.value })} />
        <input placeholder="Filter by address" value={filters.address} onChange={(e) => setFilters({ ...filters, address: e.target.value })} />
        <select value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })}>
          <option value="">All Roles</option>
          <option value="ADMIN">System Administrator</option>
          <option value="NORMAL">Normal User</option>
          <option value="STORE_OWNER">Store Owner</option>
        </select>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <table className="data-table">
        <thead>
          <tr>
            <th onClick={() => handleSort('name')}>Name {sortBy === 'name' && (sortDir === 'asc' ? '▲' : '▼')}</th>
            <th onClick={() => handleSort('email')}>Email {sortBy === 'email' && (sortDir === 'asc' ? '▲' : '▼')}</th>
            <th onClick={() => handleSort('address')}>Address {sortBy === 'address' && (sortDir === 'asc' ? '▲' : '▼')}</th>
            <th onClick={() => handleSort('role')}>Role {sortBy === 'role' && (sortDir === 'asc' ? '▲' : '▼')}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>{u.address}</td>
              <td>{u.role}</td>
              <td><Link to={`/admin/users/${u.id}`}>View</Link></td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr><td colSpan={5}>No users found.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
