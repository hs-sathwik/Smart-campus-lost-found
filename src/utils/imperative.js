import { validateImageFile, validateItemForm } from './validators.js';

/**
 * Imperative Programming Module
 * Demonstrates explicit step-by-step procedural execution, loops, early returns,
 * and mutable state tracking during multi-stage form submissions.
 */

export async function submitItemReportWorkflow({
  formData,
  imageFile,
  userId,
  checkDuplicatesFn,
  uploadImageFn,
  createReportFn,
  allowDuplicateOverride = false,
  onStepChange,
}) {
  const stepsCompleted = [];

  // Step 1: Imperatively validate all form fields and collect ordered errors
  if (onStepChange) onStepChange('Validating submission fields...');
  const fieldErrors = validateItemForm(formData);
  const errorKeys = Object.keys(fieldErrors);

  if (errorKeys.length > 0) {
    return {
      ok: false,
      stage: 'validation',
      fieldErrors,
      message: fieldErrors[errorKeys[0]],
    };
  }
  stepsCompleted.push('validation');

  // Step 2: Validate attached image file if provided
  if (imageFile) {
    const imageError = validateImageFile(imageFile);
    if (imageError) {
      return {
        ok: false,
        stage: 'image_validation',
        fieldErrors: { image: imageError },
        message: imageError,
      };
    }
  }
  stepsCompleted.push('image_validation');

  // Step 3: Check for duplicate or matching reports unless user confirmed override
  if (!allowDuplicateOverride && checkDuplicatesFn) {
    if (onStepChange) onStepChange('Scanning campus database for duplicate reports...');
    const duplicates = await checkDuplicatesFn(formData);
    let highConfidenceFound = false;

    for (let i = 0; i < duplicates.length; i += 1) {
      if (duplicates[i].similarity >= 0.55) {
        highConfidenceFound = true;
        break;
      }
    }

    if (highConfidenceFound) {
      return {
        ok: false,
        stage: 'duplicate_warning',
        duplicates,
        message:
          'We detected a very similar existing report on campus. Review matches or confirm to submit anyway.',
      };
    }
  }
  stepsCompleted.push('duplicate_check');

  // Step 4: Upload item photograph to the local server if selected
  let uploadedImageUrl = formData.image_url || '';
  if (imageFile && uploadImageFn) {
    if (onStepChange) onStepChange('Uploading item photograph...');
    uploadedImageUrl = await uploadImageFn(imageFile, userId);
  }
  stepsCompleted.push('image_upload');

  // Step 5: Construct clean payload and persist item report
  if (onStepChange) onStepChange('Saving report to campus registry...');
  const payload = {
    title: formData.title.trim(),
    item_type: formData.item_type,
    category_id: formData.category_id,
    description: formData.description.trim(),
    identifying_details: (formData.identifying_details || '').trim(),
    location: formData.location.trim(),
    event_date: formData.event_date,
    contact_info: formData.contact_info.trim(),
    image_url: uploadedImageUrl,
  };

  const result = await createReportFn(payload);
  stepsCompleted.push('persisted');

  return {
    ok: true,
    stage: 'completed',
    stepsCompleted,
    item: result.item,
    potentialDuplicates: result.potentialDuplicates || [],
  };
}

/**
 * Imperative batch status processor using a loop and conditional counters.
 */
export async function processBatchStatusUpdate(itemIds, nextStatus, updateFn) {
  let succeeded = 0;
  let failed = 0;
  const errors = [];

  for (let i = 0; i < itemIds.length; i += 1) {
    const id = itemIds[i];
    try {
      await updateFn(id, { status: nextStatus });
      succeeded += 1;
    } catch (err) {
      failed += 1;
      errors.push({ id, error: err.message });
    }
  }

  return { succeeded, failed, errors };
}
