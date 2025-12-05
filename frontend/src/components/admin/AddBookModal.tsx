import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { apiClient } from '../../services/ApiClient';
import type { PublisherItem, AuthorItem, ManufacturerItem } from '../../types';

// Transform API errors into friendly user messages for product operations
// Returns null for "required" field errors (handled by field-level validation)
const getFriendlyError = (error: string): { icon: string; title: string; message: string } | null => {
  const lowerError = error.toLowerCase();
  
  if (lowerError.includes('price') && (lowerError.includes('greater than 0') || lowerError.includes('must be'))) {
    return {
      icon: '💰',
      title: 'Oops! Invalid Price',
      message: 'The price needs to be greater than 0. Free products aren\'t supported yet! 😅'
    };
  }
  
  if (lowerError.includes('publication date') && lowerError.includes('future')) {
    return {
      icon: '📅',
      title: 'Time Travel Detected!',
      message: 'The publication date can\'t be in the future. Unless you\'re from the future? 🚀'
    };
  }
  
  if (lowerError.includes('publication date') && lowerError.includes('invalid')) {
    return {
      icon: '📅',
      title: 'Invalid Date Format',
      message: 'Please check the publication date format. It should be a valid date! 📆'
    };
  }
  
  if (lowerError.includes('stock') && lowerError.includes('negative')) {
    return {
      icon: '📦',
      title: 'Negative Stock?',
      message: 'Stock quantity can\'t be negative. We can\'t have less than nothing! 🤔'
    };
  }
  
  if (lowerError.includes('duplicate') || lowerError.includes('already exists')) {
    return {
      icon: '🔄',
      title: 'Duplicate Entry',
      message: 'This item already exists in the system. Please use a different value! 📋'
    };
  }
  
  // Return null for missing input errors - these are handled by field-level validation
  if (lowerError.includes('required') || lowerError.includes('missing')) {
    return null;
  }
  
  // Default friendly error for actual validation constraint errors
  return {
    icon: '😅',
    title: 'Something went wrong',
    message: error || 'Please check your input and try again! 💪'
  };
};

// Types
interface Manufacturer {
  id: string;
  name: string;
  address: string;
}

interface Publisher {
  id: number;
  name: string;
  location: string;
}

interface Author {
  id: number;
  name: string;
  bio: string;
}

interface Category {
  id: number;
  name: string;
}

interface BookFormData {
  // General Information
  name: string;
  description: string;
  price: number | '';
  stockQuantity: number | '';
  // Manufacturer
  manufacturerId: string | null;
  manufacturerName: string;
  // Settings
  status: 'active' | 'inactive';
  isFeatured: boolean;
  isPreorder: boolean;
  // Book Details
  isbn: string;
  publicationDate: string;
  publisherId: number | null;
  publisherName: string;
  authorIds: number[];
  authorNames: string[];
  edition: string;
  categories: string[];
  // Format - Hardcopy
  isHardcopy: boolean;
  hardcopyPrintEdition: string;
  hardcopySize: string;
  hardcopyBinding: string;
  // Format - Softcopy
  hasSoftcopy: boolean;
  softcopyFileFormat: string;
  softcopyLicenseKey: string;
}

const initialFormData: BookFormData = {
  name: '',
  description: '',
  price: '' as any,
  stockQuantity: '' as any,
  manufacturerId: null,
  manufacturerName: '',
  status: 'active',
  isFeatured: false,
  isPreorder: false,
  isbn: '',
  publicationDate: '',
  publisherId: null,
  publisherName: '',
  authorIds: [],
  authorNames: [],
  edition: '',
  categories: [],
  isHardcopy: true,
  hardcopyPrintEdition: '',
  hardcopySize: '',
  hardcopyBinding: '',
  hasSoftcopy: false,
  softcopyFileFormat: '',
  softcopyLicenseKey: '',
};

interface AddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: BookFormData) => Promise<boolean>;
  initialData?: Partial<BookFormData>;
  mode?: 'add' | 'edit';
}

// Mini Dialog for creating new entities
interface MiniDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  onSubmit: () => void;
  isSubmitting?: boolean;
}

