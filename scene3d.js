(function (global) {
  function initAtelier3D(options) {
    const canvas = document.getElementById('atelier-canvas');
    const stage = document.getElementById('atelier-stage');
    const hotspotsLayer = document.getElementById('hotspots-layer');
    const infoCard = document.getElementById('hotspot-info-card');
    if (!canvas || !stage || typeof THREE === 'undefined') {
      return null;
    }

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let staticMode = prefersReduced;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();

    // Procedural Studio Environment Map
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xf6efe6);
    const topSoftbox = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    topSoftbox.position.set(0, 8, 2);
    topSoftbox.rotation.x = Math.PI / 2;
    envScene.add(topSoftbox);
    const sideSoftbox = new THREE.Mesh(new THREE.PlaneGeometry(8, 10), new THREE.MeshBasicMaterial({ color: 0xffeef4, side: THREE.DoubleSide }));
    sideSoftbox.position.set(-8, 3, 0);
    sideSoftbox.rotation.y = Math.PI / 2;
    envScene.add(sideSoftbox);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, stage.clientWidth / stage.clientHeight, 0.1, 100);
    const defaultCamPos = new THREE.Vector3(0.4, 4.3, 6.9);
    const defaultTarget = new THREE.Vector3(0, 0.45, 0);
    camera.position.copy(defaultCamPos);

    let controls = null;
    if (THREE.OrbitControls) {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.minDistance = 3.5;
      controls.maxDistance = 10.5;
      controls.maxPolarAngle = Math.PI / 2.15;
      controls.minPolarAngle = 0.35;
      controls.target.copy(defaultTarget);
      controls.autoRotate = !staticMode;
      controls.autoRotateSpeed = 0.65;
    }

    // Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe8ddd0, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.95);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    const d = 5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffeaf2, 0.45);
    fillLight.position.set(-5, 4, -3);
    scene.add(fillLight);

    // Materials
    const matCream = new THREE.MeshStandardMaterial({ color: 0xfbf5ec, roughness: 0.55, metalness: 0.02 });
    const matPink = new THREE.MeshStandardMaterial({ color: 0xd92b6b, roughness: 0.32, metalness: 0.05 });
    const matPinkSoft = new THREE.MeshStandardMaterial({ color: 0xf7cadb, roughness: 0.42, metalness: 0.02 });
    const matGold = new THREE.MeshStandardMaterial({ color: 0xe6b450, roughness: 0.2, metalness: 0.85 });
    const matSilver = new THREE.MeshStandardMaterial({ color: 0xdde2e8, roughness: 0.18, metalness: 0.9 });
    const matCocoa = new THREE.MeshStandardMaterial({ color: 0x3d1e10, roughness: 0.45, metalness: 0.08 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xfdfbfa, roughness: 0.28, metalness: 0.04 });
    const matGlass = new THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, transmission: 0.8, thickness: 0.4, transparent: true, opacity: 0.85 })
      : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.45 });

    function roundedRectShape(w, h, r) {
      const s = new THREE.Shape();
      const x = -w / 2;
      const y = -h / 2;
      s.moveTo(x + r, y);
      s.lineTo(x + w - r, y);
      s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + h - r);
      s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h);
      s.quadraticCurveTo(x, y + h, x, y + h - r);
      s.lineTo(x, y + r);
      s.quadraticCurveTo(x, y, x + r, y);
      return s;
    }

    // Chamfered Architectural Podium (LatheGeometry)
    const podiumProfile = [
      new THREE.Vector2(0.0, -0.26),
      new THREE.Vector2(3.45, -0.26),
      new THREE.Vector2(3.48, -0.06),
      new THREE.Vector2(3.38, 0.02),
      new THREE.Vector2(0.0, 0.02)
    ];
    const podium = new THREE.Mesh(new THREE.LatheGeometry(podiumProfile, 72), matCream);
    podium.receiveShadow = true;
    scene.add(podium);

    const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(3.38, 0.025, 16, 96), matGold);
    goldTrim.rotation.x = Math.PI / 2;
    goldTrim.position.y = 0.02;
    scene.add(goldTrim);

    // 1. CADERNO CAPA DURA + CANETA (Front-Left)
    const nbGroup = new THREE.Group();
    nbGroup.position.set(-1.5, 0.02, 1.05);
    nbGroup.rotation.y = 0.42;

    const nbCoverGeom = new THREE.ExtrudeGeometry(roundedRectShape(1.12, 1.48, 0.05), {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3
    });
    nbCoverGeom.center();

    const nbBottom = new THREE.Mesh(nbCoverGeom, matPinkSoft);
    nbBottom.rotation.x = -Math.PI / 2;
    nbBottom.position.y = 0.04;
    nbBottom.castShadow = true;
    nbGroup.add(nbBottom);

    const nbPages = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.12, 1.4), matWhite);
    nbPages.position.set(0.02, 0.12, 0);
    nbPages.castShadow = true;
    nbGroup.add(nbPages);

    const nbTop = new THREE.Mesh(nbCoverGeom, matPinkSoft);
    nbTop.rotation.x = -Math.PI / 2;
    nbTop.position.y = 0.2;
    nbTop.castShadow = true;
    nbGroup.add(nbTop);

    for (let i = -5; i <= 5; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 10, 24), matGold);
      ring.position.set(-0.56, 0.12, i * 0.115);
      ring.rotation.y = Math.PI / 2;
      nbGroup.add(ring);
    }

    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.032, 1.15, 20), matGold);
    pen.rotation.x = Math.PI / 2;
    pen.position.set(0.75, 0.06, 0.08);
    pen.castShadow = true;
    nbGroup.add(pen);
    scene.add(nbGroup);

    // 2. COPO TÉRMICO LASER (Left-Back)
    const tumblerGroup = new THREE.Group();
    tumblerGroup.position.set(-1.6, 0.02, -0.95);
    const tProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.36, 0.0),
      new THREE.Vector2(0.39, 0.05),
      new THREE.Vector2(0.48, 0.95),
      new THREE.Vector2(0.5, 1.32),
      new THREE.Vector2(0.47, 1.34),
      new THREE.Vector2(0.0, 1.34)
    ];
    const tumbler = new THREE.Mesh(new THREE.LatheGeometry(tProfile, 48), matPinkSoft);
    tumbler.castShadow = true;
    tumblerGroup.add(tumbler);

    const tRim = new THREE.Mesh(new THREE.TorusGeometry(0.485, 0.02, 12, 48), matSilver);
    tRim.rotation.x = Math.PI / 2;
    tRim.position.y = 1.32;
    tumblerGroup.add(tRim);

    const tLid = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.48, 0.11, 48), matCocoa);
    tLid.position.y = 1.38;
    tLid.castShadow = true;
    tumblerGroup.add(tLid);
    scene.add(tumblerGroup);

    // 3. VIDRINHO DE PERFUME + CAIXINHA LEMBRANCINHA (Back-Center)
    const favorGroup = new THREE.Group();
    favorGroup.position.set(0.15, 0.02, -1.55);
    favorGroup.rotation.y = -0.15;

    const gBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), matPinkSoft);
    gBox.position.set(-0.22, 0.425, 0);
    gBox.castShadow = true;
    favorGroup.add(gBox);

    const gRoof = new THREE.Mesh(new THREE.ConeGeometry(0.67, 0.45, 4), matPinkSoft);
    gRoof.rotation.y = Math.PI / 4;
    gRoof.position.set(-0.22, 1.07, 0);
    favorGroup.add(gRoof);

    const gRib = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.15, 0.98), matPink);
    gRib.position.set(-0.22, 0.72, 0);
    favorGroup.add(gRib);

    // Perfume glass bottle beside it
    const pBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.65, 32), matGlass);
    pBottle.position.set(0.55, 0.325, 0.25);
    pBottle.castShadow = true;
    favorGroup.add(pBottle);

    const pLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.45, 24), matPinkSoft);
    pLiquid.position.set(0.55, 0.24, 0.25);
    favorGroup.add(pLiquid);

    const pCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 24), matGold);
    pCap.position.set(0.55, 0.76, 0.25);
    favorGroup.add(pCap);
    scene.add(favorGroup);

    // 4. IMPRESSORA 3D ESTÚDIO + MINIATURA (Right-Front)
    const printerGroup = new THREE.Group();
    printerGroup.position.set(1.55, 0.02, 0.55);
    printerGroup.rotation.y = -0.45;

    const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.2, 1.2), matPink);
    pBase.position.y = 0.1;
    pBase.castShadow = true;
    printerGroup.add(pBase);

    const pBed = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.9), matCocoa);
    pBed.position.y = 0.225;
    printerGroup.add(pBed);

    [-0.54, 0.54].forEach((x) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.25, 0.14), matPink);
      col.position.set(x, 0.82, -0.2);
      col.castShadow = true;
      printerGroup.add(col);
    });

    const pTop = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.18), matPink);
    pTop.position.set(0, 1.46, -0.2);
    pTop.castShadow = true;
    printerGroup.add(pTop);

    const pGantry = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.07, 0.09), matSilver);
    pGantry.position.set(0, 1.05, 0);
    printerGroup.add(pGantry);

    const pNozzle = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 16), matGold);
    pNozzle.rotation.x = Math.PI;
    pNozzle.position.set(0, 0.95, 0);
    printerGroup.add(pNozzle);

    // Sculpted 3D figurine on print bed
    const figBody = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 24), matCream);
    figBody.position.set(0, 0.43, 0.04);
    printerGroup.add(figBody);
    const figHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 24), matCream);
    figHead.position.set(0, 0.68, 0.04);
    printerGroup.add(figHead);
    scene.add(printerGroup);

    // 5. QUADRO & PAPELARIA PERSONALIZADA (Center-Front)
    const frameGroup = new THREE.Group();
    frameGroup.position.set(0.15, 0.02, 1.5);
    const fGeom = new THREE.ExtrudeGeometry(roundedRectShape(0.88, 1.05, 0.03), {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2
    });
    fGeom.center();
    const fMesh = new THREE.Mesh(fGeom, matCocoa);
    fMesh.position.set(0, 0.56, 0);
    fMesh.rotation.x = -0.15;
    fMesh.castShadow = true;
    frameGroup.add(fMesh);

    const fArt = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.88), matCream);
    fArt.position.set(0, 0.56, 0.045);
    fArt.rotation.x = -0.15;
    frameGroup.add(fArt);
    scene.add(frameGroup);

    // Hotspots configuration
    const HOTSPOTS = [
      {
        id: 'cadernos',
        label: 'Cadernos & Escolar',
        title: 'Cadernos & Kits Escolares',
        desc: 'Capa dura personalizada, wire-o dourado e kits completos de volta às aulas.',
        worldPos: new THREE.Vector3(-1.5, 0.6, 1.05),
        camPos: new THREE.Vector3(-3.2, 2.7, 3.6),
        target: new THREE.Vector3(-1.45, 0.25, 0.95)
      },
      {
        id: 'copos',
        label: 'Copos & Laser',
        title: 'Copos, Xícaras & Laser',
        desc: 'Gravação permanente a laser e copos personalizados para uso diário ou eventos.',
        worldPos: new THREE.Vector3(-1.6, 1.35, -0.95),
        camPos: new THREE.Vector3(-3.6, 2.6, -2.2),
        target: new THREE.Vector3(-1.55, 0.6, -0.9)
      },
      {
        id: 'lembrancinhas',
        label: 'Vidrinhos & Lembrancinhas',
        title: 'Vidrinhos & Lembrancinhas',
        desc: 'Vidrinhos de perfume personalizados, caixas milk e cards com bombom.',
        worldPos: new THREE.Vector3(0.15, 1.35, -1.55),
        camPos: new THREE.Vector3(0.4, 2.8, -4.1),
        target: new THREE.Vector3(0.15, 0.55, -1.45)
      },
      {
        id: 'impressao-3d',
        label: 'Impressão 3D',
        title: 'Impressão 3D Personalizada',
        desc: 'Chaveiros com nome, articuláveis, miniaturas e projetos 3D sob medida.',
        worldPos: new THREE.Vector3(1.55, 1.7, 0.55),
        camPos: new THREE.Vector3(3.8, 2.6, 2.8),
        target: new THREE.Vector3(1.45, 0.65, 0.5)
      },
      {
        id: 'papelaria',
        label: 'Papelaria',
        title: 'Quadros & Papelaria',
        desc: 'Quadros com fotos, centros de mesa, topos de bolo e kits corporativos.',
        worldPos: new THREE.Vector3(0.15, 1.15, 1.5),
        camPos: new THREE.Vector3(0.3, 2.2, 4.2),
        target: new THREE.Vector3(0.15, 0.45, 1.45)
      }
    ];

    const pinElements = {};
    if (hotspotsLayer) {
      hotspotsLayer.innerHTML = '';
      HOTSPOTS.forEach((hs) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hotspot-pin';
        btn.setAttribute('data-hotspot', hs.id);
        btn.innerHTML = `<span class="hotspot-dot"></span><span>${hs.label}</span>`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          focusHotspot(hs.id);
        });
        hotspotsLayer.appendChild(btn);
        pinElements[hs.id] = btn;
      });
    }

    let animCamTargetPos = null;
    let animControlsTarget = null;
    let activeHotspotId = null;

    function focusHotspot(id) {
      const hs = HOTSPOTS.find((h) => h.id === id);
      if (!hs) return;
      activeHotspotId = id;
      animCamTargetPos = hs.camPos.clone();
      animControlsTarget = hs.target.clone();
      if (controls) controls.autoRotate = false;

      Object.keys(pinElements).forEach((k) => {
        pinElements[k].classList.toggle('is-active', k === id);
      });

      if (infoCard) {
        infoCard.innerHTML = `
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#D92B6B]">Categoria</span>
              <h4 class="font-editorial text-lg font-semibold text-[#3D1E10] leading-tight mt-0.5">${hs.title}</h4>
              <p class="text-xs text-[#6E4B3A] mt-1 leading-relaxed">${hs.desc}</p>
            </div>
            <button type="button" id="close-hotspot-card" class="text-[#6E4B3A] hover:text-[#3D1E10] p-1 rounded" aria-label="Fechar card">✕</button>
          </div>
          <div class="mt-3 flex items-center gap-2">
            <button type="button" data-filter-cat="${hs.id}" class="flex-1 bg-[#D92B6B] hover:bg-[#B81F57] text-white text-xs font-semibold py-2 px-3 rounded-lg transition cursor-pointer">
              Ver no catálogo →
            </button>
          </div>
        `;
        infoCard.classList.remove('hidden');

        const closeBtn = document.getElementById('close-hotspot-card');
        if (closeBtn) {
          closeBtn.addEventListener('click', () => resetView());
        }
        const filterBtn = infoCard.querySelector('[data-filter-cat]');
        if (filterBtn && typeof options?.onSelectCategory === 'function') {
          filterBtn.addEventListener('click', () => options.onSelectCategory(hs.id));
        }
      }

      document.querySelectorAll('[data-preset-cam]').forEach((b) => {
        const active = b.getAttribute('data-preset-cam') === id;
        b.classList.toggle('bg-[#D92B6B]', active);
        b.classList.toggle('text-white', active);
        b.classList.toggle('border-[#D92B6B]', active);
        b.classList.toggle('bg-white', !active);
        b.classList.toggle('text-[#6E4B3A]', !active);
      });
    }

    function resetView() {
      activeHotspotId = null;
      animCamTargetPos = defaultCamPos.clone();
      animControlsTarget = defaultTarget.clone();
      if (controls) controls.autoRotate = !staticMode;
      Object.keys(pinElements).forEach((k) => pinElements[k].classList.remove('is-active'));
      if (infoCard) infoCard.classList.add('hidden');
      document.querySelectorAll('[data-preset-cam]').forEach((b) => {
        const isAll = b.getAttribute('data-preset-cam') === 'all';
        b.classList.toggle('bg-[#D92B6B]', isAll);
        b.classList.toggle('text-white', isAll);
        b.classList.toggle('border-[#D92B6B]', isAll);
        b.classList.toggle('bg-white', !isAll);
        b.classList.toggle('text-[#6E4B3A]', !isAll);
      });
    }

    function setStaticMode(val) {
      staticMode = Boolean(val);
      if (controls && !activeHotspotId) {
        controls.autoRotate = !staticMode;
      }
    }

    if (controls) {
      controls.addEventListener('start', () => {
        animCamTargetPos = null;
        animControlsTarget = null;
      });
    }

    function resize() {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }

    resize();
    window.addEventListener('resize', resize);

    const clock = new THREE.Clock();
    const tempVec = new THREE.Vector3();

    function animate() {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!staticMode) {
        pGantry.position.y = 1.05 + Math.sin(t * 1.5) * 0.035;
        pNozzle.position.y = 0.95 + Math.sin(t * 1.5) * 0.035;
      }

      if (animCamTargetPos && animControlsTarget && controls) {
        camera.position.lerp(animCamTargetPos, 0.08);
        controls.target.lerp(animControlsTarget, 0.08);
        if (camera.position.distanceTo(animCamTargetPos) < 0.03) {
          animCamTargetPos = null;
          animControlsTarget = null;
        }
      }

      if (controls) controls.update();
      renderer.render(scene, camera);

      const w = stage.clientWidth;
      const h = stage.clientHeight;
      HOTSPOTS.forEach((hs) => {
        const el = pinElements[hs.id];
        if (!el) return;
        tempVec.copy(hs.worldPos).project(camera);
        if (tempVec.z > 1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        } else {
          const x = (tempVec.x * 0.5 + 0.5) * w;
          const y = (-tempVec.y * 0.5 + 0.5) * h;
          el.style.left = `${x}px`;
          el.style.top = `${y}px`;
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
        }
      });
    }

    animate();

    return {
      focusHotspot,
      resetView,
      setStaticMode
    };
  }

  global.initAtelier3D = initAtelier3D;
})(window);
