import { type ReactNode, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const navigate = useNavigate();
  const { loginCustomer, registerCustomer, loginStaff, customerToken, staffToken } = useAuth();
  const [customerLogin, setCustomerLogin] = useState({ username: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ username: '', password: '', address: '', birthdate: '' });
  const [staffLogin, setStaffLogin] = useState({ username: '', password: '' });
  const [customerError, setCustomerError] = useState<string | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [openPanel, setOpenPanel] = useState<'customer' | 'register' | 'staff' | null>('customer');

  const handleCustomerLogin = async () => {
    try {
      setSubmitting(true);
      setCustomerError(null);
      await loginCustomer(customerLogin.username, customerLogin.password);
      navigate('/');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to log in.';
      setCustomerError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async () => {
    try {
      setSubmitting(true);
      setRegisterError(null);
      await registerCustomer(registerForm.username, registerForm.password, registerForm.address, registerForm.birthdate);
      navigate('/');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to register.';
      setRegisterError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStaffLogin = async () => {
    try {
      setSubmitting(true);
      setStaffError(null);
      await loginStaff(staffLogin.username, staffLogin.password);
      navigate('/');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to log in as staff.';
      setStaffError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const renderPanel = (id: 'customer' | 'register' | 'staff', title: string, content: ReactNode, hint?: string) => (
    <section className="panel">
      <button
        type="button"
        className="btn btn-ghost"
        style={{ width: '100%', justifyContent: 'space-between', padding: '0 4px', marginBottom: 8 }}
        onClick={() => setOpenPanel((current) => (current === id ? null : id))}
        aria-expanded={openPanel === id}
      >
        <h2 style={{ margin: 0 }}>{title}</h2>
        <span style={{ color: '#64748b', fontSize: 12 }}>{openPanel === id ? 'Collapse' : 'Expand'}</span>
      </button>
      {hint && <p style={{ marginTop: 0, color: '#94a3b8' }}>{hint}</p>}
      {openPanel === id && content}
    </section>
  );

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 24 }}>
      {renderPanel(
        'customer',
        'Customer Login',
        <>
          {customerToken && <p style={{ color: '#16a34a' }}>You are already logged in.</p>}
          <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', borderRadius: 8, padding: 8, marginTop: 8 }}>
            <strong>Sample customers</strong>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>lananh94 / matkhau1!</div>
            <div style={{ fontSize: 12, color: '#475569' }}>minhquan88 / mkquan88</div>
          </div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
            Username
            <input value={customerLogin.username} onChange={(event) => setCustomerLogin({ ...customerLogin, username: event.target.value })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
            Password
            <input type="password" value={customerLogin.password} onChange={(event) => setCustomerLogin({ ...customerLogin, password: event.target.value })} />
          </label>
          {customerError && <p style={{ color: '#dc2626', marginTop: 8 }}>{customerError}</p>}
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={handleCustomerLogin} disabled={submitting}>
            {submitting ? 'Please wait...' : 'Log In'}
          </button>
        </>,
        'Use customer credentials to shop and manage your account.'
      )}

      {renderPanel(
        'register',
        'Create Customer Account',
        <>
          {(['username', 'password', 'address', 'birthdate'] as (keyof typeof registerForm)[]).map((field) => (
            <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
              {field}
              <input value={registerForm[field]} onChange={(event) => setRegisterForm({ ...registerForm, [field]: event.target.value })} />
            </label>
          ))}
          {registerError && <p style={{ color: '#dc2626', marginTop: 8 }}>{registerError}</p>}
          <button className="btn btn-secondary" style={{ marginTop: 16 }} onClick={handleRegister} disabled={submitting}>
            {submitting ? 'Creating...' : 'Register'}
          </button>
        </>,
        'Create a shopper account with optional address and birthdate.'
      )}

      {renderPanel(
        'staff',
        'Staff Login',
        <>
          {staffToken && <p style={{ color: '#16a34a' }}>You are logged in as staff.</p>}
          <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', borderRadius: 8, padding: 8, marginTop: 8 }}>
            <strong>Sample staff</strong>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>adminlinh / linhpass1 (Manager)</div>
            <div style={{ fontSize: 12, color: '#475569' }}>quocbao / bao2024 (Sales)</div>
            <div style={{ fontSize: 12, color: '#475569' }}>sManager / sManager@123 (Admin)</div>
          </div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
            Username
            <input value={staffLogin.username} onChange={(event) => setStaffLogin({ ...staffLogin, username: event.target.value })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
            Password
            <input type="password" value={staffLogin.password} onChange={(event) => setStaffLogin({ ...staffLogin, password: event.target.value })} />
          </label>
          {staffError && <p style={{ color: '#dc2626', marginTop: 8 }}>{staffError}</p>}
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={handleStaffLogin} disabled={submitting}>
            {submitting ? 'Please wait...' : 'Log In as Staff'}
          </button>
        </>,
        'Staff access unlocks admin-only management views.'
      )}
    </div>
  );
};

export default LoginPage;
