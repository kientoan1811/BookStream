import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

// Shared Modal Container
interface ModalContainerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const ModalContainer = ({ isOpen, onClose, title, children }: ModalContainerProps) => {
  if (!isOpen) return null;

  return createPortal(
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
    </div>,
    document.body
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

const errorInputStyle: React.CSSProperties = {
  ...inputStyle,
  borderColor: '#ef4444',
};

const fieldErrorStyle: React.CSSProperties = {
  color: '#ef4444',
  fontSize: 12,
  marginTop: 4,
  display: 'block',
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && initialData) {
      setFormData(initialData);
    } else if (isOpen) {
      setFormData({ fullName: '', biography: '', genre: '' });
    }
    setFieldErrors({});
  }, [isOpen, initialData]);

  const handleSubmit = async () => {
    const errors: Record<string, string> = {};
    if (!formData.fullName.trim()) errors.fullName = 'Full name is required';
    
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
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
          <label style={labelStyle}>Full Name <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="text"
            value={formData.fullName}
            onChange={(e) => {
              setFormData({ ...formData, fullName: e.target.value });
              if (fieldErrors.fullName) setFieldErrors(prev => ({ ...prev, fullName: '' }));
            }}
            style={fieldErrors.fullName ? errorInputStyle : inputStyle}
            placeholder="Enter author's full name"
            maxLength={150}
          />
          {fieldErrors.fullName && <span style={fieldErrorStyle}>{fieldErrors.fullName}</span>}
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
            maxLength={150}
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && initialData) {
      setFormData(initialData);
    } else if (isOpen) {
      setFormData({ name: '', address: '', website: '', specialization: '' });
    }
    setFieldErrors({});
  }, [isOpen, initialData]);

  const handleSubmit = async () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Name is required';
    if (!formData.address.trim()) errors.address = 'Address is required';
    
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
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
          <label style={labelStyle}>Name <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => {
              setFormData({ ...formData, name: e.target.value });
              if (fieldErrors.name) setFieldErrors(prev => ({ ...prev, name: '' }));
            }}
            style={fieldErrors.name ? errorInputStyle : inputStyle}
            placeholder="Enter publisher name"
            maxLength={150}
          />
          {fieldErrors.name && <span style={fieldErrorStyle}>{fieldErrors.name}</span>}
        </div>
        <div>
          <label style={labelStyle}>Address <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="text"
            value={formData.address}
            onChange={(e) => {
              setFormData({ ...formData, address: e.target.value });
              if (fieldErrors.address) setFieldErrors(prev => ({ ...prev, address: '' }));
            }}
            style={fieldErrors.address ? errorInputStyle : inputStyle}
            placeholder="Enter publisher address"
            maxLength={255}
          />
          {fieldErrors.address && <span style={fieldErrorStyle}>{fieldErrors.address}</span>}
        </div>
        <div>
          <label style={labelStyle}>Website</label>
          <input
            type="text"
            value={formData.website}
            onChange={(e) => setFormData({ ...formData, website: e.target.value })}
            style={inputStyle}
            placeholder="e.g., https://publisher.com"
            maxLength={255}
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
            maxLength={150}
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && initialData) {
      setFormData(initialData);
    } else if (isOpen) {
      setFormData({ taxIdNumber: '', companyName: '', address: '', website: '', phoneNo: '' });
    }
    setFieldErrors({});
  }, [isOpen, initialData]);

  const handleSubmit = async () => {
    const errors: Record<string, string> = {};
    if (!formData.taxIdNumber.trim()) errors.taxIdNumber = 'Tax ID is required';
    if (!formData.companyName.trim()) errors.companyName = 'Company name is required';
    if (!formData.address.trim()) errors.address = 'Address is required';
    if (!formData.phoneNo.trim()) errors.phoneNo = 'Phone number is required';
    
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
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
          <label style={labelStyle}>Tax ID Number <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="text"
            value={formData.taxIdNumber}
            onChange={(e) => {
              setFormData({ ...formData, taxIdNumber: e.target.value });
              if (fieldErrors.taxIdNumber) setFieldErrors(prev => ({ ...prev, taxIdNumber: '' }));
            }}
            style={fieldErrors.taxIdNumber ? errorInputStyle : inputStyle}
            placeholder="Enter tax ID number"
            disabled={mode === 'edit'}
            maxLength={20}
          />
          {fieldErrors.taxIdNumber && <span style={fieldErrorStyle}>{fieldErrors.taxIdNumber}</span>}
          {mode === 'edit' && (
            <small style={{ color: '#64748b', fontSize: 12 }}>Tax ID cannot be changed</small>
          )}
        </div>
        <div>
          <label style={labelStyle}>Company Name <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="text"
            value={formData.companyName}
            onChange={(e) => {
              setFormData({ ...formData, companyName: e.target.value });
              if (fieldErrors.companyName) setFieldErrors(prev => ({ ...prev, companyName: '' }));
            }}
            style={fieldErrors.companyName ? errorInputStyle : inputStyle}
            placeholder="Enter company name"
            maxLength={150}
          />
          {fieldErrors.companyName && <span style={fieldErrorStyle}>{fieldErrors.companyName}</span>}
        </div>
        <div>
          <label style={labelStyle}>Address <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="text"
            value={formData.address}
            onChange={(e) => {
              setFormData({ ...formData, address: e.target.value });
              if (fieldErrors.address) setFieldErrors(prev => ({ ...prev, address: '' }));
            }}
            style={fieldErrors.address ? errorInputStyle : inputStyle}
            placeholder="Enter address"
            maxLength={255}
          />
          {fieldErrors.address && <span style={fieldErrorStyle}>{fieldErrors.address}</span>}
        </div>
        <div>
          <label style={labelStyle}>Website</label>
          <input
            type="text"
            value={formData.website}
            onChange={(e) => setFormData({ ...formData, website: e.target.value })}
            style={inputStyle}
            placeholder="e.g., https://company.com"
            maxLength={255}
          />
        </div>
        <div>
          <label style={labelStyle}>Phone Number <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="text"
            value={formData.phoneNo}
            onChange={(e) => {
              setFormData({ ...formData, phoneNo: e.target.value });
              if (fieldErrors.phoneNo) setFieldErrors(prev => ({ ...prev, phoneNo: '' }));
            }}
            style={fieldErrors.phoneNo ? errorInputStyle : inputStyle}
            placeholder="Enter phone number"
            maxLength={25}
          />
          {fieldErrors.phoneNo && <span style={fieldErrorStyle}>{fieldErrors.phoneNo}</span>}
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
            maxLength={100}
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
            maxLength={50}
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && initialData) {
      setFormData(initialData);
    } else if (isOpen) {
      setFormData({ fileFormat: '', licenseKey: '' });
    }
    setFieldErrors({});
  }, [isOpen, initialData]);

  const handleSubmit = async () => {
    const errors: Record<string, string> = {};
    if (!formData.fileFormat.trim()) errors.fileFormat = 'File format is required';
    
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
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
          <label style={labelStyle}>File Format <span style={{ color: '#ef4444' }}>*</span></label>
          <select
            value={formData.fileFormat}
            onChange={(e) => {
              setFormData({ ...formData, fileFormat: e.target.value });
              if (fieldErrors.fileFormat) setFieldErrors(prev => ({ ...prev, fileFormat: '' }));
            }}
            style={fieldErrors.fileFormat ? errorInputStyle : inputStyle}
          >
            <option value="">Select file format</option>
            <option value="PDF">PDF</option>
            <option value="EPUB">EPUB</option>
            <option value="MOBI">MOBI</option>
            <option value="AZW3">AZW3</option>
            <option value="TXT">TXT</option>
            <option value="DOC">DOC</option>
          </select>
          {fieldErrors.fileFormat && <span style={fieldErrorStyle}>{fieldErrors.fileFormat}</span>}
        </div>
        <div>
          <label style={labelStyle}>License Key</label>
          <input
            type="text"
            value={formData.licenseKey}
            onChange={(e) => setFormData({ ...formData, licenseKey: e.target.value })}
            style={inputStyle}
            placeholder="Enter license key"
            maxLength={100}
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

// ==================== VOUCHER MODAL ====================
export interface VoucherFormData {
  code: string;
  expirationDate: string;
  discountPercentage: number | '';
  dateIssued: string;
}

interface VoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: VoucherFormData) => Promise<boolean>;
  mode: 'add' | 'edit';
  initialData?: VoucherFormData;
}