const MiniDialog = ({ isOpen, onClose, title, children, onSubmit, isSubmitting }: MiniDialogProps) => {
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
        zIndex: 3000,
      }}
      onClick={onClose}
    >
      <div 
        style={{
          background: '#fff',
          borderRadius: 12,
          padding: 20,
          width: '100%',
          maxWidth: 400,
          boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{title}</h3>
          <button 
            type="button" 
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#64748b' }}
          >
            ×
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {children}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
          <button 
            type="button" 
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: '#fff',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button 
            type="button" 
            onClick={onSubmit}
            disabled={isSubmitting}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: 'none',
              background: 'var(--brand-blue, #2563eb)',
              color: '#fff',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.7 : 1,
            }}
          >
            {isSubmitting ? 'Creating...' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Mini Dialog Input Field
const MiniDialogField = ({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
    <label style={{ fontSize: 13, fontWeight: 500, color: '#374151' }}>
      {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
    </label>
    {children}
  </div>
);

const miniInputStyle: React.CSSProperties = {
  padding: '8px 12px',
  borderRadius: 8,
  border: '1px solid #e2e8f0',
  fontSize: 14,
  width: '100%',
  boxSizing: 'border-box',
};

// Simplified MiniField for create dialogs
interface MiniFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  multiline?: boolean;
}

const MiniField = ({ label, value, onChange, placeholder, required, multiline }: MiniFieldProps) => (
  <MiniDialogField label={label} required={required}>
    {multiline ? (
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        style={miniInputStyle}
      />
    ) : (
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={miniInputStyle}
      />
    )}
  </MiniDialogField>
);

// Searchable Dropdown Component
interface SearchableDropdownProps {
  label: string;
  value: string;
  onChange: (value: string, item?: any) => void;
  items: { id: string | number; title: string; subtitle: string }[];
  placeholder?: string;
  required?: boolean;
  icon?: React.ReactNode;
  // New props for create flow
  onCreateClick?: (name: string) => void;
  isCreating?: boolean;
  createdEntity?: { id: string | number; name: string } | null;
  entityType?: string;
}

const SearchableDropdown = ({ 
  label, value, onChange, items, placeholder, required, icon,
  onCreateClick, isCreating, createdEntity, entityType 
}: SearchableDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState(value);
  const [pendingCreate, setPendingCreate] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearch(value);
  }, [value]);

  // Clear pending create when entity is created
  useEffect(() => {
    if (createdEntity) {
      setPendingCreate(null);
    }
  }, [createdEntity]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredItems = items.filter(
    (item) =>
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(search.toLowerCase())
  );

  const showCreateOption = search.trim() && !filteredItems.some((item) => item.title.toLowerCase() === search.toLowerCase());
  const isCreatePending = pendingCreate !== null && !createdEntity;

  return (
    <div className="form-field" ref={dropdownRef}>
      <label>
        {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
      </label>
      <div style={{ position: 'relative' }}>
        {icon && (
          <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}>
            {icon}
          </span>
        )}
        <input
          ref={inputRef}
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setIsOpen(true);
            setPendingCreate(null);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          style={{ paddingLeft: icon ? 36 : 14 }}
        />
        {isOpen && (
          <div className="dropdown-menu">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="dropdown-item"
                onClick={() => {
                  setSearch(item.title);
                  onChange(item.title, item);
                  setIsOpen(false);
                  setPendingCreate(null);
                }}
              >
                <div className="dropdown-item-content">
                  <div className="dropdown-item-title">{item.title}</div>
                  <div className="dropdown-item-subtitle">{item.subtitle}</div>
                </div>
                <span className="dropdown-item-badge">{item.id}</span>
              </div>
            ))}
            {showCreateOption && (
              <div
                className="dropdown-item dropdown-item-create"
                onClick={() => {
                  setPendingCreate(search);
                  onChange(search, null);
                  setIsOpen(false);
                }}
              >
                <span style={{ color: 'var(--brand-blue)', fontWeight: 600 }}>+ Create '{search}'</span>
              </div>
            )}
            {filteredItems.length === 0 && !showCreateOption && (
              <div className="dropdown-item-empty">No results found</div>
            )}
          </div>
        )}
      </div>
      {/* Create button or Created indicator */}
      {isCreatePending && onCreateClick && (
        <button
          type="button"
          onClick={() => onCreateClick(pendingCreate!)}
          disabled={isCreating}
          style={{
            marginTop: 8,
            padding: '8px 16px',
            borderRadius: 8,
            border: 'none',
            background: 'var(--brand-blue, #2563eb)',
            color: '#fff',
            cursor: isCreating ? 'not-allowed' : 'pointer',
            fontSize: 13,
            fontWeight: 600,
            opacity: isCreating ? 0.7 : 1,
          }}
        >
          {isCreating ? 'Creating...' : `Create New ${entityType || label}`}
        </button>
      )}
      {createdEntity && (
        <div
          style={{
            marginTop: 8,
            padding: '8px 16px',
            borderRadius: 8,
            background: '#dcfce7',
            color: '#166534',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="20,6 9,17 4,12" />
          </svg>
          {entityType || label} Created
        </div>
      )}
    </div>
  );
};

// Multi-Select Searchable Dropdown Component
interface MultiSelectDropdownProps {
  label: string;
  selectedItems: { id: number; name: string }[];
  onChange: (items: { id: number; name: string }[]) => void;
  items: { id: number; title: string; subtitle: string }[];
  placeholder?: string;
  required?: boolean;
  // New props for create flow
  onCreateClick?: (name: string) => void;
  pendingCreates?: { name: string; created: boolean }[];
  entityType?: string;
}

