/* =================================================================
   Control de Aptitud — Lógica (HTML/CSS/JS puro, sin frameworks)
   8 pruebas, cada una con práctica jugable real de 10 s.
   ================================================================= */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const rand = (min, max) => min + Math.random() * (max - min);

  /* ---------- ESTADO ---------- */
  const state = {
    nombre: "", edad: null,
    results: {}   // se llena por cada prueba con sus métricas
  };

  /* ---------- NAVEGACIÓN ---------- */
  function show(id) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    $(id).classList.add("active");
  }

  /* =================================================================
     DEFINICIÓN DE LAS 8 PRUEBAS
     Cada prueba: {key,nombre,icon,instr, practice(arena,onTick), run(stage,controls,done)}
     - practice: versión jugable simple; recibe la arena de práctica.
     - run: prueba real; al terminar llama done() y guarda en state.results[key].
  ================================================================= */
  const TESTS = [];

  /* ---- 1. FRENO RÁPIDO (PVT) ---- */
  TESTS.push({
    key: "pvt", nombre: "Freno Rápido", icon: "👆", duracion: 35,
    instr: "Toque el CÍRCULO ROJO apenas aparezca. No toque fuera de él.",
    practice(arena) {
      arena.style.background = "#060c16";
      let target = null, to = null;
      const spawn = () => {
        const d = document.createElement("div");
        d.className = "pvt-target";
        d.style.left = rand(10, arena.clientWidth - 150) + "px";
        d.style.top = rand(10, arena.clientHeight - 150) + "px";
        d.addEventListener("click", (e) => { e.stopPropagation(); d.remove(); to = setTimeout(spawn, rand(800, 2000)); });
        arena.appendChild(d); target = d;
      };
      to = setTimeout(spawn, 800);
      return () => { clearTimeout(to); };
    },
    run(stage, controls, done) {
      const TRIALS = 6, LAPSE = 500;
      const reactions = []; let lapses = 0, trial = 0, shownAt = 0, waiting = false, to = null;
      stage.classList.add("pvt-dark");
      const msg = document.createElement("div"); msg.className = "center-msg"; stage.appendChild(msg);

      function schedule() {
        if (trial >= TRIALS) return finish();
        setProgress("Intento " + (trial + 1) + " de " + TRIALS);
        msg.textContent = "Espere… mire la pantalla";
        to = setTimeout(spawn, rand(1000, 4000));
      }
      function spawn() {
        const d = document.createElement("div"); d.className = "pvt-target";
        d.style.left = rand(10, stage.clientWidth - 220) + "px";
        d.style.top = rand(10, stage.clientHeight - 220) + "px";
        let missTimer = null;
        // SOLO el círculo cuenta como respuesta (arreglo del bug)
        d.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!waiting) return;
          clearTimeout(missTimer);
          const rt = Math.round(performance.now() - shownAt);
          waiting = false; d.remove(); reactions.push(rt);
          if (rt > LAPSE) lapses++;
          msg.textContent = rt + " ms";
          trial++; setTimeout(schedule, 700);
        });
        stage.appendChild(d);
        shownAt = performance.now(); waiting = true; msg.textContent = "";
        // Si no lo toca en 3 s, cuenta como lapso y avanza solo (no se congela)
        missTimer = setTimeout(() => {
          if (!waiting) return;
          waiting = false; d.remove(); reactions.push(3000); lapses++;
          msg.textContent = "Muy lento";
          trial++; setTimeout(schedule, 700);
        }, 3000);
      }
      function finish() {
        clearTimeout(to);
        const avg = reactions.length ? Math.round(reactions.reduce((a, b) => a + b) / reactions.length) : 9999;
        state.results.pvt = { avg, lapses, label: "Reacción", value: avg + " ms" };
        done();
      }
      schedule();
      return () => clearTimeout(to);
    }
  });

  /* ---- 2. SECUENCIA DE RUTA (TMT) ---- */
  TESTS.push({
    key: "tmt", nombre: "Secuencia de Ruta", icon: "🔢", duracion: 45,
    instr: "Toque los números EN ORDEN: 1, 2, 3… hasta el último.",
    practice(arena) {
      // mini: 1..4
      placeOrderedNodes(arena, 4, () => {});
      return () => {};
    },
    run(stage, controls, done) {
      const COUNT = 10; let errores = 0; const t0 = performance.now();
      placeOrderedNodes(stage, COUNT, (errs) => {
        errores = errs;
        state.results.tmt = { totalMs: Math.round(performance.now() - t0), errores, label: "Secuencia", value: ((performance.now() - t0) / 1000).toFixed(1) + " s" };
        done();
      }, setProgress);
      return () => {};
    }
  });

  /* ---- 3. CONTROL DE PASAJEROS (1-back) ---- */
  TESTS.push({
    key: "nback", nombre: "Control de Pasajeros", icon: "🧳", duracion: 30,
    instr: "Compare AHORA con ANTERIOR. Toque REPETIDO solo si son IGUALES.",
    practice(arena) {
      const icons = ["👜", "🎒", "🧳", "👤"];
      const wrap = document.createElement("div"); wrap.className = "nback-compare nback-compare-prac";
      wrap.innerHTML = `
        <div class="nb-panel nb-prev"><span class="nb-label">ANTERIOR</span><div class="nb-box" id="pp">—</div></div>
        <div class="nb-vs">vs</div>
        <div class="nb-panel nb-now"><span class="nb-label">AHORA</span><div class="nb-box" id="pn">—</div></div>`;
      wrap.style.position = "absolute"; wrap.style.top = "8px"; wrap.style.left = "0"; wrap.style.right = "0";
      arena.appendChild(wrap);
      const pp = wrap.querySelector("#pp"), pn = wrap.querySelector("#pn");
      const btn = document.createElement("button"); btn.className = "btn btn-go"; btn.textContent = "REPETIDO ✓";
      btn.style.position = "absolute"; btn.style.bottom = "12px"; btn.style.left = "50%"; btn.style.transform = "translateX(-50%)";
      arena.appendChild(btn);
      let prev = "—", iv = null;
      const tick = () => { const ic = icons[Math.floor(Math.random() * icons.length)]; pp.textContent = prev; pn.textContent = ic; prev = ic; };
      tick(); iv = setInterval(tick, 1500);
      btn.addEventListener("click", () => { pn.classList.add("nb-good"); setTimeout(() => pn.classList.remove("nb-good"), 300); });
      return () => clearInterval(iv);
    },
    run(stage, controls, done) {
      const ICONS = ["👜", "🎒", "🧳", "👨", "👩", "👶", "🧑"];
      const LEN = 14, SHOW = 1800;
      const seq = []; let objetivos = 0;
      for (let i = 0; i < LEN; i++) {
        if (i > 0 && Math.random() < 0.33) seq.push(seq[i - 1]);
        else { let p; do { p = ICONS[Math.floor(Math.random() * ICONS.length)]; } while (i > 0 && p === seq[i - 1]); seq.push(p); }
      }
      for (let i = 1; i < seq.length; i++) if (seq[i] === seq[i - 1]) objetivos++;

      // Dos paneles: ANTERIOR (tenue) y AHORA (destacado)
      const wrap = document.createElement("div"); wrap.className = "nback-compare";
      wrap.innerHTML = `
        <div class="nb-panel nb-prev">
          <span class="nb-label">ANTERIOR</span>
          <div class="nb-box" id="nb-prev-box">—</div>
        </div>
        <div class="nb-vs">vs</div>
        <div class="nb-panel nb-now">
          <span class="nb-label">AHORA</span>
          <div class="nb-box" id="nb-now-box">—</div>
        </div>`;
      stage.appendChild(wrap);
      const prevBox = wrap.querySelector("#nb-prev-box");
      const nowBox = wrap.querySelector("#nb-now-box");

      const btn = document.createElement("button"); btn.className = "btn btn-go btn-big"; btn.textContent = "REPETIDO ✓";
      controls.appendChild(btn);

      let idx = -1, aciertos = 0, falsas = 0, responded = false, to = null;
      function next() {
        idx++;
        if (idx >= seq.length) return finish();
        responded = false;
        prevBox.textContent = idx > 0 ? seq[idx - 1] : "—";
        nowBox.textContent = seq[idx];
        nowBox.classList.add("flash"); setTimeout(() => nowBox.classList.remove("flash"), 250);
        // marcar si son iguales visualmente al comparar (sin delatar respuesta: solo resalta los bordes)
        setProgress((idx + 1) + " de " + seq.length);
        to = setTimeout(next, SHOW);
      }
      btn.addEventListener("click", () => {
        if (responded || idx < 0) return; responded = true;
        const isTarget = idx > 0 && seq[idx] === seq[idx - 1];
        if (isTarget) { aciertos++; feedback(true); } else { falsas++; feedback(false); }
      });
      function feedback(good) {
        nowBox.classList.add(good ? "nb-good" : "nb-bad");
        setTimeout(() => nowBox.classList.remove("nb-good", "nb-bad"), 400);
      }
      function finish() {
        clearTimeout(to);
        const pct = objetivos ? Math.round((aciertos / objetivos) * 100) : 100;
        state.results.nback = { pct, falsas, label: "Atención", value: pct + "%" };
        done();
      }
      next();
      return () => clearTimeout(to);
    }
  });

  /* ---- 4. MEMORIA DE PLACA (5 placas peruanas, teclado alfanumérico) ---- */
  TESTS.push({
    key: "placa", nombre: "Memoria de Placa", icon: "🔖", duracion: 60,
    instr: "Verá una placa por un instante. Memorícela y luego escríbala completa (letras y números).",
    practice(arena) {
      const p = document.createElement("div"); p.className = "plate"; p.textContent = "ABC-123";
      p.style.position = "absolute"; p.style.top = "40%"; p.style.left = "50%"; p.style.transform = "translate(-50%,-50%)";
      arena.appendChild(p);
      return () => {};
    },
    run(stage, controls, done) {
      const TOTAL = 5;          // 5 placas diferentes
      const SHOW = 2000;        // mitad del tiempo anterior (antes 4000)
      let ronda = 0, aciertos = 0, to = null;

      function nextPlate() {
        if (ronda >= TOTAL) return finish();
        ronda++;
        const plate = randomPlate();
        setProgress("Placa " + ronda + " de " + TOTAL + " · Memorice");
        stage.innerHTML = "";
        const box = document.createElement("div"); box.className = "plate"; box.textContent = plate;
        stage.appendChild(box);
        to = setTimeout(() => askInput(plate), SHOW);
      }

      function askInput(plate) {
        stage.innerHTML = "";
        setProgress("Placa " + ronda + " de " + TOTAL + " · Escríbala");
        const inp = document.createElement("div"); inp.className = "plate-input"; inp.textContent = "";
        stage.appendChild(inp);

        const pad = document.createElement("div"); pad.className = "keypad-full";
        const filas = [
          ["A","B","C","D","E","F","G","H","I","J"],
          ["K","L","M","N","O","P","Q","R","S","T"],
          ["U","V","W","X","Y","Z","0","1","2","3"],
          ["4","5","6","7","8","9","-","BORRAR","OK"]
        ];
        filas.forEach((fila) => {
          const row = document.createElement("div"); row.className = "key-row";
          fila.forEach((k) => {
            const b = document.createElement("button"); b.className = "key"; b.textContent = k;
            if (k === "BORRAR") b.classList.add("key-wide");
            if (k === "OK") b.classList.add("key-ok");
            b.addEventListener("click", () => {
              if (k === "BORRAR") inp.textContent = inp.textContent.slice(0, -1);
              else if (k === "OK") { check(plate, inp.textContent); }
              else if (inp.textContent.replace(/-/g, "").length < 7) inp.textContent += k;
            });
            row.appendChild(b);
          });
          pad.appendChild(row);
        });
        stage.appendChild(pad);
      }

      function norm(s) { return s.toUpperCase().replace(/[^A-Z0-9]/g, ""); }
      function check(plate, answer) {
        if (norm(answer) === norm(plate)) aciertos++;
        nextPlate();
      }
      function finish() {
        clearTimeout(to);
        const correcto = aciertos >= 3; // acierta la mayoría (3 de 5)
        state.results.placa = { correcto, aciertos, total: TOTAL, label: "Memoria", value: aciertos + "/" + TOTAL };
        done();
      }
      nextPlate();
      return () => clearTimeout(to);
    }
  });

  /* ---- 5. ATENCIÓN DIVIDIDA (semáforo + freno) ---- */
  TESTS.push({
    key: "dual", nombre: "Atención Dividida", icon: "🚦", duracion: 35,
    instr: "Si la luz se pone ROJA, toque FRENAR. Ignore la verde. Sea rápido.",
    practice(arena) {
      const luz = document.createElement("div"); luz.className = "luz";
      luz.style.position = "absolute"; luz.style.top = "20px"; luz.style.left = "50%"; luz.style.transform = "translateX(-50%)";
      luz.style.width = "80px"; luz.style.height = "80px"; luz.style.borderRadius = "50%"; luz.style.background = "#333";
      arena.appendChild(luz);
      const btn = document.createElement("button"); btn.className = "btn btn-go"; btn.textContent = "FRENAR";
      btn.style.position = "absolute"; btn.style.bottom = "16px"; btn.style.left = "50%"; btn.style.transform = "translateX(-50%)";
      arena.appendChild(btn);
      let iv = setInterval(() => {
        const red = Math.random() < 0.5;
        luz.style.background = red ? "#ff3b30" : "#34c759";
        luz.style.boxShadow = "0 0 30px " + (red ? "#ff3b30" : "#34c759");
      }, 1200);
      return () => clearInterval(iv);
    },
    run(stage, controls, done) {
      const ROUNDS = 12; let round = 0, isRed = false, shownAt = 0, hits = 0, errors = 0, rts = [], to = null, responded = false;
      const luz = document.createElement("div"); luz.className = "luz"; luz.style.width = luz.style.height = "clamp(90px,16vw,140px)";
      stage.appendChild(luz);
      const btn = document.createElement("button"); btn.className = "btn btn-go btn-big"; btn.textContent = "FRENAR"; controls.appendChild(btn);
      function nextRound() {
        if (round >= ROUNDS) return finish();
        round++; setProgress("Ronda " + round + " de " + ROUNDS);
        luz.className = "luz"; responded = false;
        to = setTimeout(() => {
          isRed = Math.random() < 0.55;
          luz.classList.add(isRed ? "rojo" : "verde", "on");
          shownAt = performance.now();
          to = setTimeout(() => {
            if (isRed && !responded) errors++; // omitió un rojo
            nextRound();
          }, 1000);
        }, rand(450, 1200));
      }
      btn.addEventListener("click", () => {
        if (responded) return; responded = true;
        if (isRed) { hits++; rts.push(Math.round(performance.now() - shownAt)); }
        else errors++; // frenó en verde
      });
      function finish() {
        clearTimeout(to);
        const avg = rts.length ? Math.round(rts.reduce((a, b) => a + b) / rts.length) : 0;
        state.results.dual = { errors, avg, label: "Atención dividida", value: errors + " err" };
        done();
      }
      nextRound();
      return () => clearTimeout(to);
    }
  });

  /* ---- 6. PULSO FIRME (seguir un objetivo móvil) ---- */
  TESTS.push({
    key: "pulso", nombre: "Pulso Firme", icon: "🤚", duracion: 25,
    instr: "Mantenga el dedo DENTRO del círculo mientras se mueve. No lo suelte.",
    practice(arena) {
      runMovingTarget(arena, null, true);
      return () => {};
    },
    run(stage, controls, done) {
      setProgress("Siga el círculo sin soltar");
      const ctrl = runMovingTarget(stage, (resultado) => {
        // resultado.dentroPct = % del tiempo que mantuvo el dedo dentro
        const firme = resultado.dentroPct >= 70;
        state.results.pulso = { dentroPct: resultado.dentroPct, label: "Pulso",
          value: firme ? "Firme (" + resultado.dentroPct + "%)" : "Inestable (" + resultado.dentroPct + "%)",
          firme };
        done();
      }, false);
      return ctrl.cleanup;
    }
  });

  // Objetivo móvil que recorre una trayectoria aleatoria suave.
  // onDone(resultado) en modo real; modo práctica = bucle infinito sin medir.
  function runMovingTarget(container, onDone, practica) {
    const DURACION = 8000;     // recorrido de 8 s
    const target = document.createElement("div");
    target.className = "pulse-target pulse-moving"; target.textContent = "✋";
    container.appendChild(target);

    // tamaño 15% más grande que el original (~115 -> ~132 base)
    const size = Math.max(104, Math.min(161, container.clientWidth * 0.184));
    target.style.width = target.style.height = size + "px";

    // trayectoria: puntos de control aleatorios
    const W = container.clientWidth, H = container.clientHeight, m = size / 2 + 8;
    const pts = [];
    const N = 5;
    for (let i = 0; i < N; i++) pts.push({ x: rand(m, W - m), y: rand(m, H - m) });

    let holding = false, raf = null, startMove = null, framesIn = 0, framesTotal = 0, ended = false;
    let px = pts[0].x, py = pts[0].y;
    place(px, py);

    function place(x, y) { target.style.left = (x - size / 2) + "px"; target.style.top = (y - size / 2) + "px"; }
    function pt(e) { const t = e.touches ? e.touches[0] : e; return { x: t.clientX, y: t.clientY }; }
    function within(x, y) {
      const r = target.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      return Math.hypot(x - cx, y - cy) < r.width / 2;
    }
    function down(e) { const p = pt(e); if (within(p.x, p.y)) { holding = true; target.classList.add("holding"); } }
    function up() { holding = false; target.classList.remove("holding"); }

    function loop(ts) {
      if (ended) return;
      if (startMove == null) startMove = ts;
      const elapsed = ts - startMove;
      const prog = Math.min(1, elapsed / DURACION);
      // interpolar a lo largo de los puntos (curva por segmentos)
      const seg = prog * (N - 1);
      const i = Math.min(N - 2, Math.floor(seg));
      const f = seg - i;
      px = pts[i].x + (pts[i + 1].x - pts[i].x) * easeInOut(f);
      py = pts[i].y + (pts[i + 1].y - pts[i].y) * easeInOut(f);
      place(px, py);

      if (!practica) {
        framesTotal++;
        if (holding) framesIn++;
      }
      if (prog >= 1) { return end(); }
      raf = requestAnimationFrame(loop);
    }
    function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

    function end() {
      if (practica) { startMove = null; raf = requestAnimationFrame(loop); return; } // reinicia en práctica
      if (ended) return; ended = true;
      cancelAnimationFrame(raf);
      const dentroPct = framesTotal ? Math.round((framesIn / framesTotal) * 100) : 0;
      if (onDone) onDone({ dentroPct });
    }

    container.addEventListener("pointerdown", down);
    container.addEventListener("pointerup", up);
    container.addEventListener("pointerleave", up);
    raf = requestAnimationFrame(loop);

    return { cleanup: () => { ended = true; cancelAnimationFrame(raf); } };
  }

  /* ---- 7. SEÑALES DE TRÁNSITO (go/no-go) ---- */
  TESTS.push({
    key: "senal", nombre: "Señales de Tránsito", icon: "🛑", duracion: 30,
    instr: "Toque PASAR con la señal VERDE (✅). NO toque con la roja (🛑).",
    practice(arena) {
      const d = document.createElement("div"); d.className = "signal";
      d.style.position = "absolute"; d.style.top = "50%"; d.style.left = "50%"; d.style.transform = "translate(-50%,-50%)";
      arena.appendChild(d);
      let iv = setInterval(() => { d.textContent = Math.random() < 0.5 ? "✅" : "🛑"; }, 1200);
      return () => clearInterval(iv);
    },
    run(stage, controls, done) {
      const ROUNDS = 14; let round = 0, isGo = false, shown = 0, responded = false, correct = 0, wrong = 0, to = null;
      const d = document.createElement("div"); d.className = "signal"; stage.appendChild(d);
      const btn = document.createElement("button"); btn.className = "btn btn-go btn-big"; btn.textContent = "PASAR"; controls.appendChild(btn);
      function next() {
        if (round >= ROUNDS) return finish();
        round++; setProgress("Señal " + round + " de " + ROUNDS); responded = false; d.textContent = "";
        to = setTimeout(() => {
          isGo = Math.random() < 0.55; d.textContent = isGo ? "✅" : "🛑"; shown = performance.now();
          to = setTimeout(() => { if (isGo && !responded) wrong++; next(); }, 1040);
        }, rand(350, 1000));
      }
      btn.addEventListener("click", () => {
        if (responded || !d.textContent) return; responded = true;
        if (isGo) correct++; else wrong++;
      });
      function finish() { clearTimeout(to); state.results.senal = { wrong, label: "Señales", value: wrong + " err" }; done(); }
      next();
      return () => clearTimeout(to);
    }
  });

  /* ---- 8. VISTA LATERAL (visión periférica) ---- */
  TESTS.push({
    key: "perif", nombre: "Vista Lateral", icon: "👀", duracion: 30,
    instr: "Mire la CRUZ del centro. Cuando vea un punto al borde, tóquelo rápido.",
    practice(arena) {
      const cross = document.createElement("div"); cross.className = "fix-cross"; cross.textContent = "+"; arena.appendChild(cross);
      const spawn = () => { const dot = document.createElement("div"); dot.className = "periph-dot";
        dot.style.left = rand(0, arena.clientWidth - 91) + "px"; dot.style.top = rand(0, arena.clientHeight - 91) + "px";
        dot.addEventListener("click", () => { dot.remove(); to = setTimeout(spawn, rand(600, 1500)); }); arena.appendChild(dot); };
      let to = setTimeout(spawn, 800);
      return () => clearTimeout(to);
    },
    run(stage, controls, done) {
      const TRIALS = 6; let trial = 0, shown = 0, rts = [], misses = 0, to = null;
      const cross = document.createElement("div"); cross.className = "fix-cross"; cross.textContent = "+"; stage.appendChild(cross);
      function next() {
        if (trial >= TRIALS) return finish();
        setProgress("Objetivo " + (trial + 1) + " de " + TRIALS);
        to = setTimeout(spawn, rand(900, 2500));
      }
      function spawn() {
        const dot = document.createElement("div"); dot.className = "periph-dot";
        // siempre cerca de un borde
        const edge = Math.floor(Math.random() * 4);
        const W = stage.clientWidth, H = stage.clientHeight, s = 91;
        let x, y;
        if (edge === 0) { x = rand(0, W - s); y = 10; }
        else if (edge === 1) { x = W - s - 10; y = rand(0, H - s); }
        else if (edge === 2) { x = rand(0, W - s); y = H - s - 10; }
        else { x = 10; y = rand(0, H - s); }
        dot.style.left = x + "px"; dot.style.top = y + "px";
        shown = performance.now();
        const miss = setTimeout(() => { misses++; dot.remove(); trial++; next(); }, 1400);
        dot.addEventListener("click", (e) => { e.stopPropagation(); clearTimeout(miss); rts.push(Math.round(performance.now() - shown)); dot.remove(); trial++; next(); });
        stage.appendChild(dot);
      }
      function finish() {
        clearTimeout(to);
        const avg = rts.length ? Math.round(rts.reduce((a, b) => a + b) / rts.length) : 9999;
        state.results.perif = { avg, misses, label: "Vista lateral", value: misses + " perd." };
        done();
      }
      next();
      return () => clearTimeout(to);
    }
  });

  /* =================================================================
     HELPERS COMPARTIDOS
  ================================================================= */
  function setProgress(txt) { $("test-progress").textContent = txt; }

  function placeOrderedNodes(container, count, onDone, progressFn) {
    container.querySelectorAll(".tmt-node").forEach((n) => n.remove());
    const w = container.clientWidth, h = container.clientHeight;
    const size = Math.max(74, Math.min(102, w * 0.105));
    const placed = []; let next = 1, errores = 0;
    for (let n = 1; n <= count; n++) {
      let x, y, ok, tries = 0;
      do {
        x = 10 + Math.random() * (w - size - 20);
        y = 10 + Math.random() * (h - size - 20);
        ok = placed.every((p) => Math.hypot(p.x - x, p.y - y) > size * 1.3);
        tries++;
      } while (!ok && tries < 80);
      placed.push({ x, y });
      const node = document.createElement("div"); node.className = "tmt-node"; node.textContent = n;
      node.style.left = x + "px"; node.style.top = y + "px";
      node.addEventListener("click", () => {
        if (node.classList.contains("done")) return;
        if (parseInt(node.textContent, 10) === next) {
          node.classList.add("done"); next++;
          if (progressFn) progressFn(next > count ? "¡Completo!" : "Toque el " + next);
          if (next > count) setTimeout(() => onDone(errores), 500);
        } else { errores++; node.classList.remove("wrong"); void node.offsetWidth; node.classList.add("wrong"); }
      });
      container.appendChild(node);
    }
    if (progressFn) progressFn("Toque el 1");
  }

  function makePulseTarget(container) {
    const t = document.createElement("div"); t.className = "pulse-target"; t.textContent = "✋";
    t.style.left = (container.clientWidth / 2 - 60) + "px";
    t.style.top = (container.clientHeight / 2 - 60) + "px";
    container.appendChild(t); return t;
  }

  function randomPlate() {
    const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const a = L[Math.floor(Math.random() * L.length)] + L[Math.floor(Math.random() * L.length)] + L[Math.floor(Math.random() * L.length)];
    const n = String(Math.floor(100 + Math.random() * 900));
    return a + "-" + n;   // formato peruano, ej. VPR-578
  }

  /* =================================================================
     SECUENCIADOR DE PRUEBAS
  ================================================================= */
  let testIndex = 0;
  let cleanupFn = null;

  function startBattery() {
    testIndex = 0;
    state.results = {};
    runPracticeFor(testIndex);
  }

  function runPracticeFor(i) {
    const t = TESTS[i];
    $("prac-num").textContent = "Prueba " + (i + 1) + " de " + TESTS.length;
    $("prac-icon").textContent = t.icon;
    $("prac-titulo").textContent = "Práctica: " + t.nombre;
    $("prac-texto").textContent = t.instr;
    const arena = $("prac-arena");
    arena.classList.add("hidden"); arena.innerHTML = "";
    $("prac-countdown").textContent = "";
    $("btn-prac-start").classList.remove("hidden");
    $("btn-prac-real").classList.add("hidden");

    let practiceCleanup = null, cdTimer = null;
    $("btn-prac-start").onclick = () => {
      $("btn-prac-start").classList.add("hidden");
      arena.classList.remove("hidden");
      $("prac-texto").textContent = "Practique libremente (sin nota):";
      // arena ya visible → dimensiones correctas
      practiceCleanup = t.practice(arena) || (() => {});
      let secs = 10; $("prac-countdown").textContent = secs;
      cdTimer = setInterval(() => {
        secs--; $("prac-countdown").textContent = secs > 0 ? secs : "✓";
        if (secs <= 0) {
          clearInterval(cdTimer);
          if (practiceCleanup) practiceCleanup();
          arena.classList.add("hidden"); arena.innerHTML = "";
          $("prac-texto").textContent = "¡Bien! Ahora va la prueba real.";
          $("btn-prac-real").classList.remove("hidden");
        }
      }, 1000);
    };
    $("btn-prac-real").onclick = () => {
      if (practiceCleanup) practiceCleanup();
      clearInterval(cdTimer);
      launchReal(i);
    };
    show("screen-practica");
  }

  function launchReal(i) {
    const t = TESTS[i];
    const stage = $("test-stage"), controls = $("test-controls");
    stage.className = "stage"; stage.innerHTML = ""; controls.innerHTML = "";
    $("test-tag").textContent = "Prueba " + (i + 1) + " · " + t.nombre;
    setProgress("");
    show("screen-test");

    // ---- Contador de tiempo de la prueba ----
    const dur = t.duracion || 40;           // segundos máximos por prueba
    let restante = dur;
    let avanzado = false;                   // evita avanzar dos veces
    const timerEl = $("test-timer");
    timerEl.classList.remove("low");
    renderTimer(restante);

    const countdown = setInterval(() => {
      restante--;
      renderTimer(restante);
      if (restante <= 5) timerEl.classList.add("low");
      if (restante <= 0) { clearInterval(countdown); finalizar(); } // tiempo agotado: cerrar igual
    }, 1000);

    function renderTimer(s) { timerEl.textContent = (s < 0 ? 0 : s) + "s"; }

    // done() que pasa cada prueba al terminar por sí misma
    function finalizar() {
      if (avanzado) return;
      avanzado = true;
      clearInterval(countdown);
      if (cleanupFn) { try { cleanupFn(); } catch (e) {} cleanupFn = null; }
      testIndex++;
      if (testIndex < TESTS.length) runPracticeFor(testIndex);
      else { show("screen-procesando"); setTimeout(evaluate, 1600); }
    }

    // IMPORTANTE: construir DESPUÉS de mostrar la pantalla (dimensiones correctas)
    requestAnimationFrame(() => {
      cleanupFn = t.run(stage, controls, finalizar) || null;
    });
  }

  /* =================================================================
     REGISTRO + INTRO
  ================================================================= */
  $("btn-comenzar").addEventListener("click", () => {
    const nombre = $("inp-nombre").value.trim();
    const edad = parseInt($("inp-edad").value, 10);
    const err = $("reg-error");
    if (nombre.length < 2) { err.textContent = "Por favor escriba su nombre."; return; }
    if (isNaN(edad) || edad < 18 || edad > 80) { err.textContent = "Escriba una edad válida (18 a 80)."; return; }
    err.textContent = ""; state.nombre = nombre; state.edad = edad;
    const list = $("intro-list");
    list.innerHTML = TESTS.map((t, i) => `<div class="step"><span>${i + 1}</span> ${t.icon} ${t.nombre}</div>`).join("");
    show("screen-intro");
  });
  $("btn-intro-next").addEventListener("click", startBattery);

  /* =================================================================
     MOTOR DE EVALUACIÓN (umbrales simulados, ajuste por edad)
  ================================================================= */
  function evaluate() {
    const r = state.results;
    // Umbrales ajustados por edad (versión permisiva)
    let pvtTh = 650; if (state.edad > 45) pvtTh += Math.min(120, (state.edad - 45) * 8);
    const perifTh = 850 + (state.edad > 45 ? Math.min(180, (state.edad - 45) * 9) : 0);

    // Tabla de criterios: cada fila se usa para el veredicto Y para la comparación final
    const criterios = [
      {
        prueba: "Freno Rápido", mide: "Tiempo de reacción",
        tuValor: r.pvt ? r.pvt.avg + " ms" : "Sin dato",
        optimo: "≤ " + pvtTh + " ms",
        ok: (r.pvt?.avg ?? 9999) <= pvtTh && (r.pvt?.lapses ?? 9) <= 3,
        recOK: "Buenos reflejos para frenar a tiempo.",
        recMal: "Reflejos lentos: señal de cansancio. Descanse antes de manejar."
      },
      {
        prueba: "Secuencia de Ruta", mide: "Atención y rastreo visual",
        tuValor: r.tmt ? r.tmt.errores + " errores" : "Sin dato",
        optimo: "≤ 4 errores",
        ok: (r.tmt?.errores ?? 9) <= 4,
        recOK: "Buena capacidad para seguir una secuencia sin perderse.",
        recMal: "Dificultad para seguir el orden: revise su concentración."
      },
      {
        prueba: "Control de Pasajeros", mide: "Memoria de trabajo",
        tuValor: r.nback ? r.nback.pct + "% aciertos" : "Sin dato",
        optimo: "≥ 40% aciertos",
        ok: (r.nback?.pct ?? 0) >= 40 && (r.nback?.falsas ?? 9) <= 4,
        recOK: "Buena memoria inmediata.",
        recMal: "Memoria inmediata baja: puede indicar fatiga mental."
      },
      {
        prueba: "Memoria de Placa", mide: "Memoria de corto plazo",
        tuValor: r.placa ? r.placa.value : "Sin dato",
        optimo: "≥ 3 de 5 correctas",
        ok: !!(r.placa?.correcto),
        recOK: "Retiene bien datos importantes.",
        recMal: "No recordó las placas: descanse para mejorar la memoria."
      },
      {
        prueba: "Atención Dividida", mide: "Atención y control de impulsos",
        tuValor: r.dual ? r.dual.errors + " errores" : "Sin dato",
        optimo: "≤ 2 errores",
        ok: (r.dual?.errors ?? 9) <= 2,
        recOK: "Reacciona bien y no se confunde con distractores.",
        recMal: "Errores al filtrar señales: atención reducida."
      },
      {
        prueba: "Pulso Firme", mide: "Estabilidad y seguimiento motor",
        tuValor: r.pulso ? r.pulso.value : "Sin dato",
        optimo: "Mantener dentro ≥ 70% del recorrido",
        ok: !!(r.pulso?.firme),
        recOK: "Buen control y seguimiento con la mano.",
        recMal: "Costó seguir el objetivo: puede ser cansancio o nerviosismo."
      },
      {
        prueba: "Señales de Tránsito", mide: "Decisión rápida (sí/no)",
        tuValor: r.senal ? r.senal.wrong + " errores" : "Sin dato",
        optimo: "≤ 4 errores",
        ok: (r.senal?.wrong ?? 9) <= 4,
        recOK: "Distingue bien cuándo avanzar y cuándo no.",
        recMal: "Confunde señales: revise su nivel de alerta."
      },
      {
        prueba: "Vista Lateral", mide: "Visión periférica",
        tuValor: r.perif ? r.perif.avg + " ms" : "Sin dato",
        optimo: "≤ " + perifTh + " ms",
        ok: (r.perif?.avg ?? 9999) <= perifTh && (r.perif?.misses ?? 9) <= 4,
        recOK: "Detecta bien lo que aparece a los lados.",
        recMal: "Tarda en ver lo lateral: peligroso para peatones y cruces."
      }
    ];

    const passed = criterios.filter((c) => c.ok).length;
    const fueraDeRango = criterios.length - passed;
    // Regla: 3 o más pruebas fuera de rango => NO APTO (se permiten hasta 2 fallos)
    const apto = fueraDeRango < 3;
    renderResult(apto, criterios, passed);
  }

  function renderResult(apto, criterios, passed) {
    const v = $("verdict");
    v.classList.remove("apto", "noapto"); v.classList.add(apto ? "apto" : "noapto");
    $("verdict-icon").textContent = apto ? "✅" : "🛑";
    $("verdict-text").textContent = apto ? "APTO" : "NO APTO";
    $("verdict-name").textContent = state.nombre;

    // Resumen rápido en tarjetas
    const items = criterios.map((c) =>
      `<div class="summary-item ${c.ok ? "ok" : "bad"}"><small>${c.prueba}</small><b>${c.tuValor}</b><span class="chip">${c.ok ? "✓ Bien" : "✗ Bajo"}</span></div>`
    ).join("");
    $("verdict-summary").innerHTML = items;

    // Tabla comparativa: óptimo vs tu resultado vs recomendación
    const filas = criterios.map((c) => `
      <tr class="${c.ok ? "row-ok" : "row-bad"}">
        <td class="cmp-prueba">${c.prueba}<small>${c.mide}</small></td>
        <td>${c.optimo}</td>
        <td><b>${c.tuValor}</b></td>
        <td>${c.ok ? "✅ Dentro del rango" : "⚠️ Fuera del rango"}</td>
        <td class="cmp-rec">${c.ok ? c.recOK : c.recMal}</td>
      </tr>`).join("");

    $("verdict-table").innerHTML = `
      <h3 class="cmp-title">Comparación: rangos óptimos de conducción vs. sus resultados</h3>
      <div class="cmp-scroll">
        <table class="cmp-table">
          <thead>
            <tr><th>Prueba (qué mide)</th><th>Rango óptimo</th><th>Su resultado</th><th>Estado</th><th>Recomendación</th></tr>
          </thead>
          <tbody>${filas}</tbody>
        </table>
      </div>
      <p class="cmp-score">Pruebas dentro del rango óptimo: <b>${passed} de 8</b></p>`;

    $("verdict-note").innerHTML = apto
      ? "<b>Recomendación general:</b> Está en buenas condiciones para conducir. Maneje con precaución y haga pausas cada 2 horas."
      : "<b>Recomendación general:</b> Conviene descansar antes de salir a ruta. Avise a su supervisor para coordinar el relevo o una pausa más larga.";

    // Nota de validez (importante: umbrales simulados)
    $("verdict-disclaimer").textContent =
      "Nota: los rangos óptimos mostrados son valores de referencia simulados y deben ser validados por un especialista en salud ocupacional antes de usarse en decisiones laborales.";

    show("screen-resultado");
  }

  /* ---------- REINICIO ---------- */
  $("btn-reiniciar").addEventListener("click", () => {
    if (cleanupFn) { cleanupFn(); cleanupFn = null; }
    $("inp-nombre").value = ""; $("inp-edad").value = ""; $("reg-error").textContent = "";
    show("screen-registro");
  });

})();
