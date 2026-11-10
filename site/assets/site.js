/* comfyui-node site: the live specimen, the develop sequence, copy buttons and tabs.
   No framework. Everything works without this file; it only adds the develop. */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STAGES = ["noise", "step2", "step4", "step6", "final"];
  const STAGE_LABEL = { noise: "noise", step2: "step 2", step4: "step 4", step6: "step 6", final: "step 8, final" };

  /* ---------------------------------------------------------------- seeded noise
     A deterministic field drawn from the specimen's seed: what an empty latent looks like
     before the first step. Low resolution, smoothed by the browser on upscale. */
  function mulberry32(a) {
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function drawNoise(canvas, seed) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width: w, height: h } = canvas;
    const img = ctx.createImageData(w, h);
    const rand = mulberry32(Number(seed) || 1);
    for (let i = 0; i < img.data.length; i += 4) {
      // sum of uniforms ~ gaussian
      const g = (rand() + rand() + rand()) / 3;
      const v = Math.max(0, Math.min(255, Math.round((g - 0.5) * 2.6 * 128 + 118)));
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  document.querySelectorAll("canvas[data-noise-seed]").forEach((c) => drawNoise(c, c.dataset.noiseSeed));

  /* ---------------------------------------------------------------- copy */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (!ok) throw new Error("copy failed");
  }
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    const status = btn.querySelector(".copy-status");
    let timer;
    btn.addEventListener("click", async () => {
      clearTimeout(timer);
      try {
        await copyText(btn.dataset.copy);
        btn.classList.add("is-copied");
        if (status) { status.classList.remove("is-error"); status.textContent = "Copied"; }
      } catch {
        if (status) { status.classList.add("is-error"); status.textContent = "Copy blocked: select the text instead"; }
      }
      timer = setTimeout(() => { btn.classList.remove("is-copied"); if (status) status.textContent = ""; }, 1800);
    });
  });

  /* ---------------------------------------------------------------- tabs */
  document.querySelectorAll("[data-tabs]").forEach((root) => {
    const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab, false));
      tab.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  });

  /* ---------------------------------------------------------------- series: hover / tap to develop */
  document.querySelectorAll(".specimen").forEach((btn) => {
    const img = btn.querySelector("img");
    if (!img) return;
    const mono = img.cloneNode();
    mono.className = "mono";
    mono.alt = "";
    mono.setAttribute("aria-hidden", "true");
    btn.insertBefore(mono, img.nextSibling);
    btn.setAttribute("aria-label", `${img.alt}. Develop to full colour`);
    btn.addEventListener("click", () => {
      btn.setAttribute("aria-pressed", btn.getAttribute("aria-pressed") === "true" ? "false" : "true");
    });
  });

  /* ---------------------------------------------------------------- hero: the live specimen */
  const hero = document.querySelector("[data-hero]");
  const preload = (src) => new Promise((resolve) => {
    const im = new Image();
    im.onload = im.onerror = () => resolve(im);
    im.decoding = "async";
    im.src = src;
  });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function initHero(manifest) {
    if (!hero) return;
    const print = hero.querySelector(".plate-print");
    const noise = hero.querySelector(".plate-print__noise");
    const frame = hero.querySelector(".plate-print__frame");
    const final = hero.querySelector(".plate-print__final");
    const stageItems = document.querySelectorAll(".stages [data-stage-key]");
    const announce = document.querySelector("[data-stage-announce]");
    const fields = (name) => hero.querySelectorAll(`[data-field="${name}"]`);
    const bySeedSampler = new Map(manifest.hero.specimens.map((s) => [`${s.seed}|${s.sampler}`, s]));
    fields("gpu").forEach((el) => { el.textContent = manifest.gpu.replace(/^NVIDIA\s+/, ""); });

    let run = 0;
    const setStage = (stage) => {
      print.dataset.stage = stage;
      stageItems.forEach((li) => li.classList.toggle("is-now", li.dataset.stageKey === stage));
      if (announce) announce.textContent = `Developing: ${STAGE_LABEL[stage]}`;
    };

    async function develop(spec) {
      const my = ++run;
      const base = "specimens/";
      // decode everything first so the sequence never stalls on the network
      const [, ...frames] = await Promise.all([preload(base + spec.image), ...spec.frames.map((f) => preload(base + f))]);
      if (my !== run) return;

      fields("seed").forEach((el) => { el.textContent = String(spec.seed); });
      fields("sampler").forEach((el) => { el.textContent = spec.sampler; });
      const secs = (spec.elapsedMs / 1000).toFixed(1);
      fields("elapsed").forEach((el) => {
        el.textContent = spec.elapsedMs > 10000 ? `${secs} s (cold start, model load)` : `${secs} s`;
      });
      final.alt = `Pressed red and violet seaweed fronds on black archival paper, rendered by comfyui-node with seed ${spec.seed} and the ${spec.sampler} sampler`;

      if (reduceMotion) {
        final.src = base + spec.image;
        setStage("final");
        return;
      }

      print.classList.remove("is-rising");
      drawNoise(noise, spec.seed);
      setStage("noise");
      final.src = base + spec.image;
      await wait(420);
      for (let i = 0; i < frames.length; i++) {
        if (my !== run) return;
        frame.src = frames[i].src;
        setStage(STAGES[i + 1]);
        await wait(380);
      }
      if (my !== run) return;
      print.classList.add("is-rising");
      // two frames so the browser commits the clipped state before the transition
      requestAnimationFrame(() => requestAnimationFrame(() => setStage("final")));
    }

    const current = () => {
      const seed = hero.querySelector('input[name="seed"]:checked')?.value;
      const sampler = hero.querySelector('input[name="sampler"]:checked')?.value;
      return bySeedSampler.get(`${seed}|${sampler}`);
    };
    hero.querySelectorAll('input[type="radio"]').forEach((input) => {
      input.addEventListener("change", () => { const s = current(); if (s) develop(s); });
    });

    // one authored moment on arrival: the hero develops from noise
    const first = current();
    if (first) develop(first);
  }

  /* ---------------------------------------------------------------- plate III: scrub through the steps */
  const plate = document.querySelector("[data-develop-plate]");
  if (plate) {
    const print = plate.querySelector("[data-develop-print]");
    const frameImg = print.querySelector(".plate-print__frame");
    const buttons = Array.from(plate.querySelectorAll("[data-goto]"));
    const scrub = plate.querySelector("#scrub");
    const readout = plate.querySelector("[data-readout]");
    const frameSrc = buttons.map((b) => b.querySelector("img")?.getAttribute("src") ?? null);
    const STEP_NUM = ["0", "2", "4", "6", "8"];
    let userTouched = false;

    const show = (n) => {
      const stage = STAGES[n];
      if (n >= 1 && n <= 3 && frameSrc[n]) frameImg.src = frameSrc[n];
      if (n === 4) print.classList.add("is-rising");
      else print.classList.remove("is-rising");
      print.dataset.stage = stage;
      buttons.forEach((b, i) => {
        b.classList.toggle("is-now", i === n);
        b.setAttribute("aria-pressed", String(i === n));
      });
      readout.textContent = STEP_NUM[n];
      scrub.value = String(n);
      scrub.setAttribute("aria-valuetext", STAGE_LABEL[stage]);
    };
    scrub.addEventListener("input", () => { userTouched = true; show(Number(scrub.value)); });
    buttons.forEach((b, i) => b.addEventListener("click", () => { userTouched = true; show(i); }));
    show(4);
    if (!reduceMotion && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(async (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        for (let n = 0; n <= 4; n++) {
          if (userTouched) return;
          show(n);
          await wait(n === 0 ? 700 : 560);
        }
      }, { threshold: 0.6 });
      io.observe(plate.querySelector(".develop__stage"));
    }
  }

  fetch("specimens/specimens.json")
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(initHero)
    .catch(() => { /* the static plate already shows the final render */ });
})();
