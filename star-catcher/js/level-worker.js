// Loads and validates the level in a Web Worker. In the Html2Exe shell the level lives inside h2e.pak and is served
// by the h2easset:// scheme, so this worker-side fetch works exactly like in a browser (no URL rewriting needed).
self.onmessage = async (ev) => {
  try {
    const res = await fetch(ev.data.url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const level = await res.json();
    if (!Array.isArray(level.waves) || !level.waves.length) throw new Error('level has no waves');
    level.waves.sort((a, b) => a.at - b.at);
    self.postMessage({ ok: true, level });
  } catch (e) {
    self.postMessage({ ok: false, error: String(e && e.message || e) });
  }
};
