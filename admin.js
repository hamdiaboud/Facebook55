const $ = (id) => document.getElementById(id);
let adminPassword = sessionStorage.getItem("kiraAdminPassword") || "";

async function api(url, options = {}) {
  const headers = Object.assign({}, options.headers || {}, { "x-admin-password": adminPassword });
  return fetch(url, Object.assign({}, options, { headers }));
}
function message(id, text, bad = false) {
  $(id).textContent = text;
  $(id).className = "status " + (bad ? "error" : "success");
}
async function enter() {
  const r = await api("/api/admin/test", { method: "POST" });
  if (!r.ok) throw new Error("كلمة المرور غير صحيحة.");
  sessionStorage.setItem("kiraAdminPassword", adminPassword);
  $("loginPanel").hidden = true;
  $("dashboard").hidden = false;
  await refresh();
}
async function refresh() {
  const r = await api("/api/admin/status");
  if (!r.ok) throw new Error("انتهت جلسة الإدارة. سجّل الدخول من جديد.");
  const data = await r.json();
  $("subscriberCount").textContent = data.subscribers;
  $("pushState").textContent = data.pushReady ? "جاهز" : "غير مهيأ";
  $("reelTitleInput").value = data.settings.title || "";
  $("reelDescriptionInput").value = data.settings.description || "";
  $("reelVideoInput").value = data.settings.video || "/video.mp4";
  $("reelCoverInput").value = data.settings.cover || "/cover.jpg";
}
$("loginBtn").addEventListener("click", async () => {
  adminPassword = $("password").value;
  try { await enter(); message("loginStatus", "تم الدخول."); }
  catch (e) { message("loginStatus", e.message, true); }
});
if (adminPassword) enter().catch(() => {
  sessionStorage.removeItem("kiraAdminPassword");
  adminPassword = "";
});
$("sendBtn").addEventListener("click", async () => {
  const btn = $("sendBtn");
  btn.disabled = true;
  try {
    let image = "";
    const file = $("noticeImage").files[0];
    if (file) {
      const form = new FormData();
      form.append("image", file);
      const uploadRes = await api("/api/admin/media", { method: "POST", body: form });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error || "فشل رفع الصورة.");
      image = uploadData.url;
    }
    const r = await api("/api/admin/notification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: $("noticeTitle").value,
        body: $("noticeBody").value,
        url: $("noticeUrl").value,
        image
      })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "فشل الإرسال.");
    message("sendStatus", `تم الإرسال: ${data.sent}، فشل: ${data.failed}، اشتراكات باقية: ${data.remaining}`);
    await refresh();
  } catch (e) { message("sendStatus", e.message, true); }
  finally { btn.disabled = false; }
});
$("saveReelBtn").addEventListener("click", async () => {
  const btn = $("saveReelBtn");
  btn.disabled = true;
  try {
    async function uploadReelFile(file) {
      if (!file) return null;
      const form = new FormData();
      form.append("media", file);
      const r = await api("/api/admin/reel-media", { method: "POST", body: form });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "فشل رفع ملف الريلز.");
      return data.url;
    }
    const newVideo = await uploadReelFile($("reelVideoFile").files[0]);
    const newCover = await uploadReelFile($("reelCoverFile").files[0]);
    const r = await api("/api/admin/reel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: $("reelTitleInput").value,
        description: $("reelDescriptionInput").value,
        video: newVideo || $("reelVideoInput").value,
        cover: newCover || $("reelCoverInput").value
      })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "تعذر الحفظ.");
    if (newVideo) $("reelVideoInput").value = newVideo;
    if (newCover) $("reelCoverInput").value = newCover;
    $("reelVideoFile").value = "";
    $("reelCoverFile").value = "";
    message("reelStatus", "تم تحديث الفيديو والغلاف.");
  } catch (e) { message("reelStatus", e.message, true); }
  finally { btn.disabled = false; }
});
$("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("kiraAdminPassword");
  adminPassword = "";
  $("dashboard").hidden = true;
  $("loginPanel").hidden = false;
  $("password").value = "";
});
