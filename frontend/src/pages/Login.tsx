import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const navigate = useNavigate();
  const { loginStaff, staffProfile } = useAuth();
  const [staffLogin, setStaffLogin] = useState({ username: '', password: '' });
  const [staffError, setStaffError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleStaffLogin = async () => {
    try {
      setSubmitting(true);
      setStaffError(null);
      await loginStaff(staffLogin.username, staffLogin.password);
      navigate('/admin');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to log in as staff.';
      setStaffError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="panel" style={{ maxWidth: 520, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <p style={{ margin: '0 0 6px 0', color: '#94a3b8' }}>Admin Access</p>
          <h1 style={{ margin: 0 }}>Sign in to manage the store</h1>
        </div>
      </div>
      <p style={{ color: '#475569' }}>Only staff members can access the admin dashboard.</p>
      {staffProfile && <p style={{ color: '#16a34a', marginTop: 12 }}>You are already signed in.</p>}
      <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          Username
          <input value={staffLogin.username} onChange={(event) => setStaffLogin({ ...staffLogin, username: event.target.value })} maxLength={50} />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          Password
          <input type="password" value={staffLogin.password} onChange={(event) => setStaffLogin({ ...staffLogin, password: event.target.value })} maxLength={255} />
        </label>
        {staffError && <p style={{ color: '#dc2626', marginTop: 4 }}>{staffError}</p>}
        <button className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} onClick={handleStaffLogin} disabled={submitting}>
          {submitting ? 'Please wait...' : 'Log In as Staff'}
        </button>
      </div>
    </section>
  );
};

export default LoginPage;
