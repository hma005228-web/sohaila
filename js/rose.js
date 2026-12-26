/* Scene 8: a purple rose grows and blooms under a glass dome. */
const Rose = (() => {
  const stage = $('#roseStage'), textBox = $('#finalText'), actions = $('#finalActions');
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  let raf, start, built, timers = [], drag = 0;

  CONTENT.finalMessage.forEach(line => { const p = document.createElement('p'); p.textContent = line; textBox.append(p); });

  /* A curved, cupped surface: u across (-1..1), v from base to tip */
  function petalGeo(width, length, cup, curl, dark, light) {
    const nu = 18, nv = 20, pos = [], col = [], idx = [], a = new THREE.Color(dark), b = new THREE.Color(light), c = new THREE.Color();
    for (let j = 0; j <= nv; j++) {
      const v = j / nv;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu * 2 - 1;
        const w = width * Math.pow(Math.sin(Math.PI * (.07 + v * .6)), .7) * (v > .68 ? Math.sqrt(1 - ((v - .68) / .32) ** 2 * .93) : 1);
        const x = u * w;
        const y = length * v * (1 - .2 * u * u * v ** 3) - curl * v ** 6 * .25;
        const z = cup * (u * u * .55 + Math.sin(v * Math.PI * .6) * .35) - curl * v ** 4 * (1 - .4 * u * u) + Math.sin(u * 7) * .012 * v;
        pos.push(x, y, z);
        c.copy(a).lerp(b, clamp(v ** 1.5 + (v > .9 ? .25 : 0) + Math.abs(u) ** 3 * .15));
        col.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const p = j * (nu + 1) + i; idx.push(p, p + 1, p + nu + 1, p + 1, p + nu + 2, p + nu + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  function build() {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    stage.replaceChildren(renderer.domElement);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 100), root = new THREE.Group(), r = rng(23);
    scene.add(root, new THREE.HemisphereLight(0xd9c4ff, 0x1a0830, 1.1));
    const key = new THREE.DirectionalLight(0xfff0f8, 1.7); key.position.set(2.5, 5, 3); scene.add(key);
    const rim = new THREE.DirectionalLight(0x8a6bff, 2.4); rim.position.set(-4, 2, -3); scene.add(rim);
    const heart = new THREE.PointLight(0xd45cff, 0, 6, 1.5); heart.position.set(0, 2.9, .9); scene.add(heart);

    const tex = document.createElement('canvas'); tex.width = tex.height = 64;
    const g = tex.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, '#fff'); q.addColorStop(.3, 'rgba(230,170,255,.7)'); q.addColorStop(1, 'rgba(160,60,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    const glowMap = new THREE.CanvasTexture(tex);
    const glow = (color, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.setScalar(s); return m; };

    /* wooden base with a gold rim */
    const wood = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, .34, 64), new THREE.MeshStandardMaterial({ color: 0x3a1a18, roughness: .35, metalness: .2 })); wood.position.y = -.05;
    const gold = new THREE.Mesh(new THREE.TorusGeometry(1.45, .035, 8, 96), new THREE.MeshStandardMaterial({ color: 0xd9a84e, metalness: .7, roughness: .25, emissive: 0x4a3008 })); gold.rotation.x = Math.PI / 2; gold.position.y = .13;
    root.add(wood, gold);

    /* stem */
    const curve = new THREE.CatmullRomCurve3([[0, .1, 0], [.1, .8, .03], [-.08, 1.6, 0], [0, 2.45, 0]].map(p => new THREE.Vector3(...p)));
    const green = new THREE.MeshStandardMaterial({ color: 0x2c6b3c, roughness: .6, side: THREE.DoubleSide });
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, .045, 10), green); root.add(stem);
    const stemCount = stem.geometry.index.count;

    /* leaves, serrated and folded along the midrib */
    const leafGeo = new THREE.PlaneGeometry(1, 1, 8, 24), lp = leafGeo.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const u = lp.getX(i) * 2, v = lp.getY(i) + .5;
      const w = Math.sin(Math.PI * Math.pow(v, .8)) * .27 * (1 + .09 * ((v * 11) % 1) * Math.abs(u));
      lp.setXYZ(i, u * w, v * .85, Math.abs(u) * w * .45 - v * v * .18);
    }
    leafGeo.computeVertexNormals();
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7a43, roughness: .5, side: THREE.DoubleSide, emissive: 0x0a2414 });
    const leaves = [[.3, -.7, 1.0], [.48, 2.3, .95], [.66, .9, .75], [.55, -2.4, .7]].map(([k, yaw, s], i) => {
      const pivot = new THREE.Group(), tilt = new THREE.Group();
      pivot.position.copy(curve.getPointAt(k)); pivot.rotation.y = yaw; pivot.add(tilt);
      const leaf = new THREE.Mesh(leafGeo, leafMat); tilt.add(leaf);
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(.006, .014, .65, 5), green); rib.position.set(0, .32, -.02); rib.rotation.x = -.06; tilt.add(rib);
      root.add(pivot); return { pivot, tilt, s, born: 2.2 + i * .45 };
    });

    /* blossom: every petal is a shell wrapped around the flower axis, spiralling outwards */
    const head = new THREE.Group(); head.position.copy(curve.getPointAt(1)); head.rotation.x = .62; root.add(head);
    const petalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide, emissive: 0x1c0338, emissiveIntensity: .45 });
    const petals = [], N = 34, NU = 20, NV = 16, lerp = THREE.MathUtils.lerp;
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1), geo = new THREE.BufferGeometry(), col = [], idx = [], c = new THREE.Color();
      const dark = new THREE.Color(k < .3 ? 0x200338 : 0x34065c), light = new THREE.Color(k < .3 ? 0x7a22b4 : k < .65 ? 0x963ad0 : 0xb866ea);
      for (let j = 0; j <= NV; j++) for (let n = 0; n <= NU; n++) {
        const v = j / NV, u = n / NU * 2 - 1;
        c.copy(dark).lerp(light, clamp(v ** 1.8 * .85 + (v > .9 ? .35 : 0) + (r() - .5) * .03)); col.push(c.r, c.g, c.b);
        if (j < NV && n < NU) { const p = j * (NU + 1) + n; idx.push(p, p + NU + 1, p + 1, p + 1, p + NU + 1, p + NU + 2); }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NU + 1) * (NV + 1) * 3), 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, petalMat); mesh.frustumCulled = false; head.add(mesh);
      petals.push({ mesh, k, a: i * 2.39996, born: 4 + k * 3.4, last: -1, wob: r() * 6 });
    }
    function shape(p, open) {
      const k = p.k, pos = p.mesh.geometry.attributes.position;
      const R = lerp(.05 + .25 * k, .07 + .66 * Math.pow(k, 1.25), open);
      const H = lerp(.62 - .08 * k, .55 - .27 * k * k, open);
      const span = 2.1 - k * 1.05, curl = open * Math.max(0, k - .3) * .3;
      for (let j = 0, n3 = 0; j <= NV; j++) for (let n = 0; n <= NU; n++, n3++) {
        const v = j / NV, u = n / NU * 2 - 1;
        const wide = span * (.45 + .55 * Math.min(1, v * 1.8)) * (v > .62 ? Math.sqrt(1 - ((v - .62) / .38) ** 2 * .72) : 1);
        const edge = Math.max(0, (v - .7) / .3) ** 2;
        const theta = p.a + u * wide;
        const rad = (.02 + R * Math.pow(Math.sin(v * 1.5), .75)) * (1 + u * .08) + curl * edge * (1 - .5 * u * u) + .012 * Math.sin(u * 5 + p.wob) * v;
        const y = .02 + (1 - k) * .1 + H * Math.pow(v, 1.25) - u * u * H * .2 * v ** 3 - curl * edge * .55;
        pos.setXYZ(n3, Math.sin(theta) * rad, y, Math.cos(theta) * rad);
      }
      pos.needsUpdate = true; p.mesh.geometry.computeVertexNormals();
    }
    /* tight curled centre and sepals */
    const bud = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 12), new THREE.MeshStandardMaterial({ color: 0x3a0a63, roughness: .7 })); bud.position.y = .3; bud.scale.y = 1.5; head.add(bud);
    const sepalGeo = petalGeo(.09, .5, .05, .18, 0x1f4a2a, 0x4a8a4a);
    for (let i = 0; i < 5; i++) { const t = new THREE.Group(), m = new THREE.Mesh(sepalGeo, petalMat); t.rotation.y = i * 1.2566; m.position.z = .08; m.rotation.x = 1.9; t.add(m); head.add(t); }

    /* fallen petals */
    const fallenGeo = petalGeo(.17, .32, .1, .05, 0x4a0e7a, 0xa94fdc);
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(fallenGeo, petalMat), a = i * 2.2 + r(), d = .45 + r() * .75;
      m.position.set(Math.sin(a) * d, .17 + r() * .02, Math.cos(a) * d); m.rotation.set(-1.5, 0, r() * 6); root.add(m);
    }

    /* glass dome: rim-lit shader so only the edges and a highlight show */
    const profile = [new THREE.Vector2(1.34, .12), new THREE.Vector2(1.34, 2.7)];
    for (let i = 1; i <= 24; i++) { const a = i / 24 * Math.PI / 2; profile.push(new THREE.Vector2(Math.max(.001, Math.cos(a) * 1.34), 2.7 + Math.sin(a) * 1.2)); }
    const dome = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-m.xyz;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying vec3 n,v;void main(){vec3 N=normalize(n),V=normalize(v);float f=pow(1.-abs(dot(N,V)),3.);float s=pow(max(dot(N,normalize(vec3(-.5,.35,.8))),0.),60.);gl_FragColor=vec4(mix(vec3(.62,.5,1.),vec3(1.),s),f*.55+s*.4+.015);}'
    }));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.1, 20, 14), new THREE.MeshStandardMaterial({ color: 0xcdbcff, metalness: .5, roughness: .15 })); knob.position.y = 3.98;
    root.add(dome, knob);

    /* light ribbon and floating particles */
    const helix = [];
    for (let i = 0; i <= 160; i++) { const k = i / 160, a = k * 6.283 * 2.6, R = 1.1 - k * .28; helix.push(new THREE.Vector3(Math.sin(a) * R, .25 + k * 2.9, Math.cos(a) * R)); }
    const ribbonCurve = new THREE.CatmullRomCurve3(helix);
    const lights = Array.from({ length: 150 }, (_, i) => { const s = glow(i % 6 ? 0xe7a6ff : 0xffd69a, .055 + r() * .05); s.position.copy(ribbonCurve.getPointAt(i / 149)); root.add(s); return { o: s, k: i / 149 }; });
    const motes = Array.from({ length: 60 }, (_, i) => { const s = glow(i % 4 ? 0xc77dff : 0xff9fd0, .04 + r() * .09); root.add(s); return { o: s, a: r() * 6.3, d: .35 + r() * 1.5, y: r() * 3.8, v: .08 + r() * .2 }; });
    const halo = glow(0x8a2be2, 3.6); halo.position.set(0, 2.8, -.6); root.add(halo);

    function resize() {
      const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h;
      const half = Math.tan(camera.fov * Math.PI / 360);
      const dist = Math.max(4.65 / 2 / half, 3.35 / 2 / (half * camera.aspect));
      camera.position.set(0, 3.1, dist + .6); camera.lookAt(0, 1.95, 0); camera.updateProjectionMatrix();
    }
    function frame(t, clock) {
      stem.geometry.setDrawRange(0, Math.floor(stemCount * ease((t - .8) / 2) / 3) * 3);
      leaves.forEach(l => { const p = ease((t - l.born) / 1.4); l.pivot.scale.setScalar(Math.max(.001, p * l.s)); l.tilt.rotation.x = .1 + p * 1.05; });
      head.scale.setScalar(Math.max(.001, ease((t - 2.9) / 1.4) * 1.22));
      petals.forEach(p => {
        const open = ease((t - 7.2 - (1 - p.k) * 1.3) / 3.2);
        if (open !== p.last) { shape(p, open); p.last = open; }
        p.mesh.scale.setScalar(Math.max(.001, ease((t - p.born) / .7)));
      });
      const lit = ease((t - 9) / 2.5);
      heart.intensity = lit * 1.6; halo.material.opacity = lit * .5 + .05;
      lights.forEach(l => { l.o.material.opacity = clamp((t - 9 - l.k * 2.5) * 2) * (.5 + .5 * Math.sin(clock * 2.4 - l.k * 40)); });
      motes.forEach((m, i) => {
        const y = (m.y + clock * m.v) % 3.8, a = m.a + clock * .15;
        m.o.position.set(Math.sin(a) * m.d, .2 + y, Math.cos(a) * m.d);
        m.o.material.opacity = (i < 14 ? 1 : lit) * (.35 + .35 * Math.sin(clock * 2 + i)) * clamp(3.8 - y);
      });
      root.rotation.y = drag + (reduceMotion ? 0 : Math.sin(clock * .22) * .5);
      renderer.render(scene, camera);
    }
    addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
    renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); built = null; fallback(); });
    return { frame, resize };
  }

  function fallback() {
    let petals = '';
    for (let i = 0; i < 24; i++) { const k = i / 23; petals += `<ellipse cx="0" cy="${-8 - (1 - k) * 34}" rx="${14 + (1 - k) * 18}" ry="${12 + (1 - k) * 20}" transform="rotate(${i * 137.5})" fill="hsl(${275 + k * 8} 65% ${52 - k * 28}%)" stroke="#d7a4ff55"/>`; }
    stage.innerHTML = `<svg viewBox="0 0 300 380" class="enter scene-art"><path d="M150 330Q140 250 150 170" stroke="#2c6b3c" stroke-width="7" fill="none"/><path d="M147 265q-55-10-65-45q45-5 65 45M148 240q50-5 62-40q-45-8-62 40" fill="#2f7a43"/><g transform="translate(150 135)">${petals}</g><path d="M55 335V140a95 95 0 01190 0v195" fill="none" stroke="#cdbcff88" stroke-width="3"/><rect x="42" y="332" width="216" height="24" rx="8" fill="#4a241c" stroke="#d9a84e"/></svg>`;
    stage.firstChild.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: reduceMotion ? 1 : 4000, fill: 'both', easing: 'ease-out' });
  }

  function reveal() {
    const wait = n => reduceMotion ? 0 : n;
    textBox.childNodes.forEach((p, i) => timers.push(setTimeout(() => p.classList.add('on'), wait(10500 + i * 2000))));
    timers.push(setTimeout(() => actions.classList.add('on'), wait(14500)));
  }
  function loop(now) {
    start ??= now;
    built?.frame(reduceMotion ? 30 : (now - start) / 1000, now / 1000);
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = [];
    textBox.childNodes.forEach(p => p.classList.remove('on')); actions.classList.remove('on');
  }
  function play() {
    stop(); start = undefined;
    try { built ||= build(); built.resize(); raf = requestAnimationFrame(loop); }
    catch (e) { built = null; fallback(); }
    reveal();
  }

  let lastX = null;
  stage.addEventListener('pointerdown', e => lastX = e.clientX);
  addEventListener('pointermove', e => { if (lastX !== null) { drag += (e.clientX - lastX) / 120; lastX = e.clientX; } });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => lastX = null));
  $('#replayRose').addEventListener('click', play);
  return { play, stop };
})();
