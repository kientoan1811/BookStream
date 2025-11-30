import { useState, useEffect } from 'react';

// Shared Modal Container
interface ModalContainerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const ModalContainer = ({ isOpen, onClose, title, children }: ModalContainerProps) => {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          padding: 24,
          width: '100%',
          maxWidth: 500,
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>{title}</h2>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', color: '#64748b' }}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 14px',
  borderRadius: 8,
  border: '1px solid #e2e8f0',
  fontSize: 14,
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: 6,
  fontWeight: 500,
  color: '#374151',
  fontSize: 14,
};

const buttonStyle: React.CSSProperties = {
  padding: '10px 20px',
  borderRadius: 8,
  border: 'none',
  fontWeight: 600,
  cursor: 'pointer',
  fontSize: 14,
};

// ==================== AUTHOR MODAL ====================
export interface AuthorFormData {
  fullName: string;
  biography: string;
  genre: string;
}

interface AuthorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: AuthorFormData) => Promise<boolean>;
  mode: 'add' | 'edit';
  initialData?: AuthorFormData;
}

export const AuthorModal = ({ isOpen, onClose, onSubmit, mode, initialData }: AuthorModalProps) => {
  const [formData, setFormData] = useState<AuthorFormData>({
    fullName: '',
    biography: '',
    genre: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && initialData) {
      setFormData(initialData);
    } else if (isOpen) {
      setFormData({ fullName: '', biography: '', genre: '' });
    }
  }, [isOpen, initialData]);

  const handleSubmit = async () => {
    if (!formData.fullName.trim()) {
      alert('Full name is required');
      return;
    }
    setIsSubmitting(true);
    const success = await onSubmit(formData);
    setIsSubmitting(false);
    if (success) {
      onClose();
    }
  };

  return (
    <ModalContainer isOpen={isOpen} onClose={onClose} title={mode === 'add' ? 'Add New Author' : 'Edit Author'}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={labelStyle}>Full Name *</label>
          <input
            type="text"
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            style={inputStyle}
            placeholder="Enter author's full name"
          />
        </div>
        <div>
          <label style={labelStyle}>Biography</label>
          <textarea
            value={formData.biography}
            onChange={(e) => setFormData({ ...formData, biography: e.target.value })}
            style={{ ...inputStyle, minHeight: 100, resize: 'vertical' }}
            placeholder="Enter author's biography"
          />
        </div>
        <div>
          <label style={labelStyle}>Genre</label>
          <input
            type="text"
            value={formData.genre}
            onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
            style={inputStyle}
            placeholder="e.g., Fiction, Non-Fiction, Science"
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
          <button
            type="button"
            onClick={onClose}
            style={{ ...buttonStyle, background: '#f1f5f9', color: '#475569' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            style={{ ...buttonStyle, background: '#3b82f6', color: '#fff', opacity: isSubmitting ? 0.7 : 1 }}
          >
            {isSubmitting ? 'Saving...' : mode === 'add' ? 'Create Author' : 'Save Changes'}
          </button>
        </div>
      </div>
    </ModalContainer>
  );
};

// ==================== PUBLISHER MODAL ====================
export interface PublisherFormData {
  name: string;
  address: string;
  website: string;
  specialization: string;
}

interface PublisherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: PublisherFormData) => Promise<boolean>;
  mode: 'add' | 'edit';
  initialData?: PublisherFormData;
}

