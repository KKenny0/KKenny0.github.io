const installations = new WeakMap();
const aperture = new URL("./aperture.png", import.meta.url);

function decoration(parent, style) {
  const node = document.createElement("span");
  node.setAttribute("aria-hidden", "true");
  Object.assign(node.style, {
    position: "absolute",
    pointerEvents: "none",
    ...style,
  });
  parent.append(node);
  return node;
}

export function installSeasons({ world }) {
  installations.get(world)?.();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const dialog = document.querySelector("dialog");
  const sky = decoration(world, {
    inset: "0 auto auto 0",
    width: "550px",
    height: "430px",
    overflow: "hidden",
    maskImage: `url("${aperture}")`,
  });
  const animations = new Set();
  let skyTimer, routineTimer;

  function fade(parent, style, duration, from, to, opacity) {
    const node = decoration(parent, { opacity: "0", ...style });
    const animation = node.animate([
      { transform: from, opacity: 0 },
      { opacity, offset: .28 },
      { opacity, offset: .56 },
      { transform: to, opacity: 0 },
    ], { duration, easing: "ease-in-out" });
    animations.add(animation);
    animation.onfinish = animation.oncancel = () => {
      node.remove();
      animations.delete(animation);
    };
  }

  function skyEvent() {
    if (document.body.dataset.period === "night") {
      fade(sky, {
        left: 120 + Math.round(Math.random() * 170) + "px",
        top: 20 + Math.round(Math.random() * 33) + "px",
        width: "65px",
        height: "2px",
        background: "linear-gradient(90deg,#fff,#c0e1ff90 18%,transparent)",
      }, 1150, "rotate(-26deg)", "translate(-98px,48px) rotate(-26deg)", .88);
    } else {
      fade(sky, {
        left: "16px",
        top: "25px",
        width: "278px",
        height: "104px",
        background: "radial-gradient(ellipse 50% 100% at 50% 106%, transparent 77%, #9786ef 81%, #8cd4ff 84%, #87dfbe 87%, #ffe591 90%, #ffa08f 93%, transparent 97%)",
      }, 16000, "translateY(4px)", "translateY(-3px)", .34);
    }
    skyTimer = setTimeout(skyEvent, 55000 + Math.random() * 65000);
  }

  function routine() {
    const { period } = document.body.dataset;
    const evening = period === "night" || period === "dusk";
    const room = Number(world.dataset.room);
    const resting = world.querySelectorAll('.pet:enabled[data-activity="home"]:not(:hover,:focus)');
    const pet = resting[Math.floor(Math.random() * resting.length)];
    if (pet && evening && Math.random() < .6) {
      fade(pet, {
        left: "25%",
        top: "12%",
        width: "14px",
        height: "6px",
        borderTop: "2px solid #fff4d4",
        borderRadius: "50%",
      }, 2400, "scale(.45)", "translate(-7px,-12px) scale(1.2)", .65);
    } else if ((!room || room === 1) && evening && document.body.classList.contains("reading-light")) {
      fade(world, {
        left: "476px",
        top: "230px",
        width: "116px",
        height: "115px",
        background: "radial-gradient(ellipse,#ffd785,transparent 69%)",
        zIndex: "1",
      }, 8500, "scale(.8)", "scale(1.1)", .16);
    } else if (!room || room === 3) {
      const cup = world.querySelector(".desk-cup");
      if (cup && !cup.style.translate) {
        fade(cup, {
          left: "48%",
          top: "0",
          width: "9px",
          height: "21px",
          borderLeft: "2px solid #fff5dc",
          borderRadius: "50%",
          filter: "blur(1px)",
        }, 3300, "scale(.5)", "translate(6px,-28px) scale(1.3)", .56);
      }
    }
    routineTimer = setTimeout(routine, 17000 + Math.random() * 26000);
  }

  function pause() {
    clearTimeout(skyTimer);
    clearTimeout(routineTimer);
    for (const animation of animations) animation.cancel();
    animations.clear();
  }

  function sync() {
    pause();
    if (document.hidden || dialog?.open || reduced.matches || world.parentElement.classList.contains("near")) return;
    const { period, weather } = document.body.dataset;
    const night = period === "night";
    const meteor = night && (weather === "clear" || weather === "after");
    const rainbow = !night && weather === "after";
    const room = Number(world.dataset.room);
    if ((!room || room === 1) && (meteor || rainbow)) {
      skyTimer = setTimeout(skyEvent, rainbow ? 1800 : 6500 + Math.random() * 12000);
    }
    routineTimer = setTimeout(routine, 5500 + Math.random() * 9000);
  }

  const observer = new MutationObserver(sync);
  observer.observe(document.body, { attributeFilter: ["data-period", "data-weather"] });
  observer.observe(world, { attributeFilter: ["data-room"] });
  observer.observe(world.parentElement, { attributeFilter: ["class"] });
  if (dialog) observer.observe(dialog, { attributeFilter: ["open"] });
  const pets = new MutationObserver((changes) => {
    for (const { target } of changes) {
      if (target.dataset.activity !== "home" || !target.dataset.petStop) {
        for (const animation of animations) {
          if (target.contains(animation.effect.target)) animation.cancel();
        }
      }
    }
  });
  for (const pet of world.querySelectorAll(".pet")) {
    pets.observe(pet, { attributeFilter: ["data-activity", "data-pet-stop"] });
  }
  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", pause);
  window.addEventListener("pageshow", sync);
  sync();

  function dispose() {
    pause();
    observer.disconnect();
    pets.disconnect();
    reduced.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("pagehide", pause);
    window.removeEventListener("pageshow", sync);
    sky.remove();
    if (installations.get(world) === dispose) installations.delete(world);
  }
  installations.set(world, dispose);
  return dispose;
}
