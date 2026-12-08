import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading campus data...', fullHeight = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-slate-500 ${
        fullHeight ? 'min-h-[50vh]' : 'py-12'
      }`}
    >
      <Loader2 className="h-8 w-8 animate-spin text-campus-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
