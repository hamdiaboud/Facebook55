const $ = (id) => document.getElementById(id);
let config = null;

async function loadConfig() {
  const res = await fetch("/api/config");
  config = await res.json();
  $("reelTitle").textContent = config.title;
  $("reelDescription").textContent = config.description;
  $("reelVideo").poster = config.cover;
  $("videoSource").src = config.video;
  $("reelVideo").load();
  $("enablePush").disabled = !config.pushReady || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window);
  if (!config.pushReady) $("pushStatus").textContent = "الإشعارات غير مهيأة على السيرفر حالياً.";
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
}

async function enableNotifications() {
  if (!config || !config.pushReady) return;
  if (!window.isSecureContext) {
    $("pushStatus").textContent = "يلزم فتح الموقع عبر HTTPS أو localhost.";
    return;
  }
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      $("pushStatus").textContent = "لم يتم تفعيل الإشعارات. يمكنك تغيير القرار من إعدادات المتصفح.";
      return;
    }
    const registration = await navigator.serviceWorker.register("/worker.js");
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(config.vapidPublicKey)
    });
    const response = await fetch("/api/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(subscription)
    });
    if (!response.ok) throw new Error((await response.json()).error || "تعذر حفظ الاشتراك.");
    $("pushStatus").textContent = "تم تفعيل الإشعارات بنجاح.";
    $("enablePush").textContent = "الإشعارات مفعّلة";
    $("enablePush").disabled = true;
  } catch (error) {
    $("pushStatus").textContent = error.message || "تعذر تفعيل الإشعارات.";
  }
}

$("enablePush").addEventListener("click", enableNotifications);
loadConfig().catch(() => $("pushStatus").textContent = "تعذر تحميل إعدادات الصفحة.");
