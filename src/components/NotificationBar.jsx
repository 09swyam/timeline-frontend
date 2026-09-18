import axios from "axios";
import { useEffect, useState } from "react";
import { X, Bell } from "lucide-react";

const TYPE_STYLES = {
  sevenDay: "alert-info",
  threeDay: "alert-warning",
  dueDay: "alert-error",
};

// Bell icon + dropdown showing unread notifications. Badge count = unread only.
// A notification stays "unread" (and keeps counting) until the user reads/dismisses it,
// regardless of how many days have passed — read status is persisted in the DB.
const NotificationBar = () => {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/notifications`,
        { withCredentials: true },
      );
      if (res.data?.success) {
        setNotifications(res.data.notifications || []);
      }
    } catch (err) {
      console.log(err);
    }
  };

  const markRead = async (id) => {
    // optimistic update
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, read: true } : n)),
    );
    try {
      await axios.patch(
        `${import.meta.env.VITE_API_URL}/notifications/${id}/read`,
        {},
        { withCredentials: true },
      );
    } catch (err) {
      console.log(err);
      fetchNotifications(); // rollback on failure
    }
  };

  const unread = notifications.filter((n) => !n.read);

  return (
    <div className="relative">
      <button
        className="btn btn-ghost btn-circle"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
      >
        <div className="indicator">
          <Bell className="w-5 h-5" />
          {unread.length > 0 && (
            <span className="badge badge-sm badge-error indicator-item">
              {unread.length}
            </span>
          )}
        </div>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-base-100 border border-base-300 rounded-box shadow-lg z-50 p-2 flex flex-col gap-2">
          {notifications.length === 0 && (
            <p className="text-sm text-base-content/50 p-3 text-center">
              No notifications available
            </p>
          )}
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`alert ${TYPE_STYLES[n.type] || "alert-info"} ${
                n.read ? "opacity-50" : ""
              } shadow-sm flex justify-between items-start p-3`}
            >
              <span className="text-sm">{n.message}</span>
              {!n.read && (
                <button
                  className="btn btn-ghost btn-xs shrink-0"
                  onClick={() => markRead(n._id)}
                  aria-label="Mark as read"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationBar;