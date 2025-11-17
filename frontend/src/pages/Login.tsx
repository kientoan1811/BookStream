import { useState } from 'react';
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

  const handleCustomerLogin = async () => {
    try {
      setSubmitting(true);
      setCustomerError(null);
      await loginCustomer(customerLogin.username, customerLogin.password);
      navigate('/account');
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
      navigate('/account');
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
      navigate('/admin');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to log in as staff.';
      setStaffError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 24 }}>
      <section className="panel">
        <h2>Customer Login</h2>
        {customerToken && <p style={{ color: '#16a34a' }}>You are already logged in.</p>}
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
      </section>

      <section className="panel">
        <h2>Create Customer Account</h2>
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
      </section>

      <section className="panel">
        <h2>Staff Login</h2>
        {staffToken && <p style={{ color: '#16a34a' }}>You are logged in as staff.</p>}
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
      </section>
    </div>
  );
};

export default LoginPage;
