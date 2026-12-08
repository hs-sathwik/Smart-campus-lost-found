import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-campus-700 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Smart Campus Lost-and-Found System
                </p>
                <p className="text-xs text-slate-500">
                  University Property Recovery &amp; Verification Portal
                </p>
              </div>
            </div>
            <p className="mt-3 max-w-md text-sm text-slate-600">
              Connecting students, faculty, and campus security to reunite misplaced belongings with their rightful owners through verified claim workflows.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-campus-50 px-3 py-1.5 text-xs font-medium text-campus-700">
              <ShieldCheck className="h-4 w-4" />
              <span>Protected by Role-Based Access Control &amp; Admin Verification</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Campus Portal
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link to="/browse" className="hover:text-campus-600">Browse Lost &amp; Found</Link></li>
              <li><Link to="/report-lost" className="hover:text-campus-600">Report Lost Item</Link></li>
              <li><Link to="/report-found" className="hover:text-campus-600">Report Found Item</Link></li>
              <li><Link to="/dashboard" className="hover:text-campus-600">My Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Resources
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link to="/paradigms" className="hover:text-campus-600">Programming Paradigms</Link></li>
              <li><Link to="/about" className="hover:text-campus-600">About &amp; Policies</Link></li>
              <li><Link to="/contact" className="hover:text-campus-600">Contact &amp; FAQ</Link></li>
              <li><Link to="/auth" className="hover:text-campus-600">Sign In / Register</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Smart Campus Lost-and-Found System. All rights reserved.</p>
          <p>Built with React, Vite, Tailwind CSS, Node.js &amp; SQLite</p>
        </div>
      </div>
    </footer>
  );
}
