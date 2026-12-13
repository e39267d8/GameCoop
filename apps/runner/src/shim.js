(function () {
  "use strict";
  if (window.__OPENGAME_SHIM_LOADED__) return;
  window.__OPENGAME_SHIM_LOADED__ = true;

  var scriptEl = document.currentScript;
  var gameId = (scriptEl && scriptEl.getAttribute("data-game-id")) || "";
  var version = (scriptEl && scriptEl.getAttribute("data-version")) || "";
  var parentOrigin =
    (scriptEl && scriptEl.getAttribute("data-parent-origin")) || "*";

  var lastInputAt = 0;
  var ACTIVE_WINDOW_MS = 15000;
  var HEARTBEAT_INTERVAL_MS = 5000;

  function markActive() {
    lastInputAt = Date.now();
  }

  window.addEventListener("keydown", markActive, { capture: true, passive: true });
  window.addEventListener("pointerdown", markActive, { capture: true, passive: true });
  window.addEventListener("touchstart", markActive, { capture: true, passive: true });

  // Poll gamepad buttons/axes lightly to detect active controller play
  function checkGamepad() {
    if (!navigator.getGamepads) return;
    try {
      var pads = navigator.getGamepads();
      for (var i = 0; i < pads.length; i++) {
        var pad = pads[i];
        if (!pad) continue;
        for (var b = 0; b < pad.buttons.length; b++) {
          if (pad.buttons[b] && pad.buttons[b].pressed) {
            markActive();
            return;
          }
        }
        for (var a = 0; a < pad.axes.length; a++) {
          if (Math.abs(pad.axes[a]) > 0.25) {
            markActive();
            return;
          }
        }
      }
    } catch (_) {}
  }

  function postToParent(payload) {
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage(payload, parentOrigin);
      } catch (_) {}
    }
  }

  // Heartbeat every 5s
  setInterval(function () {
    checkGamepad();
    var isActive = lastInputAt > 0 && Date.now() - lastInputAt <= ACTIVE_WINDOW_MS;
    postToParent({
      type: "og:heartbeat",
      gameId: gameId,
      version: version,
      active: isActive,
      ts: Date.now(),
    });
  }, HEARTBEAT_INTERVAL_MS);

  // Runtime error reporting
  window.addEventListener("error", function (event) {
    postToParent({
      type: "og:error",
      gameId: gameId,
      version: version,
      message: event.message || "Script error",
      filename: event.filename || "",
      lineno: event.lineno || 0,
    });
  });

  window.addEventListener("unhandledrejection", function (event) {
    var reason = event.reason;
    var msg =
      reason && reason.message ? reason.message : String(reason || "Promise rejected");
    postToParent({
      type: "og:error",
      gameId: gameId,
      version: version,
      message: msg,
    });
  });

  // Optional lightweight virtual gamepad overlay (?overlay=1)
  function mountOverlay() {
    if (document.getElementById("__og_overlay")) return;
    var wrap = document.createElement("div");
    wrap.id = "__og_overlay";
    wrap.style.cssText =
      "position:fixed;inset:auto 0 12px 0;z-index:2147483647;display:flex;justify-content:space-between;padding:0 16px;pointer-events:none;user-select:none;-webkit-user-select:none;";

    function makeBtn(label, key, code) {
      var btn = document.createElement("button");
      btn.textContent = label;
      btn.type = "button";
      btn.style.cssText =
        "pointer-events:auto;width:48px;height:48px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(15,23,42,.55);color:#fff;font:600 15px system-ui,sans-serif;touch-action:none;backdrop-filter:blur(4px);";
      function fire(type) {
        markActive();
        var ev = new KeyboardEvent(type, {
          key: key,
          code: code,
          bubbles: true,
          cancelable: true,
        });
        document.dispatchEvent(ev);
        window.dispatchEvent(ev);
      }
      btn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        btn.style.background = "rgba(47,79,208,.85)";
        fire("keydown");
      });
      function up(e) {
        e.preventDefault();
        btn.style.background = "rgba(15,23,42,.55)";
        fire("keyup");
      }
      btn.addEventListener("pointerup", up);
      btn.addEventListener("pointercancel", up);
      btn.addEventListener("pointerleave", up);
      return btn;
    }

    var dpad = document.createElement("div");
    dpad.style.cssText = "display:grid;grid-template-columns:repeat(3,48px);gap:4px;";
    dpad.appendChild(document.createElement("div"));
    dpad.appendChild(makeBtn("↑", "ArrowUp", "ArrowUp"));
    dpad.appendChild(document.createElement("div"));
    dpad.appendChild(makeBtn("←", "ArrowLeft", "ArrowLeft"));
    dpad.appendChild(makeBtn("↓", "ArrowDown", "ArrowDown"));
    dpad.appendChild(makeBtn("→", "ArrowRight", "ArrowRight"));

    var actions = document.createElement("div");
    actions.style.cssText = "display:flex;align-items:flex-end;gap:10px;";
    actions.appendChild(makeBtn("Space", " ", "Space"));
    actions.appendChild(makeBtn("Z", "z", "KeyZ"));

    wrap.appendChild(dpad);
    wrap.appendChild(actions);
    document.body.appendChild(wrap);
  }

  function onReady() {
    postToParent({
      type: "og:ready",
      gameId: gameId,
      version: version,
    });
    if (window.location.search.indexOf("overlay=1") !== -1) {
      mountOverlay();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady);
  } else {
    onReady();
  }
})();
