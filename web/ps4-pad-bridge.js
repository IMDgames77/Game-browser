(function () {
  "use strict";
  const K = {
    Z:{key:"z",code:"KeyZ",kc:90}, S:{key:"s",code:"KeyS",kc:83},
    L:{key:"ArrowLeft",code:"ArrowLeft",kc:37}, R:{key:"ArrowRight",code:"ArrowRight",kc:39},
    SP:{key:" ",code:"Space",kc:32}, F:{key:"f",code:"KeyF",kc:70},
    H:{key:"h",code:"KeyH",kc:72}, C:{key:"c",code:"KeyC",kc:67},
    M:{key:"m",code:"KeyM",kc:77}, N:{key:"n",code:"KeyN",kc:78},
    X:{key:"x",code:"KeyX",kc:88}, ESC:{key:"Escape",code:"Escape",kc:27}
  };
  // زر الدراع -> مفتاح اللعبة
  const MAP = {7:K.Z, 6:K.S, 0:K.SP, 1:K.H, 2:K.F, 3:K.C, 4:K.M, 5:K.N, 8:K.X, 9:K.ESC,
               14:K.L, 15:K.R};
  const COMBO = [4,5,6,7];          // L1 R1 L2 R2
  const HOLD  = 450;                 // مدة الضغط المطوّل
  const DEAD  = 0.28, SPEED = 14, SCROLL = 18;

  let mouseMode = false, held = 0, down = new Set(), cx = innerWidth/2, cy = innerHeight/2;

  const cur = document.createElement("div");
  cur.style.cssText = "position:fixed;left:0;top:0;width:18px;height:18px;border-radius:50%;" +
    "background:#fff;border:2px solid #111;box-shadow:0 2px 6px rgba(0,0,0,.6);" +
    "z-index:2147483647;pointer-events:none;display:none;will-change:transform";
  const tip = document.createElement("div");
  tip.style.cssText = "position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:2147483647;" +
    "background:rgba(0,0,0,.82);color:#fff;font:600 15px system-ui;padding:8px 16px;" +
    "border-radius:999px;display:none;pointer-events:none";
  addEventListener("DOMContentLoaded", () => document.body.append(cur, tip));

  const toast = (t) => { tip.textContent = t; tip.style.display = "block";
                         clearTimeout(toast.t); toast.t = setTimeout(() => tip.style.display="none", 1400); };

  function key(type, d) {
    document.dispatchEvent(new KeyboardEvent(type, {key:d.key, code:d.code, keyCode:d.kc,
      which:d.kc, bubbles:true, cancelable:true}));
  }
  function press(id, d, on) {
    const k = id + d.code;
    if (on && !down.has(k)) { down.add(k); key("keydown", d); }
    else if (!on && down.has(k)) { down.delete(k); key("keyup", d); }
  }
  function releaseAll() { down.forEach(k => {}); 
    Object.values(MAP).forEach(d => key("keyup", d)); down.clear(); }

  function click(x, y) {
    const el = document.elementFromPoint(x, y); if (!el) return;
    const o = {clientX:x, clientY:y, bubbles:true, cancelable:true, view:window, button:0};
    ["pointerdown","mousedown","pointerup","mouseup","click"].forEach(t => {
      const E = t.startsWith("pointer") && window.PointerEvent ? PointerEvent : MouseEvent;
      el.dispatchEvent(new E(t, o));
    });
    if (el.focus) el.focus();
  }

  function setMode(m) {
    mouseMode = m; cur.style.display = m ? "block" : "none";
    if (m) releaseAll();
    toast(m ? "وضع الماوس 🖱" : "وضع الكنترولر 🎮");
  }

  let prevCross = false;
  function loop() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = [...pads].find(Boolean);
    if (p) {
      const b = p.buttons, ax = p.axes;
      const comboOn = COMBO.every(i => b[i] && b[i].pressed);
      if (comboOn) { held = held || performance.now();
                     if (performance.now() - held > HOLD) { setMode(!mouseMode); held = -1e9; } }
      else held = 0;

      if (!comboOn && held >= 0) {
        if (mouseMode) {
          const lx = Math.abs(ax[0])>DEAD?ax[0]:0, ly = Math.abs(ax[1])>DEAD?ax[1]:0;
          const ry = Math.abs(ax[3])>DEAD?ax[3]:0;
          cx = Math.min(innerWidth-2,  Math.max(0, cx + lx*SPEED));
          cy = Math.min(innerHeight-2, Math.max(0, cy + ly*SPEED));
          cur.style.transform = `translate(${cx-9}px,${cy-9}px)`;
          if (ry) scrollBy(0, ry*SCROLL);
          const el = document.elementFromPoint(cx, cy);
          if (el) el.dispatchEvent(new MouseEvent("mousemove",
                 {clientX:cx, clientY:cy, bubbles:true, view:window}));
          const cross = b[0] && b[0].pressed;
          if (cross && !prevCross) click(cx, cy);
          prevCross = cross;
        } else {
          for (const i in MAP) press(i, MAP[i], b[i] && b[i].pressed);
          const lx = ax[0] || 0;
          press("ax-", K.L, lx < -DEAD);
          press("ax+", K.R, lx >  DEAD);
        }
      }
    }
    requestAnimationFrame(loop);
  }

  addEventListener("gamepadconnected", () => toast("الدراع متصل 🎮"));
  requestAnimationFrame(loop);
})();
