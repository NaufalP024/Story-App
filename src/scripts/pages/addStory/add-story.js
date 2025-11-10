import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Swal from "sweetalert2";
import IdbHelper from "../../utils/idb";

import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

L.Icon.Default.mergeOptions({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
});

export default class AddStoryPage {
  async render() {
  return `
  <section class="container">
    <h2>Tambah Cerita Baru</h2>

    <form id="story-form" class="story-form" aria-label="Form Tambah Cerita">
      <label for="description"><strong>Deskripsi:</strong></label>
      <textarea
        id="description"
        name="description"
        placeholder="Masukkan deskripsi cerita..."
        required
        aria-required="true"
      ></textarea>

      <fieldset class="camera-section" style="border:none; padding:0; margin-top:1rem;">
        <label><strong>Ambil atau Unggah Foto:</strong></label>

        <div class="camera-container">
          <div class="camera-preview">
            <video id="camera" autoplay playsinline class="hidden" aria-label="Tampilan kamera"></video>
            <canvas id="canvas" class="hidden"></canvas>
            <img id="preview" alt="Preview foto" class="hidden preview-img" />
          </div>

          <div class="button-group">
            <button type="button" id="openCamera" aria-label="Gunakan kamera untuk mengambil foto">Gunakan Kamera</button>
            <button type="button" id="capturePhoto" class="hidden" aria-label="Ambil foto dari kamera">Ambil Foto</button>
            <button type="button" id="closeCamera" class="hidden" aria-label="Tutup kamera">Tutup Kamera</button>
          </div>
        </div>

        <p style="margin-top:1rem">Atau pilih foto dari galeri:</p>
        <label for="photo" class="visually-hidden">Pilih Foto dari Galeri</label>
        <input id="photo" name="photo" type="file" accept="image/*" />
      </fieldset>

      <fieldset style="border:none; padding:0; margin-top:1.5rem;">
        <label><strong>Pilih Lokasi di Peta:</strong></label>
        <div id="map" style="height: 300px; border-radius: 10px;" role="application" aria-label="Peta untuk memilih lokasi"></div>
        <p id="coordinates" style="margin-top:0.5rem; color:#444; font-size:0.95rem;">
          Klik di peta untuk memilih lokasi.
        </p>
      </fieldset>

      <button type="submit" id="submitStory" aria-label="Kirim cerita baru">
        <i data-lucide="send"></i> Kirim Cerita
      </button>
    </form>
  </section>
  `;
}


  async afterRender() {
    let lat = null;
    let lon = null;
    let stream = null;
    let imageBlob = null;
    let isSyncing = false;

    const existingMap = L.DomUtil.get("map");
    if (existingMap._leaflet_id) existingMap._leaflet_id = null;

    const map = L.map("map").setView([-6.2, 106.8], 5);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(
      map
    );

    const coordText = document.querySelector("#coordinates");

    map.on("click", (e) => {
      lat = e.latlng.lat;
      lon = e.latlng.lng;

      map.eachLayer((layer) => {
        if (layer instanceof L.Marker) map.removeLayer(layer);
      });

      L.marker([lat, lon]).addTo(map);
      coordText.textContent = `📍 Lokasi dipilih: Latitude ${lat.toFixed(
        5
      )}, Longitude ${lon.toFixed(5)}`;
    });

    const openCameraBtn = document.querySelector("#openCamera");
    const captureBtn = document.querySelector("#capturePhoto");
    const closeCameraBtn = document.querySelector("#closeCamera");
    const video = document.querySelector("#camera");
    const canvas = document.querySelector("#canvas");
    const preview = document.querySelector("#preview");
    const photoInput = document.querySelector("#photo");

    async function resizeImage(fileOrBlob, maxSize = 300) {
      return new Promise((resolve) => {
        const img = document.createElement("img");
        const url = URL.createObjectURL(fileOrBlob);
        img.onload = () => {
          const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
          const canvas = document.createElement("canvas");
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => {
              resolve(blob);
              URL.revokeObjectURL(url);
            },
            "image/jpeg",
            0.9
          );
        };
        img.src = url;
      });
    }

