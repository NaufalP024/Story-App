import Swal from "sweetalert2";

export default class AboutPage {
  async render() {
    return `
      <section class="container">
        <h2>Tentang Aplikasi</h2>
        <p>
          Aplikasi ini dibuat untuk submission kelas <strong>Intermediate Front-End</strong> di Dicoding.
        </p>

        <button id="installButton" class="install-btn">
          Instal Aplikasi Ini
        </button>
      </section>
    `;
  }

  async afterRender() {
    const installButton = document.getElementById("installButton");

    installButton.addEventListener("click", async () => {
      if (window.deferredPrompt) {
        const result = await Swal.fire({
          title: "Pasang Aplikasi?",
          text: "Apakah kamu ingin menginstal aplikasi Story App ke perangkat ini?",
          icon: "question",
          showCancelButton: true,
          confirmButtonText: "Ya, Install",
          cancelButtonText: "Batal",
          confirmButtonColor: "#3085d6",
          cancelButtonColor: "#d33",
        });

        if (result.isConfirmed) {
          window.deferredPrompt.prompt();
          const { outcome } = await window.deferredPrompt.userChoice;

          if (outcome === "accepted") {
            await Swal.fire({
              icon: "success",
              title: "Berhasil Diinstall 🎉",
              text: "Aplikasi sekarang bisa diakses langsung dari layar utama atau desktop kamu.",
              confirmButtonColor: "#3085d6",
            });
          } else {
            await Swal.fire({
              icon: "info",
              title: "Install Dibatalkan",
              text: "Kamu bisa install nanti lewat menu browser.",
              confirmButtonColor: "#3085d6",
            });
          }

          window.deferredPrompt = null;
        }
      } else {
        Swal.fire({
          icon: "warning",
          title: "Install Belum Siap",
          text: "Coba muat ulang halaman ini, lalu tekan tombol lagi.",
          confirmButtonColor: "#3085d6",
        });
      }
    });

    window.addEventListener("appinstalled", () => {
      Swal.fire({
        icon: "success",
        title: "Aplikasi Terpasang! 🎉",
        text: "Kamu berhasil menambahkan aplikasi ke perangkat kamu.",
        confirmButtonColor: "#3085d6",
      });
      document.getElementById("installButton").style.display = "none";
    });
  }
}
