import Swal from "sweetalert2";

export default class LoginPage {
  async render() {
    return `
      <section class="container">
        <h2>Login</h2>
        <form id="login-form" class="login-form">
          <label for="email">Email:</label>
          <input id="email" type="email" placeholder="Masukkan email" required />

          <label for="password">Password:</label>
          <input id="password" type="password" placeholder="Masukkan password" required />

          <button id="login-button" type="submit">Login</button>
        </form>

        <p>Belum punya akun? <a href="#/register">Daftar di sini</a></p>
      </section>
    `;
  }

  async afterRender() {
    const form = document.querySelector("#login-form");
    const loginButton = document.querySelector("#login-button");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = document.querySelector("#email").value.trim();
      const password = document.querySelector("#password").value.trim();

      if (!email || !password) {
        Swal.fire({
          icon: "warning",
          title: "Perhatian",
          text: "Email dan password wajib diisi.",
        });
        return;
      }

      loginButton.disabled = true;

      Swal.fire({
        title: "Memproses...",
        text: "Sedang melakukan login, mohon tunggu sebentar.",
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      try {
        const response = await fetch("https://story-api.dicoding.dev/v1/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const textResponse = await response.text();
        let result;
        try {
          result = JSON.parse(textResponse);
        } catch {
          throw new Error("Respons dari server tidak valid.");
        }

        if (response.ok && result?.loginResult?.token) {
          localStorage.setItem("token", result.loginResult.token);
          localStorage.setItem("name", result.loginResult.name);

          await Swal.fire({
            icon: "success",
            title: "Login Berhasil",
            text: `Selamat datang, ${result.loginResult.name}!`,
            timer: 2000,
            showConfirmButton: false,
          });

          window.location.hash = "/home";
        } else {
          Swal.fire({
            icon: "error",
            title: "Login Gagal",
            text: result?.message || "Email atau password salah.",
          });
        }
      } catch (error) {
        console.error("Error login:", error);
        Swal.fire({
          icon: "error",
          title: "Terjadi Kesalahan",
          text: "Tidak dapat terhubung ke server. Periksa koneksi internet kamu.",
        });
      } finally {
        loginButton.disabled = false;
      }
    });
  }
}
