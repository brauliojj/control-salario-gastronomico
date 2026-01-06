import { supabase } from "./supabase.js";

/* ========= LOGIN ========= */
async function login() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    document.getElementById("msg").innerText = error.message;
    return;
  }

  window.location.href = "dashboard.html";
}

/* ========= REGISTRO ========= */
async function registrar() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const { error } = await supabase.auth.signUp({
    email,
    password
  });

  if (error) {
    document.getElementById("msg").innerText = error.message;
    return;
  }

  document.getElementById("msg").innerText =
    "Registro exitoso. Revisá tu email si pide confirmación.";
}

window.login = login;
window.registrar = registrar;
