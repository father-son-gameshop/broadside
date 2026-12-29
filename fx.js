// Effects and sound. Visual only: reads sim events, never changes the sim.
// Particle: x,y = sea position, z = height, all in metres.
const FX = (() => {
  const parts = [], feed = [], MAX = 1400;
  let shake = 0, hitAt = -1e9, audio, noise, lastSound = {};
  const r = k => (Math.random() - 0.5) * 2 * k;

  function add(kind, x, y, z, life, size, vx = 0, vy = 0, vz = 0) {
    if (parts.length >= MAX) parts.shift(); // oldest goes first, as Breachline does with bullet holes
    parts.push({ kind, x, y, z, vx, vy, vz, life, age: 0, size });
  }

  // filtered noise burst: low and long = explosion, high and short = gun or launch
  function sound(name, cutoff, length, vol) {
    if (!audio || audio.state !== 'running') return;
    const now = audio.currentTime;
    if (now - (lastSound[name] || 0) < 0.08) return;
    lastSound[name] = now;
    const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    src.buffer = noise;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cutoff, now);
    f.frequency.exponentialRampToValueAtTime(60, now + length);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + length);
    src.connect(f).connect(g).connect(audio.destination);
    src.start(now, Math.random()); src.stop(now + length);
  }
  // browsers only allow sound after a click or key press
  function unlock() {
    if (!audio) {
      audio = new AudioContext();
      noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    audio.resume();
  }

  function explosion(x, y, z, size) {
    add('flash', x, y, z, 0.18, size * 2.2);
    for (let i = 0; i < 8 + size / 6; i++) add('fire', x + r(size / 4), y + r(size / 4), z, 0.4 + Math.random() * 0.6, 6 + size / 8, r(30), r(30), Math.random() * 40);
    for (let i = 0; i < 6; i++) add('smoke', x + r(size / 3), y + r(size / 3), z + 8, 2 + Math.random() * 2, 14 + size / 8, r(8), r(8), 8 + r(5));
  }
  function column(x, y, size) { // water thrown up by a near miss
    for (let i = 0; i < 10; i++) add('spray', x + r(8), y + r(8), 2, 0.8 + Math.random() * 0.6, 5 + size / 12, r(10), r(10), 25 + Math.random() * (30 + size / 2));
  }

  // w.events -> effects. listener: the player's ship (or null) for shake, distance volume and hit marker.
  function consume(w) {
    const me = w.player;
    for (const e of w.events.splice(0)) {
      const near = me ? Math.max(0.15, 1 - Math.hypot(e.x - me.x, e.y - me.y) / 3000) : 0.4;
      if (e.type === 'boom') {
        explosion(e.x, e.y, 14, e.size);
        sound('boom', 900, 1.1, 0.5 * near);
        if (me && e.team !== me.team) hitAt = performance.now();
        if (me && Math.hypot(e.x - me.x, e.y - me.y) < 160) shake = Math.min(1, shake + e.size / 80);
      } else if (e.type === 'splash') { column(e.x, e.y, e.size); sound('splash', 500, 0.5, 0.15 * near); }
      else if (e.type === 'airburst') {
        explosion(e.x, e.y, e.plane ? 90 : 30, 24);
        sound('air', 1600, 0.5, 0.3 * near);
        if (e.plane) feed.unshift({ text: `${e.team ? 'Chinese' : 'American'} ${Sim.PLANES[e.plane].name.toLowerCase()} lost`, at: w.t });
      } else if (e.type === 'gun') {
        add('flash', e.x + Math.cos(e.heading) * 40, e.y + Math.sin(e.heading) * 40, 14, 0.1, 40);
        for (let i = 0; i < 5; i++) add('smoke', e.x + r(30), e.y + r(30), 18, 2.5, 16, Math.cos(e.heading) * 25 + r(8), Math.sin(e.heading) * 25 + r(8), 4);
        if (me && e.x === me.x && e.y === me.y) shake = Math.max(shake, 0.45);
        sound('gun', 2200, 0.35, 0.35 * near);
      } else if (e.type === 'flak') {
        // a stream of close-in gun tracers from the ship to the burst
        for (let i = 1; i <= 7; i++) {
          const u = i / 9 + Math.random() * 0.1;
          add('flash', e.fx + (e.x - e.fx) * u, e.fy + (e.y - e.fy) * u, 20 + 60 * u, 0.12, 4, (e.x - e.fx) * 2, (e.y - e.fy) * 2, 120);
        }
        add('flak', e.x + r(25), e.y + r(25), 70 + r(30), 0.7, 9); sound('flak', 3000, 0.08, 0.1 * near); }
      else if (e.type === 'tracer') {
        for (let i = 1; i <= 6; i++) { const u = i / 6; add('flash', e.fx + (e.x - e.fx) * u + r(4), e.fy + (e.y - e.fy) * u + r(4), 90 - 40 * u, 0.09, 5); }
        sound('mg', 2600, 0.07, 0.1 * near);
      }
      else if (e.type === 'launch') { sound('launch', e.weapon === 'missile' ? 3500 : 700, 0.9, 0.3 * near); add('smoke', e.x, e.y, 20, 2, 22, r(10), r(10), 6); }
      else if (e.type === 'flares') {
        for (let i = 0; i < 40; i++) add('flash', e.x + r(40), e.y + r(40), 30, 1 + Math.random(), 7, r(110), r(110), 30 + r(30));
        sound('flares', 4000, 0.5, 0.3);
      }
      else if (e.type === 'emp') {
        for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2; add('flash', e.x, e.y, 30, 1.2, 22, Math.cos(a) * 1600, Math.sin(a) * 1600); }
        sound('emp', 5000, 1.2, 0.5);
      }
      else if (e.type === 'mg') sound('mg', 2600, 0.07, 0.12);
      else if (e.type === 'smoke') { if (Math.random() < 0.25) add('smoke', e.x + r(60), e.y + r(60), 12, 5, 30, r(6), r(6), 4); }
      else if (e.type === 'ping') { add('flash', e.x + r(8), e.y + r(8), 16, 0.1, 9); if (me && e.team !== me.team) hitAt = performance.now(); }
      else if (e.type === 'takeoff') sound('takeoff', 1200, 0.8, e.team ? 0.05 : 0.15);
      else if (e.type === 'release') sound('release', 800, 0.3, 0.1 * near);
      else if (e.type === 'sunk') {
        explosion(e.x, e.y, 20, 220);
        sound('sunk', 500, 2.5, 0.8);
        feed.unshift({ text: `${e.team ? 'Chinese' : 'American'} ${Sim.CLASSES[e.key].name.toLowerCase()} is sinking`, at: w.t });
      }
    }
    feed.length = Math.min(feed.length, 6);
  }

  // trails that depend on what is moving right now
  function emit(w) {
    for (const s of w.ships) {
      const L = Sim.CLASSES[s.key].len, frac = s.hp / Sim.CLASSES[s.key].hp;
      const back = L / 2, c = Math.cos(s.heading), n = Math.sin(s.heading);
      if (s.dived && s.hp > 0) { // only the periscope leaves a trail
        if (s.speed > 4 && Math.random() < 0.5) add('wake', s.x, s.y, 1, 3, 2.5);
        continue;
      }
      if (s.hp > 0 && w.ships.length <= 60) { // exhaust from the funnel and spray off the bow, while the sea is not too crowded
        if (!Sim.CLASSES[s.key].air && Math.random() < 0.1) add('smoke', s.x - c * L * 0.1, s.y - n * L * 0.1, L / 5, 3, L / 30, r(3) - 5, r(3), 9);
        if (s.speed > 20 && Math.random() < 0.3) for (const side of [1, -1]) add('spray', s.x + c * L * 0.46 - n * side * 5, s.y + n * L * 0.46 + c * side * 5, 2, 0.6, L / 60 + 2, -n * side * 14, c * side * 14, 14);
      }
      if (s.hp > 0 && s.speed > 4 && Math.random() < 0.6) add('shipwake', s.x - c * back + r(6), s.y - n * back + r(6), 1, 5, L / 45);
      if (s.hp > 0 && s.fire > 0 && Math.random() < 0.5) {
        add('fire', s.x + r(L / 5), s.y + r(8), 18, 0.6, 8, r(5), r(5), 18);
        add('smoke', s.x + r(L / 5), s.y + r(8), 24, 4, 12, r(4) - 6, r(4), 16);
      }
      if (frac < 0.66 && Math.random() < 0.25) add('smoke', s.x + r(L / 4), s.y + r(20), 20, 4, 14, r(4) - 6, r(4), 14);
      if (frac < 0.33 && Math.random() < 0.3) add('fire', s.x + r(L / 4), s.y + r(10), 16, 0.6, 9, r(5), r(5), 16);
    }
    for (const m of w.missiles) {
      add('smoke', m.x, m.y, 30, 1.6, 5, r(3), r(3), 2);
      add('fire', m.x - Math.cos(m.heading) * 8, m.y - Math.sin(m.heading) * 8, 30, 0.12, 5);
    }
    for (const sh of w.shells) if (sh.kind === 'barrage' && sh.t > 0 && Math.random() < 0.6) {
      const u = sh.t / sh.T;
      add('smoke', sh.x0 + (sh.x1 - sh.x0) * u, sh.y0 + (sh.y1 - sh.y0) * u, 12 + 4 * sh.apex * u * (1 - u), 1.2, 4);
    }
    for (const o of w.torpedoes) if (Math.random() < 0.7) add('wake', o.x, o.y, 1, 2.5, 4);
    for (const p of w.planes) if (p.hp < Sim.PLANES[p.type].hp * 0.5 && Math.random() < 0.4) add('smoke', p.x, p.y, 90, 1.5, 6);
  }

  function update(dt) {
    shake = Math.max(0, shake - dt * 1.5);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      if ((p.age += dt) >= p.life) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.kind === 'spray') p.vz -= 60 * dt;
    }
  }

  const clear = () => { parts.length = feed.length = 0; shake = 0; };
  return { parts, feed, consume, emit, update, unlock, sound, clear, get shake() { return shake; }, get hitAt() { return hitAt; } };
})();