    function blobToBase64(blob) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }

    openCameraBtn.addEventListener("click", async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 } },
        });
        video.srcObject = stream;
        video.classList.remove("hidden");
        captureBtn.classList.remove("hidden");
        closeCameraBtn.classList.remove("hidden");
        openCameraBtn.classList.add("hidden");
        preview.classList.add("hidden");
        photoInput.value = "";
      } catch (err) {
        Swal.fire("Gagal Mengakses Kamera", err.message, "error");
      }
    });

    captureBtn.addEventListener("click", async () => {
      const context = canvas.getContext("2d");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(async (blob) => {
        imageBlob = await resizeImage(blob);
        preview.src = URL.createObjectURL(imageBlob);
        preview.classList.remove("hidden");
      }, "image/jpeg");
    });

    closeCameraBtn.addEventListener("click", () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
      }
      video.classList.add("hidden");
      captureBtn.classList.add("hidden");
      closeCameraBtn.classList.add("hidden");
      openCameraBtn.classList.remove("hidden");
    });

    photoInput.addEventListener("change", async () => {
      if (photoInput.files.length > 0) {
        const file = photoInput.files[0];
        imageBlob = await resizeImage(file);
        preview.src = URL.createObjectURL(imageBlob);
        preview.classList.remove("hidden");
      }
    });

    const form = document.querySelector("#story-form");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const description = document.querySelector("#description").value.trim();
      if (!description || !imageBlob) {
        Swal.fire("Perhatian", "Deskripsi dan gambar harus diisi!", "warning");
        return;
      }
      if (!lat || !lon) {
        Swal.fire("Perhatian", "Silakan pilih lokasi di peta!", "warning");
        return;
      }

      Swal.fire({
        title: "Mengunggah Cerita...",
        text: "Mohon tunggu sebentar.",
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      const token = localStorage.getItem("token");
      if (!token) {
        Swal.fire("Gagal", "Kamu belum login.", "error");
        window.location.hash = "/login";
        return;
      }

      const formData = new FormData();
      formData.append("description", description);
      formData.append("photo", imageBlob, "story.jpg");
      formData.append("lat", lat);
      formData.append("lon", lon);

      try {
        const response = await fetch(
          "https://story-api.dicoding.dev/v1/stories",
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
          }
        );

        const result = await response.json();

        if (response.ok) {
          Swal.fire({
            icon: "success",
            title: "Berhasil!",
            text: "Cerita berhasil ditambahkan.",
            timer: 2000,
            showConfirmButton: false,
          });

          if (!window._notifShown && Notification.permission === "granted") {
            window._notifShown = true;
            navigator.serviceWorker.ready.then((registration) => {
              registration.showNotification("Cerita Baru Ditambahkan!", {
                body: description,
                icon: "/favicon.png",
                vibrate: [200, 100, 200],
              });
            });
            setTimeout(() => (window._notifShown = false), 1000);
          }

          window.location.hash = "/home";
        } else {
          Swal.fire("Gagal", result.message || "Terjadi kesalahan.", "error");
        }
      } catch (error) {
        console.error("Offline mode, saving story locally:", error);

        const offlineStory = {
          description,
          lat,
          lon,
          image: await blobToBase64(imageBlob),
          date: new Date().toISOString(),
        };

        await IdbHelper.addPendingStory(offlineStory);

        Swal.close();
        await Swal.fire({
          icon: "info",
          title: "Offline",
          text: "Koneksi terputus. Cerita disimpan sementara.",
          timer: 2000,
          showConfirmButton: false,
        });

        window.location.hash = "/home";
      }
    });

    if (!window._hasSyncHandler) {
      window._hasSyncHandler = true;

      window.addEventListener("online", async () => {
        if (window._isSyncing) return;
        window._isSyncing = true;

        const pendingStories = await IdbHelper.getAllPendingStories();
        if (!pendingStories.length) {
          window._isSyncing = false;
          return;
        }

        const token = localStorage.getItem("token");
        if (!token) {
          console.warn("Tidak ada token, batal sync.");
          window._isSyncing = false;
          return;
        }

        for (const story of pendingStories) {
          try {
            const blob = await fetch(story.image).then((res) => res.blob());
            const formData = new FormData();
            formData.append("description", story.description);
            formData.append("lat", story.lat);
            formData.append("lon", story.lon);
            formData.append("photo", blob, "offline.jpg");

            await fetch("https://story-api.dicoding.dev/v1/stories", {
              method: "POST",
              headers: { Authorization: `Bearer ${token}` },
              body: formData,
            });
          } catch (err) {
            console.error("Gagal sync story offline:", err);
          }
        }

        if (pendingStories.length > 0) {
          await IdbHelper.clearPendingStories();
          Swal.fire(
            "Sinkronisasi",
            "Cerita offline berhasil dikirim ke server!",
            "success"
          );
        }

        window._isSyncing = false;
      });
    }
  }
}
