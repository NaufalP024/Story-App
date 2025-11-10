import IdbHelper from "../../utils/idb";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

L.Icon.Default.mergeOptions({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
});

export default class FavoritePage {
  async render() {
    return `
      <section class="container">
        <h2>Daftar Favorit</h2>

        <div id="fav-map" style="height: 400px; border-radius: 12px; margin-bottom: 16px; z-index:-999;"></div>

        <div id="fav-list" class="story-list"></div>
      </section>
    `;
  }

  async afterRender() {
    const favorites = await IdbHelper.getAllFavorites();
    const list = document.querySelector("#fav-list");

    list.innerHTML = "";

    if (window._favMap) {
      window._favMap.off();
      window._favMap.remove(); 
      window._favMap = null;
    }

    const map = L.map("fav-map", {
      scrollWheelZoom: false,
      dragging: true,
      tap: false,
    }).setView([-2.5, 117], 5);

    window._favMap = map;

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

    if (favorites.length === 0) {
      list.innerHTML = `<p>Tidak ada story favorit.</p>`;
      return;
    }

    const markers = [];

    favorites.forEach((story) => {
      const item = document.createElement("div");
      item.classList.add("story-item", "glass-card");
      item.innerHTML = `
        <img src="${story.photoUrl}" alt="Foto ${story.name}" />
        <h3>${story.name}</h3>
        <p>${story.description}</p>
        <small>Lat: ${story.lat?.toFixed(5)}, Lon: ${story.lon?.toFixed(5)}</small><br>
        <button class="remove-fav-btn glass-btn danger" data-id="${story.id}">🗑 Hapus dari Favorit</button>
      `;

      if (story.lat && story.lon) {
        const marker = L.marker([story.lat, story.lon]).addTo(map);
        markers.push(marker);

        marker.bindPopup(`
          <b>${story.name}</b><br>${story.description}<br>
          <small>Lat: ${story.lat.toFixed(5)}, Lon: ${story.lon.toFixed(5)}</small>
        `);

        item.addEventListener("click", () => {
          map.setView([story.lat, story.lon], 10);
          marker.openPopup();
        });
      }

      item.querySelector(".remove-fav-btn").addEventListener("click", async (e) => {
        e.stopPropagation();
        await IdbHelper.removeFavorite(story.id);
        item.remove();

        Swal.fire({
          title: "Dihapus",
          text: `${story.name} dihapus dari favorit.`,
          icon: "info",
          timer: 1000,
          showConfirmButton: false,
        });

        const marker = markers.find((m) => {
          const { lat, lng } = m.getLatLng();
          return lat === story.lat && lng === story.lon;
        });
        if (marker) map.removeLayer(marker);
      });

      list.appendChild(item);
    });

    const group = L.featureGroup(markers);
    if (markers.length > 0) map.fitBounds(group.getBounds(), { padding: [50, 50] });
  }
}
