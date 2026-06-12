import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

interface RobotCanvasProps {
  isSpeaking: boolean;
  speakingRate: number;
  lightTheme: 'studio' | 'sunset' | 'neon';
  mouthIntensity: number;
  showGrid: boolean;
  onBoundaryWord?: () => void;
}

export const RobotCanvas: React.FC<RobotCanvasProps> = ({
  isSpeaking,
  speakingRate,
  lightTheme,
  mouthIntensity,
  showGrid,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Keep values in mutable refs to access inside the requestAnimationFrame render loop
  const stateRef = useRef({
    isSpeaking,
    speakingRate,
    lightTheme,
    mouthIntensity,
    showGrid,
    mouseX: 0,
    mouseY: 0,
    time: 0,
  });

  // Keep state updated in refs
  useEffect(() => {
    stateRef.current.isSpeaking = isSpeaking;
    stateRef.current.speakingRate = speakingRate;
    stateRef.current.lightTheme = lightTheme;
    stateRef.current.mouthIntensity = mouthIntensity;
    stateRef.current.showGrid = showGrid;
  }, [isSpeaking, speakingRate, lightTheme, mouthIntensity, showGrid]);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // --- 1. Scene Setup ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf3f4f6);
    scene.fog = new THREE.FogExp2(0xf3f4f6, 0.05);

    // --- 2. Camera Setup ---
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    // Position camera slightly above and looking slightly down on the bust
    camera.position.set(0, 0.4, 4.2);

    // --- 3. Renderer Setup ---
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    // --- 4. Controls Setup ---
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 2.0;
    controls.maxDistance = 6.0;
    // Limit vertical orbit so user does not go under the studio floor
    controls.maxPolarAngle = Math.PI / 2.0 + 0.1;
    controls.minPolarAngle = 0.1;
    controls.target.set(0, 0.1, 0);

    // --- 5. Studio Environment Grid / Floor ---
    const floorGeo = new THREE.PlaneGeometry(100, 100);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xe5e7eb,
      roughness: 0.9,
      metalness: 0.1,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.9;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle reflective grid pattern helper
    const gridHelper = new THREE.GridHelper(30, 30, 0x9ca3af, 0xd1d5db);
    gridHelper.position.y = -1.89;
    scene.add(gridHelper);

    // Elegant backdrop cylinder for photographic feel (Cyclorama)
    const cycGeo = new THREE.CylinderGeometry(15, 15, 10, 32, 1, true, -Math.PI / 2, Math.PI);
    const cycMat = new THREE.MeshStandardMaterial({
      color: 0xf3f4f6,
      roughness: 1.0,
      side: THREE.BackSide,
    });
    const cyclorama = new THREE.Mesh(cycGeo, cycMat);
    cyclorama.position.set(0, 3, -8);
    cyclorama.rotation.y = Math.PI / 2;
    scene.add(cyclorama);

    // --- 6. Lighting system (Dynamic interpolation) ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    // Key light (casts soft shadows)
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(4, 5, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2;
    keyLight.shadow.camera.right = 2;
    keyLight.shadow.camera.top = 2;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    // Warm fill light
    const fillLight = new THREE.DirectionalLight(0xfef08a, 0.4);
    fillLight.position.set(-4, 2, 2);
    scene.add(fillLight);

    // Stylized colored rim light from behind for profile separation
    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.2);
    rimLight.position.set(-3, 3, -4);
    scene.add(rimLight);

    // Glowing eye point light to place elegant volumetric colored reflections on face mechanics
    const eyesInnerGlow = new THREE.PointLight(0x00d2ff, 1.5, 3);
    eyesInnerGlow.position.set(0, 0.15, 0.5);
    scene.add(eyesInnerGlow);

    // --- 7. Robot Bust Construction ---
    // Materials
    const chassisMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbfbfb,
      roughness: 0.18,
      metalness: 0.1,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    });

    const darkMechMat = new THREE.MeshStandardMaterial({
      color: 0x18181f,
      roughness: 0.35,
      metalness: 0.7,
    });

    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.1,
      metalness: 0.95,
    });

    const eyeGlowMat = new THREE.MeshStandardMaterial({
      color: 0x050510,
      emissive: 0x00d2ff,
      emissiveIntensity: 3.5,
      roughness: 0.1,
    });

    const earpodGlowMat = new THREE.MeshStandardMaterial({
      color: 0x050510,
      emissive: 0x00ffcc,
      emissiveIntensity: 2.5,
      roughness: 0.2,
    });

    const innerMouthMat = new THREE.MeshStandardMaterial({
      color: 0x08080c,
      roughness: 0.8,
      metalness: 0.2,
    });

    // Main robot assembly group
    const robotGroup = new THREE.Group();
    robotGroup.position.y = -0.3; // Center the bust nicely in frame
    scene.add(robotGroup);

    // A. Torso Group
    const torsoGroup = new THREE.Group();
    robotGroup.add(torsoGroup);

    // Chest primary body shape
    const chestGeo = new THREE.CylinderGeometry(1.0, 0.65, 1.3, 32);
    const chestMain = new THREE.Mesh(chestGeo, chassisMat);
    chestMain.scale.set(1.1, 1.0, 0.65);
    chestMain.position.y = -1.2;
    chestMain.castShadow = true;
    chestMain.receiveShadow = true;
    torsoGroup.add(chestMain);

    // Subtly raised premium collar plate (breastplate)
    const collarGeo = new THREE.CylinderGeometry(0.85, 0.60, 0.7, 32);
    const collarPlate = new THREE.Mesh(collarGeo, chassisMat);
    collarPlate.scale.set(1.15, 1.0, 0.68);
    collarPlate.position.set(0, -0.9, 0.05);
    collarPlate.castShadow = true;
    torsoGroup.add(collarPlate);

    // Glowing core bar inside the chest plate
    const coreLEDGeo = new THREE.BoxGeometry(0.06, 0.45, 0.05);
    const coreLED = new THREE.Mesh(coreLEDGeo, eyeGlowMat);
    coreLED.position.set(0, -1.0, 0.52);
    torsoGroup.add(coreLED);

    // Dark trim collar bone / Clavicle structure
    const clavicleBarGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.7, 16);
    const clavicleBar = new THREE.Mesh(clavicleBarGeo, chromeMat);
    clavicleBar.rotation.z = Math.PI / 2;
    clavicleBar.position.set(0, -0.65, 0.0);
    torsoGroup.add(clavicleBar);

    // Clavicle outer caps
    const clavicleCapL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.15, 16), darkMechMat);
    clavicleCapL.rotation.z = Math.PI / 2;
    clavicleCapL.position.set(-0.85, -0.65, 0.0);
    torsoGroup.add(clavicleCapL);

    const clavicleCapR = clavicleCapL.clone();
    clavicleCapR.position.x = 0.85;
    torsoGroup.add(clavicleCapR);

    // B. Mechanical Shoulder Joints & Pauldrons
    const shoulderL = new THREE.Group();
    shoulderL.position.set(-1.1, -1.0, 0.0);
    torsoGroup.add(shoulderL);

    const jointSphL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), darkMechMat);
    shoulderL.add(jointSphL);

    // Elegant outer white pauldron covering the shoulder
    const pauldronGeo = new THREE.SphereGeometry(0.35, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const pauldronL = new THREE.Mesh(pauldronGeo, chassisMat);
    pauldronL.rotation.z = Math.PI / 4;
    pauldronL.position.set(-0.05, 0.08, 0.0);
    pauldronL.castShadow = true;
    shoulderL.add(pauldronL);

    // Mirror for Right Shoulder
    const shoulderR = new THREE.Group();
    shoulderR.position.set(1.1, -1.0, 0.0);
    torsoGroup.add(shoulderR);

    const jointSphR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), darkMechMat);
    shoulderR.add(jointSphR);

    const pauldronR = pauldronL.clone();
    pauldronR.rotation.z = -Math.PI / 4;
    pauldronR.position.x = 0.05;
    shoulderR.add(pauldronR);

    // C. Neck Assembly
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, -0.55, -0.05);
    robotGroup.add(neckGroup);

    // Chrome central spindle
    const neckSpine = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 32), chromeMat);
    neckSpine.position.y = 0.15;
    neckSpine.castShadow = true;
    neckGroup.add(neckSpine);

    // Blue glowing LED support rings on the neck spine
    const neckRingLGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.04, 32);
    const neckRing1 = new THREE.Mesh(neckRingLGeo, eyeGlowMat);
    neckRing1.position.y = 0.25;
    neckGroup.add(neckRing1);

    const neckRing2 = neckRing1.clone();
    neckRing2.position.y = 0.08;
    neckGroup.add(neckRing2);

    // Neck secondary support piston rods (left and right back)
    const pistonL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 12), darkMechMat);
    pistonL.position.set(-0.16, 0.15, -0.1);
    pistonL.rotation.z = 0.1;
    neckGroup.add(pistonL);

    const pistonR = pistonL.clone();
    pistonR.position.x = 0.16;
    pistonR.rotation.z = -0.1;
    neckGroup.add(pistonR);

    // D. Head assembly (Pivots for mouse-tracking + speaking)
    const headGroup = new THREE.Group();
    // Position head slightly above neck center
    headGroup.position.set(0, 0.18, 0);
    robotGroup.add(headGroup);

    // Upper Head Group: includes skull, visor, eyes, ears, top elements
    const upperHeadGroup = new THREE.Group();
    headGroup.add(upperHeadGroup);

    // 1. Skull cranial dome: white glossy sphere sliced off
    const brainCaseGeo = new THREE.SphereGeometry(0.58, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.72);
    const cerebralShell = new THREE.Mesh(brainCaseGeo, chassisMat);
    cerebralShell.scale.set(1.0, 1.0, 1.08); // Sleek slightly elongated head depth
    cerebralShell.position.set(0, 0.05, -0.05);
    cerebralShell.castShadow = true;
    cerebralShell.receiveShadow = true;
    upperHeadGroup.add(cerebralShell);

    // Sleek forehead visual plate
    const foreheadGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.2, 32, 1, false, -1.1, 2.2);
    const forehead = new THREE.Mesh(foreheadGeo, chassisMat);
    forehead.rotation.x = Math.PI / 2.5;
    forehead.position.set(0, 0.32, 0.2);
    upperHeadGroup.add(forehead);

    // 2. Visor frame (Dark band across face for eyes socket)
    const visorFrameGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.28, 32, 1, false, -1.0, 2.0);
    const visorFrame = new THREE.Mesh(visorFrameGeo, darkMechMat);
    visorFrame.rotation.x = Math.PI / 40;
    visorFrame.position.set(0, 0.12, 0.05);
    visorFrame.scale.set(1.02, 1.0, 1.05);
    upperHeadGroup.add(visorFrame);

    // Ultra shiny dark screen overlay (where eyes reside)
    const visorGlassGeo = new THREE.CylinderGeometry(0.555, 0.555, 0.22, 32, 1, false, -0.85, 1.7);
    const visorGlass = new THREE.Mesh(visorGlassGeo, new THREE.MeshStandardMaterial({
      color: 0x050508,
      roughness: 0.05,
      metalness: 0.9,
    }));
    visorGlass.rotation.x = Math.PI / 40;
    visorGlass.position.set(0, 0.12, 0.055);
    visorGlass.scale.set(1.02, 1.01, 1.06);
    upperHeadGroup.add(visorGlass);

    // 3. Futuristic Glowing Eyes (Aesthetic blue strip bar eyes)
    const eyeGeo = new THREE.BoxGeometry(0.18, 0.026, 0.02);
    
    // Left eye mesh
    const eyeL = new THREE.Mesh(eyeGeo, eyeGlowMat);
    eyeL.position.set(-0.18, 0.12, 0.52);
    eyeL.rotation.y = 0.32; // Angled outward slightly like humanoid eyes
    eyeL.rotation.z = -0.02;
    upperHeadGroup.add(eyeL);

    // Right eye mesh
    const eyeR = new THREE.Mesh(eyeGeo, eyeGlowMat);
    eyeR.position.set(0.18, 0.12, 0.52);
    eyeR.rotation.y = -0.32;
    eyeR.rotation.z = 0.02;
    upperHeadGroup.add(eyeR);

    // 4. Ear-Pods (Iconic scifi ear design left and right)
    // Left Ear-Pod Group
    const earpodL = new THREE.Group();
    earpodL.position.set(-0.56, 0.08, -0.08);
    // Rotate to face outwards
    earpodL.rotation.y = Math.PI / 2;
    upperHeadGroup.add(earpodL);

    // Outer white sleeve ring
    const podBaseWhiteL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 32), chassisMat);
    podBaseWhiteL.rotation.x = Math.PI / 2;
    earpodL.add(podBaseWhiteL);

    // Dark grey inner metallic core
    const podCoreL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 32), darkMechMat);
    podCoreL.rotation.x = Math.PI / 2;
    earpodL.add(podCoreL);

    // Concentric blue indicator LED torus ring
    const podLEDRingL = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 32), earpodGlowMat);
    podLEDRingL.position.y = 0.06; // Raised outwards
    podLEDRingL.rotation.x = Math.PI / 2;
    earpodL.add(podLEDRingL);

    // Chrome center tip
    const podCapL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 16), chromeMat);
    podCapL.rotation.x = Math.PI / 2;
    earpodL.add(podCapL);

    // Sleek antenna rod pointing backwards/upwards
    const antennaL = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.005, 0.38, 8), chromeMat);
    antennaL.position.set(0.0, 0.04, -0.15);
    antennaL.rotation.x = -Math.PI / 4;
    earpodL.add(antennaL);

    // Right Ear-Pod Group (Mirror)
    const earpodR = new THREE.Group();
    earpodR.position.set(0.56, 0.08, -0.08);
    earpodR.rotation.y = -Math.PI / 2;
    upperHeadGroup.add(earpodR);

    // Outer white sleeve ring
    const podBaseWhiteR = podBaseWhiteL.clone();
    earpodR.add(podBaseWhiteR);

    // Dark grey inner metallic core
    const podCoreR = podCoreL.clone();
    earpodR.add(podCoreR);

    // Concentric blue indicator LED torus ring
    const podLEDRingR = podLEDRingL.clone();
    earpodR.add(podLEDRingR);

    // Chrome center tip
    const podCapR = podCapL.clone();
    earpodR.add(podCapR);

    // Sleek antenna rod
    const antennaR = antennaL.clone();
    earpodR.add(antennaR);

    // 5. Back Skull vent plate cover for high technical detail
    const ventPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.06), darkMechMat);
    ventPlate.position.set(0, 0.12, -0.56);
    upperHeadGroup.add(ventPlate);

    const ventRib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.08), chromeMat);
    for (let i = 0; i < 4; i++) {
      const rib = ventRib.clone();
      rib.position.set(0, 0.12 * i - 0.18, 0);
      ventPlate.add(rib);
    }

    // 6. Jaw Group (Lower face / Chin shield) - Mounted on rear hinge pivot
    // Hinge is set back slightly at z = -0.1, y = -0.1 relative to head center to rotate naturally
    const jawPivotGroup = new THREE.Group();
    jawPivotGroup.position.set(0, -0.08, -0.05);
    headGroup.add(jawPivotGroup);

    // Dark interior mouth plate (keeps mouth cavity dark when speaking)
    const mouthBackplate = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), innerMouthMat);
    mouthBackplate.scale.set(1, 1.1, 0.85);
    mouthBackplate.position.set(0, 0.06, 0.0);
    upperHeadGroup.add(mouthBackplate);

    // Sleek dynamic white outer jaw plate (chin cover)
    // Create detailed jaw parts: cheek sides sweeping up to the ears, and full chin capsule
    const jawGroup = new THREE.Group();
    jawGroup.position.set(0, 0, 0); // Local origin is the hinge
    jawPivotGroup.add(jawGroup);

    // Chin casing: rounded cylinder tapered
    const jawChinGeo = new THREE.CylinderGeometry(0.48, 0.28, 0.44, 32);
    const jawChin = new THREE.Mesh(jawChinGeo, chassisMat);
    jawChin.scale.set(1.0, 1.0, 0.62);
    jawChin.position.set(0, -0.22, 0.22);
    jawChin.rotation.x = -Math.PI / 18;
    jawChin.castShadow = true;
    jawChin.receiveShadow = true;
    jawGroup.add(jawChin);

    // Sleek metallic silver chin cap overlay
    const chinTipGeo = new THREE.CylinderGeometry(0.24, 0.14, 0.18, 16);
    const chinTip = new THREE.Mesh(chinTipGeo, chromeMat);
    chinTip.scale.set(1.0, 1.0, 0.65);
    chinTip.position.set(0, -0.38, 0.3);
    chinTip.rotation.x = -Math.PI / 18;
    jawGroup.add(chinTip);

    // Left jaw cheek wing sweeping backwards
    const cheekWingGeo = new THREE.BoxGeometry(0.12, 0.24, 0.35);
    const cheekWingL = new THREE.Mesh(cheekWingGeo, chassisMat);
    cheekWingL.position.set(-0.42, -0.1, 0.05);
    cheekWingL.rotation.set(-0.2, 0.4, 0.3);
    jawGroup.add(cheekWingL);

    // Right jaw cheek wing mirror
    const cheekWingR = cheekWingL.clone();
    cheekWingR.position.x = 0.42;
    cheekWingR.rotation.set(-0.2, -0.4, -0.3);
    jawGroup.add(cheekWingR);

    // --- Initial Pose ---
    // Make the robot stand in a subtle 'thoughtful/thinking' posture
    robotGroup.rotation.y = -0.15; // subtle tilt sideways
    headGroup.rotation.y = 0.12;
    headGroup.rotation.x = 0.05;
    headGroup.rotation.z = -0.05;

    // --- 8. Event Listeners & Interactions ---
    const onMouseMove = (event: MouseEvent) => {
      // Calculate mouse values from -1 to 1 relative to window size
      stateRef.current.mouseX = (event.clientX / window.innerWidth) * 2 - 1;
      stateRef.current.mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener('mousemove', onMouseMove);

    // Handle view resize
    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    // Observe container resize specifically (e.g. sidebar panel shift)
    const resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        handleResize();
      });
    });
    resizeObserver.observe(container);

    // --- 9. Render Loop Animation ---
    let frameId: number;
    
    // Variables to generate organic talking jitter
    let targetJawRotX = 0;
    let targetJawPosY = 0;
    let currentJawRotX = 0;
    let currentJawPosY = 0;
    let talkingTimeAcc = 0;
    let speechTickCounter = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);

      const time = performance.now() * 0.001;
      stateRef.current.time = time;

      // Ensure stable mouse reading inside loop
      const mx = stateRef.current.mouseX;
      const my = stateRef.current.mouseY;

      // A. Idle Breathing / Pensive Wave Animations
      // When NOT actively controlled by drag, apply subtle breathing tilts
      const normalBreathingSpeed = 1.0;
      const breathingWave = Math.sin(time * normalBreathingSpeed);
      const neckBreathingWave = Math.sin(time * 0.5);

      // Subtle expansion/recoiling chest motion
      chestMain.scale.y = 1.0 + breathingWave * 0.008;
      
      // Idle robotic shoulders drifting
      shoulderL.position.y = -1.0 + breathingWave * 0.01;
      shoulderR.position.y = -1.0 + breathingWave * 0.01;

      // B. Mouse-Tracking Camera & Head Movement
      // The controls handle camera rotation, but the head can turn to gently "gaze" at the mouse pointer
      // We clamp mouse tracking to avoid unrealistic mechanical breaks
      const targetGazeY = THREE.MathUtils.clamp(mx * 0.38, -0.5, 0.5);
      const targetGazeX = THREE.MathUtils.clamp(my * 0.22, -0.3, 0.3);

      // Interpolate the head movement smoothly to the mouse location (Dampen/lerp)
      headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, targetGazeY + neckBreathingWave * 0.02, 0.05);
      headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, targetGazeX + breathingWave * 0.015, 0.05);
      headGroup.rotation.z = THREE.MathUtils.lerp(headGroup.rotation.z, (targetGazeY * 0.15) - 0.03, 0.05);

      // Gently sway the torso based on the mouse pointer as well for immersive organic compliance!
      torsoGroup.rotation.y = THREE.MathUtils.lerp(torsoGroup.rotation.y, mx * 0.08, 0.03);
      torsoGroup.rotation.z = THREE.MathUtils.lerp(torsoGroup.rotation.z, mx * 0.02, 0.03);

      // C. Speech Lip Sync / Mechanical Jaw movement
      const activeSpeaking = stateRef.current.isSpeaking;
      const speedModifier = stateRef.current.speakingRate || 1.0;

      if (activeSpeaking) {
        // Active visual verbal animation: Open/Close jaw
        talkingTimeAcc += 0.16 * speedModifier;
        speechTickCounter++;

        // We create a syllabic stutter behavior by choosing a new jaw target position every few frames 
        // to prevent mechanical/monotonous perfect repetitive movement. Real mouths pause and snap on syllables!
        if (speechTickCounter % 6 === 0) {
          // Generate a random mouth-open coefficient based on speech wave and random voice jitter
          const syllableAmp = Math.abs(Math.sin(talkingTimeAcc * 1.5)) * 0.4 + Math.random() * 0.6;
          // Apply multiplier based on intensity from UI slider
          const maxGap = 0.25 * stateRef.current.mouthIntensity;
          
          targetJawRotX = syllableAmp * maxGap; // Rotation open hinging
          targetJawPosY = -syllableAmp * (maxGap * 0.25); // Minor sliding downwards
        }
      } else {
        // Return to resting sealed state
        targetJawRotX = 0.0;
        targetJawPosY = 0.0;
        talkingTimeAcc = 0;
        speechTickCounter = 0;
      }

      // Smoothly slide the jaw to its syllable target via standard spring lerp
      currentJawRotX = THREE.MathUtils.lerp(currentJawRotX, targetJawRotX, 0.22);
      currentJawPosY = THREE.MathUtils.lerp(currentJawPosY, targetJawPosY, 0.22);

      // Apply coordinates to Jaw matrix
      jawGroup.rotation.x = currentJawRotX;
      jawGroup.position.y = currentJawPosY;

      // Inject a high-frequency micro jitter into the glowing eye point light intensity during speaking!
      // This portrays dynamic voice box power/current draw simulation, which looks gorgeous!
      if (activeSpeaking) {
        eyesInnerGlow.intensity = 1.5 + Math.sin(time * 60) * 0.4;
        eyeGlowMat.emissiveIntensity = 3.5 + Math.sin(time * 60) * 0.8;
      } else {
        eyesInnerGlow.intensity = 1.2 + Math.sin(time * 1.5) * 0.1;
        eyeGlowMat.emissiveIntensity = 3.2 + Math.sin(time * 1.5) * 0.2;
      }

      // D. Interactive Lighting Themes Lerping
      let targetKeyColor = new THREE.Color(0xffffff);
      let targetRimColor = new THREE.Color(0x60a5fa);
      let targetBgColor = new THREE.Color(0xf3f4f6);
      let targetFloorColor = new THREE.Color(0xe5e7eb);
      let targetKeyIntensity = 1.8;

      if (stateRef.current.lightTheme === 'sunset') {
        targetKeyColor.setHex(0xfb923c); // Warm amber orange Sunset
        targetRimColor.setHex(0xc084fc); // Purple neon rim
        targetBgColor.setHex(0x1e1b4b);   // Deep indigo sky cyclorama
        targetFloorColor.setHex(0x111827); // Dark floor
        targetKeyIntensity = 1.6;
      } else if (stateRef.current.lightTheme === 'neon') {
        targetKeyColor.setHex(0xec4899); // Magenta key
        targetRimColor.setHex(0x06b6d4); // Cyan fill rim
        targetBgColor.setHex(0x090514);   // Pitch cyberspace dark purple backdrop
        targetFloorColor.setHex(0x020005);
        targetKeyIntensity = 2.0;
      }

      // Smoothly interpolate light conditions
      keyLight.color.lerp(targetKeyColor, 0.06);
      rimLight.color.lerp(targetRimColor, 0.06);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetBgColor, 0.06);
      }
      cycMat.color.lerp(targetBgColor, 0.06);
      floorMat.color.lerp(targetFloorColor, 0.06);
      keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, targetKeyIntensity, 0.06);

      // E. Render Update
      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    // --- Cleanup resources ---
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      cancelAnimationFrame(frameId);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full relative cursor-grab active:cursor-grabbing overflow-hidden rounded-2xl"
      id="robot-3d-stage"
    />
  );
};
