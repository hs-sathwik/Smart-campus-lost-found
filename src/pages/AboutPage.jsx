import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Lock, ShieldCheck, Users } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-campus-50 px-3 py-1 text-xs font-semibold text-campus-700">
          <BookOpen className="h-3.5 w-3.5" /> About the System
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
          Smart Campus Lost-and-Found System
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Designed for modern colleges and universities, this portal centralizes lost and found property reporting across academic halls, libraries, cafeterias, and residence facilities—replacing scattered bulletin boards and email threads with verified digital recovery workflows.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="card-surface p-6">
          <Users className="mb-3 h-6 w-6 text-campus-600" />
          <h2 className="text-base font-bold text-slate-900">Built for Every Campus Role</h2>
          <p className="mt-2 text-sm text-slate-600">
            Dedicated workflows for Students, Faculty Members, and Campus Administrators with tailored permissions and dashboards.
          </p>
        </div>

        <div className="card-surface p-6">
          <ShieldCheck className="mb-3 h-6 w-6 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">Verified Ownership</h2>
          <p className="mt-2 text-sm text-slate-600">
            Claimants submit hidden identifying details reviewed by administrators before any item is marked recovered and released.
          </p>
        </div>

        <div className="card-surface p-6">
          <Lock className="mb-3 h-6 w-6 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">Enterprise Data Security</h2>
          <p className="mt-2 text-sm text-slate-600">
            Powered by role-based access control, server-side validation on a local Node.js backend, and hashed-password authentication.
          </p>
        </div>
      </div>

      {/* System Instructions */}
      <div className="card-surface mt-8 p-6 sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">System Instructions &amp; Guidelines</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            {
              title: '1. Register with Your Campus Role',
              body: 'Create an account selecting Student or Faculty. Verify your email if confirmation is enabled.',
            },
            {
              title: '2. Report Accurate Details',
              body: 'Upload clear item photos and specify the campus building and date. Watch for automatic duplicate match alerts.',
            },
            {
              title: '3. Admin Moderation & Publishing',
              body: 'New reports enter Pending Review. Once approved by an administrator, they appear on Browse Items.',
            },
            {
              title: '4. Claim & Recover Safely',
              body: 'Submit ownership proof on matching items. You will receive real-time notifications once verified for pickup.',
            },
          ].map((step) => (
            <div key={step.title} className="flex gap-3 rounded-xl bg-slate-50 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-campus-600" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">{step.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{step.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/browse" className="btn-primary">
            Browse Active Items
          </Link>
          <Link to="/paradigms" className="btn-secondary">
            Explore Programming Paradigms
          </Link>
        </div>
      </div>
    </div>
  );
}
