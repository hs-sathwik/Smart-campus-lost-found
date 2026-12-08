import { useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { submitContactMessage } from '../services/contactService.js';

const FAQS = [
  {
    q: 'How long does it take for my lost or found report to appear publicly?',
    a: 'All new submissions are reviewed by a campus administrator to prevent duplicate or fraudulent listings. Approvals typically occur within a few hours during campus office hours.',
  },
  {
    q: 'How do I prove an item belongs to me?',
    a: 'Click "Request to Claim" on the item detail page and enter specific non-public details such as serial numbers, lockscreen wallpapers, contents inside a backpack, or unique markings.',
  },
  {
    q: 'Can I edit or delete a report after submitting it?',
    a: 'Yes! Visit My Reports in your dashboard to edit or delete your reports as long as they have not already been marked as recovered.',
  },
  {
    q: 'What should I do if I spot a suspicious or fake listing?',
    a: 'Open the item page and click "Report Fraudulent or Suspicious Listing." Administrators immediately receive flagged reports in their moderation queue.',
  },
];

export default function ContactPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: profile?.full_name || '',
    email: profile?.email || '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || form.message.trim().length < 10) {
      showToast('Please fill in all fields (message at least 10 characters).', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        ...form,
        user_id: profile?.id || null,
      });
      showToast('Inquiry sent! Campus Lost & Found support will respond shortly.', 'success');
      setForm((prev) => ({ ...prev, subject: '', message: '' }));
    } catch (err) {
      showToast(err.message || 'Unable to send message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900">Contact &amp; Support</h1>
        <p className="mt-2 text-sm text-slate-600">
          Reach out to the Campus Lost &amp; Found Office or explore answers to common questions.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Contact Info + Form */}
        <div className="space-y-6 lg:col-span-3">
          <form onSubmit={handleSubmit} className="card-surface space-y-4 p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900">Send a Message</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Your Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Full name"
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="name@university.edu"
                  className="input-field"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Subject</label>
              <input
                type="text"
                value={form.subject}
                onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                placeholder="Claim pickup question, urgent ID replacement, feedback..."
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Message</label>
              <textarea
                rows={4}
                value={form.message}
                onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                placeholder="How can campus administration help you?"
                className="input-field"
                required
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" /> Send Inquiry
                </>
              )}
            </button>
          </form>
        </div>

        {/* Desk Details & FAQ */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card-surface space-y-3 p-6">
            <h2 className="text-base font-bold text-slate-900">Campus Recovery Desk</h2>
            <div className="flex items-start gap-3 text-sm text-slate-600">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-campus-600" />
              <span>Student Union Building, Ground Floor Security Desk (Room 102)</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-600">
              <Phone className="h-4 w-4 shrink-0 text-campus-600" />
              <span>Campus Ext. 4400 (Mon–Fri, 8:00 AM – 6:00 PM)</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-600">
              <Mail className="h-4 w-4 shrink-0 text-campus-600" />
              <span>lostandfound@university.edu</span>
            </div>
          </div>

          <div className="card-surface p-6">
            <h2 className="mb-4 text-base font-bold text-slate-900">
              Frequently Asked Questions
            </h2>
            <div className="space-y-2">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="rounded-xl border border-slate-100 bg-slate-50/60">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold text-slate-800"
                    >
                      <span>{faq.q}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="border-t border-slate-100 px-4 py-3 text-xs leading-relaxed text-slate-600">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
