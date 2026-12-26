import "@fontsource/archivo/latin-500.css";
import "@fontsource/archivo/latin-700.css";
import "@fontsource/unna/latin-700.css";
import "./style.css";
import { reportsPage } from "./denuncias.js";
import { metricsPage } from "./metricas.js";

// For whoever runs the game. The page itself holds nothing private: every
// number comes from the server, which only answers to the staff.
const page = document.querySelector("#page"),
  EVERY = 60_000;

async function ask(action, body = {}) {
  let response;
  try {
    response = await fetch("/api/dominios/" + action, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw Error("No se pudo conectar.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw Object.assign(Error(data.error || "El servidor no respondió bien."), {
      status: response.status,
    });
  return data;
}

function lost() {
  document.title = "Página no encontrada";
  page.innerHTML = `<main class="lost"><h1>Página no encontrada</h1><p><a href="/dominios">Ir a Caudillos</a></p></main>`;
}
function broken(message) {
  page.innerHTML = `<main class="lost"><p role="alert"></p><p><button>Probar de nuevo</button></p></main>`;
  page.querySelector("[role=alert]").textContent = message;
  page.querySelector("button").onclick = () => location.reload();
}

async function open() {
  let session;
  try {
    session = await ask("session");
  } catch (err) {
    return broken(err.message);
  }
  if (!session.staff) return lost();
  document.title = "Panel de Caudillos";
  page.innerHTML = `<header><h1>Panel de Caudillos</h1><span role="status">Contando…</span><button id="copy">Bajar respaldo</button><button id="again" disabled>Actualizar</button></header><main><section id="reports" aria-label="Denuncias"></section><section id="numbers"></section></main><div id="tip" hidden></div>`;
  const status = page.querySelector("[role=status]"),
    again = page.querySelector("#again"),
    copy = page.querySelector("#copy"),
    reports = page.querySelector("#reports"),
    main = page.querySelector("#numbers");
  let timer;
  async function complaints() {
    // The page may be newer than the server, which then has no chat.
    const data = await ask("denuncias", { name: session.user }).catch(
      () => null,
    );
    if (data) reports.innerHTML = reportsPage(data.reports);
  }
  reports.onclick = async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const all = [...reports.querySelectorAll("button")];
    for (const o of all) o.disabled = true;
    try {
      const data = await ask("resolver", {
        name: session.user,
        message: Number(b.closest("[data-message]").dataset.message),
        act: b.dataset.act,
        days: Number(b.dataset.days) || 0,
      });
      reports.innerHTML = reportsPage(data.reports);
      status.textContent = "Listo.";
    } catch (err) {
      status.textContent = err.message;
      for (const o of all) o.disabled = false;
    }
  };
  async function count() {
    clearTimeout(timer);
    again.disabled = true;
    complaints();
    try {
      const data = await ask("metricas", { name: session.user }),
        table = main.querySelector("details")?.open;
      main.innerHTML = metricsPage(data);
      if (table) main.querySelector("details").open = true;
      status.textContent =
        "Actualizado a las " +
        new Date().toLocaleTimeString("es-AR", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        });
    } catch (err) {
      if (err.status === 401 || err.status === 404) return lost();
      status.textContent = err.message;
    }
    again.disabled = false;
    timer = setTimeout(() => document.hidden || count(), EVERY);
  }
  again.onclick = count;
  // The whole world in one file, to keep it out of the server.
  copy.onclick = async () => {
    copy.disabled = true;
    status.textContent = "Copiando el mundo…";
    try {
      const data = await ask("respaldo", { name: session.user }),
        link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(data)], { type: "application/json" }),
      );
      link.download = `caudillos-${new Date(data.at).toISOString().slice(0, 16).replace(/[T:]/g, "-")}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
      const { town = [], player = [] } = data.tables;
      status.textContent = `Respaldo bajado: ${player.length} ${player.length === 1 ? "caudillo" : "caudillos"} y ${town.length} asentamientos.`;
    } catch (err) {
      status.textContent = err.message;
    }
    copy.disabled = false;
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) count();
  });
  await count();
}

// What each bar says, for the mouse and for the finger.
addEventListener("pointermove", (e) => {
  const tip = page.querySelector("#tip"),
    bar = e.target.closest?.("[data-tip]");
  if (!tip) return;
  tip.hidden = !bar;
  if (!bar) return;
  tip.textContent = bar.dataset.tip;
  tip.style.left =
    Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + "px";
  tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + "px";
});
open();
