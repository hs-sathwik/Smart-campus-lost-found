import { PackageCheck } from 'lucide-react';
import ReportItemForm from '../components/ReportItemForm.jsx';

export default function ReportFoundPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <PackageCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Report a Found Item</h1>
          <p className="mt-1 text-sm text-slate-600">
            Log an item you discovered on campus. Keep private identifying details confidential so administrators can verify the true owner.
          </p>
        </div>
      </div>

      <ReportItemForm itemType="found" />
    </div>
  );
}
