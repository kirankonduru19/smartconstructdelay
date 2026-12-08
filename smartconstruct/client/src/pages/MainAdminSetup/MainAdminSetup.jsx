import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import '../../styles/forms.css';
import './MainAdminSetup.css';

const MainAdminSetup = () => {
  const { registerMainAdmin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    bootstrapSecret: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const setField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await registerMainAdmin(form);
      navigate('/roles', { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'Main admin setup failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="main-admin-setup">
      <section className="main-admin-setup-card">
        <h1>Set up main admin</h1>
        <p>Create the single main admin account for role management, project monitoring, and misuse reports.</p>
        {error && <div className="main-admin-setup-error" role="alert">{error}</div>}
        <form onSubmit={submit}>
          <label>
            Full name
            <input required maxLength={100} autoComplete="name" value={form.name} onChange={setField('name')} />
          </label>
          <label>
            Email
            <input required type="email" autoComplete="email" value={form.email} onChange={setField('email')} />
          </label>
          <label>
            Account password
            <input required minLength={6} type="password" autoComplete="new-password" value={form.password} onChange={setField('password')} />
          </label>
          <label>
            Confirm password
            <input required minLength={6} type="password" autoComplete="new-password" value={form.confirmPassword} onChange={setField('confirmPassword')} />
          </label>
          <label>
            Private bootstrap secret
            <input required minLength={32} type="password" autoComplete="off" value={form.bootstrapSecret} onChange={setField('bootstrapSecret')} />
          </label>
          <p className="main-admin-setup-hint">The platform owner must set this secret in the server configuration. It must be at least 32 characters. Your account ID will be scdp-1000; it is not a password or login credential.</p>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Setting up…' : 'Create main admin'}
          </button>
        </form>
        <Link to="/login">Back to sign in</Link>
      </section>
    </main>
  );
};

export default MainAdminSetup;
