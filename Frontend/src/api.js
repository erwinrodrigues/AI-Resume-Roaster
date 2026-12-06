import axios from "axios";

const apiBase = import.meta.env.VITE_API_URL || "";

const api = axios.create({
  baseURL: apiBase,
  withCredentials: true,
});

export async function signInWithGitHub() {
  const { data } = await api.get("/api/auth/csrf");
  const form = document.createElement("form");
  form.method = "POST";
  form.action = `${apiBase}/api/auth/signin/github`;

  for (const [name, value] of Object.entries({
    csrfToken: data.csrfToken,
    callbackUrl: window.location.origin,
  })) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.append(input);
  }

  document.body.append(form);
  form.submit();
}

export async function signOut() {
  const { data } = await api.get("/api/auth/csrf");
  const form = document.createElement("form");
  form.method = "POST";
  form.action = `${apiBase}/api/auth/signout`;

  for (const [name, value] of Object.entries({
    csrfToken: data.csrfToken,
    callbackUrl: window.location.origin,
  })) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.append(input);
  }

  document.body.append(form);
  form.submit();
}

export default api;
