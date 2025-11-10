import Swal from "sweetalert2";

export default class RegisterPage {
  async render() {
    return `
      <section class="container">
        <h2>Register</h2>
        <form id="register-form" class="register-form">
          <label for="name">Nama:</label>
          <input id="name" type="text" placeholder="Nama lengkap" required />

          <label for="email">Email:</label>
          <input id="email" type="email" placeholder="Alamat email" required />

          <label for="password">Password:</label>
          <input id="password" type="password" placeholder="Minimal 8 karakter" required />

          <button type="submit">Daftar</button>
        </form>

        <p>Sudah punya akun? <a href="#/login">Login di sini</a></p>
      </section>
    `;
  }

  async afterRender() {
    const form = document.querySelector("#register-form");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const name = document.querySelector("#name").value.trim();
      const email = document.querySelector("#email").value.trim();
      const password = document.querySelector("#password").value.trim();

      // 🟡 Validasi form
      if (!name || !email || !password) {
        Swal.fire({
          icon: "warning",
          title: "Perhatian",
          text: "Semua kolom wajib diisi.",
        });
        return;
      }

      if (password.length < 8) {
        Swal.fire({
          icon: "warning",
          title: "Password Terlalu Pendek",
          text: "Password minimal harus 8 karakter.",
        });
        return;
      }

      // 🔄 Tampilkan loading
      Swal.fire({
        title: "Memproses...",
        text: "Mohon tunggu sebentar.",
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      try {
        const response = await fetch("https://story-api.dicoding.dev/v1/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });

        const textResponse = await response.text();
        let result;
        try {
          result = JSON.parse(textResponse);
        } catch {
          throw new Error("Respons dari server tidak valid.");
        }

        Swal.close();

        if (response.ok) {
          // ✅ Registrasi berhasil
          Swal.fire({
            icon: "success",
            title: "Berhasil!",
            text: "Registrasi berhasil! Silakan login.",
            showConfirmButton: false,
            timer: 2000,
          });

          setTimeout(() => {
            window.location.hash = "/login";
          }, 2000);
        } else {
          // ❌ Registrasi gagal
          Swal.fire({
            icon: "error",
            title: "Gagal Daftar",
            text: result?.message || "Kesalahan tidak diketahui.",
          });
        }
      } catch (error) {
        Swal.close();
        console.error("Error register:", error);
        Swal.fire({
          icon: "error",
          title: "Gagal Terhubung",
          text: "Tidak dapat terhubung ke server. Periksa koneksi atau coba lagi nanti.",
        });
      }
    });
  }
}