export const VoucherModal = ({ isOpen, onClose, onSubmit, mode, initialData }: VoucherModalProps) => {
  const [formData, setFormData] = useState<VoucherFormData>({
    code: '',
    expirationDate: '',
    discountPercentage: '' as any,
    dateIssued: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && initialData) {
        setFormData(initialData);
      } else {
        setFormData({ code: '', expirationDate: '', discountPercentage: '' as any, dateIssued: '' });
      }
      setError(null);
      setFieldErrors({});
    }
  }, [isOpen, mode, initialData]);

  const handleSubmit = async () => {
    const errors: Record<string, string> = {};
    if (!formData.code.trim()) errors.code = 'Voucher code is required';
    if (formData.discountPercentage === '' || formData.discountPercentage === null || formData.discountPercentage === undefined) {
      errors.discountPercentage = 'Discount percentage is required';
    } else if (Number(formData.discountPercentage) < 0) {
      errors.discountPercentage = 'Discount cannot be negative';
    } else if (Number(formData.discountPercentage) > 100) {
      errors.discountPercentage = 'Discount cannot exceed 100%';
    }
    if (!formData.dateIssued) errors.dateIssued = 'Date issued is required';
    if (!formData.expirationDate) errors.expirationDate = 'Expiration date is required';
    
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setError(null);
    setIsSubmitting(true);
    try {
      const success = await onSubmit(formData);
      if (success) {
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save voucher');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalContainer isOpen={isOpen} onClose={onClose} title={mode === 'add' ? 'Add New Voucher' : 'Edit Voucher'}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {error && (
          <div style={{ background: '#fef2f2', color: '#dc2626', padding: 12, borderRadius: 8, fontSize: 14 }}>
            {error}
          </div>
        )}
        <div>
          <label style={labelStyle}>Voucher Code <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="text"
            value={formData.code}
            onChange={(e) => {
              setFormData({ ...formData, code: e.target.value });
              if (fieldErrors.code) setFieldErrors(prev => ({ ...prev, code: '' }));
            }}
            style={fieldErrors.code ? errorInputStyle : inputStyle}
            placeholder="e.g., SAVE20"
            disabled={mode === 'edit'}
            maxLength={20}
          />
          {fieldErrors.code && <span style={fieldErrorStyle}>{fieldErrors.code}</span>}
        </div>
        <div>
          <label style={labelStyle}>Discount Percentage <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="number"
            value={formData.discountPercentage}
            onChange={(e) => {
              setFormData({ ...formData, discountPercentage: e.target.value === '' ? '' as any : parseFloat(e.target.value) });
              if (fieldErrors.discountPercentage) setFieldErrors(prev => ({ ...prev, discountPercentage: '' }));
            }}
            onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
            style={fieldErrors.discountPercentage ? errorInputStyle : inputStyle}
            placeholder="Enter discount percentage"
            min={0}
            max={100}
            step={0.01}
          />
          {fieldErrors.discountPercentage && <span style={fieldErrorStyle}>{fieldErrors.discountPercentage}</span>}
        </div>
        <div>
          <label style={labelStyle}>Date Issued (when voucher becomes active) <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="date"
            value={formData.dateIssued}
            onChange={(e) => {
              setFormData({ ...formData, dateIssued: e.target.value });
              if (fieldErrors.dateIssued) setFieldErrors(prev => ({ ...prev, dateIssued: '' }));
            }}
            style={fieldErrors.dateIssued ? errorInputStyle : inputStyle}
          />
          {fieldErrors.dateIssued && <span style={fieldErrorStyle}>{fieldErrors.dateIssued}</span>}
        </div>
        <div>
          <label style={labelStyle}>Expiration Date <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="date"
            value={formData.expirationDate}
            onChange={(e) => {
              setFormData({ ...formData, expirationDate: e.target.value });
              if (fieldErrors.expirationDate) setFieldErrors(prev => ({ ...prev, expirationDate: '' }));
            }}
            style={fieldErrors.expirationDate ? errorInputStyle : inputStyle}
          />
          {fieldErrors.expirationDate && <span style={fieldErrorStyle}>{fieldErrors.expirationDate}</span>}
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
            {isSubmitting ? 'Saving...' : mode === 'add' ? 'Add Voucher' : 'Save Changes'}
          </button>
        </div>
      </div>
    </ModalContainer>
  );
};

