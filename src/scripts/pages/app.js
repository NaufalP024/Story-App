import routes from "../routes/routes";
import { getActiveRoute } from "../routes/url-parser";
import CONFIG from "../config";
import Swal from "sweetalert2";

class App {
  #content = null;
  #drawerButton = null;
  #navigationDrawer = null;

  constructor({ navigationDrawer, drawerButton, content }) {
    this.#content = content;
    this.#drawerButton = drawerButton;
    this.#navigationDrawer = navigationDrawer;

    this._setupDrawer();
  }

  _setupDrawer() {
    this.#drawerButton.addEventListener("click", (event) => {
      event.stopPropagation();
      this.#navigationDrawer.classList.toggle("open");
      document.body.classList.toggle("drawer-open");
    });

    document.body.addEventListener("click", (event) => {
      if (
        !this.#navigationDrawer.contains(event.target) &&
        !this.#drawerButton.contains(event.target)
      ) {
        this.#navigationDrawer.classList.remove("open");
        document.body.classList.remove("drawer-open");
      }

      this.#navigationDrawer.querySelectorAll("a").forEach((link) => {
        if (link.contains(event.target)) {
          this.#navigationDrawer.classList.remove("open");
          document.body.classList.remove("drawer-open");
        }
      });
    });
  }

  async renderPage() {
    const url = getActiveRoute();
    const Page = routes[url];
    const page = new Page();

    if (document.startViewTransition) {
      document.startViewTransition(async () => {
        this.#content.innerHTML = await page.render();
        await page.afterRender();
      });
    } else {
      this.#content.innerHTML = await page.render();
      await page.afterRender();
    }
  }
}

export default App;

