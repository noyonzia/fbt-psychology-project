/* =========================================================
   FBT BPAT — 3D scenes (three.js r128)
   BPAT3D.hero(el)          glossy morphing sculpture for the home page
   BPAT3D.pillars(el, data) 3D score pillars with average rings
   Both return { dispose() } and fall back silently without WebGL.
   ========================================================= */
window.BPAT3D = (() => {
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ok = () => {
    if (!window.THREE) return false;
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
  };

  function base(el, fov) {
    const T = window.THREE;
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.domElement.style.opacity = "0";
    renderer.domElement.style.transition = "opacity .9s ease";
    el.appendChild(renderer.domElement);
    requestAnimationFrame(() => requestAnimationFrame(() => { renderer.domElement.style.opacity = "1"; }));
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(fov, 1, 0.1, 100);
    const size = () => {
      const w = el.clientWidth || 300, h = el.clientHeight || 300;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    size();
    let visible = true;
    const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; });
    io.observe(el);
    return { T, renderer, scene, camera, ro, io, isVisible: () => visible && !document.hidden };
  }

  /* Soft studio environment so glossy materials pick up real reflections */
  function studioEnv(T, renderer) {
    const pm = new T.PMREMGenerator(renderer);
    const env = new T.Scene();
    const box = new T.Mesh(new T.BoxGeometry(10, 10, 10), new T.MeshBasicMaterial({ color: 0x4d586c, side: T.BackSide }));
    env.add(box);
    const panel = (color, x, y, z, w, h) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color, side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    };
    panel(0xffffff, 0, 4.5, 0, 5, 5);
    panel(0x1f6f69, -4.5, 1, 2, 3, 4);
    panel(0x6a1f3a, 4.5, 1, -1, 3, 4);
    panel(0x25336f, 0, 1, -4.5, 4, 3);
    const tex = pm.fromScene(env, 0.04).texture;
    pm.dispose();
    return tex;
  }

  /* ---------------- Hero sculpture ---------------- */
  function hero(el) {
    if (!ok()) return null;
    const { T, renderer, scene, camera, ro, io, isVisible } = base(el, 38);
    camera.position.set(0, 0, 6.2);
    scene.environment = studioEnv(T, renderer);

    const geo = new T.SphereGeometry(1.35, 128, 96);
    const pos = geo.attributes.position;
    const orig = pos.array.slice();
    const mat = new T.MeshPhysicalMaterial({ color: new T.Color(0x0fa596).convertSRGBToLinear(), metalness: 0.1, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.0 });
    const blob = new T.Mesh(geo, mat);
    scene.add(blob);

    const orbs = [0xef5a4c, 0xf0a531, 0xe0457b, 0x4b6cf2].map((c, i) => {
      const m = new T.Mesh(new T.SphereGeometry(0.22, 48, 48), new T.MeshPhysicalMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: 0.08, metalness: 0.1, clearcoat: 1, envMapIntensity: 1.5 }));
      m.userData = { a: (i / 4) * Math.PI * 2, r: 1.75 + (i % 2) * 0.15, s: 0.35 + i * 0.05, tilt: 0.35 + i * 0.12 };
      scene.add(m);
      return m;
    });

    scene.add(new T.HemisphereLight(0xffffff, 0xcfd8e6, 0.55));
    const key = new T.DirectionalLight(0xffffff, 1.3); key.position.set(3, 4, 5); scene.add(key);
    const rim1 = new T.PointLight(0xe0457b, 2.2, 12); rim1.position.set(-3, -1, 2); scene.add(rim1);
    const rim2 = new T.PointLight(0x4b6cf2, 2.2, 12); rim2.position.set(3, -2, -2); scene.add(rim2);

    let mx = 0, my = 0;
    const onMove = (e) => { const r = el.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width - 0.5) * 2; my = ((e.clientY - r.top) / r.height - 0.5) * 2; };
    window.addEventListener("pointermove", onMove);

    const v = new T.Vector3();
    let raf = 0, t0 = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (!isVisible()) return;
      const t = reduce() ? 0 : (now - t0) / 1000;
      for (let i = 0; i < pos.count; i++) {
        v.set(orig[i * 3], orig[i * 3 + 1], orig[i * 3 + 2]).normalize();
        const n = Math.sin(v.x * 3.1 + t * 1.1) * 0.5 + Math.sin(v.y * 2.7 + t * 0.9) * 0.5 + Math.sin(v.z * 3.4 + t * 1.3) * 0.5;
        const k = 1.35 * (1 + n * 0.09);
        pos.setXYZ(i, v.x * k, v.y * k, v.z * k);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      blob.rotation.y = t * 0.25 + mx * 0.35;
      blob.rotation.x = Math.sin(t * 0.3) * 0.2 + my * 0.25;
      orbs.forEach((o) => {
        const d = o.userData, a = d.a + t * d.s;
        o.position.set(Math.cos(a) * d.r, Math.sin(a * 1.3) * d.tilt, Math.sin(a) * d.r * 0.55);
      });
      rim1.position.x = Math.cos(t * 0.5) * 3; rim2.position.y = Math.sin(t * 0.4) * 2.5;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);
    return {
      dispose() {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        window.removeEventListener("pointermove", onMove);
        renderer.dispose(); renderer.domElement.remove();
      }
    };
  }

  /* ---------------- Score pillars ---------------- */
  function label(T, lines, color) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 200;
    const g = c.getContext("2d");
    g.font = "800 64px 'Plus Jakarta Sans', system-ui, sans-serif";
    g.textAlign = "center";
    g.lineJoin = "round"; g.strokeStyle = "rgba(255,255,255,.92)"; g.lineWidth = 12;
    g.strokeText(lines[0], 256, 78);
    g.fillStyle = color; g.fillText(lines[0], 256, 78);
    g.font = "700 46px 'Plus Jakarta Sans', system-ui, sans-serif";
    g.strokeText(lines[1], 256, 150);
    g.fillStyle = "#1b2a44"; g.fillText(lines[1], 256, 150);
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4;
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.scale.set(2.1, 0.82, 1);
    return s;
  }

  function pillars(el, data) {
    if (!ok()) return null;
    const { T, renderer, scene, camera, ro, io, isVisible } = base(el, 34);
    camera.position.set(0, 7.2, 11.6);
    camera.lookAt(0, 1.2, 0);
    scene.environment = studioEnv(T, renderer);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const group = new T.Group();
    scene.add(group);

    /* floor: glossy dark disc with grid rings */
    const floor = new T.Mesh(new T.CylinderGeometry(4.4, 4.4, 0.16, 96), new T.MeshStandardMaterial({ color: new T.Color(0xe9eff7).convertSRGBToLinear(), roughness: 0.7, metalness: 0, envMapIntensity: 0.5 }));
    floor.position.y = -0.08; floor.receiveShadow = true; group.add(floor);
    [1.6, 2.8, 4.0].forEach((r) => {
      const ring = new T.Mesh(new T.TorusGeometry(r, 0.008, 8, 128), new T.MeshBasicMaterial({ color: 0x0f9d91, transparent: true, opacity: 0.35 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; group.add(ring);
    });

    const H = 3.0; // height of a maximum score
    const items = data.map((d, i) => {
      const a = (i / data.length) * Math.PI * 2 + Math.PI / 4;
      const x = Math.cos(a) * 2.45, z = Math.sin(a) * 2.45;
      const col = new T.Color(d.color).convertSRGBToLinear();
      const mat = new T.MeshPhysicalMaterial({ color: col, roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.7, emissive: col, emissiveIntensity: 0.12 });
      const geo = new T.CylinderGeometry(0.5, 0.5, 1, 64, 1);
      geo.translate(0, 0.5, 0);
      const bar = new T.Mesh(geo, mat);
      bar.position.set(x, 0, z); bar.scale.y = 0.001; bar.castShadow = true;
      group.add(bar);
      const cap = new T.Mesh(new T.SphereGeometry(0.5, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), mat);
      cap.position.set(x, 0, z); cap.castShadow = true; group.add(cap);
      /* average ring */
      const avg = new T.Mesh(new T.TorusGeometry(0.66, 0.035, 16, 96), new T.MeshStandardMaterial({ color: 0x1b2a44, emissive: 0x1b2a44, emissiveIntensity: 0.2, roughness: 0.3, metalness: 0.4 }));
      avg.rotation.x = Math.PI / 2; avg.position.set(x, Math.max(0.05, d.avg * H), z); group.add(avg);
      const lab = label(T, [d.label, d.text], d.color);
      lab.position.set(x, 0.5, z); group.add(lab);
      return { bar, cap, lab, target: Math.max(0.06, d.value * H) };
    });

    scene.add(new T.HemisphereLight(0xffffff, 0xcfd8e6, 0.6));
    const key = new T.DirectionalLight(0xffffff, 1.5);
    key.position.set(4, 8, 6); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
    scene.add(key);
    const fill = new T.PointLight(0x4fd1c5, 1.2, 20); fill.position.set(-5, 3, -3); scene.add(fill);

    /* drag to rotate */
    let rot = 0.35, vel = 0, dragging = false, lastX = 0, idle = 0;
    const down = (e) => { dragging = true; lastX = e.clientX; el.setPointerCapture?.(e.pointerId); };
    const move = (e) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; vel = dx * 0.006; rot += vel; idle = 0; };
    const up = () => { dragging = false; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up); el.addEventListener("pointerleave", up);

    let raf = 0;
    const start = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (!isVisible()) return;
      const k = reduce() ? 1 : Math.min(1, (now - start) / 1400);
      const e = 1 - Math.pow(1 - k, 3);
      items.forEach((it, i) => {
        const kk = reduce() ? 1 : Math.min(1, Math.max(0, (now - start - i * 120) / 1300));
        const ee = 1 - Math.pow(1 - kk, 3);
        const h = it.target * ee;
        it.bar.scale.y = Math.max(0.001, h);
        it.cap.position.y = h;
        it.lab.position.y = h + 1.0;
      });
      if (!dragging) { vel *= 0.94; rot += vel; idle++; if (idle > 90 && !reduce()) rot += 0.0025; }
      group.rotation.y = rot;
      renderer.render(scene, camera);
      return e;
    };
    raf = requestAnimationFrame(frame);
    return {
      dispose() {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up); el.removeEventListener("pointerleave", up);
        renderer.dispose(); renderer.domElement.remove();
      }
    };
  }

  return { hero, pillars, supported: ok };
})();