export const PublisherModal = ({ isOpen, onClose, onSubmit, mode, initialData }: PublisherModalProps) => {
  const [formData, setFormData] = useState<PublisherFormData>({
    name: '',
    address: '',
    website: '',
    specialization: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && initialData) {
      setFormData(initialData);
    } else if (isOpen) {
      setFormData({ name: '', address: '', website: '', specialization: '' });
    }
  }, [isOpen, initialData]);

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      alert('Name is required');
      return;
    }
    if (!formData.address.trim()) {
      alert('Address is required');
      return;
    }
    setIsSubmitting(true);
    const success = await onSubmit(formData);
    setIsSubmitting(false);
    if (success) {
      onClose();
    }
  };

  return (
    <ModalContainer isOpen={isOpen} onClose={onClose} title={mode === 'add' ? 'Add New Publisher' : 'Edit Publisher'}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={labelStyle}>Name *</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            style={inputStyle}
            placeholder="Enter publisher name"
          />
        </div>
        <div>
          <label style={labelStyle}>Address *</label>
          <input
            type="text"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            style={inputStyle}
            placeholder="Enter publisher address"
          />
        </div>
        <div>
          <label style={labelStyle}>Website</label>
          <input
            type="text"
            value={formData.website}
            onChange={(e) => setFormData({ ...formData, website: e.target.value })}
            style={inputStyle}
            placeholder="e.g., https://publisher.com"
          />
        </div>
        <div>
          <label style={labelStyle}>Specialization</label>
          <input
            type="text"
            value={formData.specialization}
            onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
            style={inputStyle}
            placeholder="e.g., Academic, Fiction, Children's Books"
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
          <button
            type="button"
            onClick={onClose}
            style={{ ...buttonStyle, background: '#f1f5f9', color: '#475569' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            style={{ ...buttonStyle, background: '#3b82f6', color: '#fff', opacity: isSubmitting ? 0.7 : 1 }}
          >
            {isSubmitting ? 'Saving...' : mode === 'add' ? 'Create Publisher' : 'Save Changes'}
          </button>
        </div>
      </div>
    </ModalContainer>
  );
};

// ==================== MANUFACTURER MODAL ====================
export interface ManufacturerFormData {
  taxIdNumber: string;
  companyName: string;
  address: string;
  website: string;
  phoneNo: string;
}

interface ManufacturerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ManufacturerFormData) => Promise<boolean>;
  mode: 'add' | 'edit';
  initialData?: ManufacturerFormData;
}

export const ManufacturerModal = ({ isOpen, onClose, onSubmit, mode, initialData }: ManufacturerModalProps) => {
  const [formData, setFormData] = useState<ManufacturerFormData>({
    taxIdNumber: '',
    companyName: '',
    address: '',
    website: '',
    phoneNo: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && initialData) {
      setFormData(initialData);
    } else if (isOpen) {
      setFormData({ taxIdNumber: '', companyName: '', address: '', website: '', phoneNo: '' });
    }
  }, [isOpen, initialData]);

  const handleSubmit = async () => {
    if (!formData.taxIdNumber.trim()) {
      alert('Tax ID is required');
      return;
    }
    if (!formData.companyName.trim()) {
      alert('Company name is required');
      return;
    }
    if (!formData.address.trim()) {
      alert('Address is required');
      return;
    }
    if (!formData.phoneNo.trim()) {
      alert('Phone number is required');
      return;
    }
    setIsSubmitting(true);
    const success = await onSubmit(formData);
    setIsSubmitting(false);
    if (success) {
      onClose();
    }
  };

  return (
    <ModalContainer isOpen={isOpen} onClose={onClose} title={mode === 'add' ? 'Add New Manufacturer' : 'Edit Manufacturer'}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={labelStyle}>Tax ID Number *</label>
          <input
            type="text"
            value={formData.taxIdNumber}
            onChange={(e) => setFormData({ ...formData, taxIdNumber: e.target.value })}
            style={inputStyle}
            placeholder="Enter tax ID number"
            disabled={mode === 'edit'}
          />
          {mode === 'edit' && (
            <small style={{ color: '#64748b', fontSize: 12 }}>Tax ID cannot be changed</small>
          )}
        </div>
        <div>
          <label style={labelStyle}>Company Name *</label>
          <input
            type="text"
            value={formData.companyName}
            onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
            style={inputStyle}
            placeholder="Enter company name"
          />
        </div>
        <div>
          <label style={labelStyle}>Address *</label>
          <input
            type="text"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            style={inputStyle}
            placeholder="Enter address"
          />
        </div>
        <div>
          <label style={labelStyle}>Website</label>
          <input
            type="text"
            value={formData.website}
            onChange={(e) => setFormData({ ...formData, website: e.target.value })}
            style={inputStyle}
            placeholder="e.g., https://company.com"
          />
        </div>
        <div>
          <label style={labelStyle}>Phone Number *</label>
          <input
            type="text"
            value={formData.phoneNo}
            onChange={(e) => setFormData({ ...formData, phoneNo: e.target.value })}
            style={inputStyle}
            placeholder="Enter phone number"
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
          <button
            type="button"
            onClick={onClose}
            style={{ ...buttonStyle, background: '#f1f5f9', color: '#475569' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            style={{ ...buttonStyle, background: '#3b82f6', color: '#fff', opacity: isSubmitting ? 0.7 : 1 }}
          >
            {isSubmitting ? 'Saving...' : mode === 'add' ? 'Create Manufacturer' : 'Save Changes'}
          </button>
        </div>
      </div>
    </ModalContainer>
  );
};

// ==================== HARDCOPY MODAL (Edit Only) ====================
export interface HardcopyFormData {
  printEdition: string;
  size: string;
  bindingType: string;
}

interface HardcopyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: HardcopyFormData) => Promise<boolean>;
  initialData?: HardcopyFormData;
  productName?: string;
}