// ==================== STAFF MODAL ====================
export interface StaffFormData {
  staffId: string;
  fullName: string;
  username: string;
  email: string;
  password: string;
  role: string;
  salary: number | '';
}

interface StaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: StaffFormData) => Promise<boolean>;
  mode: 'add' | 'edit';
  initialData?: StaffFormData;
}

export const StaffModal = ({ isOpen, onClose, onSubmit, mode, initialData }: StaffModalProps) => {
  const [formData, setFormData] = useState<StaffFormData>({
    staffId: '',
    fullName: '',
    username: '',
    email: '',
    password: '',
    role: '',
    salary: '' as any,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && initialData) {
        setFormData({ ...initialData, password: '' });
      } else {
        setFormData({ staffId: '', fullName: '', username: '', email: '', password: '', role: '', salary: '' as any });
      }
      setError(null);
      setFieldErrors({});
    }
  }, [isOpen, mode, initialData]);

  const handleSubmit = async () => {
    const errors: Record<string, string> = {};
    if (mode === 'add') {
      if (!formData.staffId.trim()) errors.staffId = 'Staff ID is required';
      if (!formData.username.trim()) errors.username = 'Username is required';
      if (!formData.password) errors.password = 'Password is required';
    }
    if (!formData.fullName.trim()) errors.fullName = 'Full name is required';
    if (!formData.email.trim()) errors.email = 'Email is required';
    if (!formData.role) errors.role = 'Role is required';
    if (formData.salary === '' || formData.salary === null || formData.salary === undefined) {
      errors.salary = 'Salary is required';
    } else if (Number(formData.salary) < 0) {
      errors.salary = 'Salary cannot be negative';
    }
    
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setError(null);
    setIsSubmitting(true);
    try {
      const success = await onSubmit(formData);
      if (success) {
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save staff member');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalContainer isOpen={isOpen} onClose={onClose} title={mode === 'add' ? 'Add New Staff Member' : 'Edit Staff Member'}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {error && (
          <div style={{ background: '#fef2f2', color: '#dc2626', padding: 12, borderRadius: 8, fontSize: 14 }}>
            {error}
          </div>
        )}
        {mode === 'add' && (
          <>
            <div>
              <label style={labelStyle}>Staff ID <span style={{ color: '#ef4444' }}>*</span></label>
              <input
                type="text"
                value={formData.staffId}
                onChange={(e) => {
                  setFormData({ ...formData, staffId: e.target.value });
                  if (fieldErrors.staffId) setFieldErrors(prev => ({ ...prev, staffId: '' }));
                }}
                style={fieldErrors.staffId ? errorInputStyle : inputStyle}
                placeholder="e.g., STF0001"
                maxLength={7}
              />
              {fieldErrors.staffId && <span style={fieldErrorStyle}>{fieldErrors.staffId}</span>}
            </div>
            <div>
              <label style={labelStyle}>Username <span style={{ color: '#ef4444' }}>*</span></label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => {
                  setFormData({ ...formData, username: e.target.value });
                  if (fieldErrors.username) setFieldErrors(prev => ({ ...prev, username: '' }));
                }}
                style={fieldErrors.username ? errorInputStyle : inputStyle}
                placeholder="Enter username"
                maxLength={50}
              />
              {fieldErrors.username && <span style={fieldErrorStyle}>{fieldErrors.username}</span>}
            </div>
          </>
        )}
        <div>
          <label style={labelStyle}>Full Name <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="text"
            value={formData.fullName}
            onChange={(e) => {
              setFormData({ ...formData, fullName: e.target.value });
              if (fieldErrors.fullName) setFieldErrors(prev => ({ ...prev, fullName: '' }));
            }}
            style={fieldErrors.fullName ? errorInputStyle : inputStyle}
            placeholder="Enter full name"
            maxLength={150}
          />
          {fieldErrors.fullName && <span style={fieldErrorStyle}>{fieldErrors.fullName}</span>}
        </div>
        <div>
          <label style={labelStyle}>Email <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => {
              setFormData({ ...formData, email: e.target.value });
              if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: '' }));
            }}
            style={fieldErrors.email ? errorInputStyle : inputStyle}
            placeholder="Enter email"
            maxLength={150}
          />
          {fieldErrors.email && <span style={fieldErrorStyle}>{fieldErrors.email}</span>}
        </div>
        <div>
          <label style={labelStyle}>
            {mode === 'add' ? <>Password <span style={{ color: '#ef4444' }}>*</span></> : 'New Password (leave blank to keep current)'}
          </label>
          <input
            type="password"
            value={formData.password}
            onChange={(e) => {
              setFormData({ ...formData, password: e.target.value });
              if (fieldErrors.password) setFieldErrors(prev => ({ ...prev, password: '' }));
            }}
            style={fieldErrors.password ? errorInputStyle : inputStyle}
            placeholder={mode === 'add' ? 'Enter password' : 'Enter new password (optional)'}
            maxLength={255}
          />
          {fieldErrors.password && <span style={fieldErrorStyle}>{fieldErrors.password}</span>}
        </div>
        <div>
          <label style={labelStyle}>Role <span style={{ color: '#ef4444' }}>*</span></label>
          <select
            value={formData.role}
            onChange={(e) => {
              setFormData({ ...formData, role: e.target.value });
              if (fieldErrors.role) setFieldErrors(prev => ({ ...prev, role: '' }));
            }}
            style={fieldErrors.role ? errorInputStyle : inputStyle}
          >
            <option value="">Select role</option>
            <option value="Sales">Sales</option>
            <option value="Manager">Manager</option>
            <option value="Admin">Admin</option>
          </select>
          {fieldErrors.role && <span style={fieldErrorStyle}>{fieldErrors.role}</span>}
        </div>
        <div>
          <label style={labelStyle}>Salary <span style={{ color: '#ef4444' }}>*</span></label>
          <input
            type="number"
            value={formData.salary}
            onChange={(e) => {
              setFormData({ ...formData, salary: e.target.value === '' ? '' as any : parseFloat(e.target.value) });
              if (fieldErrors.salary) setFieldErrors(prev => ({ ...prev, salary: '' }));
            }}
            onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
            style={fieldErrors.salary ? errorInputStyle : inputStyle}
            placeholder="Enter salary"
            min={0}
            step={0.01}
          />
          {fieldErrors.salary && <span style={fieldErrorStyle}>{fieldErrors.salary}</span>}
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
            {isSubmitting ? 'Saving...' : mode === 'add' ? 'Add Staff' : 'Save Changes'}
          </button>
        </div>
      </div>
    </ModalContainer>
  );
};

