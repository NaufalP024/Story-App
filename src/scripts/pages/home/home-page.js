import CONFIG from "../../config";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";
import IdbHelper from "../../utils/idb";

L.Icon.Default.mergeOptions({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
});

export default class HomePage {
  async render() {
    return `
      <section class="container">
        <h2>Peta</h2>
        <div id="map" style="height: 400px; border-radius: 12px; margin-bottom: 16px;"></div>

        <div class="story-header" 
             style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; color: #fff;">Daftar Story</h3>
          <a href="#/favorites" class="fav-link glass-btn">Daftar Favorit</a>
        </div>

        <div class="story-controls" 
             style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 16px;">
          <input 
            type="text" 
            id="search-input" 
            placeholder="Cari story..." 
            style="flex: 1; padding: 8px 12px; border-radius: 8px; border: 1px solid #ccc;"
          />
          <select id="sort-select" 
            style="padding: 8px 12px; border-radius: 8px; border: 1px solid #ccc; background: #2563eb; color: white;">
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
            <option value="az">Nama (A-Z)</option>
            <option value="za">Nama (Z-A)</option>
          </select>
        </div>

        <div id="story-list" class="story-list"></div>
      </section>
    `;
  }

  async afterRender() {
    let stories = [];

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${CONFIG.BASE_URL}/stories`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const result = await response.json();
      stories = result?.listStory || [];

      const deletedIds = (await IdbHelper.getDeletedStoryIds()) || [];
      const filteredStories = stories.filter((s) => !deletedIds.includes(s.id));

      await IdbHelper.clearAllStories();
      await IdbHelper.putStories(filteredStories);

      stories = filteredStories;
    } catch (error) {
      console.warn("Gagal ambil data dari API, ambil dari IndexedDB...");
      stories = await IdbHelper.getAllStories();

      if (typeof Swal !== "undefined") {
        Swal.fire({
          title: "Offline Mode",
          text: "Tidak dapat mengambil data dari server. Menampilkan data dari penyimpanan lokal.",
          icon: "info",
          confirmButtonText: "Oke",
        });
      }
    }

    if (window._leafletMap) {
      window._leafletMap.remove();
      window._leafletMap = null;
    }

    const map = L.map("map", {
      scrollWheelZoom: false,
      dragging: true,
      tap: false,
    }).setView([-6.2, 106.8], 5);

    window._leafletMap = map;

    const API_KEY = "KYMFjv9WQp1iUS0kw1jS";
    const baseLayers = {
      "MapTiler Light": L.tileLayer(
        `https://api.maptiler.com/maps/streets/{z}/{x}/{y}.png?key=${API_KEY}`,
        {
          attribution:
            '&copy; <a href="https://www.maptiler.com/">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors',
        }
      ),
      "MapTiler Dark": L.tileLayer(
        `https://api.maptiler.com/maps/darkmatter/{z}/{x}/{y}.png?key=${API_KEY}`,
        {
          attribution:
            '&copy; <a href="https://www.maptiler.com/">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors',
        }
      ),
    };

    baseLayers["MapTiler Light"].addTo(map);
    L.control.layers(baseLayers).addTo(map);

    const list = document.querySelector("#story-list");
    const searchInput = document.querySelector("#search-input");
    const sortSelect = document.querySelector("#sort-select");

    let markers = [];

    async function renderStories(data) {
      markers.forEach((m) => {
        try {
          map.removeLayer(m);
        } catch (e) {
          console.warn("Gagal hapus marker lama:", e);
        }
      });
      markers = [];

      list.innerHTML = "";

      if (data.length === 0) {
        list.innerHTML = `<p>Tidak ada story yang dapat ditampilkan.</p>`;
        return;
      }

      const favorites = await IdbHelper.getAllFavorites();
      const favoriteIds = favorites.map((f) => f.id);

      data.forEach((story) => {
        if (story.lat && story.lon) {
          try {
            const marker = L.marker([story.lat, story.lon]).addTo(map);
            markers.push(marker);

            marker.bindPopup(`
              <b>${story.name}</b><br>
              ${story.description}<br>
              <small>Lat: ${story.lat.toFixed(5)}, Lon: ${story.lon.toFixed(5)}</small>
            `);

            const item = document.createElement("div");
            item.classList.add("story-item", "glass-card");
            item.tabIndex = 0;

            const isFav = favoriteIds.includes(story.id);
            const favLabel = isFav ? "Hapus Favorit" : "Tambah Favorit";

            item.innerHTML = `
              <img src="${story.photoUrl}" alt="Foto ${story.name}" />
              <h3>${story.name}</h3>
              <p>${story.description}</p>
              <small>Lat: ${story.lat.toFixed(5)}, Lon: ${story.lon.toFixed(5)}</small><br>
              <small>Dibuat pada: ${new Date(story.createdAt).toLocaleString()}</small><br>
              <div class="story-buttons">
                <button class="delete-btn glass-btn danger" data-id="${story.id}">🗑 Hapus</button>
                <button class="fav-btn glass-btn" data-id="${story.id}">
                  ${favLabel}
                </button>
              </div>
            `;

            item.addEventListener("click", () => {
              map.setView([story.lat, story.lon], 10);
              marker.openPopup();
            });

            item.querySelector(".delete-btn").addEventListener("click", async (e) => {
              e.stopPropagation();

              Swal.fire({
                title: "Hapus Story?",
                text: "Apakah kamu yakin ingin menghapus story ini secara lokal?",
                icon: "warning",
                showCancelButton: true,
                confirmButtonColor: "#3085d6",
                cancelButtonColor: "#d33",
                confirmButtonText: "Ya, hapus!",
                cancelButtonText: "Batal",
              }).then(async (result) => {
                if (result.isConfirmed) {
                  try {
                    await IdbHelper.deleteStory(story.id);
                    await IdbHelper.addDeletedStoryId(story.id);
                    item.remove();

                    Swal.fire({
                      title: "Terhapus!",
                      text: "Story telah dihapus dari penyimpanan lokal.",
                      icon: "success",
                      timer: 1500,
                      showConfirmButton: false,
                    });
                  } catch (err) {
                    Swal.fire({
                      title: "Gagal!",
                      text: "Terjadi kesalahan saat menghapus story.",
                      icon: "error",
                    });
                  }
                }
              });
            });

            item.querySelector(".fav-btn").addEventListener("click", async (e) => {
              e.stopPropagation();
              const btn = e.target;
              const isFavNow = await IdbHelper.isFavorite(story.id);

              if (isFavNow) {
                await IdbHelper.removeFavorite(story.id);
                btn.textContent = "Tambah Favorit";

                Swal.fire({
                  title: "Dihapus!",
                  text: `${story.name} dihapus dari daftar favorit.`,
                  icon: "info",
                  timer: 1200,
                  showConfirmButton: false,
                });
              } else {
                await IdbHelper.addFavorite(story);
                btn.textContent = "Hapus Favorit";

                Swal.fire({
                  title: "Ditambahkan!",
                  text: `${story.name} berhasil ditambahkan ke favorit.`,
                  icon: "success",
                  timer: 1200,
                  showConfirmButton: false,
                });
              }
            });

            list.appendChild(item);
          } catch (err) {
            console.warn("Gagal render marker story:", story, err);
          }
        }
      });
    }

    function applyFilterAndSort() {
      const keyword = searchInput.value.toLowerCase();
      let filtered = stories.filter(
        (s) =>
          s.name.toLowerCase().includes(keyword) ||
          s.description.toLowerCase().includes(keyword)
      );

      const sortValue = sortSelect.value;
      switch (sortValue) {
        case "newest":
          filtered.sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
          );
          break;
        case "oldest":
          filtered.sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
          );
          break;
        case "az":
          filtered.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case "za":
          filtered.sort((a, b) => b.name.localeCompare(a.name));
          break;
      }

      renderStories(filtered);
    }

    searchInput.addEventListener("input", applyFilterAndSort);
    sortSelect.addEventListener("change", applyFilterAndSort);

    applyFilterAndSort();
  }
}
