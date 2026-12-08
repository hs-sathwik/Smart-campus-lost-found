import { useState } from 'react';
import { Code2, Cpu, Layers, MousePointerClick, Terminal } from 'lucide-react';

const PARADIGMS = [
  {
    id: 'imperative',
    title: 'A. Imperative Programming',
    subtitle: 'Step-by-step control flow, loops, conditionals, and sequential state orchestration',
    icon: Terminal,
    badge: 'src/utils/imperative.js',
    explanation:
      'Imperative programming expresses how a task executes step by step using explicit sequencing, loops, early returns, and conditional state transitions. In our Smart Campus Lost-and-Found System, multi-stage item reporting and batch admin status updates follow imperative workflows so every failure stage (validation, image check, duplicate detection, upload, persistence) is cleanly trapped and reported.',
    code: `// Excerpt from src/utils/imperative.js
export async function submitItemReportWorkflow({
  formData, imageFile, userId, checkDuplicatesFn,
  uploadImageFn, createReportFn, allowDuplicateOverride = false,
}) {
  const stepsCompleted = [];

  // Step 1: Imperatively validate form fields
  const fieldErrors = validateItemForm(formData);
  const errorKeys = Object.keys(fieldErrors);
  if (errorKeys.length > 0) {
    return { ok: false, stage: 'validation', fieldErrors };
  }
  stepsCompleted.push('validation');

  // Step 2: Check for duplicate reports using an explicit loop
  if (!allowDuplicateOverride && checkDuplicatesFn) {
    const duplicates = await checkDuplicatesFn(formData);
    for (let i = 0; i < duplicates.length; i += 1) {
      if (duplicates[i].similarity >= 0.55) {
        return { ok: false, stage: 'duplicate_warning', duplicates };
      }
    }
  }
  stepsCompleted.push('duplicate_check');

  // Step 3: Upload photograph & persist report
  const uploadedUrl = imageFile ? await uploadImageFn(imageFile, userId) : '';
  const result = await createReportFn({ ...formData, image_url: uploadedUrl });
  return { ok: true, stage: 'completed', stepsCompleted, item: result.item };
}`,
  },
  {
    id: 'oop',
    title: 'B. Object-Oriented Programming (OOP)',
    subtitle: 'Encapsulation, inheritance, and polymorphism via domain entity classes',
    icon: Layers,
    badge: 'src/models/User.js, CampusItem.js, ClaimRequest.js',
    explanation:
      'Object-Oriented Programming models real-world campus entities as cohesive classes with ES2022 private fields (#), getters, inheritance hierarchies, and polymorphic behavior. BaseEntity provides shared identity & timestamp encapsulation; User encapsulates role permissions (isAdmin(), canModerate()); LostItem and FoundItem extend CampusItem to customize labels and actions polymorphically; ClaimRequest encapsulates claim verification state.',
    code: `// Excerpt from src/models/CampusItem.js & src/models/User.js
export class CampusItem extends BaseEntity {
  #userId;
  #title;
  #status;

  constructor(data = {}) {
    super(data);
    this.#userId = data.user_id;
    this.#title = data.title || '';
    this.#status = (data.status || 'pending').toLowerCase();
  }

  isEditableBy(user) {
    if (!user) return false;
    if (user.isAdmin()) return true;
    return user.id === this.#userId && ['pending', 'approved'].includes(this.#status);
  }
}

export class LostItem extends CampusItem {
  getTypeLabel() { return 'Lost Item'; }
  getDateLabel() { return 'Lost On'; }
  getActionLabel() { return 'Report That I Found This'; }
}

export class FoundItem extends CampusItem {
  getTypeLabel() { return 'Found Item'; }
  getDateLabel() { return 'Found On'; }
  getActionLabel() { return 'Request to Claim'; }
}`,
  },
  {
    id: 'functional',
    title: 'C. Functional Programming',
    subtitle: 'Pure functions, immutability, map/filter/reduce pipelines, and composable validators',
    icon: Cpu,
    badge: 'src/utils/functional.js & src/utils/validators.js',
    explanation:
      'Functional programming emphasizes pure functions without side effects or data mutation. Our Browse Items filter pipeline, analytics aggregations, similarity scoring, and form validators are implemented as pure functions using map(), filter(), reduce(), and higher-order function composition (composeValidators). Calling filterItems() or sortItems() always returns a brand-new array.',
    code: `// Excerpt from src/utils/functional.js & src/utils/validators.js
export const filterItems = (items = [], filters = {}) => {
  const query = (filters.searchQuery || '').trim().toLowerCase();
  return items
    .filter((item) => (filters.itemType === 'all' ? true : item.item_type === filters.itemType))
    .filter((item) => (filters.categoryId === 'all' ? true : item.category_id === filters.categoryId))
    .filter((item) => (!query ? true :
      [item.title, item.description, item.location].join(' ').toLowerCase().includes(query)
    ));
};

export const computeItemStats = (items = []) =>
  items.reduce(
    (acc, item) => ({
      total: acc.total + 1,
      lost: acc.lost + (item.item_type === 'lost' ? 1 : 0),
      found: acc.found + (item.item_type === 'found' ? 1 : 0),
      recovered: acc.recovered + (item.status === 'recovered' ? 1 : 0),
    }),
    { total: 0, lost: 0, found: 0, recovered: 0 }
  );

export const composeValidators = (...validators) => (value) =>
  validators.reduce((error, validate) => error || validate(value), null);`,
  },
  {
    id: 'event_driven',
    title: 'D. Event-Driven Programming',
    subtitle: 'Reactive UI events, auth state listeners, file upload events, and timers',
    icon: MousePointerClick,
    badge: 'src/context/AuthContext.jsx & src/hooks/useNotifications.js',
    explanation:
      'Event-driven programming reacts asynchronously to user interactions and external system events. Our React interface binds handlers to button clicks, form submissions, debounced search input changes, drag-and-drop image file uploads, cross-tab sign-in events (storage), and timer and window-focus events that refresh notifications.',
    code: `// Excerpt from src/context/AuthContext.jsx & src/hooks/useNotifications.js
// 1. Cross-tab authentication event listener
useEffect(() => {
  const handleStorage = () => loadProfile();
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}, [loadProfile]);

// 2. Timer and focus events keep notifications fresh
const timer = setInterval(poll, 15000);
window.addEventListener('focus', poll);`,
  },
];

