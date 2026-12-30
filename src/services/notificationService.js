export function getNotificationUser() {
  for (const storage of [localStorage, sessionStorage]) {
    try {
      const user = JSON.parse(storage.getItem("user") || "null");
      if (storage.getItem("token") && user?.email) return user;
    } catch {
      // Ignore an invalid saved session.
    }
  }
  return null;
}

function keyFor(user) {
  return "sindibad:demo-notifications:v1:" + user.email.toLowerCase();
}

// Local fixtures matching NotificationResponseDTO. No API request is made.
export async function getNotifications() {
  const user = getNotificationUser();
  if (!user) return [];
  const key = keyFor(user);
  const raw = localStorage.getItem(key);
  if (raw) {
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) throw new Error("Invalid notifications");
    return saved;
  }
  const examples = [{
    notificationId: 1,
    personId: user.personId ?? user.id,
    title: "إشعار للتجربة · Demo notification",
    message: "هذه معاينة محلية لشكل إشعارات حسابك. This is a local preview of your account notifications.",
    notificationType: "DEMO",
  }];
  localStorage.setItem(key, JSON.stringify(examples));
  return examples;
}

export async function deleteNotification(notificationId) {
  const user = getNotificationUser();
  if (!user) throw new Error("Authentication required");
  const items = await getNotifications();
  localStorage.setItem(keyFor(user), JSON.stringify(
    items.filter((item) => item.notificationId !== notificationId)
  ));
  window.dispatchEvent(new Event("notifications-updated"));
}
