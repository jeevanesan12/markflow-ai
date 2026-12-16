import React, { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import {
  listNotificationsRequest,
  markAllNotificationsReadRequest,
  markNotificationReadRequest
} from "../../services/notification.service";
import { NotificationItem } from "../../types";
import { formatShortDate } from "../../utils/formatters";
import { Badge } from "../common/Badge";

export const NotificationBell: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await listNotificationsRequest();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // Ignore background poll error to avoid interrupting workspace navigation
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
    const timer = window.setInterval(() => {
      void loadNotifications();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [loadNotifications]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationReadRequest(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // No-op
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsReadRequest();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // No-op
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
        className="relative rounded-xl border border-hairline bg-ivory p-2 text-ink-700 hover:bg-sand"
        aria-label="Notifications"
        title="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-terracotta-500 px-1 text-[10px] font-semibold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-hairline bg-white p-4 shadow-[0_12px_36px_rgba(24,24,27,0.1)]">
          <div className="mb-3 flex items-center justify-between border-b border-hairline pb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink-900">
                Notifications
              </span>
              {unreadCount > 0 ? (
                <Badge variant="accent">{unreadCount} unread</Badge>
              ) : null}
            </div>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-terracotta-500 hover:text-terracotta-600"
              >
                <CheckCheck className="h-3 w-3" />
                Mark all read
              </button>
            ) : null}
          </div>

          {notifications.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-500">
              No notifications yet.
            </p>
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {notifications.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => {
                    if (!item.isRead) void handleMarkRead(item._id);
                  }}
                  className={`w-full rounded-xl border p-2.5 text-left transition-colors ${
                    item.isRead
                      ? "border-hairline bg-white text-ink-600"
                      : "border-terracotta-200 bg-peach/60 text-ink-900"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold">{item.title}</p>
                    {!item.isRead ? (
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta-500" />
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-ink-600">
                    {item.message}
                  </p>
                  <p className="mt-1 text-[10px] text-ink-400">
                    {formatShortDate(item.createdAt)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