export default function ParadigmsPage() {
  const [selectedId, setSelectedId] = useState('imperative');
  const active = PARADIGMS.find((p) => p.id === selectedId) || PARADIGMS[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-campus-50 px-3.5 py-1 text-xs font-semibold text-campus-700">
          <Code2 className="h-4 w-4" /> Software Architecture Documentation
        </div>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
          Multiple Programming Paradigms in Action
        </h1>
        <p className="mt-2 text-base text-slate-600">
          This system intentionally combines Imperative, Object-Oriented, Functional, and Event-Driven programming paradigms—each applied where it brings maximum clarity, safety, and maintainability.
        </p>
      </div>

      {/* Interactive Paradigm Selector */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PARADIGMS.map((p) => {
          const Icon = p.icon;
          const isSelected = p.id === selectedId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                isSelected
                  ? 'border-campus-600 bg-campus-600 text-white shadow-card-hover'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-campus-300'
              }`}
            >
              <Icon
                className={`mb-2 h-5 w-5 ${isSelected ? 'text-white' : 'text-campus-600'}`}
              />
              <span className="text-sm font-bold">{p.title}</span>
              <span
                className={`mt-1 text-xs ${
                  isSelected ? 'text-campus-100' : 'text-slate-500'
                }`}
              >
                {p.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Focused Paradigm Panel */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-100 p-6 sm:p-8">
          <span className="inline-block rounded-lg bg-campus-50 px-2.5 py-1 font-mono text-xs font-semibold text-campus-700">
            {active.badge}
          </span>
          <h2 className="mt-3 text-2xl font-bold text-slate-900">{active.title}</h2>
          <p className="mt-1 text-sm font-medium text-campus-600">{active.subtitle}</p>
          <p className="mt-4 leading-relaxed text-slate-600">{active.explanation}</p>
        </div>

        <div className="bg-slate-950 p-6">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
            <span>Production Source Code Excerpt</span>
            <span className="font-mono">JavaScript (ES6+)</span>
          </div>
          <pre className="overflow-x-auto text-xs leading-relaxed text-slate-100 sm:text-sm">
            <code>{active.code}</code>
          </pre>
        </div>
      </div>

      {/* Architectural Summary Matrix */}
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {PARADIGMS.map((p) => (
          <div key={p.id} className="card-surface p-5">
            <h3 className="text-sm font-bold text-slate-900">{p.title}</h3>
            <p className="mt-1 text-xs font-medium text-campus-600">{p.badge}</p>
            <p className="mt-2 text-sm text-slate-600">{p.subtitle}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
