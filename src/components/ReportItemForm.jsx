import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import {
  checkDuplicateReports,
  createItemReport,
  fetchCategories,
  uploadItemImage,
} from '../services/itemService.js';
import { CAMPUS_LOCATIONS } from '../utils/constants.js';
import { submitItemReportWorkflow } from '../utils/imperative.js';
import ImageUploadField from './ImageUploadField.jsx';
import DuplicateWarningBanner from './DuplicateWarningBanner.jsx';

export default function ReportItemForm({ itemType = 'lost' }) {
  const isLost = itemType === 'lost';
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    title: '',
    category_id: '',
    description: '',
    identifying_details: '',
    location: '',
    event_date: new Date().toISOString().split('T')[0],
    contact_info: profile?.email || '',
    item_type: itemType,
  });

  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const [duplicateMatches, setDuplicateMatches] = useState([]);
  const [duplicateOverridePrompt, setDuplicateOverridePrompt] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusStep, setStatusStep] = useState('');

  useEffect(() => {
    fetchCategories()
      .then((cats) => {
        setCategories(cats);
        if (cats.length && !form.category_id) {
          setForm((prev) => ({ ...prev, category_id: cats[0].id }));
        }
      })
      .catch((err) => showToast(err.message, 'error'));
  }, []);

  useEffect(() => {
    if (profile?.email && !form.contact_info) {
      setForm((prev) => ({ ...prev, contact_info: profile.email }));
    }
  }, [profile]);

  const debouncedTitle = useDebounce(form.title, 450);
  const debouncedDescription = useDebounce(form.description, 500);
  const debouncedLocation = useDebounce(form.location, 450);

  // Event-driven live duplicate detection when typing item details
  useEffect(() => {
    if (debouncedTitle.trim().length < 3 && debouncedDescription.trim().length < 10) {
      setDuplicateMatches([]);
      return;
    }

    let cancelled = false;
    checkDuplicateReports({
      title: debouncedTitle,
      description: debouncedDescription,
      location: debouncedLocation,
      category_id: form.category_id,
      item_type: itemType,
    })
      .then((matches) => {
        if (!cancelled) setDuplicateMatches(matches);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [debouncedTitle, debouncedDescription, debouncedLocation, form.category_id, itemType]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleFileSelect = (file) => {
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleClearFile = () => {
    setImageFile(null);
    setPreviewUrl('');
  };

  const executeSubmission = async (allowDuplicateOverride = false) => {
    setSubmitting(true);
    setErrors({});
    setDuplicateOverridePrompt(false);

    try {
      const result = await submitItemReportWorkflow({
        formData: form,
        imageFile,
        userId: profile.id,
        checkDuplicatesFn: checkDuplicateReports,
        uploadImageFn: uploadItemImage,
        createReportFn: createItemReport,
        allowDuplicateOverride,
        onStepChange: setStatusStep,
      });

      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        if (result.stage === 'duplicate_warning') {
          setDuplicateMatches(result.duplicates || []);
          setDuplicateOverridePrompt(true);
        }
        showToast(result.message, result.stage === 'duplicate_warning' ? 'warning' : 'error');
        return;
      }

      showToast(
        `${isLost ? 'Lost' : 'Found'} item report submitted! An administrator will review and publish it shortly.`,
        'success'
      );
      navigate('/my-reports');
    } catch (err) {
      showToast(err.message || 'Unable to submit report.', 'error');
    } finally {
      setSubmitting(false);
      setStatusStep('');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    executeSubmission(false);
  };

  return (
    <form onSubmit={handleSubmit} className="card-surface space-y-6 p-6 sm:p-8" noValidate>
      <DuplicateWarningBanner
        matches={duplicateMatches}
        onOverride={
          duplicateOverridePrompt ? () => executeSubmission(true) : null
        }
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Item Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => handleFieldChange('title', e.target.value)}
            placeholder={
              isLost
                ? 'e.g., Space Gray MacBook Air 13" or Student ID Card'
                : 'e.g., Black Leather Wallet or Sony Wireless Earbuds'
            }
            className="input-field"
          />
          {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Category <span className="text-rose-500">*</span>
          </label>
          <select
            value={form.category_id}
            onChange={(e) => handleFieldChange('category_id', e.target.value)}
            className="input-field"
          >
            <option value="">Select category...</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          {errors.category_id && (
            <p className="mt-1 text-xs text-rose-600">{errors.category_id}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            {isLost ? 'Date Lost' : 'Date Found'} <span className="text-rose-500">*</span>
          </label>
          <input
            type="date"
            max={new Date().toISOString().split('T')[0]}
            value={form.event_date}
            onChange={(e) => handleFieldChange('event_date', e.target.value)}
            className="input-field"
          />
          {errors.event_date && (
            <p className="mt-1 text-xs text-rose-600">{errors.event_date}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            {isLost ? 'Last Seen Campus Location' : 'Found Location'}{' '}
            <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            list="campus-locations-list"
            value={form.location}
            onChange={(e) => handleFieldChange('location', e.target.value)}
            placeholder="e.g., Main Library - 2nd Floor"
            className="input-field"
          />
          <datalist id="campus-locations-list">
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc} value={loc} />
            ))}
          </datalist>
          {errors.location && (
            <p className="mt-1 text-xs text-rose-600">{errors.location}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Contact Information <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={form.contact_info}
            onChange={(e) => handleFieldChange('contact_info', e.target.value)}
            placeholder="University email or phone number"
            className="input-field"
          />
          {errors.contact_info && (
            <p className="mt-1 text-xs text-rose-600">{errors.contact_info}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Detailed Description <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => handleFieldChange('description', e.target.value)}
            placeholder={
              isLost
                ? 'Describe brand, color, size, stickers, or context of where it went missing...'
                : 'Describe where and how the item was found without revealing private security identifiers...'
            }
            className="input-field"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-600">{errors.description}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            {isLost
              ? 'Unique Identifying Marks (Helps verify your ownership)'
              : 'Additional Identifying Details / Handover Desk'}
          </label>
          <textarea
            rows={2}
            value={form.identifying_details}
            onChange={(e) => handleFieldChange('identifying_details', e.target.value)}
            placeholder={
              isLost
                ? 'e.g., Engravings, serial number suffix, lockscreen wallpaper, keychain attachment'
                : 'e.g., Turned in at Student Union Security Desk; ask claimant about sticker inside cover'
            }
            className="input-field"
          />
        </div>

        <div className="sm:col-span-2">
          <ImageUploadField
            previewUrl={previewUrl}
            onFileSelect={handleFileSelect}
            onClear={handleClearFile}
            error={errors.image}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>Reports are verified by campus administration before public listing.</span>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary min-w-[180px]">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{statusStep || 'Submitting...'}</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              <span>Submit {isLost ? 'Lost' : 'Found'} Report</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
