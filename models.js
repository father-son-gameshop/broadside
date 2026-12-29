// 3D models: ships, aircraft and crew. Visual only. +x is the bow or nose, y is up, sizes in metres.
// Used by index.html once Three.js has loaded: const { shipModel, planeModel } = Models(T, canvasTex, COLORS);
const Models = (T, canvasTex, COLORS) => {
  const cache = new Map();
  const mat = (color, metal = 0.25, rough = 0.62) => {
    const key = color + metal + rough;
    if (!cache.has(key)) cache.set(key, new T.MeshStandardMaterial({ color, metalness: metal, roughness: rough, side: T.DoubleSide }));
    return cache.get(key);
  };
  const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); return o; };
  const box = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (top, bottom, h, m, x, y, z, sides = 10) => mesh(new T.CylinderGeometry(top, bottom, h, sides), m, x, y, z);
  const along = o => { o.rotation.z = -Math.PI / 2; return o; }; // lay a cylinder along +x

  // flat shape in plan view, given thickness upwards: points are [x, z]
  function slab(points, h, m, x = 0, y = 0, z = 0, bevel = 0) {
    const shape = new T.Shape(points.map(([px, pz]) => new T.Vector2(px, -pz)));
    const g = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 });
    g.rotateX(-Math.PI / 2);
    return mesh(g, m, x, y, z);
  }
  // a deckhouse with cut corners
  const house = (len, h, wid, m, x, y, z = 0) => {
    const a = len / 2, b = wid / 2, c = Math.min(a, b) * 0.35;
    return slab([[a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b], [a - c, -b]], h, m, x, y, z);
  };

  // ---- textures ----
  const plating = canvasTex(512, 64, (g, w, h) => {
    g.fillStyle = '#c9ced2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1;
    for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 12; y < h; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(120,70,40,0.22)'; g.fillRect(Math.random() * w, Math.random() * h * 0.5, 1 + Math.random() * 2, 6 + Math.random() * 24); }
    g.fillStyle = '#1b252c';
    for (let x = 60; x < w - 90; x += 17) { g.beginPath(); g.arc(x, 34, 2, 0, 7); g.fill(); } // portholes
  });
  const planks = canvasTex(256, 256, g => {
    g.fillStyle = '#8a7458'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) { g.fillStyle = `rgba(40,25,10,${0.25 + Math.random() * 0.2})`; g.fillRect(0, y, 256, 1); }
    for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(Math.random() * 256, Math.random() * 256, 10, 2); }
  });
  planks.wrapS = planks.wrapT = T.RepeatWrapping;
  const flightDeck = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#3b4247'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(Math.random() * w, Math.random() * h, 6, 3); }
    g.strokeStyle = '#e8e8e0'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
    g.setLineDash([40, 30]); g.beginPath(); g.moveTo(40, h / 2); g.lineTo(w - 40, h / 2); g.stroke(); g.setLineDash([]);
    g.lineWidth = 3; for (const y of [h * 0.32, h * 0.68]) { g.beginPath(); g.moveTo(w * 0.55, y); g.lineTo(w - 20, y); g.stroke(); } // catapults
    g.strokeStyle = '#e0b83a'; g.lineWidth = 6; g.beginPath(); g.moveTo(60, h - 36); g.lineTo(660, 44); g.stroke(); // landing strip
    g.fillStyle = '#e8e8e0'; g.font = 'bold 90px sans-serif'; g.fillText('07', w - 190, h / 2 + 32);
    for (let i = 0; i < 4; i++) g.fillRect(120 + i * 34, h - 80, 5, 60); // arrester wires
  });
  const windows = canvasTex(256, 16, g => {
    g.fillStyle = '#56636d'; g.fillRect(0, 0, 256, 16);
    g.fillStyle = '#9fd4ee'; for (let x = 4; x < 256; x += 14) g.fillRect(x, 4, 9, 8);
  });
  windows.wrapS = windows.wrapT = T.RepeatWrapping;
  windows.repeat.set(1 / 40, 1 / 5);
  const glass = mat('#16384f', 0.9, 0.12), black = mat('#14181c', 0.3), white = mat('#dfe4e8', 0.2), orange = mat('#e0661f', 0.1);
  const steel = mat('#59636b', 0.55), railMat = new T.LineBasicMaterial({ color: '#c5ced4' });
  const windowMat = new T.MeshStandardMaterial({ map: windows, roughness: 0.3, metalness: 0.4 });

  // America for your side, China for the other
  const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * 0.4 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); };
  const flags = [
    canvasTex(190, 100, g => {
      for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#fff' : '#b22234'; g.fillRect(0, (i * 100) / 13, 190, 100 / 13 + 1); }
      g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, 76, 54);
      g.fillStyle = '#fff';
      for (let row = 0; row < 9; row++) for (let i = 0; i < (row % 2 ? 5 : 6); i++) star(g, 6.3 * (1 + 2 * i + (row % 2)), 5.4 * (row + 1), 3);
    }),
    canvasTex(150, 100, g => {
      g.fillStyle = '#de2910'; g.fillRect(0, 0, 150, 100);
      g.fillStyle = '#ffde00'; star(g, 25, 25, 15);
      for (const [x, y] of [[50, 10], [60, 20], [60, 35], [50, 45]]) star(g, x, y, 5);
    }),
  ];

  // ---- hull: lofted cross-sections with a pointed bow, raised foredeck and red bottom ----
  const halfWidth = (u, W) => (W / 2) * (u < -0.3 ? 1 - (-0.3 - u) * 1.2 : u > 0.12 ? Math.max(0.01, 1 - ((u - 0.12) / 0.38) ** 2) : 1);
  const sheer = (u, H) => H * 0.45 * Math.max(0, u - 0.2) / 0.3;
  function hull(L, W, H, sideMat, paint, deckMat) {
    const N = 36, rows = [[0.3, -5], [0.9, 1.8], [0.96, H * 0.55], [0.975, H * 0.74], [1, H]];
    const rowMat = [0, 1, 2, 1]; // bottom, side, team stripe, upper side
    const pos = [], uv = [], groups = [[], [], [], []];
    for (let i = 0; i <= N; i++) {
      const u = i / N - 0.5, hw = halfWidth(u, W);
      for (const side of [1, -1]) rows.forEach(([k, y], r) => {
        pos.push(u * L, r === rows.length - 1 ? y + sheer(u, H) : y, side * hw * k);
        uv.push(i / N, r / (rows.length - 1));
      });
    }
    const at = (i, s, r) => i * rows.length * 2 + s * rows.length + r;
    const quad = (g, a, b, c, d) => groups[g].push(a, b, c, a, c, d);
    for (let i = 0; i < N; i++) {
      for (let s = 0; s < 2; s++) rowMat.forEach((m, r) => quad(m, at(i, s, r), at(i + 1, s, r), at(i + 1, s, r + 1), at(i, s, r + 1)));
    }
    rowMat.forEach((m, r) => quad(m, at(0, 0, r), at(0, 1, r), at(0, 1, r + 1), at(0, 0, r + 1))); // stern
    const first = pos.length / 3; // deck: separate vertices, textured by position
    for (let i = 0; i <= N; i++) {
      const u = i / N - 0.5;
      for (const side of [1, -1]) { const z = side * halfWidth(u, W); pos.push(u * L, H + sheer(u, H), z); uv.push((u * L) / 40, z / 40); }
    }
    for (let i = 0; i < N; i++) { const a = first + i * 2; quad(3, a, a + 2, a + 3, a + 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(groups.flat());
    let start = 0;
    groups.forEach((list, i) => { g.addGroup(start, list.length, i); start += list.length; });
    g.computeVertexNormals();
    return mesh(g, [mat('#6e2620', 0.2), sideMat, paint, deckMat]);
  }

  function railings(L, W, H) {
    const pts = [], N = 40, h = 3.4;
    for (const side of [1, -1]) for (let i = 0; i < N; i++) {
      const p = j => { const u = j / N * 0.97 - 0.49; return new T.Vector3(u * L, H + sheer(u, H), side * halfWidth(u, W) * 0.96); };
      const a = p(i), b = p(i + 1), up = new T.Vector3(0, h, 0);
      pts.push(a, a.clone().add(up), a.clone().add(up), b.clone().add(up));
    }
    return new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), railMat);
  }

  // turret with a sloped armoured house and two or three barrels
  function turret(size, barrels, grey) {
    const t = new T.Group(), a = size / 2;
    t.add(cyl(a * 0.8, a * 0.85, 3, steel, 0, 1.5, 0, 16));
    t.add(slab([[a, -a * 0.45], [a, a * 0.45], [a * 0.35, a * 0.85], [-a, a * 0.75], [-a, -a * 0.75], [a * 0.35, -a * 0.85]], size * 0.28, grey, 0, 3, 0, 1.2));
    for (let i = 0; i < barrels; i++) {
      const z = (i - (barrels - 1) / 2) * size * 0.24, b = new T.Group();
      b.add(along(cyl(size * 0.035, size * 0.055, size * 1.05, steel, size * 0.52, 0, 0, 8)), along(cyl(size * 0.05, size * 0.05, size * 0.08, black, size * 1.05, 0, 0, 8)));
      b.position.set(a * 0.7, 3 + size * 0.16, z); b.rotation.z = 0.07; t.add(b);
    }
    return t;
  }

  function mast(x, y, height, grey) {
    const g = new T.Group();
    for (const [dx, dz] of [[2, 0], [-2, 2.5], [-2, -2.5]]) { const leg = cyl(0.5, 0.8, height, steel, x + dx / 2, y + height / 2, dz / 2, 6); leg.rotation.set(-dz / height, 0, dx / height); g.add(leg); }
    g.add(box(0.6, 0.6, 16, grey, x, y + height * 0.7, 0), box(0.4, 0.4, 9, grey, x, y + height * 0.9, 0), cyl(0.2, 0.2, 9, black, x, y + height + 4, 0, 5));
    const radar = new T.Group(); radar.position.set(x, y + height + 1, 0);
    radar.add(mesh(new T.CylinderGeometry(7, 7, 3, 16, 1, true, -0.9, 1.8), white, -5.5, 0, 0));
    g.add(radar); g.userData.radar = radar;
    return g;
  }

  // ---- crew: little animated people, drawn about three times life size so they can be seen ----
  const JERSEYS = ['#f2c11d', '#d4342c', '#2b6fd6', '#2f9e55', '#f4f4f4', '#8a4fbf', '#24324a', '#24324a'];
  const PART = { // [geometry, pivot height, hangs below pivot]
    torso: new T.BoxGeometry(0.5, 0.75, 0.75).translate(0, 0.38, 0), head: new T.SphereGeometry(0.27, 8, 6).translate(0, 1.05, 0),
    leg: new T.BoxGeometry(0.28, 0.9, 0.28).translate(0, -0.45, 0), arm: new T.BoxGeometry(0.2, 0.75, 0.2).translate(0, -0.34, 0),
  };
  const white0 = new T.MeshStandardMaterial({ roughness: 0.8 });
  // paths: [{ x1, z1, x2, z2, y }] — each person walks back and forth along one
  function crew(paths) {
    const group = new T.Group(), n = paths.length;
    const make = (geo, m) => { const o = new T.InstancedMesh(geo, m, n); o.frustumCulled = false; group.add(o); return o; };
    const torso = make(PART.torso, white0), head = make(PART.head, mat('#d9a77f', 0)), trousers = mat('#1c232b', 0);
    const legs = [make(PART.leg, trousers), make(PART.leg, trousers)], arms = [make(PART.arm, white0), make(PART.arm, white0)];
    const color = new T.Color();
    paths.forEach((p, i) => {
      color.set(JERSEYS[i % JERSEYS.length]);
      torso.setColorAt(i, color); arms[0].setColorAt(i, color); arms[1].setColorAt(i, color);
      p.offset = Math.random() * 100; p.pace = 4 + Math.random() * 4; p.still = i % 5 === 0; // a few stand and wave
    });
    const body = new T.Matrix4(), part = new T.Matrix4(), swing = new T.Matrix4(), turn = new T.Quaternion(), where = new T.Vector3(), size = new T.Vector3(3, 3, 3), up = new T.Vector3(0, 1, 0);
    const limb = (inst, i, y, z, angle) => inst.setMatrixAt(i, part.copy(body).multiply(swing.makeRotationZ(angle).setPosition(0, y, z)));
    return {
      group,
      update(t) {
        paths.forEach((p, i) => {
          const dx = p.x2 - p.x1, dz = p.z2 - p.z1, len = Math.hypot(dx, dz) || 1;
          const cycle = ((p.still ? 0.3 : t * p.pace / len) + p.offset) % 2, u = cycle < 1 ? cycle : 2 - cycle, dir = cycle < 1 ? 1 : -1;
          const step = p.still ? 0 : Math.sin(t * p.pace * 1.6 + p.offset) * 0.65;
          turn.setFromAxisAngle(up, -Math.atan2(dz * dir, dx * dir));
          body.compose(where.set(p.x1 + dx * u, p.y + 2.7 + Math.abs(step) * 0.25, p.z1 + dz * u), turn, size);
          torso.setMatrixAt(i, body); head.setMatrixAt(i, body);
          limb(legs[0], i, 0, 0.2, step); limb(legs[1], i, 0, -0.2, -step);
          limb(arms[0], i, 0.7, 0.48, -step); limb(arms[1], i, 0.7, -0.48, p.still ? 2.6 + Math.sin(t * 6 + i) * 0.4 : step);
        });
        for (const o of group.children) o.instanceMatrix.needsUpdate = true;
      },
    };
  }
  const walkers = (n, make) => crew(Array.from({ length: n }, (_, i) => make(i, Math.random)));

  // ---- submarine: under water it is a faint shadow through the sea, only the periscope breaks the surface ----
  function subModel(s) {
    const L = Sim.CLASSES[s.key].len, R = L / 15, sailH = R * 1.4, group = new T.Group();
    const skin = new T.MeshStandardMaterial({ color: '#2b343b', roughness: 0.5, metalness: 0.5, transparent: true, depthWrite: false });
    const paint = skin.clone(); paint.color.set(s.hp > 0 ? COLORS[s.team] : '#222');
    const body = along(mesh(new T.CapsuleGeometry(R, L - 2 * R, 10, 24), skin));
    const sail = cyl(R * 0.55, R * 0.65, sailH, skin, L * 0.08, R + sailH / 2, 0, 20); sail.scale.x = 2.4;
    const prop = new T.Group(); prop.position.x = -L / 2 - 2;
    for (let i = 0; i < 7; i++) { const blade = box(0.6, R * 0.85, 1.8, skin, 0, R * 0.42, 0), arm = new T.Group(); arm.add(blade); arm.rotation.x = (i / 7) * Math.PI * 2; prop.add(arm); }
    group.add(body, sail, prop, box(R, 0.8, R * 3.4, skin, L * 0.08, R + sailH * 0.55, 0), box(R * 1.2, 0.8, R * 3.6, skin, -L * 0.42, 0, 0), box(R * 1.2, R * 3.2, 0.8, skin, -L * 0.42, 0, 0), box(L * 0.5, 0.6, 1.4, paint, 0, R, 0));
    if (Sim.CLASSES[s.key].missiles) for (let i = 0; i < (s.key === 'missilesub' ? 24 : 12); i++) group.add(cyl(1.4, 1.4, 0.3, skin, -L * 0.3 + (i % 6) * 6, R + 0.1, i < 6 ? -1.8 : 1.8)); // missile hatches
    group.add(cyl(0.6, 0.6, 16, black, L * 0.1, R + sailH + 8, 0, 8), cyl(0.35, 0.35, 11, black, L * 0.06, R + sailH + 5.5, 0, 8));
    group.traverse(o => (o.renderOrder = 1));
    const people = walkers(5, (i, r) => ({ x1: -L * 0.32 + r() * L * 0.2, x2: -L * 0.05 + r() * L * 0.05, z1: (i % 2 ? 1 : -1) * 1.5, z2: (i % 2 ? 1 : -1) * 1.5, y: R - 0.3 }));
    if (s.key === 'minisub') people.group.visible = false; else group.add(people.group);
    return { group, turrets: [], paint, H: R * 3, crew: people, sub: { mats: [skin, paint], depth: R + sailH + 8, prop } };
  }

  // ---- surface ships ----
  function shipModel(s, isPlayer) {
    const c = Sim.CLASSES[s.key];
    if (c.sub) return subModel(s);
    const L = c.len, carrier = !!c.air, W = L / (carrier ? 7 : 8), H = L / 18;
    const group = new T.Group(), turrets = [];
    const tint = c.stealth ? '#3f484f' : c.repair ? '#e3e7ea' : s.team ? '#8d847d' : '#8796a3';
    const grey = mat(tint, 0.4), dark = mat('#3d454b', 0.5);
    const side = new T.MeshStandardMaterial({ color: tint, map: plating, metalness: 0.4, roughness: 0.6, side: T.DoubleSide });
    const paint = new T.MeshStandardMaterial({ color: s.hp > 0 ? COLORS[s.team] : '#222', roughness: 0.6, side: T.DoubleSide });
    const wood = !carrier && ['battleship', 'dreadnought', 'battlecruiser', 'heavycruiser'].includes(s.key);
    const deckMat = wood ? new T.MeshStandardMaterial({ map: planks, roughness: 0.85, side: T.DoubleSide }) : mat('#565f66', 0.2, 0.9);
    if (c.twin) { // two slim hulls joined by a flat deck
      for (const z of [W * 0.7, -W * 0.7]) { const h = hull(L, W * 0.45, H, side, paint, deckMat); h.position.z = z; group.add(h); }
      group.add(box(L * 0.7, 2, W * 1.5, grey, -L * 0.08, H - 1, 0));
    } else group.add(hull(L, W, H, side, paint, deckMat), along(mesh(new T.SphereGeometry(W * 0.09, 10, 8), mat('#6e2620'), L * 0.47, 0, 0))); // hull and bulbous bow
    if (c.foil) for (const x of [L * 0.25, -L * 0.3]) group.add(box(L * 0.09, 0.8, W * 2.6, steel, x, 0.6, 0));
    if (s.key === 'command') for (const x of [-L * 0.28, -L * 0.38, L * 0.2]) group.add(mesh(new T.SphereGeometry(W * 0.2, 14, 10), white, x, H * 2, 0), cyl(2, 2, H, dark, x, H * 1.4, 0, 8));
    if (s.key === 'minelayer') for (let i = 0; i < 14; i++) group.add(mesh(new T.SphereGeometry(2.4, 8, 6), black, -L * 0.45 + Math.floor(i / 2) * 6, H + 2.4, (i % 2 ? 1 : -1) * W * 0.2));
    if (s.key === 'flakship') for (let i = 0; i < 8; i++) group.add(box(8, 5, 6, dark, -L * 0.4 + Math.floor(i / 2) * 11, H + 3, (i % 2 ? 1 : -1) * W * 0.22)); // launcher boxes
    if (s.key === 'icebreaker') group.add(along(mesh(new T.CapsuleGeometry(W * 0.22, W * 0.5, 8, 14), mat('#b3261e'), L * 0.45, H * 0.45, 0))); // armoured red bow
    for (const z of [1, -1]) group.add(box(5, 6, 1.2, black, L * 0.38, H * 0.75, z * (halfWidth(0.38, W) + 0.4))); // anchors

    let people;
    if (carrier) {
      const top = H + 4, dw = W * 1.55;
      group.add(box(L * 1.02, 4, dw, grey, 0, H + 2, 0));
      const deck = mesh(new T.PlaneGeometry(L * 1.02, dw), new T.MeshStandardMaterial({ map: flightDeck, roughness: 0.9 }), 0, top + 0.1, 0);
      deck.rotation.x = -Math.PI / 2; group.add(deck);
      group.add(slab([[-L * 0.28, -dw / 2], [L * 0.12, -dw / 2 - W * 0.35], [L * 0.24, -dw / 2]], 3.6, mat('#3b4247', 0.2, 0.9), 0, H + 0.2, 0)); // angled deck
      // island
      const iz = W * 0.62;
      group.add(house(L * 0.14, H * 1.1, W * 0.26, grey, -L * 0.02, top, iz), house(L * 0.11, H * 0.45, W * 0.3, windowMat, 0, top + H * 1.1, iz), house(L * 0.08, H * 0.5, W * 0.2, grey, -L * 0.01, top + H * 1.55, iz));
      group.add(cyl(W * 0.06, W * 0.08, H * 0.8, dark, -L * 0.07, top + H * 1.7, iz));
      const m = mast(0, top + H * 2, H * 1.4, grey); m.position.z = iz; group.add(m); group.userData.radar = m.userData.radar;
      if (c.docks) group.add(house(L * 0.12, H * 1.6, W * 0.22, grey, -L * 0.26, top, -iz), house(L * 0.09, H * 0.4, W * 0.25, windowMat, -L * 0.25, top + H * 1.6, -iz), box(L * 0.72, H * 0.45, W * 1.5, dark, 0, H * 0.72, 0));
      for (let i = 0; i < 10; i++) group.add(along(mesh(new T.CapsuleGeometry(2, 5, 4, 8), orange, -L * 0.4 + i * L * 0.085, H * 0.75, (i % 2 ? 1 : -1) * (dw / 2 - 1)))); // liferafts
      for (let i = 0; i < 6; i++) { const p = planeModel(i % 3 ? 'fighter' : 'strike', s.team); p.position.set(-L * 0.4 + i * L * 0.075, top + 4, -W * 0.52); p.rotation.y = 0.9; group.add(p); }
      if (isPlayer) for (const [x, z] of [[L * 0.42, W * 0.6], [L * 0.42, -W * 0.6], [-L * 0.42, W * 0.6], [-L * 0.42, -W * 0.6]]) {
        const t = turret(16, 2, grey); t.position.set(x, top, z); group.add(t); turrets.push(t);
      }
      people = walkers(c.docks ? 60 : 34, (i, r) => {
        const x = (r() - 0.5) * L * 0.9, z = (r() - 0.55) * dw * 0.75;
        return { x1: x, z1: z, x2: Math.max(-L * 0.47, Math.min(L * 0.47, x + (r() - 0.5) * 70)), z2: z + (r() - 0.5) * 8, y: top };
      });
    } else {
      group.add(railings(L, W, H));
      // superstructure: tiers, bridge windows, funnels, mast
      group.add(house(L * 0.34, H * 0.75, W * 0.62, grey, -L * 0.04, H), house(L * 0.17, H * 0.8, W * 0.46, grey, L * 0.03, H * 1.75));
      group.add(house(L * 0.13, H * 0.45, W * 0.5, windowMat, L * 0.045, H * 2.55), house(L * 0.14, H * 0.14, W * 0.54, dark, L * 0.04, H * 3));
      for (let i = 0; i < (L > 140 ? 2 : 1); i++) {
        const x = -L * 0.08 - i * L * 0.08, stack = cyl(W * 0.11, W * 0.14, H * 1.6, grey, x, H * 2.5, 0, 14), cap = cyl(W * 0.115, W * 0.115, H * 0.2, black, x - H * 0.14, H * 3.35, 0, 14);
        stack.rotation.z = cap.rotation.z = 0.17; group.add(stack, cap);
      }
      const m = mast(L * 0.02, H * 3.1, H * 2, grey); group.add(m); group.userData.radar = m.userData.radar;
      if (c.repair) group.add(box(16, 0.6, 5, mat('#d21f1f'), -L * 0.3, H + 0.5, 0), box(5, 0.6, 16, mat('#d21f1f'), -L * 0.3, H + 0.5, 0)); // red cross
      const size = Math.min(W * 0.62, 24) * (c.dmg > 50 ? 1.6 : 1); // a monitor's guns are huge
      [[0.31, 0], [0.2, 4], [-0.29, 0], [-0.4, 0]].slice(0, Math.ceil(c.guns / 2)).forEach(([u, raise]) => {
        const t = turret(size, c.guns >= 6 ? 3 : 2, grey);
        t.position.set(L * u, H + sheer(u, H) + raise, 0); group.add(t); turrets.push(t);
        if (raise) group.add(cyl(size * 0.4, size * 0.4, raise, grey, L * u, H + raise / 2, 0, 16));
      });
      for (const z of [1, -1]) {
        for (const x of [L * 0.09, -L * 0.16]) group.add(cyl(2.2, 2.6, 2.5, dark, x, H + 1.2, z * W * 0.39), along(cyl(0.4, 0.4, 7, black, x + 3, H + 3.4, z * W * 0.39, 6))); // anti-aircraft guns
        group.add(along(mesh(new T.CapsuleGeometry(2, 6, 4, 8), orange, -L * 0.1, H * 2, z * W * 0.35))); // lifeboats
        if (c.torps) for (let i = 0; i < 3; i++) group.add(along(cyl(0.9, 0.9, 12, dark, -L * 0.21, H + 2 + i * 0.1, z * (W * 0.2 + i * 2), 8)));
      }
      if (c.missiles) for (let i = 0; i < 12; i++) group.add(box(3, 1, 3, black, -L * 0.22 + (i % 4) * 4, H * 1.75 + 0.5, (Math.floor(i / 4) - 1) * 4)); // launch hatches
      people = walkers(Math.max(6, Math.round(L / 11)), (i, r) => {
        const z = (i % 2 ? 1 : -1) * W * (0.34 + r() * 0.06), x = -L * 0.45 + r() * L * 0.55;
        return { x1: x, z1: z, x2: Math.min(L * 0.17, x + 15 + r() * 50), z2: z, y: H };
      });
    }
    group.add(people.group);
    // ensign at the stern
    const flag = mesh(new T.PlaneGeometry(22, s.team ? 15 : 12, 6, 1).translate(-11, 0, 0), new T.MeshStandardMaterial({ map: flags[s.team], side: T.DoubleSide }), -L * 0.48, H + 16, 0);
    group.add(cyl(0.35, 0.35, 16, steel, -L * 0.48, H + 9, 0, 6), flag);
    group.userData.flag = flag;
    return { group, turrets, paint, H, crew: people };
  }

  // ---- aircraft (about 16 m long before scaling) ----
  const wing = (points, m, y = 0) => slab(points, 0.35, m, 0, y, 0);
  const mirrored = half => [...half, ...half.slice().reverse().map(([x, z]) => [x, -z])];
  function fin(x, z, h, m, lean = 0) {
    const shape = new T.Shape([new T.Vector2(2, 0), new T.Vector2(-1.5, h), new T.Vector2(-3, h), new T.Vector2(-2.5, 0)]);
    const o = mesh(new T.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }), m, x, 0.8, z);
    o.rotation.x = lean; return o;
  }
  function fuselage(r, len, m) {
    const profile = [[0.01, -0.5], [0.55, -0.48], [0.85, -0.3], [1, 0], [0.9, 0.2], [0.5, 0.4], [0.01, 0.5]].map(([x, y]) => new T.Vector2(x * r, y * len));
    return along(mesh(new T.LatheGeometry(profile, 16), m));
  }

  function heloModel(team) {
    const g = new T.Group(), body = mat(team ? '#8a5a52' : '#5d6b4a', 0.5), rotor = new T.Group();
    const cabin = along(mesh(new T.CapsuleGeometry(2.6, 5, 8, 16), body)); cabin.scale.z = 0.9;
    const nose = mesh(new T.SphereGeometry(2.3, 14, 10), glass, 3.4, 0.3, 0);
    for (let i = 0; i < 4; i++) { const blade = box(12, 0.18, 0.9, black, 6, 0, 0), arm = new T.Group(); arm.add(blade); arm.rotation.y = (i * Math.PI) / 2; rotor.add(arm); }
    rotor.position.y = 4.2;
    const boom = along(cyl(1.2, 0.45, 11, body, -9, 0.6, 0));
    const tail = new T.Group(); tail.position.set(-14.5, 1.6, 0.9);
    tail.add(box(0.5, 6, 0.2, black, 0, 0, 0), box(6, 0.5, 0.2, black, 0, 0, 0));
    g.add(cabin, nose, boom, rotor, tail, cyl(0.4, 0.4, 1.6, black, 0, 3.3, 0), fin(-13, 0, 3.5, body), box(3, 0.25, 6, body, -11, 0.8, 0), box(2, 0.5, 2, mat(COLORS[team]), -2, 2.6, 0));
    for (const z of [2.6, -2.6]) g.add(along(cyl(0.28, 0.28, 10, black, 0, -3.8, z, 6)), box(0.25, 2, 0.25, black, 2, -2.9, z), box(0.25, 2, 0.25, black, -2, -2.9, z), along(cyl(0.6, 0.6, 4, white, 0, -1.4, z * 1.5, 8)));
    g.scale.setScalar(1.4);
    g.userData.rotor = rotor;
    return g;
  }

  function planeModel(type, team) {
    if (type === 'helo') return heloModel(team);
    const g = new T.Group(), stripe = mat(COLORS[team]);
    const colour = { fighter: '#8b97a3', interceptor: '#aab6c0', strike: '#6c757d', bomber: '#4d5f78', torpedo: '#55705c', heavy: '#6a6f5c', stealth: '#23282e', gunship: '#4f5a46', drone: '#c3ccd2', multirole: '#93a0ab', attack: '#5b6650', carpet: '#77736a', patrol: '#d5dbe0', stealthfighter: '#2b3038', rocketplane: '#b23b32', jetbomber: '#7c8790', seaplane: '#c8d4dc', tiltrotor: '#6d7866', scramjet: '#3a3f46', glider: '#9aa0b4', guard: '#d6dee6', fortress: '#8a8a78', reaper: '#d8dde0', tdrone: '#7f9c94', nightfighter: '#343a52', missilebomber: '#6f7a86', bunker: '#59544a', kamikaze: '#c9b458', asw: '#b8c4cc', blimp: '#c9cbb8', lightjet: '#b8c8d8', superiority: '#56657a', strategic: '#4a4e48', hgunship: '#3f4a38', raptor: '#9aa4ad', eagle: '#7b848d', f47: '#4b5561', warthog: '#67705a', spectre: '#454c40', spirit: '#1f2329', stratofortress: '#6d7275', switchblade: '#d09a3c', spaceplane: '#eef0f4', nukebomber: '#d8dce0', torpedojet: '#3f6b6b', airfortress: '#565a66' }[type];
    const body = mat(team ? '#8a5a52' : colour, 0.6, 0.45);
    if (type === 'stealth') { // flying wing
      g.add(wing(mirrored([[9, 0], [-3, 16], [-5, 14], [-3, 8], [-7, 4], [-5, 0]]), body));
      const hump = mesh(new T.SphereGeometry(2.4, 12, 8), body, 2, 0.2, 0); hump.scale.set(2.4, 0.6, 1); g.add(hump, box(1.6, 0.5, 2, glass, 6, 1, 0), box(1, 0.45, 3, stripe, -3, 0.3, 0));
      g.scale.setScalar(2.4);
      return g;
    }
    if (type === 'blimp') { // a gas bag with a gondola and tail fins
      g.add(along(mesh(new T.CapsuleGeometry(5, 18, 10, 20), body, 0, 2, 0)), box(8, 2, 2.6, black, 1, -4, 0), box(5, 11, 0.4, stripe, -12, 2, 0), box(5, 0.4, 11, stripe, -12, 2, 0));
      g.scale.setScalar(2.4);
      return g;
    }
    if (type === 'reaper' || type === 'tdrone' || type === 'kamikaze') type = 'drone';
    if (type === 'drone') {
      g.add(fuselage(1, 11, body), wing(mirrored([[1, 0], [-0.2, 11], [-1.2, 11], [-1, 0]]), body), fin(-4.5, 0.8, 3, body, 0.7), fin(-4.5, -0.8, 3, body, -0.7), mesh(new T.SphereGeometry(0.8, 8, 6), black, 4.4, -0.8, 0), box(0.6, 0.45, 3, stripe, 0, 0.4, 0));
      g.scale.setScalar(1.1);
      return g;
    }
    const heavy = ['heavy', 'carpet', 'patrol', 'fortress', 'missilebomber', 'asw', 'strategic', 'stratofortress', 'airfortress', 'nukebomber'].includes(type), jet = ['lightjet', 'superiority', 'nightfighter', 'fighter', 'interceptor', 'strike', 'multirole', 'stealthfighter', 'rocketplane', 'jetbomber', 'scramjet', 'raptor', 'eagle', 'f47', 'spaceplane', 'torpedojet'].includes(type);
    if (type === 'hgunship' || type === 'spectre') type = 'gunship';
    const r = heavy || type === 'gunship' ? 1.9 : 1.5;
    g.add(fuselage(r, 17, body));
    const half = jet ? [[3, 1], [-3.5, 9.5], [-5.5, 9.5], [-4, 1]] : heavy ? [[3, 1], [-1, 14], [-3.5, 14], [-2.5, 1]] : [[3, 1], [1.5, 10.5], [-1.2, 10.5], [-2, 1]];
    g.add(wing(mirrored(half), body, -0.3), wing(mirrored([[-5.5, 0.5], [-8, 4.5], [-9.2, 4.5], [-8.6, 0.5]]), body, 0));
    if (type === 'interceptor' || type === 'fighter') g.add(fin(-6, 1.1, 4, body, 0.3), fin(-6, -1.4, 4, body, -0.3));
    else g.add(fin(-6, -0.15, 4.5, body));
    const canopy = mesh(new T.SphereGeometry(1, 12, 8), glass, 3.6, r * 0.7, 0); canopy.scale.set(2.6, 1, 0.9);
    g.add(canopy, box(1.1, 0.45, 6, stripe, -1, 0.15, 0), along(cyl(0.75, 0.95, 1.4, black, -8.8, 0, 0, 12)));
    if (heavy) for (const z of [5.5, -5.5, 9.5, -9.5]) g.add(along(mesh(new T.CapsuleGeometry(0.95, 3.5, 6, 12), body, 0.4, -1, z)), along(cyl(0.8, 0.8, 0.5, black, 2.9, -1, z)));
    for (const z of jet ? [4, -4, 6.5, -6.5] : [3.5, -3.5]) { // weapons under the wings
      const m = type === 'torpedo' ? along(mesh(new T.CapsuleGeometry(0.55, 6, 4, 8), black, 0, -1.4, z)) : along(mesh(new T.CapsuleGeometry(0.35, 3.4, 4, 8), white, -1, -1, z));
      g.add(m);
    }
    if (type === 'gunship') g.add(along(cyl(0.3, 0.3, 6, black, 9, -1, 0.7, 8)), along(cyl(0.3, 0.3, 6, black, 9, -1, -0.7, 8)));
    if (type === 'seaplane') for (const z of [3.5, -3.5]) g.add(along(mesh(new T.CapsuleGeometry(0.9, 9, 6, 10), white, 0, -3, z)), box(0.3, 2.4, 0.3, black, 1, -1.6, z));
    if (type === 'tiltrotor') for (const z of [10.5, -10.5]) g.add(along(mesh(new T.CapsuleGeometry(1.1, 2.5, 6, 10), body, 0, 0, z)), box(0.3, 9, 0.6, black, 2.6, 0, z), box(0.3, 0.6, 9, black, 2.6, 0, z));
    g.scale.setScalar(({ fighter: 1, interceptor: 1.1, strike: 1.15, multirole: 1.2, heavy: 2.3, carpet: 2.6, fortress: 3.2, jetbomber: 1.8, patrol: 2, gunship: 1.9, attack: 1.6 }[type] || 1.3) * 1.8);
    return g;
  }

  // sea animals, nose along +x, drawn a bit larger than life so you can spot them from the bridge
  const SKIN = { whale: ['#3d5a73', 90], orca: ['#14181d', 45], dolphin: ['#8aa4b8', 28], shark: ['#6b7780', 32], turtle: ['#4f7a4a', 16], gull: ['#f4f6f8', 12] };
  function animalModel(kind) {
    const [color, L] = SKIN[kind], g = new T.Group(), skin = mat(color, 0.1, 0.5);
    const blob = (rx, ry, rz, m, x, y, z) => { const o = mesh(new T.SphereGeometry(1, 12, 8), m, x, y, z); o.scale.set(rx, ry, rz); return o; };
    if (kind === 'gull') {
      g.add(blob(L * 0.3, L * 0.1, L * 0.1, skin, 0, 0, 0), box(L * 0.22, 0.6, L * 1.3, skin, 0, 1, 0), box(L * 0.2, 0.8, L * 0.2, mat('#8d979e'), 0, 1.2, L * 0.6));
    } else if (kind === 'turtle') {
      g.add(blob(L * 0.5, L * 0.2, L * 0.4, skin, 0, 0, 0), blob(L * 0.16, L * 0.12, L * 0.12, mat('#8fae6a'), L * 0.55, 0, 0));
      for (const [x, z] of [[0.25, 0.45], [0.25, -0.45], [-0.3, 0.35], [-0.3, -0.35]]) g.add(blob(L * 0.2, L * 0.04, L * 0.1, mat('#8fae6a'), x * L, -1, z * L));
    } else {
      g.add(blob(L * 0.5, L * 0.13, L * 0.14, skin, 0, 0, 0));
      g.add(slab([[-L * 0.42, 0], [-L * 0.62, -L * 0.17], [-L * 0.56, 0], [-L * 0.62, L * 0.17]], 1.2, skin));
      const fin = mesh(new T.ConeGeometry(L * 0.08, L * (kind === 'shark' || kind === 'orca' ? 0.26 : 0.13), 4), skin, -L * 0.05, L * 0.2, 0);
      fin.rotation.z = 0.35; fin.scale.z = 0.25; g.add(fin);
      if (kind === 'orca') for (const z of [1, -1]) g.add(blob(L * 0.09, L * 0.04, L * 0.03, mat('#f4f6f8'), L * 0.25, L * 0.04, z * L * 0.12));
    }
    return g;
  }

  return { mat, mesh, box, shipModel, planeModel, animalModel };
};
