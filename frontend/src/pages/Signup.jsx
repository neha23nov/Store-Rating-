import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const PASSWORD_RE = /^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>_\-+=~`[\]/\\;']).{8,16}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 20 || form.name.trim().length > 60) {
    errors.name = 'Name must be between 20 and 60 characters.';
  }
  if (!EMAIL_RE.test(form.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (form.address.trim().length === 0 || form.address.length > 400) {
    errors.address = 'Address is required and must be at most 400 characters.';
  }
  if (!PASSWORD_RE.test(form.password)) {
    errors.password = 'Password must be 8-16 characters with at least one uppercase letter and one special character.';
  }
  return errors;
}

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', address: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    setApiError('');
    if (Object.keys(validationErrors).length > 0) return;

    setLoading(true);
    try {
      await signup(form);
      navigate('/');
    } catch (err) {
      setApiError(err.response?.data?.message || 'Sign up failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-page">
      <form className="card" onSubmit={handleSubmit}>
        <h2>Create Account</h2>
        {apiError && <div className="error-banner">{apiError}</div>}
        <label>
          Name
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <small>{form.name.length}/60 characters (min 20)</small>
          {errors.name && <span className="field-error">{errors.name}</span>}
        </label>
        <label>
          Email
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </label>
        <label>
          Address
          <textarea
            maxLength={400}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
          {errors.address && <span className="field-error">{errors.address}</span>}
        </label>
        <label>
          Password
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <small>8-16 characters, 1 uppercase letter, 1 special character</small>
          {errors.password && <span className="field-error">{errors.password}</span>}
        </label>
        <button type="submit" disabled={loading}>{loading ? 'Creating account...' : 'Sign Up'}</button>
        <p>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