// ==================== VOUCHER ASSIGNMENT MODAL ====================
interface VoucherAssignment {
  customerId: number;
  fullName: string;
  email: string;
  quantity: number;
}

interface CustomerOption {
  customerId: number;
  fullName: string;
  email: string;
}

interface VoucherAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  voucherCode: string;
  assignments: VoucherAssignment[];
  customers: CustomerOption[];
  onAssign: (customerId: number, quantity: number) => Promise<boolean>;
  onUnassign: (customerId: number) => Promise<boolean>;
  onRefresh: () => void;
}

export const VoucherAssignmentModal = ({
  isOpen,
  onClose,
  voucherCode,
  assignments,
  customers,
  onAssign,
  onUnassign,
  onRefresh,
}: VoucherAssignmentModalProps) => {
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | ''>('');
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter out already assigned customers
  const availableCustomers = customers.filter(
    (c) => !assignments.some((a) => a.customerId === c.customerId)
  );

  const handleAssign = async () => {
    if (!selectedCustomerId) {
      setError('Please select a customer');
      return;
    }
    if (quantity < 1) {
      setError('Quantity must be at least 1');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const success = await onAssign(selectedCustomerId, quantity);
      if (success) {
        setSelectedCustomerId('');
        setQuantity(1);
        onRefresh();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to assign voucher');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUnassign = async (customerId: number) => {
    setIsSubmitting(true);
    try {
      await onUnassign(customerId);
      onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to unassign voucher');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalContainer isOpen={isOpen} onClose={onClose} title={`Assign Voucher: ${voucherCode}`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {error && (
          <div style={{ background: '#fef2f2', color: '#dc2626', padding: 12, borderRadius: 8, fontSize: 14 }}>
            {error}
          </div>
        )}

        {/* Assign new customer */}
        <div style={{ background: '#f8fafc', padding: 16, borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: 14, fontWeight: 600 }}>Assign to Customer</h4>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={{ ...labelStyle, fontSize: 12 }}>Customer</label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value ? Number(e.target.value) : '')}
                style={inputStyle}
              >
                <option value="">Select a customer...</option>
                {availableCustomers.map((c) => (
                  <option key={c.customerId} value={c.customerId}>
                    {c.fullName} ({c.email})
                  </option>
                ))}
              </select>
            </div>
            <div style={{ width: 80 }}>
              <label style={{ ...labelStyle, fontSize: 12 }}>Qty</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                style={inputStyle}
                min={1}
              />
            </div>
            <button
              onClick={handleAssign}
              disabled={isSubmitting || !selectedCustomerId}
              style={{
                ...buttonStyle,
                background: '#10b981',
                color: '#fff',
                opacity: isSubmitting || !selectedCustomerId ? 0.5 : 1,
              }}
            >
              Assign
            </button>
          </div>
          {availableCustomers.length === 0 && (
            <p style={{ margin: '8px 0 0', fontSize: 12, color: '#64748b' }}>
              All customers have been assigned this voucher.
            </p>
          )}
        </div>

        {/* Current assignments */}
        <div>
          <h4 style={{ margin: '0 0 12px 0', fontSize: 14, fontWeight: 600 }}>
            Assigned Customers ({assignments.length})
          </h4>
          {assignments.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: 14 }}>No customers assigned to this voucher yet.</p>
          ) : (
            <div style={{ maxHeight: 300, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 8 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ background: '#f8fafc' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Customer</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Email</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', borderBottom: '1px solid #e2e8f0', width: 60 }}>Qty</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', borderBottom: '1px solid #e2e8f0', width: 80 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((a) => (
                    <tr key={a.customerId}>
                      <td style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0' }}>{a.fullName}</td>
                      <td style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>{a.email}</td>
                      <td style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0', textAlign: 'center' }}>
                        <span style={{ background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                          {a.quantity}
                        </span>
                      </td>
                      <td style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0', textAlign: 'center' }}>
                        <button
                          onClick={() => handleUnassign(a.customerId)}
                          disabled={isSubmitting}
                          style={{
                            background: '#fee2e2',
                            color: '#dc2626',
                            border: 'none',
                            padding: '4px 8px',
                            borderRadius: 4,
                            cursor: 'pointer',
                            fontSize: 12,
                            opacity: isSubmitting ? 0.5 : 1,
                          }}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
          <button
            type="button"
            onClick={onClose}
            style={{ ...buttonStyle, background: '#f1f5f9', color: '#475569' }}
          >
            Close
          </button>
        </div>
      </div>
    </ModalContainer>
  );
};