document.addEventListener("DOMContentLoaded", () => {
  const app = new App({
    navigationDrawer: document.querySelector("#navigation-drawer"),
    drawerButton: document.querySelector("#drawer-button"),
    content: document.querySelector("#main-content"),
  });

  const loginLink = document.getElementById("loginLink");
  const logoutButton = document.getElementById("logoutButton");
  const pushButton = document.getElementById("push-toggle");
  const pushStatus = document.getElementById("push-status");

  function updateAuthButtons() {
    const token = localStorage.getItem("token");

    if (token) {
      loginLink.style.display = "none";
      logoutButton.style.display = "inline-block";

      if (pushButton) pushButton.style.display = "inline-block";
      if (pushStatus) pushStatus.style.display = "inline-block";
    } else {
      loginLink.style.display = "inline-block";
      logoutButton.style.display = "none";

      if (pushButton) pushButton.style.display = "none";
      if (pushStatus) pushStatus.style.display = "none";
    }
  }

  logoutButton.addEventListener("click", async () => {
    localStorage.removeItem("token");
    localStorage.removeItem("name");

    await Swal.fire({
      icon: "success",
      title: "Logout Berhasil",
      text: "Kamu sudah logout.",
      confirmButtonColor: "#3085d6",
    });

    updateAuthButtons();
    window.location.hash = "/login";
  });

  updateAuthButtons();

  window.addEventListener("hashchange", () => {
    app.renderPage();
    updateAuthButtons();
  });

  app.renderPage();

  if ("serviceWorker" in navigator && "PushManager" in window) {
    window.addEventListener("load", async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js");
        console.log("✅ Service Worker terdaftar:", registration);

        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          console.log("❌ Izin notifikasi ditolak oleh pengguna.");
          return;
        }

        const readyRegistration = await navigator.serviceWorker.ready;
        console.log("🔄 Service Worker siap:", readyRegistration);

        const vapidPublicKey =
          "BCCs2eonMI-6H2ctvFaWg-UYdDv387Vno_bzUzALpB442r2lCnsHmtrx8biyPi_E-1fSGABK_Qs_GlvPoJJqxbk";

        if (pushStatus) pushStatus.style.display = "none";

        function updateButton(isSubscribed) {
          if (!pushButton) return;
          pushButton.textContent = isSubscribed
            ? "Nonaktifkan Notifikasi"
            : "Aktifkan Notifikasi";
        }

        const existing = await readyRegistration.pushManager.getSubscription();
        updateButton(!!existing);

        if (pushButton) {
          pushButton.addEventListener("click", async () => {
            const token = localStorage.getItem("token");
            if (!token) {
              Swal.fire({
                icon: "warning",
                title: "Perlu Login",
                text: "Kamu harus login dulu untuk mengaktifkan notifikasi.",
              });
              return;
            }

            const sub = await readyRegistration.pushManager.getSubscription();
            if (sub) {
              await sub.unsubscribe();
              updateButton(false);
              localStorage.setItem("pushEnabled", "false");
              console.log("🚫 Berhenti berlangganan notifikasi.");

              await fetch(
                "https://story-api.dicoding.dev/v1/notifications/subscribe",
                {
                  method: "DELETE",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({ endpoint: sub.endpoint }),
                }
              );

              await Swal.fire({
                icon: "info",
                title: "Push Dinonaktifkan",
                text: "Kamu telah berhenti berlangganan notifikasi.",
              });

              location.reload();
            } else {
              const newSub = await readyRegistration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
              });

              console.log("✅ Berhasil subscribe:", newSub);
              localStorage.setItem("pushEnabled", "true");

              const subData = {
                endpoint: newSub.endpoint,
                keys: {
                  p256dh: newSub.toJSON().keys.p256dh,
                  auth: newSub.toJSON().keys.auth,
                },
              };

              const res = await fetch(
                "https://story-api.dicoding.dev/v1/notifications/subscribe",
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify(subData),
                }
              );

              if (res.ok) {
                console.log("✅ Subscription dikirim ke server Dicoding.");
                updateButton(true);
                await Swal.fire({
                  icon: "success",
                  title: "Push Aktif",
                  text: "Kamu berhasil mengaktifkan notifikasi.",
                });

                location.reload();
              } else {
                const err = await res.text();
                console.error("❌ Gagal kirim subscription:", err);
                updateButton(false);
                Swal.fire({
                  icon: "error",
                  title: "Gagal Aktifkan Push",
                  text: "Terjadi kesalahan saat mengaktifkan notifikasi.",
                });
              }
            }
          });
        }

        window.showLocalNotification = (title, body) => {
          if (Notification.permission === "granted") {
            readyRegistration.showNotification(title, {
              body,
              icon: "./favicon.png",
              vibrate: [100, 50, 100],
              tag: "local-notif",
              renotify: true,
            });
          }
        };

        async function checkNewStories() {
          const token = localStorage.getItem("token");
          const pushEnabled = localStorage.getItem("pushEnabled");
          if (!token || pushEnabled === "false") return;

          try {
            const res = await fetch("https://story-api.dicoding.dev/v1/stories", {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) return;

            const data = await res.json();
            const stories = data.listStory || [];
            const savedIds = JSON.parse(localStorage.getItem("knownStoryIds") || "[]");
            const currentIds = stories.map((s) => s.id);
            const newStories = stories.filter((s) => !savedIds.includes(s.id));

            if (newStories.length > 0) {
              localStorage.setItem("knownStoryIds", JSON.stringify(currentIds));
              const latest = newStories[0];

              console.log("🔔 Cerita baru:", latest.name, "-", latest.description);

              if (window.showLocalNotification) {
                window.showLocalNotification(
                  `📖 Cerita Baru dari ${latest.name}`,
                  latest.description || "Ada postingan baru di Story App!"
                );
              }
            } else {
              localStorage.setItem("knownStoryIds", JSON.stringify(currentIds));
            }
          } catch (err) {
            console.error("Gagal cek cerita baru:", err);
          }
        }

        setInterval(checkNewStories, 30000);
        checkNewStories();
      } catch (err) {
        console.error("❌ Gagal mendaftarkan SW:", err);
      }
    });
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
});

let deferredPrompt;

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  window.deferredPrompt = e;
  console.log("✅ Event beforeinstallprompt terdeteksi!");
});
