import { api } from "./api";

export const canPush =
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

export async function togglePush(enable: boolean, publicKey: string | null) {
  if (!enable) {
    await api.reminders("DELETE");
    const registration = await navigator.serviceWorker.getRegistration();
    await (await registration?.pushManager.getSubscription())?.unsubscribe();
    return;
  }
  if (!publicKey) throw Error("Browser reminders unavailable.");
  if ((await Notification.requestPermission()) !== "granted")
    throw Error(
      "Allow notifications in browser settings to receive reminders.",
    );
  await navigator.serviceWorker.register("/sw.js");
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: Uint8Array.from(
      atob(publicKey.replace(/-/g, "+").replace(/_/g, "/")),
      (c) => c.charCodeAt(0),
    ),
  });
  await api.reminders("POST", subscription.toJSON());
}
