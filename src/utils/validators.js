/**
 * Reusable Functional Validation Utilities
 * Pure validator functions returning null on success or an error string on failure.
 */

export const required = (label) => (value) =>
  value && String(value).trim().length > 0 ? null : `${label} is required.`;

export const minLength = (label, min) => (value) =>
  String(value || '').trim().length >= min
    ? null
    : `${label} must be at least ${min} characters.`;

export const maxLength = (label, max) => (value) =>
  String(value || '').trim().length <= max
    ? null
    : `${label} must be under ${max} characters.`;

export const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim())
    ? null
    : 'Please enter a valid email address.';

export const isStrongPassword = (value) => {
  const pwd = String(value || '');
  if (pwd.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(pwd) || !/[0-9]/.test(pwd)) {
    return 'Password must include both letters and numbers.';
  }
  return null;
};

/**
 * Higher-order function composing multiple validators for a single field.
 */
export const composeValidators =
  (...validators) =>
  (value) =>
    validators.reduce((error, validate) => error || validate(value), null);

export const validateImageFile = (file) => {
  if (!file) return null;
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const maxBytes = 5 * 1024 * 1024; // 5MB

  if (!allowedTypes.includes(file.type)) {
    return 'Only JPG, PNG, WebP, or GIF images are allowed.';
  }
  if (file.size > maxBytes) {
    return 'Image file size must be 5 MB or less.';
  }
  return null;
};

export const validateItemForm = (form) => {
  const rules = {
    title: composeValidators(required('Item name'), minLength('Item name', 3), maxLength('Item name', 140)),
    category_id: required('Category'),
    description: composeValidators(required('Description'), minLength('Description', 10)),
    event_date: required('Date'),
    location: composeValidators(required('Location'), minLength('Location', 2)),
    contact_info: composeValidators(required('Contact information'), minLength('Contact information', 3)),
  };

  return Object.entries(rules).reduce((errors, [field, validator]) => {
    const message = validator(form[field]);
    return message ? { ...errors, [field]: message } : errors;
  }, {});
};

export const validateClaimForm = (form) => {
  const errors = {};
  const proofError = composeValidators(
    required('Ownership proof'),
    minLength('Ownership proof', 10)
  )(form.ownership_proof);
  const phoneError = composeValidators(
    required('Contact phone or email'),
    minLength('Contact phone or email', 5)
  )(form.contact_phone);

  if (proofError) errors.ownership_proof = proofError;
  if (phoneError) errors.contact_phone = phoneError;
  return errors;
};

export const validateAuthForm = (form, mode) => {
  const errors = {};
  const emailErr = composeValidators(required('Email'), isValidEmail)(form.email);
  if (emailErr) errors.email = emailErr;

  if (mode !== 'forgot') {
    const passErr =
      mode === 'register'
        ? composeValidators(required('Password'), isStrongPassword)(form.password)
        : required('Password')(form.password);
    if (passErr) errors.password = passErr;
  }

  if (mode === 'register') {
    const nameErr = composeValidators(required('Full name'), minLength('Full name', 2))(
      form.full_name
    );
    if (nameErr) errors.full_name = nameErr;
    if (!['student', 'faculty'].includes(form.role)) {
      errors.role = 'Please select Student or Faculty.';
    }
  }

  return errors;
};
