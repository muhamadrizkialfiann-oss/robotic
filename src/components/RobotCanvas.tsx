import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

interface RobotCanvasProps {
  isSpeaking: boolean;
  speakingRate: number;
  lightTheme: 'studio' | 'sunset' | 'neon';
  mouthIntensity: number;
  showGrid: boolean;
  characterType: 'robot' | 'executive';
  onBoundaryWord?: () => void;
}

export const RobotCanvas: React.FC<RobotCanvasProps> = ({
  isSpeaking,
  speakingRate,
  lightTheme,
  mouthIntensity,
  showGrid,
  characterType,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Keep values in mutable refs to access inside the requestAnimationFrame render loop
  const stateRef = useRef({
    isSpeaking,
    speakingRate,
    lightTheme,
    mouthIntensity,
    showGrid,
    characterType,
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
    stateRef.current.characterType = characterType;
  }, [isSpeaking, speakingRate, lightTheme, mouthIntensity, showGrid, characterType]);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // --- 1. Scene Setup ---
    const scene = new THREE.Scene();
    
    // Choose ambient scene colors based on character model style
    const isHuman = characterType === 'executive';
    
    if (isHuman) {
      // Warm executive dusk/sunset theme colors
      scene.background = new THREE.Color(0x27192b); // twilight violet
      scene.fog = new THREE.FogExp2(0x27192b, 0.08);
    } else {
      scene.background = new THREE.Color(0xf3f4f6);
      scene.fog = new THREE.FogExp2(0xf3f4f6, 0.05);
    }

    // --- 2. Camera Setup ---
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.3, 4.0);

    // --- 3. Renderer Setup ---
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    // --- 4. Controls Setup ---
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 1.8;
    controls.maxDistance = 6.0;
    controls.maxPolarAngle = Math.PI / 2.0 + 0.15;
    controls.minPolarAngle = 0.1;
    controls.target.set(0, 0.0, 0);

    // --- 5. Studio Environment Grid / Floor / Cyclorama ---
    const floorGeo = new THREE.PlaneGeometry(100, 100);
    const floorMat = new THREE.MeshStandardMaterial({
      color: isHuman ? 0x110c14 : 0xe5e7eb,
      roughness: 0.85,
      metalness: 0.1,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.9;
    floor.receiveShadow = true;
    scene.add(floor);

    // Elegant reflective grid pattern helper
    const gridHelper = new THREE.GridHelper(30, 30, isHuman ? 0x4a1d52 : 0x9ca3af, isHuman ? 0x240e2b : 0xd1d5db);
    gridHelper.position.y = -1.89;
    gridHelper.visible = showGrid;
    scene.add(gridHelper);

    // Cyclorama (Elegant photographic studio backdrop)
    const cycGeo = new THREE.CylinderGeometry(15, 15, 10, 32, 1, true, -Math.PI / 2, Math.PI);
    const cycMat = new THREE.MeshStandardMaterial({
      color: isHuman ? 0x27192b : 0xf3f4f6,
      roughness: 1.0,
      side: THREE.BackSide,
    });
    const cyclorama = new THREE.Mesh(cycGeo, cycMat);
    cyclorama.position.set(0, 3, -8);
    cyclorama.rotation.y = Math.PI / 2;
    scene.add(cyclorama);

    // --- 6. BACKGROUND OFFICE / WINDOW SYSTEM (Only for EXECUTIVE "MUHAMAD") ---
    const bgGroup = new THREE.Group();
    scene.add(bgGroup);

    if (isHuman) {
      // 1. Skyscraper Towers with warm golden illuminated office windows
      const seedRandom = (s: number) => {
        const x = Math.sin(s) * 10000;
        return x - Math.floor(x);
      };

      for (let i = 0; i < 7; i++) {
        const rVal = seedRandom(i + 13);
        const bHeight = 3.5 + rVal * 4.5;
        const bWidth = 0.7 + seedRandom(i + 47) * 0.9;
        
        const bGeo = new THREE.BoxGeometry(bWidth, bHeight, 0.4);
        const bMat = new THREE.MeshStandardMaterial({
          color: 0x140e1b, // Dark purple-blue silhouette
          roughness: 0.9,
          metalness: 0.2,
        });
        const building = new THREE.Mesh(bGeo, bMat);
        // Distribute towers across the background
        building.position.set(-4.2 + i * 1.4, -1.9 + bHeight / 2, -6.5);
        bgGroup.add(building);

        // Add a matrix of windows
        const winGeo = new THREE.PlaneGeometry(0.05, 0.05);
        const winMat = new THREE.MeshBasicMaterial({ color: 0xffd166 }); // warm golden light

        for (let y = 0.4; y < bHeight - 0.4; y += 0.35) {
          for (let x = -bWidth / 2 + 0.12; x < bWidth / 2 - 0.12; x += 0.22) {
            if (seedRandom(x * 10 + y * 20 + i) > 0.4) {
              const win = new THREE.Mesh(winGeo, winMat);
              win.position.set(x, y - bHeight / 2, 0.205);
              building.add(win);
            }
          }
        }
      }

      // 2. High-rise Office Double-Paned Glass Wall Frames
      const windowFrameMat = new THREE.MeshStandardMaterial({ 
        color: 0x22132b, 
        roughness: 0.4,
        metalness: 0.4 
      });
      
      // Horizontal upper beam
      const frameTop = new THREE.Mesh(new THREE.BoxGeometry(10, 0.15, 0.2), windowFrameMat);
      frameTop.position.set(0, 2.4, -4.5);
      bgGroup.add(frameTop);

      // Horizontal mid divider beam
      const frameMid = new THREE.Mesh(new THREE.BoxGeometry(10, 0.08, 0.15), windowFrameMat);
      frameMid.position.set(0, 0.6, -4.5);
      bgGroup.add(frameMid);

      // Horizontal lower sill
      const frameBottom = new THREE.Mesh(new THREE.BoxGeometry(10, 0.15, 0.2), windowFrameMat);
      frameBottom.position.set(0, -1.8, -4.5);
      bgGroup.add(frameBottom);

      // Vertical structural column dividers
      for (let xOffset of [-2.4, 0.0, 2.4]) {
        const frameVert = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.4, 0.2), windowFrameMat);
        frameVert.position.set(xOffset, 0.3, -4.5);
        bgGroup.add(frameVert);
      }
    }

    // --- 7. Lighting System ---
    const ambientLight = new THREE.AmbientLight(0xffffff, isHuman ? 0.7 : 0.8);
    scene.add(ambientLight);

    // Key Light (casts soft shadows on characters)
    const keyLight = new THREE.DirectionalLight(0xffffff, isHuman ? 1.5 : 1.8);
    keyLight.position.set(4, 5, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2;
    keyLight.shadow.camera.right = 2;
    keyLight.shadow.camera.top = 2;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    // Warm fill light
    const fillLight = new THREE.DirectionalLight(isHuman ? 0xffb703 : 0xfef08a, isHuman ? 0.6 : 0.4);
    fillLight.position.set(-4, 2, 2);
    scene.add(fillLight);

    // Colored rim light for silhouette backlighting
    const rimLight = new THREE.DirectionalLight(isHuman ? 0xfb8500 : 0x60a5fa, isHuman ? 1.4 : 1.25);
    rimLight.position.set(-3, 3, -4);
    scene.add(rimLight);

    // Eyes INNER GLOW (only active for Robot)
    const eyesInnerGlow = new THREE.PointLight(0x00d2ff, 1.5, 3);
    eyesInnerGlow.position.set(0, 0.15, 0.5);
    if (!isHuman) {
      scene.add(eyesInnerGlow);
    }


    // --- 8. CHARACTER GENERATION & ASSEMBLY ---
    // Universal character container group
    const charGroup = new THREE.Group();
    charGroup.position.set(0, -0.3, 0);
    scene.add(charGroup);

    // ----------------------------------------
    // CASE A: FUTURISTIC XENON ROBOT MODEL
    // ----------------------------------------
    let robotTorsoGroup = new THREE.Group();
    let robotHeadGroup = new THREE.Group();
    let robotUpperHeadGroup = new THREE.Group();
    let robotJawGroup = new THREE.Group();
    let robotShoulderL = new THREE.Group();
    let robotShoulderR = new THREE.Group();
    let robotChestMain: THREE.Mesh | null = null;
    let eyeGlowMat = new THREE.MeshStandardMaterial();

    // ----------------------------------------
    // CASE B: EXECUTIVE PRESENTER (HUMAN MODE)
    // ----------------------------------------
    let humanTorsoGroup = new THREE.Group();
    let humanHeadGroup = new THREE.Group();
    let humanJawGroup = new THREE.Group();
    let humanLipUpper: THREE.Mesh | null = null;
    let humanLipLower: THREE.Mesh | null = null;
    let humanChinMesh: THREE.Mesh | null = null;

    // Interactive explanatory arms/hands for the human
    let armL = new THREE.Group();
    let armR = new THREE.Group();
    let elbowL = new THREE.Group();
    let elbowR = new THREE.Group();
    let handLGroup = new THREE.Group();
    let handRGroup = new THREE.Group();

    if (!isHuman) {
      // Build futuristic glossy robot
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

      eyeGlowMat = new THREE.MeshStandardMaterial({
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

      charGroup.add(robotTorsoGroup);

      // Chest
      const chestGeo = new THREE.CylinderGeometry(1.0, 0.65, 1.3, 32);
      robotChestMain = new THREE.Mesh(chestGeo, chassisMat);
      robotChestMain.scale.set(1.1, 1.0, 0.65);
      robotChestMain.position.y = -1.2;
      robotChestMain.castShadow = true;
      robotChestMain.receiveShadow = true;
      robotTorsoGroup.add(robotChestMain);

      // Collar plate
      const collarPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.60, 0.7, 32), chassisMat);
      collarPlate.scale.set(1.15, 1.0, 0.68);
      collarPlate.position.set(0, -0.9, 0.05);
      collarPlate.castShadow = true;
      robotTorsoGroup.add(collarPlate);

      // Chest Core LED
      const coreLED = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.05), eyeGlowMat);
      coreLED.position.set(0, -1.0, 0.52);
      robotTorsoGroup.add(coreLED);

      // Clavicle
      const clavicleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.7, 16), chromeMat);
      clavicleBar.rotation.z = Math.PI / 2;
      clavicleBar.position.set(0, -0.65, 0.0);
      robotTorsoGroup.add(clavicleBar);

      const clavicleCapL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.15, 16), darkMechMat);
      clavicleCapL.rotation.z = Math.PI / 2;
      clavicleCapL.position.set(-0.85, -0.65, 0.0);
      robotTorsoGroup.add(clavicleCapL);

      const clavicleCapR = clavicleCapL.clone();
      clavicleCapR.position.x = 0.85;
      robotTorsoGroup.add(clavicleCapR);

      // Shoulders
      robotShoulderL.position.set(-1.1, -1.0, 0.0);
      robotTorsoGroup.add(robotShoulderL);
      robotShoulderL.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), darkMechMat));
      const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.35, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.52), chassisMat);
      pauldronL.rotation.z = Math.PI / 4;
      pauldronL.position.set(-0.05, 0.08, 0.0);
      robotShoulderL.add(pauldronL);

      robotShoulderR.position.set(1.1, -1.0, 0.0);
      robotTorsoGroup.add(robotShoulderR);
      robotShoulderR.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), darkMechMat));
      const pauldronR = pauldronL.clone();
      pauldronR.rotation.z = -Math.PI / 4;
      pauldronR.position.x = 0.05;
      robotShoulderR.add(pauldronR);

      // Neck
      const neckGroup = new THREE.Group();
      neckGroup.position.set(0, -0.55, -0.05);
      charGroup.add(neckGroup);
      neckGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 32), chromeMat));
      const neckRing1 = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.04, 32), eyeGlowMat);
      neckRing1.position.y = 0.25;
      neckGroup.add(neckRing1);
      const neckRing2 = neckRing1.clone();
      neckRing2.position.y = 0.08;
      neckGroup.add(neckRing2);

      // Head
      robotHeadGroup.position.set(0, 0.18, 0);
      charGroup.add(robotHeadGroup);
      robotHeadGroup.add(robotUpperHeadGroup);

      // Skull dome
      const cerebralShell = new THREE.Mesh(new THREE.SphereGeometry(0.58, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.72), chassisMat);
      cerebralShell.scale.set(1.0, 1.0, 1.08);
      cerebralShell.position.set(0, 0.05, -0.05);
      cerebralShell.castShadow = true;
      robotUpperHeadGroup.add(cerebralShell);

      // forehead
      const forehead = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.2, 32, 1, false, -1.1, 2.2), chassisMat);
      forehead.rotation.x = Math.PI / 2.5;
      forehead.position.set(0, 0.32, 0.2);
      robotUpperHeadGroup.add(forehead);

      // Visor
      const visorFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.28, 32, 1, false, -1.0, 2.0), darkMechMat);
      visorFrame.rotation.x = Math.PI / 40;
      visorFrame.position.set(0, 0.12, 0.05);
      visorFrame.scale.set(1.02, 1.0, 1.05);
      robotUpperHeadGroup.add(visorFrame);

      const visorGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.555, 0.555, 0.22, 32, 1, false, -0.85, 1.7), new THREE.MeshStandardMaterial({
        color: 0x050508,
        roughness: 0.05,
        metalness: 0.9,
      }));
      visorGlass.rotation.x = Math.PI / 40;
      visorGlass.position.set(0, 0.12, 0.055);
      visorGlass.scale.set(1.02, 1.01, 1.06);
      robotUpperHeadGroup.add(visorGlass);

      // Eyes
      const eyeGeo = new THREE.BoxGeometry(0.18, 0.026, 0.02);
      const eyeL = new THREE.Mesh(eyeGeo, eyeGlowMat);
      eyeL.position.set(-0.18, 0.12, 0.52);
      eyeL.rotation.y = 0.32;
      robotUpperHeadGroup.add(eyeL);

      const eyeR = new THREE.Mesh(eyeGeo, eyeGlowMat);
      eyeR.position.set(0.18, 0.12, 0.52);
      eyeR.rotation.y = -0.32;
      robotUpperHeadGroup.add(eyeR);

      // Scifi Ear Pods
      const earpodL = new THREE.Group();
      earpodL.position.set(-0.56, 0.08, -0.08);
      earpodL.rotation.y = Math.PI / 2;
      robotUpperHeadGroup.add(earpodL);
      earpodL.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 32), chassisMat));
      const podCoreL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 32), darkMechMat);
      podCoreL.rotation.x = Math.PI / 2;
      earpodL.add(podCoreL);
      const podLEDRingL = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 32), earpodGlowMat);
      podLEDRingL.position.y = 0.06;
      podLEDRingL.rotation.x = Math.PI / 2;
      earpodL.add(podLEDRingL);
      const antennaL = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.005, 0.38, 8), chromeMat);
      antennaL.position.set(0.0, 0.04, -0.15);
      antennaL.rotation.x = -Math.PI / 4;
      earpodL.add(antennaL);

      const earpodR = new THREE.Group();
      earpodR.position.set(0.56, 0.08, -0.08);
      earpodR.rotation.y = -Math.PI / 2;
      robotUpperHeadGroup.add(earpodR);
      earpodR.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 32), chassisMat));
      const podCoreR = podCoreL.clone();
      earpodR.add(podCoreR);
      const podLEDRingR = podLEDRingL.clone();
      earpodR.add(podLEDRingR);
      const antennaR = antennaL.clone();
      earpodR.add(antennaR);

      // Jaw and mouth backplate
      const mouthBackplate = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), innerMouthMat);
      mouthBackplate.scale.set(1, 1.1, 0.85);
      mouthBackplate.position.set(0, 0.06, 0.0);
      robotUpperHeadGroup.add(mouthBackplate);

      robotJawGroup.position.set(0, -0.08, -0.05);
      robotHeadGroup.add(robotJawGroup);

      const robotJawModelGroup = new THREE.Group();
      robotJawGroup.add(robotJawModelGroup);

      const jawChin = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.28, 0.44, 32), chassisMat);
      jawChin.scale.set(1.0, 1.0, 0.62);
      jawChin.position.set(0, -0.22, 0.22);
      jawChin.rotation.x = -Math.PI / 18;
      jawChin.castShadow = true;
      robotJawModelGroup.add(jawChin);

      const chinTip = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.18, 16), chromeMat);
      chinTip.scale.set(1.0, 1.0, 0.65);
      chinTip.position.set(0, -0.38, 0.3);
      chinTip.rotation.x = -Math.PI / 18;
      robotJawModelGroup.add(chinTip);

      const cheekWingL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.35), chassisMat);
      cheekWingL.position.set(-0.42, -0.1, 0.05);
      cheekWingL.rotation.set(-0.2, 0.4, 0.3);
      robotJawModelGroup.add(cheekWingL);

      const cheekWingR = cheekWingL.clone();
      cheekWingR.position.x = 0.42;
      cheekWingR.rotation.set(-0.2, -0.4, -0.3);
      robotJawModelGroup.add(cheekWingR);

      // Default posture for robot
      charGroup.rotation.y = -0.15;
      robotHeadGroup.rotation.y = 0.12;
      robotHeadGroup.rotation.x = 0.05;
      robotHeadGroup.rotation.z = -0.05;

    } else {
      // ----------------------------------------
      // CASE B: EXECUTIVE "MUHAMAD" (HUMAN CHASSIS)
      // ----------------------------------------
      const skinMat = new THREE.MeshStandardMaterial({
        color: 0xdfab8e, // Warm handsome Indonesian skin tone
        roughness: 0.58,
        metalness: 0.02
      });

      const suitMat = new THREE.MeshStandardMaterial({
        color: 0x1d3557, // Deep formal navy blue suit
        roughness: 0.48,
        metalness: 0.08
      });

      const lapelMat = new THREE.MeshStandardMaterial({
        color: 0x111e30, // Sharp dark navy lapels
        roughness: 0.3
      });

      const shirtMat = new THREE.MeshStandardMaterial({
        color: 0xf3f4f6, // Bright white pressed shirt
        roughness: 0.65
      });

      const tieMat = new THREE.MeshStandardMaterial({
        color: 0x991b1b, // Silk Burgundy/Maroon tie
        roughness: 0.35,
        metalness: 0.1
      });

      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xd4af37, // Executive luxury gold ring/watch/clip
        roughness: 0.12,
        metalness: 0.95
      });

      const darkCoreMat = new THREE.MeshStandardMaterial({
        color: 0x18181f,
        roughness: 0.4
      });

      const hairMat = new THREE.MeshStandardMaterial({
        color: 0x1f1915, // Styled dark-brown/charcoal hair
        roughness: 0.85
      });

      const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 });
      const pupilMat = new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.15 });

      charGroup.add(humanTorsoGroup);

      // 1. Suited Human chest shape
      const suitTorsoGeo = new THREE.CylinderGeometry(0.85, 0.52, 1.4, 32);
      const suitTorso = new THREE.Mesh(suitTorsoGeo, suitMat);
      suitTorso.scale.set(1.08, 1.0, 0.65);
      suitTorso.position.y = -1.25;
      suitTorso.castShadow = true;
      suitTorso.receiveShadow = true;
      humanTorsoGroup.add(suitTorso);

      // White collar peeking out
      const shirtCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.22, 16), shirtMat);
      shirtCollar.position.set(0, -0.6, 0.0);
      shirtCollar.scale.set(1.0, 1.0, 0.92);
      humanTorsoGroup.add(shirtCollar);

      // Sharp Suit lapels V-opening
      const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.05), lapelMat);
      lapelL.rotation.z = 0.26;
      lapelL.position.set(-0.24, -0.98, 0.34);
      humanTorsoGroup.add(lapelL);

      const lapelR = lapelL.clone();
      lapelR.rotation.z = -0.26;
      lapelR.position.x = 0.24;
      humanTorsoGroup.add(lapelR);

      // Formal silk tie knot and body
      const tieKnot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), tieMat);
      tieKnot.position.set(0, -0.68, 0.34);
      tieKnot.scale.set(1, 1, 0.5);
      humanTorsoGroup.add(tieKnot);

      const tieBody = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.55, 4), tieMat);
      tieBody.position.set(0, -0.95, 0.33);
      tieBody.scale.set(1, 1, 0.3);
      humanTorsoGroup.add(tieBody);

      // Gold tie slider clip
      const tieClip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.015, 0.01), goldMat);
      tieClip.position.set(0.035, -0.85, 0.36);
      humanTorsoGroup.add(tieClip);

      // Pocket square (Elegant detail on his breast pocket)
      const pocketSquare = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.02), shirtMat);
      pocketSquare.rotation.z = -0.15;
      pocketSquare.position.set(-0.4, -0.95, 0.33);
      humanTorsoGroup.add(pocketSquare);

      // 2. Head and Face Structures
      humanHeadGroup.position.set(0, 0.15, 0);
      charGroup.add(humanHeadGroup);

      // Tan human neck
      const humanNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.44, 16), skinMat);
      humanNeck.position.set(0, -0.4, -0.04);
      humanHeadGroup.add(humanNeck);

      // Realistic skin face sphere
      const faceSphere = new THREE.Mesh(new THREE.SphereGeometry(0.48, 32, 24), skinMat);
      faceSphere.scale.set(0.96, 1.05, 1.0);
      faceSphere.position.set(0, 0.1, -0.05);
      faceSphere.castShadow = true;
      humanHeadGroup.add(faceSphere);

      // 3. Styled hair groom (Business crop pompadour)
      // Use a hemisphere tilted backward so it covers only the top and back of the skull, avoiding the face.
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.485, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), hairMat);
      hairCap.position.set(0, 0.16, -0.08);
      hairCap.rotation.x = -Math.PI / 4; // Tilt back
      hairCap.scale.set(1.015, 1.04, 1.03);
      humanHeadGroup.add(hairCap);

      const pompadour = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.35), hairMat);
      pompadour.position.set(0, 0.54, 0.12);
      pompadour.rotation.x = -0.18;
      humanHeadGroup.add(pompadour);

      // Sideburns
      const sideburnL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.12), hairMat);
      sideburnL.position.set(-0.46, 0.12, 0.04);
      humanHeadGroup.add(sideburnL);

      const sideburnR = sideburnL.clone();
      sideburnR.position.x = 0.46;
      humanHeadGroup.add(sideburnR);

      // Human Ears
      const earGeo = new THREE.SphereGeometry(0.08, 12, 12);
      const earL = new THREE.Mesh(earGeo, skinMat);
      earL.scale.set(0.5, 1.0, 0.7);
      earL.position.set(-0.47, 0.11, -0.07);
      earL.rotation.y = 0.2;
      humanHeadGroup.add(earL);

      const earR = earL.clone();
      earR.position.x = 0.47;
      earR.rotation.y = -0.2;
      humanHeadGroup.add(earR);

      // Sharp human nose
      const noseGeo = new THREE.ConeGeometry(0.045, 0.17, 4);
      const nose = new THREE.Mesh(noseGeo, skinMat);
      nose.position.set(0, 0.08, 0.445);
      nose.rotation.x = 0.08;
      humanHeadGroup.add(nose);

      // Subtly groomed jawline stubble model - a lower hemisphere band matching the head sphere exactly
      const stubbleGeo = new THREE.SphereGeometry(0.481, 24, 12, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.3);
      const beardMat = new THREE.MeshStandardMaterial({ 
        color: 0x2a241f, 
        roughness: 0.95,
        transparent: true,
        opacity: 0.85
      });
      const beard = new THREE.Mesh(stubbleGeo, beardMat);
      beard.scale.set(0.965, 1.045, 1.002);
      beard.position.set(0, 0.1, -0.05); // Match the faceSphere center
      humanHeadGroup.add(beard);

      // Intelligent dark eyes
      const eyeBackGeo = new THREE.SphereGeometry(0.065, 8, 8);
      const eyeLBack = new THREE.Mesh(eyeBackGeo, scleraMat);
      eyeLBack.scale.set(1.1, 0.65, 0.5);
      eyeLBack.position.set(-0.15, 0.16, 0.4);
      humanHeadGroup.add(eyeLBack);

      const eyeRBack = eyeLBack.clone();
      eyeRBack.position.x = 0.15;
      humanHeadGroup.add(eyeRBack);

      const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), pupilMat);
      pupilL.position.set(-0.15, 0.16, 0.44);
      humanHeadGroup.add(pupilL);

      const pupilR = pupilL.clone();
      pupilR.position.x = 0.15;
      humanHeadGroup.add(pupilR);

      // Sharp eyebrows
      const eyebrowL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.02), hairMat);
      eyebrowL.position.set(-0.15, 0.24, 0.44);
      eyebrowL.rotation.z = 0.06;
      humanHeadGroup.add(eyebrowL);

      const eyebrowR = eyebrowL.clone();
      eyebrowR.position.x = 0.15;
      eyebrowR.rotation.z = -0.06;
      humanHeadGroup.add(eyebrowR);

      // 4. Dynamic Speech Lip/Smile Sync Group
      humanJawGroup.position.set(0, -0.06, 0.15);
      humanHeadGroup.add(humanJawGroup);

      humanChinMesh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), skinMat);
      humanChinMesh.position.set(0, -0.18, 0.26);
      humanChinMesh.scale.set(1.0, 0.8, 0.9);
      humanJawGroup.add(humanChinMesh);

      // Handsome mouth lips: smiles warmly
      const lipMat = new THREE.MeshStandardMaterial({ color: 0xb5705d, roughness: 0.65 });
      humanLipUpper = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 6, 16, Math.PI), lipMat);
      humanLipUpper.position.set(0, -0.08, 0.42);
      humanLipUpper.rotation.x = Math.PI / 2;
      humanHeadGroup.add(humanLipUpper);

      humanLipLower = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 6, 16, Math.PI), lipMat);
      humanLipLower.position.set(0, -0.04, 0.27);
      humanLipLower.rotation.x = -Math.PI / 2;
      humanJawGroup.add(humanLipLower);

      // 5. INTERACTIVE ARMS FOR SPEECH AND PRESENTING HAND GESTURES
      // Left Arm assembly (Shoulder pivot)
      armL.position.set(-0.95, -0.85, 0.0);
      humanTorsoGroup.add(armL);
      armL.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), suitMat));

      const upperArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.44, 16), suitMat);
      upperArmL.position.set(-0.11, -0.22, 0.0);
      upperArmL.rotation.z = 0.22;
      armL.add(upperArmL);

      elbowL.position.set(-0.22, -0.42, 0.0);
      armL.add(elbowL);
      elbowL.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), suitMat));

      const forearmL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.44, 16), suitMat);
      forearmL.position.set(-0.08, -0.22, 0.12);
      forearmL.rotation.x = 0.5;
      elbowL.add(forearmL);

      // White shirt cuff lining peeking out
      const cuffL = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.04, 16), shirtMat);
      cuffL.position.set(-0.08, -0.45, 0.24);
      cuffL.rotation.x = 0.5;
      elbowL.add(cuffL);

      // Left hand mesh
      handLGroup.position.set(-0.08, -0.49, 0.26);
      elbowL.add(handLGroup);
      handLGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), skinMat));

      // Palm fingers pointer details
      const indexFingerL = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.009, 0.065, 8), skinMat);
      indexFingerL.position.set(0.035, -0.06, 0.03);
      indexFingerL.rotation.x = 0.45;
      handLGroup.add(indexFingerL);


      // Right Arm assembly (Primary presenting/explaining hand gesture)
      armR.position.set(0.95, -0.85, 0.0);
      humanTorsoGroup.add(armR);
      armR.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), suitMat));

      const upperArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.44, 16), suitMat);
      upperArmR.position.set(0.11, -0.22, 0.0);
      upperArmR.rotation.z = -0.22;
      armR.add(upperArmR);

      elbowR.position.set(0.22, -0.42, 0.0);
      armR.add(elbowR);
      elbowR.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), suitMat));

      const forearmR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.44, 16), suitMat);
      forearmR.position.set(0.08, -0.22, 0.12);
      forearmR.rotation.x = 0.5;
      elbowR.add(forearmR);

      const cuffR = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.04, 16), shirtMat);
      cuffR.position.set(0.08, -0.45, 0.24);
      cuffR.rotation.x = 0.5;
      elbowR.add(cuffR);

      // Right hand with luxurious executive watch!
      handRGroup.position.set(0.08, -0.49, 0.26);
      elbowR.add(handRGroup);
      handRGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), skinMat));

      // Golden executive watch
      const watchStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.096, 0.035, 16), goldMat);
      watchStrap.position.set(0, 0.045, 0);
      watchStrap.rotation.x = 0.5;
      handRGroup.add(watchStrap);

      const watchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.015, 16), darkCoreMat);
      watchBody.position.set(0, 0.045, -0.09);
      watchBody.rotation.z = Math.PI / 2;
      handRGroup.add(watchBody);

      // Pointing fingers/palm
      const indexFingerR = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.009, 0.065, 8), skinMat);
      indexFingerR.position.set(-0.035, -0.06, 0.03);
      indexFingerR.rotation.x = 0.45;
      handRGroup.add(indexFingerR);

      // Initial friendly human gaze stance
      charGroup.rotation.y = 0.0;
      humanHeadGroup.rotation.y = 0.0;
      humanHeadGroup.rotation.x = 0.02;
    }

    // --- 9. Event Listeners & Interactions ---
    const onMouseMove = (event: MouseEvent) => {
      stateRef.current.mouseX = (event.clientX / window.innerWidth) * 2 - 1;
      stateRef.current.mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener('mousemove', onMouseMove);

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    const resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        handleResize();
      });
    });
    resizeObserver.observe(container);

    // --- 10. Render Loop Animation ---
    let frameId: number;
    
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

      const mx = stateRef.current.mouseX;
      const my = stateRef.current.mouseY;

      // A. Steady breathing cycles
      const breathSpeed = isHuman ? 1.2 : 1.0;
      const breathe = Math.sin(time * breathSpeed);
      const neckWave = Math.sin(time * 0.6);

      if (!isHuman) {
        // Robot Breathing
        if (robotChestMain) {
          robotChestMain.scale.y = 1.0 + breathe * 0.008;
        }
        robotShoulderL.position.y = -1.0 + breathe * 0.01;
        robotShoulderR.position.y = -1.0 + breathe * 0.01;

        // Robot Head Tracking Gaze
        const tgY = THREE.MathUtils.clamp(mx * 0.38, -0.5, 0.5);
        const tgX = THREE.MathUtils.clamp(my * 0.22, -0.3, 0.3);

        robotHeadGroup.rotation.y = THREE.MathUtils.lerp(robotHeadGroup.rotation.y, tgY + neckWave * 0.02, 0.05);
        robotHeadGroup.rotation.x = THREE.MathUtils.lerp(robotHeadGroup.rotation.x, tgX + breathe * 0.015, 0.05);
        robotHeadGroup.rotation.z = THREE.MathUtils.lerp(robotHeadGroup.rotation.z, (tgY * 0.15) - 0.03, 0.05);

        robotTorsoGroup.rotation.y = THREE.MathUtils.lerp(robotTorsoGroup.rotation.y, mx * 0.08, 0.03);
        robotTorsoGroup.rotation.z = THREE.MathUtils.lerp(robotTorsoGroup.rotation.z, mx * 0.02, 0.03);
      } else {
        // Human Breathing
        humanTorsoGroup.scale.y = 1.0 + breathe * 0.008;

        // Human Gaze Tracking
        const tgY = THREE.MathUtils.clamp(mx * 0.35, -0.42, 0.42);
        const tgX = THREE.MathUtils.clamp(my * 0.18, -0.22, 0.22);

        humanHeadGroup.rotation.y = THREE.MathUtils.lerp(humanHeadGroup.rotation.y, tgY + neckWave * 0.018, 0.05);
        humanHeadGroup.rotation.x = THREE.MathUtils.lerp(humanHeadGroup.rotation.x, tgX + breathe * 0.012, 0.05);
        humanHeadGroup.rotation.z = THREE.MathUtils.lerp(humanHeadGroup.rotation.z, tgY * 0.08, 0.05);

        humanTorsoGroup.rotation.y = THREE.MathUtils.lerp(humanTorsoGroup.rotation.y, mx * 0.06, 0.03);
      }

      // B. Lip Sync Speaking Hinge
      const activeSpeaking = stateRef.current.isSpeaking;
      const speedModifier = stateRef.current.speakingRate || 1.0;

      if (activeSpeaking) {
        talkingTimeAcc += 0.16 * speedModifier;
        speechTickCounter++;

        if (speechTickCounter % 6 === 0) {
          const syllableAmp = Math.abs(Math.sin(talkingTimeAcc * 1.6)) * 0.45 + Math.random() * 0.55;
          const maxGap = (isHuman ? 0.15 : 0.25) * stateRef.current.mouthIntensity;
          
          targetJawRotX = syllableAmp * maxGap;
          targetJawPosY = -syllableAmp * (maxGap * 0.2);
        }
      } else {
        targetJawRotX = 0.0;
        targetJawPosY = 0.0;
        talkingTimeAcc = 0;
        speechTickCounter = 0;
      }

      currentJawRotX = THREE.MathUtils.lerp(currentJawRotX, targetJawRotX, 0.22);
      currentJawPosY = THREE.MathUtils.lerp(currentJawPosY, targetJawPosY, 0.22);

      if (!isHuman) {
        robotJawGroup.rotation.x = currentJawRotX;
        robotJawGroup.position.y = currentJawPosY;

        // Eye flicker power simulate on robot
        eyesInnerGlow.intensity = activeSpeaking ? (1.5 + Math.sin(time * 60) * 0.4) : (1.2 + Math.sin(time * 1.5) * 0.1);
        eyeGlowMat.emissiveIntensity = activeSpeaking ? (3.5 + Math.sin(time * 60) * 0.8) : (3.2 + Math.sin(time * 1.5) * 0.2);
      } else {
        humanJawGroup.rotation.x = currentJawRotX;
        humanJawGroup.position.y = currentJawPosY;
        
        // Slightly curl cheeks/lips during talking to simulate soft phonetic shapes
        if (humanLipUpper && humanLipLower) {
          humanLipUpper.scale.y = 1.0 + Math.sin(talkingTimeAcc * 2) * 0.15;
          humanLipLower.scale.y = 1.0 - Math.sin(talkingTimeAcc * 2) * 0.15;
        }
      }

      // C. INTERACTIVE ARMS FOR EXECUTIVE EXPLAINER PRESENTATION GESTURES
      if (isHuman) {
        if (activeSpeaking) {
          // Dynamic human conversational presenting hand loop
          const gestureRate = speedModifier || 1.0;
          const flexCycle = time * 3.2 * gestureRate;

          // Right arm gestures expansively outwards/forwards to point & explain
          armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -0.42 + Math.sin(flexCycle) * 0.22, 0.06);
          armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, -0.4 + Math.cos(flexCycle * 0.7) * 0.2, 0.06);
          elbowR.rotation.x = THREE.MathUtils.lerp(elbowR.rotation.x, -0.5 + Math.sin(flexCycle * 1.1) * 0.35, 0.06);
          elbowR.rotation.y = THREE.MathUtils.lerp(elbowR.rotation.y, 0.25 + Math.cos(flexCycle * 0.8) * 0.18, 0.06);

          // Left arm plays a supporting, micro-balancing presentation flow helper
          armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, -0.18 + Math.cos(flexCycle * 1.2) * 0.15, 0.06);
          armL.rotation.z = THREE.MathUtils.lerp(armL.rotation.z, 0.28 + Math.sin(flexCycle) * 0.1, 0.06);
          elbowL.rotation.x = THREE.MathUtils.lerp(elbowL.rotation.x, -0.38 + Math.sin(flexCycle * 1.3) * 0.25, 0.06);
        } else if (stateRef.current.isThinking) {
          // Thoughtful/Pensive gesture: right hand raised towards chin, pondering
          armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -1.0, 0.06);
          armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, -0.15, 0.06);
          elbowR.rotation.x = THREE.MathUtils.lerp(elbowR.rotation.x, -1.15, 0.06);
          elbowR.rotation.y = THREE.MathUtils.lerp(elbowR.rotation.y, -0.42, 0.06);

          // Left arm holds body or folds neatly
          armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, -0.35, 0.06);
          armL.rotation.z = THREE.MathUtils.lerp(armL.rotation.z, 0.22, 0.06);
          elbowL.rotation.x = THREE.MathUtils.lerp(elbowL.rotation.x, -0.75, 0.06);
        } else {
          // Standing Idle: Arms resting comfortably with subtle organic sway
          const breathingShift = Math.sin(time * 1.2) * 0.035;
          
          armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, 0.12 + breathingShift, 0.05);
          armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, -0.06, 0.05);
          elbowR.rotation.x = THREE.MathUtils.lerp(elbowR.rotation.x, -0.18, 0.05);
          elbowR.rotation.y = THREE.MathUtils.lerp(elbowR.rotation.y, 0.08, 0.05);

          armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, 0.12 + breathingShift, 0.05);
          armL.rotation.z = THREE.MathUtils.lerp(armL.rotation.z, 0.06, 0.05);
          elbowL.rotation.x = THREE.MathUtils.lerp(elbowL.rotation.x, -0.18, 0.05);
          elbowL.rotation.y = THREE.MathUtils.lerp(elbowL.rotation.y, -0.08, 0.05);
        }
      }

      // D. Environmental lighting interpolations (Sunset / Neon / Studio)
      let targetKeyColor = new THREE.Color(0xffffff);
      let targetRimColor = new THREE.Color(0x60a5fa);
      let targetBgColor = isHuman ? new THREE.Color(0x27192b) : new THREE.Color(0xf3f4f6);
      let targetFloorColor = isHuman ? new THREE.Color(0x110c14) : new THREE.Color(0xe5e7eb);
      let targetKeyIntensity = isHuman ? 1.5 : 1.8;

      if (stateRef.current.lightTheme === 'sunset') {
        targetKeyColor.setHex(0xfb923c); // Warm amber Sunset
        targetRimColor.setHex(0xc084fc); // Purple neon rim
        if (!isHuman) {
          targetBgColor.setHex(0x1e1b4b);   // Deep indigo sky
          targetFloorColor.setHex(0x111827); // Charcoal floor
        }
        targetKeyIntensity = isHuman ? 1.3 : 1.6;
      } else if (stateRef.current.lightTheme === 'neon') {
        targetKeyColor.setHex(0xec4899); // Magenta key
        targetRimColor.setHex(0x06b6d4); // Cyan rim
        if (!isHuman) {
          targetBgColor.setHex(0x090514);   
          targetFloorColor.setHex(0x020005);
        }
        targetKeyIntensity = isHuman ? 1.6 : 2.0;
      }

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
  }, [characterType]); // Re-initialize the Three.js scene fully when character type transitions to ensure proper cleanup & layout

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full relative cursor-grab active:cursor-grabbing overflow-hidden rounded-2xl"
      id="robot-3d-stage"
    />
  );
};
