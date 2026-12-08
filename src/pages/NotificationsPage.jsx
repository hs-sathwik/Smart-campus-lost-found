import { Link } from 'react-router-dom';
import { Bell, CheckCheck, RefreshCw, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../hooks/useNotifications.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function NotificationsPage() {
  const { userModel } = useAuth();
  const {
    notifications,
    unreadCount,
    loading,
    refresh,
    markAsRead,
    markAllAsRead,
  } = useNotifications(userModel?.id);

  const getTypeIcon = (type) => {
    if (type === 'approval' || type === 'recovery') {
      return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
    }
    if (type === 'rejection' || type === 'fraud') {
      return <AlertCircle className="h-5 w-5 text-rose-600" />;
    }
    return <Sparkles className="h-5 w-5 text-campus-600" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time updates on report approvals, ownership claims, and item recovery.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={refresh} className="btn-secondary py-2 text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          {unreadCount > 0 && (
            <button type="button" onClick={markAllAsRead} className="btn-primary py-2 text-xs">
              <CheckCheck className="h-3.5 w-3.5" /> Mark All Read ({unreadCount})
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Fetching campus notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Notifications about claim requests, admin approvals, and item recoveries will appear here automatically."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`card-surface flex flex-col justify-between gap-4 p-4 transition sm:flex-row sm:items-center ${
                notif.is_read ? 'bg-white' : 'border-campus-200 bg-campus-50/40'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">{getTypeIcon(notif.type)}</div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{notif.title}</h3>
                    {!notif.is_read && (
                      <span className="h-2 w-2 rounded-full bg-campus-600" title="Unread" />
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{notif.message}</p>
                  <p className="mt-1.5 text-xs text-slate-400">
                    {new Date(notif.created_at).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {notif.related_item_id && (
                  <Link
                    to={`/items/${notif.related_item_id}`}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    View Item
                  </Link>
                )}
                {!notif.is_read && (
                  <button
                    type="button"
                    onClick={() => markAsRead(notif.id)}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-campus-600 hover:bg-campus-50"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
