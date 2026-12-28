// What the pages do besides being read: count who comes by a link, notice who
// already has an account and move the clips that are in sight.
import { invited, sender } from "../src/convite.js";
import { arrive } from "../src/origen.js";
import { counted, marked, plays } from "../src/puerta.js";

const page = document.documentElement;
invited();
sender().then((friend) => {
  if (!friend) return;
  const note = document.querySelector("#convite");
  if (!note) return;
  note.querySelector("b").textContent = friend;
  note.hidden = false;
});
{
  const home = location.pathname === "/",
    from = arrive() || undefined;
  // The game counted arrivals when it opened. Now it is done here, and the
  // label is out of the address by the time somebody goes on to the game.
  if (home || from) {
    counted();
    fetch("/api/dominios/session", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from }),
    })
      .then((answer) => answer.json())
      .then(({ user, naming }) => {
        if (!(user || naming)) return;
        // The mark was lost, but the session was not.
        plays();
        if (home) location.replace(marked() ? "/" : "/login");
      })
      .catch(() => {});
  }
}

const calm = matchMedia("(prefers-reduced-motion: reduce)"),
  still = () => calm.matches || navigator.connection?.saveData;
addEventListener("load", () => {
  if (!still()) page.classList.add("anda");
});

const PLAY = "M8 5v14l11-7z",
  PAUSE = "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z";
const inSight = new IntersectionObserver(
  (all) => {
    for (const { target, isIntersecting } of all) target.seen(isIntersecting);
  },
  { rootMargin: "120px" },
);
for (const video of document.querySelectorAll("video")) {
  const source = video.getAttribute("src"),
    button = document.createElement("button"),
    mark = () => {
      button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${wanted ? PAUSE : PLAY}"/></svg>`;
      button.setAttribute(
        "aria-label",
        wanted ? "Pausar video" : "Reproducir video",
      );
    };
  let wanted = !still(),
    near = false,
    asked = null;
  // The site does not serve files in pieces, and without that Safari plays no
  // video. From memory it does, and they are small.
  const load = () =>
    (asked ??= fetch(source)
      .then((answer) => (answer.ok ? answer.blob() : Promise.reject()))
      .then((data) => (video.src = URL.createObjectURL(data))));
  const go = async () => {
    if (!(wanted && near)) return video.pause();
    try {
      await load();
      if (wanted && near) await video.play();
    } catch {
      if (!video.src) asked = null;
      if (video.paused && near) {
        wanted = false;
        mark();
      }
    }
  };
  video.muted = true;
  video.onplaying = () => (video.hidden = false);
  video.removeAttribute("src");
  button.type = "button";
  button.onclick = () => {
    wanted = !wanted;
    mark();
    go();
  };
  mark();
  video.after(button);
  video.parentElement.seen = (now) => {
    near = now;
    go();
  };
  inSight.observe(video.parentElement);
}