const MultiSelectDropdown = ({ 
  label, selectedItems, onChange, items, placeholder, required,
  onCreateClick, pendingCreates = [], entityType: _entityType
}: MultiSelectDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredItems = items.filter(
    (item) =>
      (item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.subtitle.toLowerCase().includes(search.toLowerCase())) &&
      !selectedItems.some((s) => s.id === item.id)
  );

  const showCreateOption = search.trim() && !items.some((item) => item.title.toLowerCase() === search.toLowerCase());

  const handleSelect = (item: { id: number; title: string; subtitle: string }) => {
    onChange([...selectedItems, { id: item.id, name: item.title }]);
    setSearch('');
  };

  const handleCreateOption = () => {
    // Add to selected items with a temporary negative ID
    const tempId = -Date.now();
    onChange([...selectedItems, { id: tempId, name: search }]);
    setSearch('');
    setIsOpen(false);
  };

  const handleRemove = (id: number) => {
    onChange(selectedItems.filter((item) => item.id !== id));
  };

  // Find pending creates that haven't been created yet
  const pendingToCreate = selectedItems.filter(item => item.id < 0 && !pendingCreates.some(p => p.name === item.name && p.created));

  return (
    <div className="form-field" ref={dropdownRef}>
      <label>
        {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
      </label>
      <div className="multi-select-container">
        <div className="multi-select-pills">
          {selectedItems.map((item) => {
            const isPending = item.id < 0;
            const isCreated = pendingCreates.some(p => p.name === item.name && p.created);
            return (
              <span 
                key={item.id} 
                className="pill"
                style={isPending && !isCreated ? { background: '#fef3c7', borderColor: '#f59e0b' } : isCreated ? { background: '#dcfce7', borderColor: '#22c55e' } : undefined}
              >
                {item.name}
                {isPending && !isCreated && <span style={{ marginLeft: 4, fontSize: 10 }}>(new)</span>}
                {isCreated && <span style={{ marginLeft: 4, fontSize: 10 }}>✓</span>}
                <button type="button" onClick={() => handleRemove(item.id)} className="pill-remove">
                  ×
                </button>
              </span>
            );
          })}
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={selectedItems.length === 0 ? placeholder : ''}
            className="multi-select-input"
          />
        </div>
        {isOpen && (
          <div className="dropdown-menu">
            {filteredItems.map((item) => (
              <div key={item.id} className="dropdown-item" onClick={() => handleSelect(item)}>
                <div className="dropdown-item-content">
                  <div className="dropdown-item-title">{item.title}</div>
                  <div className="dropdown-item-subtitle">{item.subtitle}</div>
                </div>
                <span className="dropdown-item-badge">{item.id}</span>
              </div>
            ))}
            {showCreateOption && (
              <div className="dropdown-item dropdown-item-create" onClick={handleCreateOption}>
                <span style={{ color: 'var(--brand-blue)', fontWeight: 600 }}>+ Create '{search}'</span>
              </div>
            )}
            {filteredItems.length === 0 && !showCreateOption && (
              <div className="dropdown-item-empty">No more items to select</div>
            )}
          </div>
        )}
      </div>
      {/* Create button for pending items */}
      {pendingToCreate.length > 0 && onCreateClick && (
        <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {pendingToCreate.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onCreateClick(item.name)}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: 'none',
                background: 'var(--brand-blue, #2563eb)',
                color: '#fff',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Create "{item.name}"
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// Category Tags Component
interface CategoryTagsProps {
  selectedCategories: string[];
  onChange: (categories: string[]) => void;
  categories: Category[];
}

const CategoryTags = ({ selectedCategories, onChange, categories }: CategoryTagsProps) => {
  return (
    <div className="form-field">
      <label>Categories <span style={{ color: '#ef4444' }}>*</span></label>
      <div className="category-tags">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`category-tag ${selectedCategories.includes(cat.name) ? 'active' : ''}`}
            onClick={() => {
              if (selectedCategories.includes(cat.name)) {
                onChange(selectedCategories.filter((c) => c !== cat.name));
              } else {
                onChange([...selectedCategories, cat.name]);
              }
            }}
          >
            {cat.name}
          </button>
        ))}
      </div>
    </div>
  );
};

// Main Modal Component
const AddBookModal = ({ isOpen, onClose, onSubmit, initialData, mode = 'add' }: AddBookModalProps) => {
  const [formatTab, setFormatTab] = useState<'hardcopy' | 'softcopy'>('hardcopy');
  const [formData, setFormData] = useState<BookFormData>({ ...initialFormData, ...initialData });
  const [selectedAuthors, setSelectedAuthors] = useState<{ id: number; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  
  // Data from API
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create entity dialog states
  const [createManufacturerDialog, setCreateManufacturerDialog] = useState<{ isOpen: boolean; name: string }>({ isOpen: false, name: '' });
  const [createPublisherDialog, setCreatePublisherDialog] = useState<{ isOpen: boolean; name: string }>({ isOpen: false, name: '' });
  const [createAuthorDialog, setCreateAuthorDialog] = useState<{ isOpen: boolean; name: string }>({ isOpen: false, name: '' });
  
  // Create entity form data
  const [newManufacturer, setNewManufacturer] = useState({ taxIdNumber: '', companyName: '', address: '', website: '', phoneNo: '' });
  const [newPublisher, setNewPublisher] = useState({ name: '', address: '', website: '', specialization: '' });
  const [newAuthor, setNewAuthor] = useState({ fullName: '', biography: '', genre: '' });
  
  // Created entities tracking
  const [createdManufacturer, setCreatedManufacturer] = useState<{ id: string; name: string } | null>(null);
  const [createdPublisher, setCreatedPublisher] = useState<{ id: number; name: string } | null>(null);
  const [authorPendingCreates, setAuthorPendingCreates] = useState<{ name: string; created: boolean }[]>([]);
  
  // Submitting states
  const [isCreatingManufacturer, setIsCreatingManufacturer] = useState(false);
  const [isCreatingPublisher, setIsCreatingPublisher] = useState(false);
  const [isCreatingAuthor, setIsCreatingAuthor] = useState(false);

  // Fetch data from API when modal opens
  const fetchData = () => {
    setIsLoading(true);
    Promise.all([
      apiClient.getManufacturers(),
      apiClient.getPublishers(),
      apiClient.getAuthors(),
      apiClient.getAllCategories(),
    ])
      .then(([mfrs, pubs, auths, cats]: [ManufacturerItem[], PublisherItem[], AuthorItem[], string[]]) => {
        setManufacturers(
          mfrs.map((m: ManufacturerItem) => ({
            id: m.taxIdNumber,
            name: m.companyName,
            address: m.address,
          }))
        );
        setPublishers(
          pubs.map((p: PublisherItem) => ({
            id: p.publisherId,
            name: p.name,
            location: p.address ?? '',
          }))
        );
        setAuthors(
          auths.map((a: AuthorItem) => ({
            id: a.authorId,
            name: a.fullName,
            bio: a.biography ?? '',
          }))
        );
        setCategories(
          cats.map((c: string, idx: number) => ({
            id: idx + 1,
            name: c,
          }))
        );
      })
      .catch((err) => {
        console.error('Failed to load form data:', err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  // Reset form when modal opens or initialData changes
  useEffect(() => {
    if (isOpen) {
      setFormData({ ...initialFormData, ...initialData });
      // Set selected authors from initialData
      if (initialData?.authorIds && initialData?.authorNames) {
        setSelectedAuthors(
          initialData.authorIds.map((id, idx) => ({
            id,
            name: initialData.authorNames?.[idx] ?? '',
          }))
        );
      } else {
        setSelectedAuthors([]);
      }
      // Reset created entities
      setCreatedManufacturer(null);
      setCreatedPublisher(null);
      setAuthorPendingCreates([]);
    }
  }, [isOpen, initialData]);

  const resetForm = () => {
    setFormData({ ...initialFormData });
    setSelectedAuthors([]);
    setFormatTab('hardcopy');
    setCreatedManufacturer(null);
    setCreatedPublisher(null);
    setAuthorPendingCreates([]);
    setError(null);
    setFieldErrors({});
  };

  // Create entity handlers
  const handleCreateManufacturer = async () => {
    if (!newManufacturer.taxIdNumber || !newManufacturer.companyName || !newManufacturer.address || !newManufacturer.phoneNo) {
      alert('Please fill all required fields');
      return;
    }
    setIsCreatingManufacturer(true);
    try {
      const created = await apiClient.createManufacturer(newManufacturer);
      // Add to list
      setManufacturers(prev => [...prev, { id: created.taxIdNumber, name: created.companyName, address: created.address }]);
      // Update form data
      setFormData(prev => ({ ...prev, manufacturerId: created.taxIdNumber, manufacturerName: created.companyName }));
      // Mark as created
      setCreatedManufacturer({ id: created.taxIdNumber, name: created.companyName });
      // Close dialog
      setCreateManufacturerDialog({ isOpen: false, name: '' });
      setNewManufacturer({ taxIdNumber: '', companyName: '', address: '', website: '', phoneNo: '' });
    } catch (err) {
      alert('Failed to create manufacturer: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setIsCreatingManufacturer(false);
    }
  };

  const handleCreatePublisher = async () => {
    if (!newPublisher.name || !newPublisher.address) {
      alert('Please fill all required fields');
      return;
    }
    setIsCreatingPublisher(true);
    try {
      const created = await apiClient.createPublisher(newPublisher);
      // Add to list
      setPublishers(prev => [...prev, { id: created.publisherId, name: created.name, location: created.address ?? '' }]);
      // Update form data
      setFormData(prev => ({ ...prev, publisherId: created.publisherId, publisherName: created.name }));
      // Mark as created
      setCreatedPublisher({ id: created.publisherId, name: created.name });
      // Close dialog
      setCreatePublisherDialog({ isOpen: false, name: '' });
      setNewPublisher({ name: '', address: '', website: '', specialization: '' });
    } catch (err) {
      alert('Failed to create publisher: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setIsCreatingPublisher(false);
    }
  };

  const handleCreateAuthor = async () => {
    if (!newAuthor.fullName) {
      alert('Please fill the author name');
      return;
    }
    setIsCreatingAuthor(true);
    try {
      const created = await apiClient.createAuthor(newAuthor);
      // Add to list
      setAuthors(prev => [...prev, { id: created.authorId, name: created.fullName, bio: created.biography ?? '' }]);
      // Update selected authors - replace temp ID with real ID
      setSelectedAuthors(prev => prev.map(a => 
        a.name === createAuthorDialog.name ? { id: created.authorId, name: created.fullName } : a
      ));
      // Mark as created
      setAuthorPendingCreates(prev => [...prev, { name: createAuthorDialog.name, created: true }]);
      // Close dialog
      setCreateAuthorDialog({ isOpen: false, name: '' });
      setNewAuthor({ fullName: '', biography: '', genre: '' });
    } catch (err) {
      alert('Failed to create author: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setIsCreatingAuthor(false);
    }
  };

  // Validate required fields and return field-specific errors
  const validateFields = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    
    if (!formData.name?.trim()) errors.name = 'Product name is required';
    if (formData.price === '' || formData.price === null || formData.price === undefined) {
      errors.price = 'Price is required';
    } else if (Number(formData.price) <= 0) {
      errors.price = 'Price must be greater than 0';
    }
    if (formData.stockQuantity === '' || formData.stockQuantity === null || formData.stockQuantity === undefined) {
      errors.stock = 'Stock quantity is required';
    } else if (Number(formData.stockQuantity) < 0) {
      errors.stock = 'Stock quantity cannot be negative';
    }
    if (!formData.manufacturerId) errors.manufacturer = 'Manufacturer is required';
    if (!formData.isbn?.trim()) errors.isbn = 'ISBN is required';
    if (!formData.publicationDate) errors.publicationDate = 'Publication date is required';
    if (!formData.publisherId) errors.publisher = 'Publisher is required';
    if (selectedAuthors.length === 0) errors.authors = 'At least one author is required';
    if (!formData.categories || formData.categories.length === 0) errors.categories = 'At least one category is required';
    if (!formData.isHardcopy && !formData.hasSoftcopy) errors.format = 'At least one format is required';
    
    // Hardcopy validation
    if (formData.isHardcopy) {
      if (!formData.hardcopyPrintEdition?.trim()) errors.hardcopyPrintEdition = 'Print Edition is required';
      if (!formData.hardcopySize?.trim()) errors.hardcopySize = 'Size is required';
      if (!formData.hardcopyBinding?.trim()) errors.hardcopyBinding = 'Binding Type is required';
    }
    
    // Softcopy validation
    if (formData.hasSoftcopy) {
      if (!formData.softcopyFileFormat?.trim()) errors.softcopyFileFormat = 'File Format is required';
      if (!formData.softcopyLicenseKey?.trim()) errors.softcopyLicenseKey = 'License Key is required';
    }
    
    return errors;
  };

  const handleSubmit = async () => {
    setError(null);
    
    // Validate fields first
    const errors = validateFields();
    setFieldErrors(errors);
    
    // If there are field errors, don't proceed
    if (Object.keys(errors).length > 0) {
      return;
    }
    
    try {
      const success = await onSubmit({
        ...formData,
        authorIds: selectedAuthors.map((a) => a.id),
        authorNames: selectedAuthors.map((a) => a.name),
      });
      if (success) {
        resetForm();
        setError(null);
        setFieldErrors({});
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to create product');
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{mode === 'edit' ? 'Edit Book' : 'Add New Book'}</h2>
          <button type="button" className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        {isLoading ? (
          <div className="modal-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200 }}>
            <p>Loading...</p>
          </div>
        ) : (
        <div className="modal-body">
          {/* Error Display - only show fancy UI for validation constraint errors (not required field errors) */}
          {error && (() => {
            const friendly = getFriendlyError(error);
            // If friendly is null, don't show anything - inline field errors handle required fields
            if (!friendly) return null;
            return (
              <div style={{
                backgroundColor: '#fef7ed',
                border: '1px solid #fed7aa',
                borderRadius: '16px',
                padding: '20px 24px',
                marginBottom: '24px',
                boxShadow: '0 4px 12px rgba(251, 146, 60, 0.1)',
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                  <span style={{ 
                    fontSize: '32px', 
                    lineHeight: 1,
                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))'
                  }}>
                    {friendly.icon}
                  </span>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ 
                      margin: '0 0 6px 0', 
                      fontSize: '16px', 
                      fontWeight: 700, 
                      color: '#c2410c'
                    }}>
                      {friendly.title}
                    </h4>
                    <p style={{ 
                      margin: 0, 
                      fontSize: '14px', 
                      color: '#ea580c',
                      lineHeight: 1.5
                    }}>
                      {friendly.message}
                    </p>
                  </div>
                  <button
                    onClick={() => setError(null)}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '18px',
                      cursor: 'pointer',
                      padding: '4px',
                      opacity: 0.6,
                      transition: 'opacity 0.2s',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                    onMouseLeave={(e) => e.currentTarget.style.opacity = '0.6'}
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          })()}
          <div className="modal-form">
            {/* GENERAL INFORMATION */}
            <div className="form-card">
              <h3 className="form-card-title">General Information</h3>
              <div className="form-field">
                <label>
                  Product Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (fieldErrors.name) setFieldErrors(prev => ({ ...prev, name: '' }));
                  }}
                  placeholder="Enter book title"
                  maxLength={255}
                  style={fieldErrors.name ? { borderColor: '#ef4444' } : {}}
                />
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
              </div>
              <div className="form-field">
                <label>Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter book description..."
                  rows={3}
                />
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label>
                    Price (VND) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => {
                      setFormData({ ...formData, price: e.target.value === '' ? '' as any : Number(e.target.value) });
                      if (fieldErrors.price) setFieldErrors(prev => ({ ...prev, price: '' }));
                    }}
                    onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                    placeholder="Enter price"
                    min={0}
                    style={fieldErrors.price ? { borderColor: '#ef4444' } : {}}
                  />
                  {fieldErrors.price && <span className="field-error">{fieldErrors.price}</span>}
                </div>
                <div className="form-field">
                  <label>
                    Stock Quantity <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.stockQuantity}
                    onChange={(e) => {
                      setFormData({ ...formData, stockQuantity: e.target.value === '' ? '' as any : Number(e.target.value) });
                      if (fieldErrors.stock) setFieldErrors(prev => ({ ...prev, stock: '' }));
                    }}
                    onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                    placeholder="Enter stock quantity"
                    min={0}
                    style={fieldErrors.stock ? { borderColor: '#ef4444' } : {}}
                  />
                  {fieldErrors.stock && <span className="field-error">{fieldErrors.stock}</span>}
                </div>
              </div>
              <SearchableDropdown
                label="Manufacturer"
                value={formData.manufacturerName}
                onChange={(value, item) => {
                  setFormData({
                    ...formData,
                    manufacturerName: value,
                    manufacturerId: item?.id ?? null,
                  });
                  if (fieldErrors.manufacturer) setFieldErrors(prev => ({ ...prev, manufacturer: '' }));
                }}
                items={manufacturers.map((m) => ({ id: m.id, title: m.name, subtitle: m.address }))}
                placeholder="Search manufacturers..."
                required
                entityType="Manufacturer"
                onCreateClick={(name) => {
                  setNewManufacturer(prev => ({ ...prev, companyName: name }));
                  setCreateManufacturerDialog({ isOpen: true, name });
                }}
                isCreating={isCreatingManufacturer}
                createdEntity={createdManufacturer}
              />
              {fieldErrors.manufacturer && <span className="field-error">{fieldErrors.manufacturer}</span>}
            </div>

            {/* BOOK DETAILS */}
            <div className="form-card">
              <h3 className="form-card-title">Book Details</h3>
              <div className="form-row">
                <div className="form-field">
                  <label>ISBN <span style={{ color: '#ef4444' }}>*</span></label>
                  <div style={{ position: 'relative' }}>
                    <span
                      style={{
                        position: 'absolute',
                        left: 12,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                        pointerEvents: 'none',
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      value={formData.isbn}
                      onChange={(e) => {
                        setFormData({ ...formData, isbn: e.target.value });
                        if (fieldErrors.isbn) setFieldErrors(prev => ({ ...prev, isbn: '' }));
                      }}
                      placeholder="Enter ISBN (e.g., 978-3-16-148410-0)"
                      style={{ paddingLeft: 36, ...(fieldErrors.isbn ? { borderColor: '#ef4444' } : {}) }}
                      maxLength={20}
                    />
                  </div>
                  {fieldErrors.isbn && <span className="field-error">{fieldErrors.isbn}</span>}
                </div>
                <div className="form-field">
                  <label>Publication Date <span style={{ color: '#ef4444' }}>*</span></label>
                  <div style={{ position: 'relative' }}>
                    <span
                      style={{
                        position: 'absolute',
                        left: 12,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                        pointerEvents: 'none',
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </span>
                    <input
                      type="date"
                      value={formData.publicationDate}
                      onChange={(e) => {
                        setFormData({ ...formData, publicationDate: e.target.value });
                        if (fieldErrors.publicationDate) setFieldErrors(prev => ({ ...prev, publicationDate: '' }));
                      }}
                      style={{ paddingLeft: 36, ...(fieldErrors.publicationDate ? { borderColor: '#ef4444' } : {}) }}
                    />
                  </div>
                  {fieldErrors.publicationDate && <span className="field-error">{fieldErrors.publicationDate}</span>}
                </div>
              </div>

              <SearchableDropdown
                label="Publisher"
                value={formData.publisherName}
                onChange={(value, item) => {
                  setFormData({
                    ...formData,
                    publisherName: value,
                    publisherId: item?.id ?? null,
                  });
                  if (fieldErrors.publisher) setFieldErrors(prev => ({ ...prev, publisher: '' }));
                }}
                items={publishers.map((p) => ({ id: p.id, title: p.name, subtitle: p.location }))}
                placeholder="Search or create publisher..."
                required
                entityType="Publisher"
                onCreateClick={(name) => {
                  setNewPublisher(prev => ({ ...prev, name: name }));
                  setCreatePublisherDialog({ isOpen: true, name });
                }}
                isCreating={isCreatingPublisher}
                createdEntity={createdPublisher}
              />
              {fieldErrors.publisher && <span className="field-error">{fieldErrors.publisher}</span>}

              <MultiSelectDropdown
                label="Authors"
                selectedItems={selectedAuthors}
                onChange={(authors) => {
                  setSelectedAuthors(authors);
                  if (fieldErrors.authors) setFieldErrors(prev => ({ ...prev, authors: '' }));
                }}
                items={authors.map((a) => ({ id: a.id, title: a.name, subtitle: a.bio }))}
                placeholder="Search or add authors..."
                required
                entityType="Author"
                onCreateClick={(name) => setCreateAuthorDialog({ isOpen: true, name })}
                pendingCreates={authorPendingCreates}
              />
              {fieldErrors.authors && <span className="field-error">{fieldErrors.authors}</span>}

              <div className="form-field">
                <label>Edition</label>
                <input
                  type="text"
                  value={formData.edition}
                  onChange={(e) => setFormData({ ...formData, edition: e.target.value })}
                  placeholder="e.g., First Edition, Revised"
                  maxLength={50}
                />
              </div>

              <CategoryTags
                selectedCategories={formData.categories}
                onChange={(cats) => {
                  setFormData({ ...formData, categories: cats });
                  if (fieldErrors.categories) setFieldErrors(prev => ({ ...prev, categories: '' }));
                }}
                categories={categories}
              />
              {fieldErrors.categories && <span className="field-error">{fieldErrors.categories}</span>}
            </div>

            {/* FORMAT SPECIFICATIONS */}
            <div className="form-card">
              <h3 className="form-card-title">Format Specifications <span style={{ color: '#ef4444' }}>*</span></h3>
              {fieldErrors.format && <span className="field-error" style={{ marginBottom: 8, display: 'block' }}>{fieldErrors.format}</span>}
              <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 12px 0' }}>At least one format must be selected</p>
              <div className="format-tabs">
                <button
                  type="button"
                  className={`format-tab ${formatTab === 'hardcopy' ? 'active' : ''}`}
                  onClick={() => setFormatTab('hardcopy')}
                >
                  Hardcopy {formData.isHardcopy && <span style={{ color: '#22c55e' }}>✓</span>}
                </button>
                <button
                  type="button"
                  className={`format-tab ${formatTab === 'softcopy' ? 'active' : ''}`}
                  onClick={() => setFormatTab('softcopy')}
                >
                  Softcopy {formData.hasSoftcopy && <span style={{ color: '#22c55e' }}>✓</span>}
                </button>
              </div>

              {formatTab === 'hardcopy' && (
                <div className="format-content">
                  <div className="form-field">
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={formData.isHardcopy}
                        onChange={(e) => setFormData({ ...formData, isHardcopy: e.target.checked })}
                      />
                      Enable Hardcopy Format
                    </label>
                  </div>
                  {formData.isHardcopy && (
                    <>
                      <div className="form-field">
                        <label>Print Edition <span style={{ color: '#ef4444' }}>*</span></label>
                        <input
                          type="text"
                          value={formData.hardcopyPrintEdition}
                          onChange={(e) => {
                            setFormData({ ...formData, hardcopyPrintEdition: e.target.value });
                            if (fieldErrors.hardcopyPrintEdition) setFieldErrors(prev => ({ ...prev, hardcopyPrintEdition: '' }));
                          }}
                          placeholder="e.g., Paperback, Hardcover"
                          maxLength={100}
                          style={fieldErrors.hardcopyPrintEdition ? { borderColor: '#ef4444' } : {}}
                        />
                        {fieldErrors.hardcopyPrintEdition && <span className="field-error">{fieldErrors.hardcopyPrintEdition}</span>}
                      </div>
                      <div className="form-row">
                        <div className="form-field">
                          <label>Size <span style={{ color: '#ef4444' }}>*</span></label>
                          <input
                            type="text"
                            value={formData.hardcopySize}
                            onChange={(e) => {
                              setFormData({ ...formData, hardcopySize: e.target.value });
                              if (fieldErrors.hardcopySize) setFieldErrors(prev => ({ ...prev, hardcopySize: '' }));
                            }}
                            placeholder="e.g., 6x9 inches"
                            maxLength={50}
                            style={fieldErrors.hardcopySize ? { borderColor: '#ef4444' } : {}}
                          />
                          {fieldErrors.hardcopySize && <span className="field-error">{fieldErrors.hardcopySize}</span>}
                        </div>
                        <div className="form-field">
                          <label>Binding Type <span style={{ color: '#ef4444' }}>*</span></label>
                          <select
                            value={formData.hardcopyBinding}
                            onChange={(e) => {
                              setFormData({ ...formData, hardcopyBinding: e.target.value });
                              if (fieldErrors.hardcopyBinding) setFieldErrors(prev => ({ ...prev, hardcopyBinding: '' }));
                            }}
                            style={fieldErrors.hardcopyBinding ? { borderColor: '#ef4444' } : {}}
                          >
                            <option value="">Select binding type</option>
                            <option value="Perfect">Perfect Binding</option>
                            <option value="Saddle">Saddle Stitch</option>
                            <option value="Case">Case Binding</option>
                            <option value="Spiral">Spiral Binding</option>
                          </select>
                          {fieldErrors.hardcopyBinding && <span className="field-error">{fieldErrors.hardcopyBinding}</span>}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {formatTab === 'softcopy' && (
                <div className="format-content">
                  <div className="form-field">
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={formData.hasSoftcopy}
                        onChange={(e) => setFormData({ ...formData, hasSoftcopy: e.target.checked })}
                      />
                      Enable Softcopy Format
                    </label>
                  </div>
                  {formData.hasSoftcopy && (
                    <>
                      <div className="form-field">
                        <label>File Format <span style={{ color: '#ef4444' }}>*</span></label>
                        <select
                          value={formData.softcopyFileFormat}
                          onChange={(e) => {
                            setFormData({ ...formData, softcopyFileFormat: e.target.value });
                            if (fieldErrors.softcopyFileFormat) setFieldErrors(prev => ({ ...prev, softcopyFileFormat: '' }));
                          }}
                          style={fieldErrors.softcopyFileFormat ? { borderColor: '#ef4444' } : {}}
                        >
                          <option value="">Select file format</option>
                          <option value="PDF">PDF</option>
                          <option value="EPUB">EPUB</option>
                        </select>
                        {fieldErrors.softcopyFileFormat && <span className="field-error">{fieldErrors.softcopyFileFormat}</span>}
                      </div>
                      <div className="form-field">
                        <label>License Key / DRM <span style={{ color: '#ef4444' }}>*</span></label>
                        <input
                          type="text"
                          value={formData.softcopyLicenseKey}
                          onChange={(e) => {
                            setFormData({ ...formData, softcopyLicenseKey: e.target.value });
                            if (fieldErrors.softcopyLicenseKey) setFieldErrors(prev => ({ ...prev, softcopyLicenseKey: '' }));
                          }}
                          placeholder="Enter license key or DRM info"
                          maxLength={100}
                          style={fieldErrors.softcopyLicenseKey ? { borderColor: '#ef4444' } : {}}
                        />
                        {fieldErrors.softcopyLicenseKey && <span className="field-error">{fieldErrors.softcopyLicenseKey}</span>}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        )}

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit}>
            {mode === 'edit' ? 'Save Changes' : 'Add Book'}
          </button>
        </div>
      </div>

      {/* Manufacturer Mini-Dialog */}
      <MiniDialog
        isOpen={createManufacturerDialog.isOpen}
        title="Create New Manufacturer"
        onClose={() => {
          setCreateManufacturerDialog({ isOpen: false, name: '' });
          setNewManufacturer({ taxIdNumber: '', companyName: '', address: '', website: '', phoneNo: '' });
        }}
        onSubmit={handleCreateManufacturer}
        isSubmitting={isCreatingManufacturer}
      >
        <MiniField
          label="Tax ID Number"
          value={newManufacturer.taxIdNumber}
          onChange={(v) => setNewManufacturer(prev => ({ ...prev, taxIdNumber: v }))}
          placeholder="Enter tax ID"
          required
        />
        <MiniField
          label="Company Name"
          value={newManufacturer.companyName || createManufacturerDialog.name}
          onChange={(v) => setNewManufacturer(prev => ({ ...prev, companyName: v }))}
          placeholder="Enter company name"
          required
        />
        <MiniField
          label="Address"
          value={newManufacturer.address}
          onChange={(v) => setNewManufacturer(prev => ({ ...prev, address: v }))}
          placeholder="Enter address"
          required
        />
        <MiniField
          label="Website"
          value={newManufacturer.website}
          onChange={(v) => setNewManufacturer(prev => ({ ...prev, website: v }))}
          placeholder="https://..."
        />
        <MiniField
          label="Phone Number"
          value={newManufacturer.phoneNo}
          onChange={(v) => setNewManufacturer(prev => ({ ...prev, phoneNo: v }))}
          placeholder="Enter phone number"
          required
        />
      </MiniDialog>

      {/* Publisher Mini-Dialog */}
      <MiniDialog
        isOpen={createPublisherDialog.isOpen}
        title="Create New Publisher"
        onClose={() => {
          setCreatePublisherDialog({ isOpen: false, name: '' });
          setNewPublisher({ name: '', address: '', website: '', specialization: '' });
        }}
        onSubmit={handleCreatePublisher}
        isSubmitting={isCreatingPublisher}
      >
        <MiniField
          label="Publisher Name"
          value={newPublisher.name || createPublisherDialog.name}
          onChange={(v) => setNewPublisher(prev => ({ ...prev, name: v }))}
          placeholder="Enter publisher name"
          required
        />
        <MiniField
          label="Address"
          value={newPublisher.address}
          onChange={(v) => setNewPublisher(prev => ({ ...prev, address: v }))}
          placeholder="Enter address"
          required
        />
        <MiniField
          label="Website"
          value={newPublisher.website}
          onChange={(v) => setNewPublisher(prev => ({ ...prev, website: v }))}
          placeholder="https://..."
        />
        <MiniField
          label="Specialization"
          value={newPublisher.specialization}
          onChange={(v) => setNewPublisher(prev => ({ ...prev, specialization: v }))}
          placeholder="e.g., Fiction, Technical Books"
        />
      </MiniDialog>

      {/* Author Mini-Dialog */}
      <MiniDialog
        isOpen={createAuthorDialog.isOpen}
        title="Create New Author"
        onClose={() => {
          setCreateAuthorDialog({ isOpen: false, name: '' });
          setNewAuthor({ fullName: '', biography: '', genre: '' });
        }}
        onSubmit={handleCreateAuthor}
        isSubmitting={isCreatingAuthor}
      >
        <MiniField
          label="Full Name"
          value={newAuthor.fullName || createAuthorDialog.name}
          onChange={(v) => setNewAuthor(prev => ({ ...prev, fullName: v }))}
          placeholder="Enter author's full name"
          required
        />
        <MiniField
          label="Biography"
          value={newAuthor.biography}
          onChange={(v) => setNewAuthor(prev => ({ ...prev, biography: v }))}
          placeholder="Short bio (optional)"
          multiline
        />
        <MiniField
          label="Genre"
          value={newAuthor.genre}
          onChange={(v) => setNewAuthor(prev => ({ ...prev, genre: v }))}
          placeholder="e.g., Fiction, Science"
        />
      </MiniDialog>

      <style>{`
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.6);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2000;
          padding: 20px;
        }

        .modal-container {
          background: #fff;
          border-radius: 16px;
          width: 100%;
          max-width: 800px;
          max-height: calc(100vh - 40px);
          height: calc(100vh - 40px);
          display: flex;
          flex-direction: column;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          min-height: 0;
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
          border-bottom: 1px solid var(--border-color);
          flex-shrink: 0;
        }

        .modal-header h2 {
          margin: 0;
          font-size: 20px;
          font-weight: 600;
        }

        .modal-close {
          background: none;
          border: none;
          font-size: 28px;
          color: #64748b;
          cursor: pointer;
          line-height: 1;
          padding: 0;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          transition: background 0.2s;
        }

        .modal-close:hover {
          background: #f1f5f9;
          color: #0f172a;
        }

        .modal-body {
          flex: 1 1 0;
          overflow-y: auto;
          padding: 24px;
          min-height: 0;
        }

        .modal-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-card {
          background: #f8fafc;
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 20px;
        }

        .form-card-title {
          margin: 0 0 16px 0;
          font-size: 14px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #475569;
          display: flex;
          align-items: center;
        }

        .form-field {
          margin-bottom: 16px;
        }

        .form-field:last-child {
          margin-bottom: 0;
        }

        .form-field label {
          display: block;
          font-size: 13px;
          font-weight: 500;
          color: #334155;
          margin-bottom: 6px;
        }

        .form-field input[type="text"],
        .form-field input[type="number"],
        .form-field input[type="date"],
        .form-field textarea,
        .form-field select {
          width: 100%;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 10px 14px;
          font-size: 14px;
          background: #fff;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .form-field input:focus,
        .form-field textarea:focus,
        .form-field select:focus {
          outline: none;
          border-color: var(--brand-blue);
          box-shadow: 0 0 0 3px rgba(9, 165, 240, 0.15);
        }

        .form-field textarea {
          resize: vertical;
          min-height: 80px;
        }

        .field-error {
          display: block;
          color: #ef4444;
          font-size: 12px;
          margin-top: 4px;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .checkbox-field label {
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          font-weight: 400;
        }

        .checkbox-field input[type="checkbox"] {
          width: 18px;
          height: 18px;
          accent-color: var(--brand-blue);
        }

        /* Dropdown styles */
        .dropdown-menu {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: #fff;
          border: 1px solid var(--border-color);
          border-radius: 8px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.12);
          max-height: 240px;
          overflow-y: auto;
          z-index: 100;
          margin-top: 4px;
        }

        .dropdown-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          cursor: pointer;
          transition: background 0.15s;
        }

        .dropdown-item:hover {
          background: #f1f5f9;
        }

        .dropdown-item-content {
          flex: 1;
        }

        .dropdown-item-title {
          font-size: 14px;
          font-weight: 500;
          color: #0f172a;
        }

        .dropdown-item-subtitle {
          font-size: 12px;
          color: #64748b;
          margin-top: 2px;
        }

        .dropdown-item-badge {
          background: #e2e8f0;
          color: #475569;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
        }

        .dropdown-item-create {
          border-top: 1px solid var(--border-color);
        }

        .dropdown-item-empty {
          padding: 12px 14px;
          color: #94a3b8;
          font-size: 13px;
          text-align: center;
        }

        /* Multi-select styles */
        .multi-select-container {
          position: relative;
        }

        .multi-select-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          padding: 8px;
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          min-height: 42px;
          cursor: text;
        }

        .multi-select-pills:focus-within {
          border-color: var(--brand-blue);
          box-shadow: 0 0 0 3px rgba(9, 165, 240, 0.15);
        }

        .pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: #e0f2fe;
          color: #0369a1;
          padding: 4px 8px;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 500;
        }

        .pill-remove {
          background: none;
          border: none;
          color: #0369a1;
          cursor: pointer;
          font-size: 16px;
          line-height: 1;
          padding: 0;
          margin-left: 2px;
        }

        .pill-remove:hover {
          color: #ef4444;
        }

        .multi-select-input {
          flex: 1;
          min-width: 100px;
          border: none !important;
          padding: 4px !important;
          outline: none !important;
          box-shadow: none !important;
        }

        /* Category tags */
        .category-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .category-tag {
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          color: #475569;
          padding: 6px 14px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }

        .category-tag:hover {
          border-color: var(--brand-blue);
          color: var(--brand-blue);
        }

        .category-tag.active {
          background: var(--brand-blue);
          border-color: var(--brand-blue);
          color: #fff;
        }

        /* Format tabs */
        .format-tabs {
          display: flex;
          gap: 8px;
          margin-bottom: 16px;
        }

        .format-tab {
          flex: 1;
          padding: 10px 16px;
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #64748b;
          cursor: pointer;
          transition: all 0.2s;
        }

        .format-tab:hover {
          border-color: var(--brand-blue);
          color: var(--brand-blue);
        }

        .format-tab.active {
          background: var(--brand-blue);
          border-color: var(--brand-blue);
          color: #fff;
        }

        .format-content {
          padding-top: 8px;
        }

        /* Help card */
        .help-card {
          background: #eff6ff;
          border-color: #bfdbfe;
        }

        .help-card .form-card-title {
          color: #1e40af;
        }

        .help-text {
          margin: 0;
          font-size: 13px;
          color: #1e40af;
          line-height: 1.6;
        }

        .modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          padding: 16px 24px;
          border-top: 1px solid var(--border-color);
          background: #f8fafc;
          border-radius: 0 0 16px 16px;
          flex-shrink: 0;
        }
      `}</style>
    </div>,
    document.body
  );
};

export type { BookFormData };
export default AddBookModal;
