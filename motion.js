// All the movement on the page. Everything still works with animations turned off.
{
  const $ = (id) => document.getElementById(id);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = $("hero"), top = document.querySelector(".top"), run = $("run"), eat = $("eat");
  const clamp = (n) => Math.min(1, Math.max(0, n));

  // Things that rise into view
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } }), { threshold: 0.15 });
  const watch = () => document.querySelectorAll(".rise,.item,.word").forEach((el) => {
    if (el.classList.contains("item")) el.style.setProperty("--n", [...el.parentNode.children].indexOf(el) % 4);
    seen.observe(el);
  });
  document.addEventListener("listed", watch); watch();

  // Scroll: opening scene and the three steps
  const pics = [...document.querySelectorAll(".show img")], steps = [...document.querySelectorAll("#steps li")];
  let step = -1;
  function scrolled() {
    if (!still) hero.style.setProperty("--p", clamp(scrollY / (hero.offsetHeight - innerHeight)).toFixed(3));
    top.classList.toggle("solid", scrollY > hero.offsetHeight - 80);
    const r = eat.getBoundingClientRect(), n = Math.min(2, Math.floor(clamp(-r.top / (r.height - innerHeight)) * 3));
    if (n !== step) {
      step = n;
      pics.forEach((p, i) => { p.classList.toggle("on", i === n); p.classList.toggle("off", i < n); });
      steps.forEach((s, i) => s.classList.toggle("on", i === n));
    }
  }
  addEventListener("scroll", scrolled, { passive: true }); addEventListener("resize", scrolled); scrolled();

  // Leaves follow the pointer a little
  if (!still) hero.addEventListener("pointermove", (e) => {
    hero.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3));
    hero.style.setProperty("--my", (e.clientY / innerHeight - 0.5).toFixed(3));
  });

  // The belt: moves by itself, and faster while you scroll
  const plates = SHOP.items.map((i) => `<li><button type="button" data-id="${i.id}" aria-label="Add ${i.name}, $${i.price.toFixed(2)}, to basket"><span class="dish"><img src="img/${i.img}.webp" alt=""></span><b>${i.name}, $${i.price.toFixed(2)}</b></button></li>`).join("");
  run.innerHTML = plates;
  run.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    document.dispatchEvent(new CustomEvent("take", { detail: { id: b.dataset.id, img: b.querySelector("img") } }));
  };
  if (!still) {
    const n = SHOP.items.length;
    for (let k = 0; k < 2; k++) run.insertAdjacentHTML("beforeend", plates);
    [...run.children].slice(n).forEach((li) => { li.setAttribute("aria-hidden", "true"); li.firstChild.tabIndex = -1; });
    let x = 0, last = 0, y = scrollY, push = 0, stopped = false, hold = false, vis = false;
    new IntersectionObserver(([e]) => (vis = e.isIntersecting)).observe(run);
    run.onpointerover = (e) => (hold = e.pointerType === "mouse"); run.onpointerleave = () => (hold = false);
    run.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) { hold = true; x = 0; } }); run.addEventListener("focusout", () => (hold = false));
    $("stop").onclick = () => { stopped = !stopped; $("stop").textContent = stopped ? "Start the belt" : "Stop the belt"; };
    requestAnimationFrame(function go(t) {
      const dt = Math.min(50, t - last) / 1000; last = t;
      push = Math.min(900, push * 0.92 + Math.abs(scrollY - y) * 1.6); y = scrollY;
      if (vis) {
        if (!stopped && !hold) x -= (70 + push) * dt;
        const w = run.children[n].offsetLeft; if (x <= -w) x += w;
        run.style.transform = `translate3d(${x}px,0,0)`;
      }
      requestAnimationFrame(go);
    });
  }

  // The dish flies to the basket
  document.addEventListener("added", ({ detail: img }) => {
    const open = $("open");
    open.classList.remove("bump"); void open.offsetWidth; open.classList.add("bump");
    if (still || !img) return;
    const a = img.getBoundingClientRect(), b = open.getBoundingClientRect(), f = img.cloneNode();
    f.className = "fly"; f.removeAttribute("loading");
    f.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
    document.body.append(f);
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
    f.animate([{ transform: "none" }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 120}px) rotate(180deg) scale(.7)`, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) rotate(360deg) scale(.1)`, opacity: 0.4 }], { duration: 750, easing: "ease-in-out" }).onfinish = () => f.remove();
  });
}