export const HardcopyModal = ({ isOpen, onClose, onSubmit, initialData, productName }: HardcopyModalProps) => {
  const [formData, setFormData] = useState<HardcopyFormData>({
    printEdition: '',
    size: '',
    bindingType: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && initialData) {
      setFormData(initialData);
    } else if (isOpen) {
      setFormData({ printEdition: '', size: '', bindingType: '' });
    }
  }, [isOpen, initialData]);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    const success = await onSubmit(formData);
    setIsSubmitting(false);
    if (success) {
      onClose();
    }
  };

  return (
    <ModalContainer isOpen={isOpen} onClose={onClose} title={`Edit Hardcopy${productName ? `: ${productName}` : ''}`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={labelStyle}>Print Edition</label>
          <input
            type="text"
            value={formData.printEdition}
            onChange={(e) => setFormData({ ...formData, printEdition: e.target.value })}
            style={inputStyle}
            placeholder="e.g., First Edition, Reprint"
          />
        </div>
        <div>
          <label style={labelStyle}>Size</label>
          <input
            type="text"
            value={formData.size}
            onChange={(e) => setFormData({ ...formData, size: e.target.value })}
            style={inputStyle}
            placeholder="e.g., 6x9 inches, A5"
          />
        </div>
        <div>
          <label style={labelStyle}>Binding Type</label>
          <select
            value={formData.bindingType}
            onChange={(e) => setFormData({ ...formData, bindingType: e.target.value })}
            style={inputStyle}
          >
            <option value="">Select binding type</option>
            <option value="Hardcover">Hardcover</option>
            <option value="Paperback">Paperback</option>
            <option value="Spiral">Spiral</option>
            <option value="Saddle Stitch">Saddle Stitch</option>
            <option value="Perfect Bound">Perfect Bound</option>
          </select>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
          <button
            type="button"
            onClick={onClose}
            style={{ ...buttonStyle, background: '#f1f5f9', color: '#475569' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            style={{ ...buttonStyle, background: '#3b82f6', color: '#fff', opacity: isSubmitting ? 0.7 : 1 }}
          >
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </ModalContainer>
  );
};

// ==================== SOFTCOPY MODAL (Edit Only) ====================
export interface SoftcopyFormData {
  fileFormat: string;
  licenseKey: string;
}

interface SoftcopyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: SoftcopyFormData) => Promise<boolean>;
  initialData?: SoftcopyFormData;
  productName?: string;
}

export const SoftcopyModal = ({ isOpen, onClose, onSubmit, initialData, productName }: SoftcopyModalProps) => {
  const [formData, setFormData] = useState<SoftcopyFormData>({
    fileFormat: '',
    licenseKey: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && initialData) {
      setFormData(initialData);
    } else if (isOpen) {
      setFormData({ fileFormat: '', licenseKey: '' });
    }
  }, [isOpen, initialData]);

  const handleSubmit = async () => {
    if (!formData.fileFormat.trim()) {
      alert('File format is required');
      return;
    }
    setIsSubmitting(true);
    const success = await onSubmit(formData);
    setIsSubmitting(false);
    if (success) {
      onClose();
    }
  };

  return (
    <ModalContainer isOpen={isOpen} onClose={onClose} title={`Edit Softcopy${productName ? `: ${productName}` : ''}`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={labelStyle}>File Format *</label>
          <select
            value={formData.fileFormat}
            onChange={(e) => setFormData({ ...formData, fileFormat: e.target.value })}
            style={inputStyle}
          >
            <option value="">Select file format</option>
            <option value="PDF">PDF</option>
            <option value="EPUB">EPUB</option>
            <option value="MOBI">MOBI</option>
            <option value="AZW3">AZW3</option>
            <option value="TXT">TXT</option>
            <option value="DOC">DOC</option>
          </select>
        </div>
        <div>
          <label style={labelStyle}>License Key</label>
          <input
            type="text"
            value={formData.licenseKey}
            onChange={(e) => setFormData({ ...formData, licenseKey: e.target.value })}
            style={inputStyle}
            placeholder="Enter license key"
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
          <button
            type="button"
            onClick={onClose}
            style={{ ...buttonStyle, background: '#f1f5f9', color: '#475569' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            style={{ ...buttonStyle, background: '#3b82f6', color: '#fff', opacity: isSubmitting ? 0.7 : 1 }}
          >
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </ModalContainer>
  );
};
