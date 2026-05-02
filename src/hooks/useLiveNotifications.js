import { useEffect } from "react";

export function useLiveNotifications(userId, onNewNotification) {
  useEffect(() => {
    if (!userId) return;
  }, [userId, onNewNotification]);
}
