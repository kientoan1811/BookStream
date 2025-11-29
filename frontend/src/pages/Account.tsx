import { useState } from 'react';
import { FiUser, FiMail, FiBriefcase, FiDollarSign, FiHash, FiEdit2, FiSave, FiX } from 'react-icons/fi';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/ApiClient';
import { formatCurrency } from '../utils/format';

const AccountPage = () => {
  const { staffProfile, loadingProfile, refreshStaffProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: staffProfile?.fullName || '',
    email: staffProfile?.email || '',
    salary: staffProfile?.salary || 0,
  });

  // Show loading state
  if (loadingProfile) {
    return (
      <div className="container" style={{ maxWidth: 600, paddingTop: 80, textAlign: 'center' }}>
        <div className="panel">
          <div style={{ padding: 40 }}>
            <div style={{ fontSize: 18, color: '#64748b' }}>Loading profile...</div>
          </div>
        </div>
      </div>
    );
  }

  // Redirect to login if not logged in
  if (!staffProfile) {
    return <Navigate to="/login" replace />;
  }

  const handleSaveProfile = async () => {
    if (!editForm.fullName.trim() || !editForm.email.trim() || editForm.salary < 0) {
      setError('Full name, email are required and salary must be positive');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // Only send fields that actually changed
      const updateData: any = {};
      if (editForm.fullName !== staffProfile.fullName) {
        updateData.fullName = editForm.fullName;
      }
      if (editForm.email !== staffProfile.email) {
        updateData.email = editForm.email;
      }
      if (editForm.salary !== staffProfile.salary) {
        updateData.salary = editForm.salary;
      }

      // Only call API if something actually changed
      if (Object.keys(updateData).length > 0) {
        await apiClient.updateStaffProfile(updateData);
      }
      
      await refreshStaffProfile();
      setIsEditing(false);
      setSuccess('Profile updated successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      // Check if it's a duplicate email error
      if (err.message && err.message.includes('already in use')) {
        setError(err.message);
      } else if (err.message && err.message.includes('409')) {
        setError('This email is already in use by another staff member');
      } else {
        setError(err.message || 'Failed to update profile');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setEditForm({
      fullName: staffProfile.fullName || '',
      email: staffProfile.email || '',
      salary: staffProfile.salary || 0,
    });
    setIsEditing(false);
    setError(null);
  };

  return (
    <div className="container" style={{ maxWidth: 700, paddingTop: 40 }}>
      {/* Success Message */}
      {success && (
        <div style={{
          marginBottom: 16,
          padding: '12px 16px',
          background: '#dcfce7',
          border: '1px solid #86efac',
          borderRadius: 8,
          color: '#166534',
          fontSize: 14,
        }}>
          {success}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div style={{
          marginBottom: 16,
          padding: '12px 16px',
          background: '#fee2e2',
          border: '1px solid #fca5a5',
          borderRadius: 8,
          color: '#991b1b',
          fontSize: 14,
        }}>
          {error}
        </div>
      )}

      {/* Profile Banner */}
      <div className="panel" style={{ marginBottom: 24, background: 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)', color: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          <div style={{
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 32,
            fontWeight: 700,
          }}>
            {isEditing ? editForm.fullName?.charAt(0) : staffProfile.fullName?.charAt(0) || staffProfile.username?.charAt(0) || 'U'}
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <h2 style={{ margin: '0 0 4px', fontSize: 24 }}>
              {isEditing ? editForm.fullName : (staffProfile.fullName || staffProfile.username)}
            </h2>
            <p style={{ margin: 0, opacity: 0.9, fontSize: 14 }}>
              @{staffProfile.username}
            </p>
            <div style={{ 
              marginTop: 8, 
              display: 'inline-block',
              padding: '4px 12px', 
              background: 'rgba(255,255,255,0.2)', 
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 600,
            }}>
              {staffProfile.role}
            </div>
          </div>
        </div>
      </div>

      {/* Profile Details */}
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h3 style={{ margin: 0, fontSize: 18 }}>Profile Information</h3>
          {!isEditing ? (
            <button 
              className="btn btn-secondary" 
              onClick={() => setIsEditing(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <FiEdit2 size={16} /> Edit
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button 
                className="btn btn-ghost" 
                onClick={handleCancel}
                disabled={loading}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <FiX size={16} /> Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleSaveProfile}
                disabled={loading}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <FiSave size={16} /> {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
          )}
        </div>

        {!isEditing ? (
          <div style={{ display: 'grid', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <FiHash color="#64748b" size={20} />
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 2 }}>Staff ID</div>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{staffProfile.staffId}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <FiUser color="#64748b" size={20} />
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 2 }}>Username</div>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{staffProfile.username}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <FiUser color="#64748b" size={20} />
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 2 }}>Full Name</div>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{staffProfile.fullName || '—'}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <FiMail color="#64748b" size={20} />
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 2 }}>Email</div>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{staffProfile.email || '—'}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <FiBriefcase color="#64748b" size={20} />
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 2 }}>Role</div>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{staffProfile.role}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <FiDollarSign color="#64748b" size={20} />
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 2 }}>Salary</div>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{formatCurrency(staffProfile.salary)}</div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <FiHash color="#64748b" size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 2 }}>Staff ID (Read-only)</div>
                <div style={{ fontWeight: 600, fontSize: 16, color: '#94a3b8' }}>{staffProfile.staffId}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <FiUser color="#64748b" size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 2 }}>Username (Read-only)</div>
                <div style={{ fontWeight: 600, fontSize: 16, color: '#94a3b8' }}>{staffProfile.username}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                marginTop: 8,
              }}>
                <FiUser color="#64748b" size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 13, color: '#94a3b8' }}>Full Name</span>
                  <input
                    type="text"
                    value={editForm.fullName}
                    onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                    placeholder="Enter full name"
                  />
                </label>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                marginTop: 8,
              }}>
                <FiMail color="#64748b" size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 13, color: '#94a3b8' }}>Email</span>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    placeholder="Enter email"
                  />
                </label>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <FiBriefcase color="#64748b" size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 2 }}>Role (Read-only)</div>
                <div style={{ fontWeight: 600, fontSize: 16, color: '#94a3b8' }}>{staffProfile.role}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 12, 
                background: '#f1f5f9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                marginTop: 8,
              }}>
                <FiDollarSign color="#64748b" size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 13, color: '#94a3b8' }}>Salary</span>
                  <input
                    type="number"
                    value={editForm.salary}
                    onChange={(e) => setEditForm({ ...editForm, salary: parseFloat(e.target.value) || 0 })}
                    placeholder="Enter salary"
                    min="0"
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AccountPage;
