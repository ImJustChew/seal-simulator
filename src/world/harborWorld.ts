import {
  Color3,
  Curve3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  PhysicsAggregate,
  PhysicsShapeType,
  PointLight,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  TransformNode,
  Vector3,
} from '@babylonjs/core';
import { CROP_TYPES } from '../data/catalog.ts';
import type { EconomyManager } from '../systems/economy.ts';
import type { TimeOfDaySystem } from '../systems/timeOfDay.ts';
import { getBeachBallTex, getSoilTex, getStoneWallTex, getWaterCausticsTex, getWoodPlankTex, makePBRMat } from './textures.ts';
import {
  createFloweringBush,
  createLampPost,
  createParkBench,
  createPuddlePostBoat,
  createSculptedTree,
  createSealFountain,
  createTimberBuilding,
} from './assets.ts';
import { buildWorldTerrain, getTerrainHeight } from './terrain.ts';
import { SealEntity } from '../entities/seal.ts';
import { CatEntity } from '../entities/cat.ts';

export interface DoorPortal {
  id: 'cottage' | 'post_office' | 'sushi' | 'tailor' | 'noodle_house' | 'island_hut';
  name: string;
  x: number;
  z: number;
  exitYaw: number;
}

export interface LandmarkPoint {
  key: string;
  label: string;
  x: number;
  z: number;
}

export class HarborWorld {
  public readonly root: TransformNode;
  public readonly doorways: DoorPortal[];
  public readonly landmarks: Record<string, LandmarkPoint>;

  // Interactive world actors
  public readonly boat = {
    x: 5.5,
    z: -24.5,
    vx: 0,
    vz: 0,
    yaw: -0.4,
    piloted: false,
    cargoCount: 0,
    root: null as unknown as TransformNode,
    cargoMeshes: [] as Mesh[],
    setCargoCount(n: number) {
      this.cargoCount = Math.max(0, Math.min(3, n));
      this.cargoMeshes.forEach((m, i) => m.setEnabled(i < this.cargoCount));
    },
  };

  public readonly train = {
    t: 0.08,
    speed: 0.015,
    riding: false,
    leadPos: new Vector3(),
    leadYaw: 0,
    cars: [] as TransformNode[],
    curvePoints: [] as Vector3[],
  };

  // Ski lift & downhill gates on the HUGE Snow Peak Mountain!
  public readonly skiLiftBase = new Vector3(17, getTerrainHeight(17, 22), 22);
  public readonly skiSummit = new Vector3(61, getTerrainHeight(61, 74) + 0.2, 74);
  public readonly bellGates: { x: number; y: number; z: number; bell: Mesh; cooldown: number }[] = [];

  // Farm beds & buildable village projects
  public readonly farmBedPositions: { idx: number; x: number; z: number; holder: TransformNode; soilMat: StandardMaterial }[] = [];
  private readonly projectMeshes: Record<string, TransformNode> = {};

  // World animations
  private readonly waterTex: DynamicTexture;
  private readonly waterMesh: Mesh;
  private readonly carouselSpinner: TransformNode;
  private readonly ferrisWheel: TransformNode;
  private readonly ferrisCabins: TransformNode[] = [];
  private readonly lhBeamPivot: TransformNode;
  private readonly lhGlassMat: StandardMaterial;
  private readonly beaconGroup: TransformNode;
  private readonly doorRings: Mesh[] = [];
  private readonly npcSeals: SealEntity[] = [];
  private readonly npcCats: CatEntity[] = [];
  private readonly weatherDrops: Mesh[] = [];
  private readonly skyClouds: { node: TransformNode; speed: number }[] = [];
  private readonly steamPuffs: { mesh: Mesh; baseX: number; baseY: number; phase: number }[] = [];
  private readonly fountainDroplets: Mesh[] = [];
  private readonly economy: EconomyManager;
  private readonly scene: Scene;

  constructor(scene: Scene, economy: EconomyManager, tod: TimeOfDaySystem, shadowGen: ShadowGenerator) {
    this.scene = scene;
    this.economy = economy;
    this.root = new TransformNode('harbor_world_root', scene);

    // 1. MASSIVE 220x220 SCULPTED TERRAIN + HAVOK MESH COLLIDER!
    const { terrainMesh } = buildWorldTerrain(scene);
    terrainMesh.parent = this.root;

    // 2. SHIMMERING INFINITE HARBOR BAY OCEAN SURFACE!
    this.waterTex = getWaterCausticsTex(scene, 26, 26);
    const waterMat = new StandardMaterial('ocean_mat', scene);
    waterMat.diffuseTexture = this.waterTex;
    waterMat.specularColor = new Color3(0.45, 0.55, 0.6);
    waterMat.specularPower = 48;
    waterMat.alpha = 0.84;
    this.waterMesh = MeshBuilder.CreateGround('ocean_water', { width: 320, height: 320 }, scene);
    this.waterMesh.position.y = 0.0;
    this.waterMesh.material = waterMat;
    this.waterMesh.receiveShadows = true;
    this.waterMesh.parent = this.root;

    // 3. LANDMARKS & 6 OPEN WALK-IN DOORWAYS (Spaciously spread across the 220x220 world!)
    this.landmarks = {
      post_office: { key: 'post_office', label: 'Post Office Central', x: 0, z: 7.5 },
      town_hall: { key: 'town_hall', label: 'Town Hall', x: -16, z: 7.5 },
      cottage: { key: 'cottage', label: 'Your Cottage', x: -42, z: 5.5 },
      farm_beds: { key: 'farm_beds', label: 'Cottage Lane Farm', x: -42, z: -4.5 },
      farm_gate: { key: 'farm_gate', label: 'Farm Gate Dock', x: -44, z: -22 },
      clock_pier: { key: 'clock_pier', label: 'Clock Square Pier', x: 0, z: -24 },
      sushi_counter: { key: 'sushi_counter', label: 'Flipper Sushi Counter', x: 30, z: 7.0 },
      tailor_shop: { key: 'tailor_shop', label: 'Button & Flipper Tailor', x: 44, z: 4.5 },
      noodle_house: { key: 'noodle_house', label: 'Whisker Noodle House', x: 56, z: 7.5 },
      bath_lane: { key: 'bath_lane', label: 'Bath Lane Dock', x: 46, z: -22 },
      seabreeze_park: { key: 'seabreeze_park', label: 'Seabreeze Park', x: 58, z: -42 },
      cinema_dock: { key: 'cinema_dock', label: 'Floating Cinema Dock', x: -28, z: -42 },
      lighthouse: { key: 'lighthouse', label: 'Harbor Lighthouse', x: -56, z: 54 },
      hot_spring: { key: 'hot_spring', label: 'Snow Peak Hot Spring Inn', x: 45, z: 52 },
      button_island: { key: 'button_island', label: 'Button Island Tea Room', x: 22, z: -66 },
    };

    this.doorways = [
      { id: 'cottage', name: 'Your Cozy Cottage', x: -42, z: 7.8, exitYaw: Math.PI },
      { id: 'post_office', name: 'Post Office Central', x: 0, z: 9.2, exitYaw: Math.PI },
      { id: 'sushi', name: 'Flipper Sushi Counter', x: 30, z: 8.6, exitYaw: Math.PI },
      { id: 'tailor', name: 'Button & Flipper Tailor', x: 44, z: 5.8, exitYaw: Math.PI },
      { id: 'noodle_house', name: 'Whisker Noodle House', x: 56, z: 8.8, exitYaw: Math.PI },
      { id: 'island_hut', name: 'Button Island Tea Room', x: 21, z: -69.5, exitYaw: 0 },
    ];

    // Helper to place any transform cleanly onto terrain elevation
    const placeOnGround = (node: TransformNode, x: number, z: number, rotY = 0, yOff = 0) => {
      node.position.set(x, getTerrainHeight(x, z) + yOff, z);
      node.rotation.y = rotY;
      node.parent = this.root;
    };

    // =========================================================
    // DISTRICT A: CLOCK SQUARE (Post Office Central, Town Hall, Seal Fountain)
    // =========================================================
    const postOffice = createTimberBuilding(
      scene,
      {
        name: 'post_office_bldg',
        width: 7.4,
        height: 3.1,
        depth: 4.8,
        ridgeHeight: 2.2,
        wallHex: '#fff5e4',
        shingle: ['#c85a50', '#a13e36', '#df766c'],
        shutterHex: '#56878c',
        awningHex: '#c85a50',
      },
      tod,
      shadowGen
    );
    placeOnGround(postOffice, 0, 12.8);

    // Iconic Giant Folded Envelope Crest perched cleanly on Post Office roof!
    const envBox = MeshBuilder.CreateBox('po_env', { width: 2.5, height: 1.5, depth: 0.24 }, scene);
    envBox.position.set(0, 5.2, -2.52);
    envBox.material = makePBRMat(scene, 'po_env_m', '#fffaf0');
    envBox.parent = postOffice;
    const envTrim = MeshBuilder.CreateBox('po_env_tr', { width: 2.66, height: 1.66, depth: 0.14 }, scene);
    envTrim.position.set(0, 5.2, -2.44);
    envTrim.material = makePBRMat(scene, 'po_env_trm', '#c85a50');
    envTrim.parent = postOffice;
    const envWax = MeshBuilder.CreateCylinder('po_wax', { diameter: 0.58, height: 0.14, tessellation: 18 }, scene);
    envWax.rotation.x = Math.PI / 2;
    envWax.position.set(0, 5.12, -2.66);
    envWax.material = makePBRMat(scene, 'po_wax_m', '#d94842', 0.3);
    envWax.parent = postOffice;

    // Town Hall (Weather, Season & Poster Leases!)
    const townHall = createTimberBuilding(
      scene,
      {
        name: 'town_hall_bldg',
        width: 6.2,
        height: 2.9,
        depth: 4.4,
        ridgeHeight: 2.0,
        wallHex: '#f6efe0',
        shingle: ['#52798c', '#3c5d6e', '#6d94a8'],
        shutterHex: '#e87b64',
        awningHex: '#52798c',
      },
      tod,
      shadowGen
    );
    placeOnGround(townHall, -16, 12.4);

    // Central Clock Square Tiered Stone Seal Fountain with Carved Statue & Arcing Water Jets!
    const fBuilt = createSealFountain(scene, shadowGen);
    this.fountainDroplets = fBuilt.droplets;
    placeOnGround(fBuilt.root, 0, -1.5);

    // Cozy Clock Square Park Benches & Flowering Hedges!
    const benchSpots: [number, number, number][] = [
      [-6.8, -1.5, Math.PI / 2],
      [6.8, -1.5, -Math.PI / 2],
      [-5.6, 7.6, 0.25],
      [6.4, 7.6, -0.25],
      [14, -2.5, 0],
      [-26, -2.5, 0],
    ];
    benchSpots.forEach(([bx, bz, rot]) => {
      const b = createParkBench(scene, shadowGen);
      placeOnGround(b, bx, bz, rot);
    });

    const bushSpots: [number, number, boolean][] = [
      [-4.6, 10.6, true],
      [4.6, 10.6, true],
      [-12.2, 10.6, true],
      [-19.8, 10.6, false],
      [-38.4, 9.6, true],
      [-45.6, 9.6, true],
      [26.4, 10.2, true],
      [33.8, 10.2, false],
      [40.6, 7.8, true],
      [47.4, 7.8, true],
      [-8.5, -8.2, true],
      [8.5, -8.2, true],
    ];
    bushSpots.forEach(([bx, bz, fl]) => {
      const bu = createFloweringBush(scene, fl);
      placeOnGround(bu, bx, bz);
    });

    // Festive Harbor Town Bunting String across Clock Square!
    const buntingCols = ['#e86d5c', '#f4c54f', '#5ca9bd', '#84ba8f', '#f49cb2'];
    const pA = new Vector3(-9.5, getTerrainHeight(-9.5, 4) + 3.4, 4);
    const pB = new Vector3(9.5, getTerrainHeight(9.5, 4) + 3.4, 4);
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const fx = pA.x + (pB.x - pA.x) * t;
      const sag = Math.sin(t * Math.PI) * 0.9;
      const fy = pA.y - sag;
      const flag = MeshBuilder.CreateCylinder(`bunt_${i}`, { diameterTop: 0.42, diameterBottom: 0.02, height: 0.44, tessellation: 3 }, scene);
      flag.position.set(fx, fy - 0.22, pA.z);
      flag.scaling.set(1, 1, 0.25);
      flag.material = makePBRMat(scene, `bm_${i}`, buntingCols[i % buntingCols.length]);
      flag.parent = this.root;
    }

    // =========================================================
    // DISTRICT B: COTTAGE LANE (Your Cottage, 6 Farm Beds, Greenhouse Plot)
    // =========================================================
    const cottage = createTimberBuilding(
      scene,
      {
        name: 'player_cottage',
        width: 5.4,
        height: 2.5,
        depth: 4.0,
        ridgeHeight: 1.85,
        wallHex: '#fff7e8',
        shingle: ['#79a9c4', '#5886a1', '#97c2db'],
        shutterHex: '#f2c563',
        awningHex: '#8fb398',
      },
      tod,
      shadowGen
    );
    placeOnGround(cottage, -42, 11.2);

    // 6 Furrowed-Soil Farm Beds beside Your Cottage!
    const soilTex = getSoilTex(scene);
    const bedFrameMat = new StandardMaterial('bed_frame_m', scene);
    bedFrameMat.diffuseTexture = getWoodPlankTex(scene, '#b88352', 1, 1);

    for (let i = 0; i < 6; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const bx = -46 + col * 3.4;
      const bz = -3.0 - row * 3.0;
      const by = getTerrainHeight(bx, bz);

      const bedNode = new TransformNode(`farm_bed_${i}`, scene);
      bedNode.position.set(bx, by, bz);
      bedNode.parent = this.root;

      const fr = MeshBuilder.CreateBox(`fb_fr_${i}`, { width: 2.5, height: 0.28, depth: 2.1 }, scene);
      fr.position.y = 0.14;
      fr.material = bedFrameMat;
      fr.parent = bedNode;

      const sMat = new StandardMaterial(`soil_m_${i}`, scene);
      sMat.diffuseTexture = soilTex;
      sMat.specularColor.set(0.04, 0.04, 0.04);
      const soil = MeshBuilder.CreateBox(`fb_s_${i}`, { width: 2.15, height: 0.22, depth: 1.75 }, scene);
      soil.position.y = 0.18;
      soil.material = sMat;
      soil.parent = bedNode;

      const holder = new TransformNode(`fb_h_${i}`, scene);
      holder.position.y = 0.3;
      holder.parent = bedNode;

      this.farmBedPositions.push({ idx: i, x: bx, z: bz, holder, soilMat: sMat });
    }
    this.refreshFarmVisuals();

    // =========================================================
    // DISTRICT C: MARKET STREET & BATH LANE (Sushi, Tailor, Whisker Noodle House)
    // =========================================================
    const sushiShop = createTimberBuilding(
      scene,
      {
        name: 'sushi_bldg',
        width: 5.8,
        height: 2.6,
        depth: 4.2,
        ridgeHeight: 1.6,
        wallHex: '#fff4e0',
        shingle: ['#4a7e86', '#345e66', '#6499a1'],
        shutterHex: '#d87a62',
        awningHex: '#4a7e86',
      },
      tod,
      shadowGen
    );
    placeOnGround(sushiShop, 30, 12.0);
    // Giant Salmon Nigiri Roof Emblem!
    const sRice = MeshBuilder.CreateBox('sr_r', { width: 2.0, height: 0.72, depth: 1.0 }, scene);
    sRice.position.set(0, 4.4, -1.2);
    sRice.material = makePBRMat(scene, 'sr_rm', '#ffffff');
    sRice.parent = sushiShop;
    const sSal = MeshBuilder.CreateBox('sr_s', { width: 2.2, height: 0.34, depth: 1.1 }, scene);
    sSal.position.set(0, 4.82, -1.2);
    sSal.material = makePBRMat(scene, 'sr_sm', '#f28260');
    sSal.parent = sushiShop;

    const tailorShop = createTimberBuilding(
      scene,
      {
        name: 'tailor_bldg',
        width: 5.2,
        height: 2.6,
        depth: 4.0,
        ridgeHeight: 1.65,
        wallHex: '#fef2e8',
        shingle: ['#779e82', '#5b7f66', '#91b89c'],
        shutterHex: '#e88b73',
        awningHex: '#e87b64',
      },
      tod,
      shadowGen
    );
    placeOnGround(tailorShop, 44, 9.2);

    const noodleShop = createTimberBuilding(
      scene,
      {
        name: 'noodle_bldg',
        width: 5.4,
        height: 2.5,
        depth: 4.0,
        ridgeHeight: 1.65,
        wallHex: '#f8edd8',
        shingle: ['#9a5e4a', '#784534', '#b87660'],
        shutterHex: '#e6b253',
        awningHex: '#c95f56',
      },
      tod,
      shadowGen
    );
    placeOnGround(noodleShop, 56, 12.2);

    // =========================================================
    // DISTRICT D: THREE TIMBER CARGO PIERS (Farm Gate, Clock Square Pier, Bath Lane)
    // =========================================================
    const pierMat = new StandardMaterial('pier_wood_m', scene);
    pierMat.diffuseTexture = getWoodPlankTex(scene, '#c99765', 3, 3);
    const pilingMat = makePBRMat(scene, 'piling_m', '#6e4e35');

    const buildPier = (name: string, x: number, z: number, w: number, len: number) => {
      const p = new TransformNode(name, scene);
      p.position.set(x, 0, z);
      p.parent = this.root;
      const deck = MeshBuilder.CreateBox(`${name}_d`, { width: w, height: 0.25, depth: len }, scene);
      deck.position.y = 1.35;
      deck.material = pierMat;
      deck.receiveShadows = true;
      deck.parent = p;
      shadowGen.addShadowCaster(deck);
      new PhysicsAggregate(deck, PhysicsShapeType.BOX, { mass: 0, friction: 0.5 }, scene);

      for (const px of [-w / 2 + 0.35, w / 2 - 0.35]) {
        for (const pz of [-len / 2 + 0.5, 0, len / 2 - 0.5]) {
          const post = MeshBuilder.CreateCylinder(`${name}_p_${px}_${pz}`, { diameter: 0.32, height: 3.6 }, scene);
          post.position.set(px, 0.3, pz);
          post.material = pilingMat;
          post.parent = p;
        }
      }
      // Gentle wooden ramp down from Harbor plateau (+2.8m) onto pier (+1.35m)
      const ramp = MeshBuilder.CreateBox(`${name}_r`, { width: w * 0.85, height: 0.22, depth: 5.5 }, scene);
      ramp.position.set(0, 2.08, len / 2 + 2.2);
      ramp.rotation.x = -0.27;
      ramp.material = pierMat;
      ramp.parent = p;
      new PhysicsAggregate(ramp, PhysicsShapeType.BOX, { mass: 0, friction: 0.5 }, scene);
    };

    buildPier('farm_gate_pier', -44, -22, 5.2, 8.0);
    buildPier('clock_square_pier', 0, -23.5, 6.2, 9.5);
    buildPier('bath_lane_pier', 46, -22, 5.2, 8.0);

    // =========================================================
    // DISTRICT E: MASSIVE SNOW PEAK SKI MOUNTAIN (+30m!) & LIGHTHOUSE (+15m!)
    // =========================================================
    // Summit Warm Hut (+29.2m) & Snow Peak Hot Spring Inn (+18.2m)!
    const summitHut = createTimberBuilding(
      scene,
      {
        name: 'summit_warm_hut',
        width: 4.8,
        height: 2.2,
        depth: 3.6,
        ridgeHeight: 1.6,
        wallHex: '#f4e4ce',
        shingle: ['#61758a', '#485869', '#eef4fa'],
        shutterHex: '#c95f56',
        awningHex: '#c95f56',
      },
      tod,
      shadowGen
    );
    placeOnGround(summitHut, 65, 79, -0.6);

    const onsenInn = createTimberBuilding(
      scene,
      {
        name: 'snow_peak_inn',
        width: 6.4,
        height: 2.8,
        depth: 4.4,
        ridgeHeight: 1.85,
        wallHex: '#f5e7d0',
        shingle: ['#4a5562', '#353e4a', '#dce8f2'],
        shutterHex: '#c95f56',
        awningHex: '#52888c',
      },
      tod,
      shadowGen
    );
    placeOnGround(onsenInn, 49, 59, -0.5);

    // Steaming outdoor cedar hot spring bath beside Snow Peak Inn!
    const onsenWater = MeshBuilder.CreateCylinder('onsen_w', { diameter: 5.2, height: 0.28, tessellation: 24 }, scene);
    const owMat = makePBRMat(scene, 'ow_m', '#8ce3e3', 0.15);
    owMat.emissiveColor = new Color3(0.15, 0.35, 0.38);
    onsenWater.material = owMat;
    placeOnGround(onsenWater, 42, 55, 0, 0.12);

    const steamMat = new StandardMaterial('steam_m', scene);
    steamMat.diffuseColor = Color3.White();
    steamMat.alpha = 0.36;
    for (let i = 0; i < 6; i++) {
      const sp = MeshBuilder.CreateSphere(`st_${i}`, { diameter: 0.85 }, scene);
      const bx = 40.5 + (i % 3) * 1.4;
      const bz = 54 + Math.floor(i / 3) * 1.6;
      const by = getTerrainHeight(bx, bz) + 0.6;
      sp.position.set(bx, by, bz);
      sp.material = steamMat;
      sp.parent = this.root;
      this.steamPuffs.push({ mesh: sp, baseX: bx, baseY: by, phase: i * 1.1 });
    }

    // 6 RINGING DOWNHILL SKI / BELLY-SLIDE BELL GATES DOWN THE ENTIRE MOUNTAIN!
    const gateSpots: [number, number][] = [
      [56, 68],
      [48, 58],
      [40, 48],
      [33, 39],
      [26, 31],
      [20, 23],
    ];
    const poleRed = makePBRMat(scene, 'gate_red', '#d6564c');
    const bellGold = makePBRMat(scene, 'gate_gold', '#f2c44e', 0.25);
    gateSpots.forEach(([gx, gz], idx) => {
      const gy = getTerrainHeight(gx, gz);
      const gg = new TransformNode(`ski_gate_${idx}`, scene);
      gg.position.set(gx, gy, gz);
      gg.rotation.y = 0.72;
      gg.parent = this.root;

      for (const sx of [-2.3, 2.3]) {
        const p = MeshBuilder.CreateCylinder(`gp_${idx}_${sx}`, { diameter: 0.22, height: 3.4 }, scene);
        p.position.set(sx, 1.7, 0);
        p.material = poleRed;
        p.parent = gg;
      }
      const bar = MeshBuilder.CreateCylinder(`gb_${idx}`, { diameter: 0.16, height: 4.8 }, scene);
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 3.25;
      bar.material = makePBRMat(scene, `gw_${idx}`, '#fff8ec');
      bar.parent = gg;

      const bell = MeshBuilder.CreateCylinder(`gbell_${idx}`, { diameterTop: 0.14, diameterBottom: 0.55, height: 0.55 }, scene);
      bell.position.y = 2.9;
      bell.material = bellGold;
      bell.parent = gg;

      this.bellGates.push({ x: gx, y: gy, z: gz, bell, cooldown: 0 });
    });

    // Charming Alpine Timber Ski-Lift Base Station Arch + Lift Cable up Snow Peak!
    const liftNode = new TransformNode('ski_lift_station', scene);
    const liftWood = makePBRMat(scene, 'sl_w', '#6e4b32');
    for (const sx of [-1.4, 1.4]) {
      const post = MeshBuilder.CreateCylinder(`slp_${sx}`, { diameter: 0.28, height: 3.4 }, scene);
      post.position.set(sx, 1.7, 0);
      post.material = liftWood;
      post.parent = liftNode;
      shadowGen.addShadowCaster(post);
    }
    const liftRoof = MeshBuilder.CreateBox('sl_rf', { width: 3.6, height: 0.3, depth: 2.0 }, scene);
    liftRoof.position.y = 3.5;
    liftRoof.material = poleRed;
    liftRoof.parent = liftNode;
    const liftBoard = MeshBuilder.CreateBox('sl_bd', { width: 2.2, height: 0.65, depth: 0.14 }, scene);
    liftBoard.position.set(0, 3.05, -0.82);
    liftBoard.material = makePBRMat(scene, 'sl_bm', '#fff7e6');
    liftBoard.parent = liftNode;
    placeOnGround(liftNode, this.skiLiftBase.x, this.skiLiftBase.z, -0.7);

    // Overhead steel ski-lift cable ascending cleanly alongside the ski slope (never clipping gates!)
    const cable = MeshBuilder.CreateTube(
      'ski_lift_cable',
      {
        path: [
          new Vector3(this.skiLiftBase.x, this.skiLiftBase.y + 3.4, this.skiLiftBase.z),
          new Vector3(44, getTerrainHeight(44, 42) + 8.5, 42),
          new Vector3(this.skiSummit.x + 4, this.skiSummit.y + 5.5, this.skiSummit.z - 2),
        ],
        radius: 0.06,
        tessellation: 6,
      },
      scene
    );
    cable.material = makePBRMat(scene, 'sl_cab', '#46525a', 0.4);
    cable.parent = this.root;

    // NORTH-WEST HEADLAND HARBOR LIGHTHOUSE (+15m cliff!)
    const lh = new TransformNode('harbor_lighthouse', scene);
    const lhTower = MeshBuilder.CreateCylinder('lh_tw', { diameterTop: 2.2, diameterBottom: 3.6, height: 11.5, tessellation: 16 }, scene);
    lhTower.position.y = 5.75;
    lhTower.material = makePBRMat(scene, 'lh_w', '#fff8ee');
    lhTower.parent = lh;
    shadowGen.addShadowCaster(lhTower);

    const lhBand = MeshBuilder.CreateCylinder('lh_bd', { diameterTop: 2.68, diameterBottom: 3.05, height: 2.8, tessellation: 16 }, scene);
    lhBand.position.y = 6.2;
    lhBand.material = makePBRMat(scene, 'lh_r', '#d6564c');
    lhBand.parent = lh;

    this.lhGlassMat = new StandardMaterial('lh_glass_m', scene);
    this.lhGlassMat.diffuseColor = Color3.FromHexString('#ffe69c');
    this.lhGlassMat.emissiveColor = new Color3(0.2, 0.16, 0.08);
    const lhGlass = MeshBuilder.CreateCylinder('lh_gl', { diameter: 2.1, height: 1.6, tessellation: 14 }, scene);
    lhGlass.position.y = 12.1;
    lhGlass.material = this.lhGlassMat;
    lhGlass.parent = lh;

    const lhRoof = MeshBuilder.CreateCylinder('lh_rf', { diameterTop: 0.1, diameterBottom: 2.8, height: 1.9, tessellation: 14 }, scene);
    lhRoof.position.y = 13.8;
    lhRoof.material = makePBRMat(scene, 'lh_rm', '#d6564c');
    lhRoof.parent = lh;

    this.lhBeamPivot = new TransformNode('lh_beam_piv', scene);
    this.lhBeamPivot.position.y = 12.1;
    this.lhBeamPivot.parent = lh;
    const beam = MeshBuilder.CreateCylinder('lh_beam', { diameterTop: 0.4, diameterBottom: 11.0, height: 42 }, scene);
    beam.rotation.z = -Math.PI / 2;
    beam.position.x = 21;
    const beamMat = new StandardMaterial('lh_bm', scene);
    beamMat.emissiveColor = Color3.FromHexString('#ffe685');
    beamMat.disableLighting = true;
    beamMat.alpha = 0.2;
    beam.material = beamMat;
    beam.parent = this.lhBeamPivot;
    placeOnGround(lh, -56, 58);

    // =========================================================
    // DISTRICT F: SEABREEZE PARK (Fish Tin Carousel + Postbox Ferris Wheel!)
    // =========================================================
    const parkNode = new TransformNode('seabreeze_park_node', scene);
    placeOnGround(parkNode, 58, -42);

    // Spinning Fish Tin Carousel
    const carBase = MeshBuilder.CreateCylinder('car_b', { diameter: 7.4, height: 0.5, tessellation: 24 }, scene);
    carBase.position.set(-4.5, 0.25, 2.5);
    carBase.material = makePBRMat(scene, 'car_bm', '#f2e4cc');
    carBase.parent = parkNode;

    this.carouselSpinner = new TransformNode('car_spin', scene);
    this.carouselSpinner.position.set(-4.5, 0.5, 2.5);
    this.carouselSpinner.parent = parkNode;

    const cPole = MeshBuilder.CreateCylinder('c_pole', { diameter: 0.9, height: 4.5 }, scene);
    cPole.position.y = 2.25;
    cPole.material = bellGold;
    cPole.parent = this.carouselSpinner;

    const cCanopy = MeshBuilder.CreateCylinder('c_can', { diameterTop: 0.2, diameterBottom: 8.2, height: 2.2, tessellation: 12 }, scene);
    cCanopy.position.y = 5.1;
    cCanopy.material = makePBRMat(scene, 'c_canm', '#e66f5e');
    cCanopy.parent = this.carouselSpinner;

    const tinCols = ['#7cb6d9', '#f4c75c', '#8fb398', '#f4a4bc', '#e87b64', '#c8bad8'];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tin = MeshBuilder.CreateCylinder(`tin_${i}`, { diameter: 1.25, height: 0.65 }, scene);
      tin.position.set(Math.cos(a) * 2.6, 1.15, Math.sin(a) * 2.6);
      tin.material = makePBRMat(scene, `tm_${i}`, tinCols[i], 0.35);
      tin.parent = this.carouselSpinner;
    }

    // Turning Postbox Ferris Wheel!
    const ferrisBase = new TransformNode('ferris_base', scene);
    ferrisBase.position.set(5.5, 0, -2.5);
    ferrisBase.rotation.y = 0.5;
    ferrisBase.parent = parkNode;
    for (const s of [-1, 1]) {
      const leg = MeshBuilder.CreateCylinder(`fl_${s}`, { diameter: 0.35, height: 8.6 }, scene);
      leg.position.set(s * 2.0, 4.0, 0);
      leg.rotation.z = s * 0.25;
      leg.material = poleRed;
      leg.parent = ferrisBase;
    }
    this.ferrisWheel = new TransformNode('ferris_hub', scene);
    this.ferrisWheel.position.set(0, 7.8, 0);
    this.ferrisWheel.parent = ferrisBase;
    const fwRim = MeshBuilder.CreateTorus('fw_rim', { diameter: 11.4, thickness: 0.28, tessellation: 32 }, scene);
    fwRim.rotation.x = Math.PI / 2;
    fwRim.material = makePBRMat(scene, 'fw_rm', '#fff5e4');
    fwRim.parent = this.ferrisWheel;

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spk = MeshBuilder.CreateCylinder(`fsp_${i}`, { diameter: 0.1, height: 11.4 }, scene);
      spk.rotation.z = a;
      spk.material = bellGold;
      spk.parent = this.ferrisWheel;

      const cab = new TransformNode(`fcab_${i}`, scene);
      cab.position.set(Math.cos(a) * 5.7, Math.sin(a) * 5.7, 0);
      cab.parent = this.ferrisWheel;
      const box = MeshBuilder.CreateBox(`fcbox_${i}`, { width: 1.15, height: 1.35, depth: 1.15 }, scene);
      box.position.y = -0.68;
      box.material = makePBRMat(scene, `fcbm_${i}`, i % 2 === 0 ? '#d9534f' : '#f4c75c');
      box.parent = cab;
      this.ferrisCabins.push(cab);
    }

    // =========================================================
    // DISTRICT G: CRESCENT SEAWATER POOL, FLOATING CINEMA & BUTTON ISLAND!
    // =========================================================
    // Crescent Seawater Pool (-46, 0, -40)
    const poolWall = MeshBuilder.CreateTorus('sea_pool_w', { diameter: 15.0, thickness: 1.5, tessellation: 28 }, scene);
    poolWall.position.set(-46, 0.5, -40);
    poolWall.material = new StandardMaterial('sp_m', scene);
    (poolWall.material as StandardMaterial).diffuseTexture = getStoneWallTex(scene, 6, 1);
    poolWall.parent = this.root;

    // Floating Cinema Dock (-28, 0.2, -42)
    const cinema = new TransformNode('floating_cinema', scene);
    cinema.position.set(-28, 0.2, -42);
    cinema.parent = this.root;
    const barge = MeshBuilder.CreateBox('cin_b', { width: 9.5, height: 0.45, depth: 4.5 }, scene);
    barge.material = pierMat;
    barge.parent = cinema;
    const scrFr = MeshBuilder.CreateBox('cin_fr', { width: 7.4, height: 4.2, depth: 0.35 }, scene);
    scrFr.position.set(0, 2.6, 1.1);
    scrFr.material = makePBRMat(scene, 'cfr_m', '#4a372a');
    scrFr.parent = cinema;
    const scrGlow = MeshBuilder.CreatePlane('cin_scr', { width: 6.8, height: 3.6 }, scene);
    scrGlow.position.set(0, 2.6, 0.9);
    const scrMat = new StandardMaterial('cscr_m', scene);
    scrMat.emissiveColor = Color3.FromHexString('#7ea4e8');
    scrMat.disableLighting = true;
    scrGlow.material = scrMat;
    scrGlow.parent = cinema;

    // Button Island Tea Room + Sakura Grove + Glowing Stone Toro Lantern!
    const islandHut = createTimberBuilding(
      scene,
      {
        name: 'button_island_hut',
        width: 5.2,
        height: 2.4,
        depth: 3.8,
        ridgeHeight: 1.55,
        wallHex: '#f5e7cf',
        shingle: ['#b55e50', '#91463a', '#cf7869'],
        shutterHex: '#6f9e88',
        awningHex: '#52888c',
      },
      tod,
      shadowGen
    );
    placeOnGround(islandHut, 21, -66, Math.PI);

    for (const [sx, sz, sc] of [
      [27, -65, 1.5],
      [24, -60, 1.2],
      [28, -71, 1.3],
    ]) {
      const sk = createSculptedTree(scene, 'sakura', sc, shadowGen);
      placeOnGround(sk, sx, sz);
    }

    // Button Island Jetty & Glowing Stone Toro Lantern!
    buildPier('button_island_jetty', 11, -56, 3.6, 6.2);
    const toro = createLampPost(scene, tod, new Vector3(16, getTerrainHeight(16, -61), -61));
    toro.parent = this.root;

    // =========================================================
    // THE BELL LOOP RAILWAY (Scenic Elevated Stone Viaduct + Vintage 3-Car Train!)
    // Routed gracefully BEHIND Town Hall / Post Office (z≈24) and across coastal headland!
    // =========================================================
    const railCurve = Curve3.CreateCatmullRomSpline(
      [
        new Vector3(0, 7.6, 25),
        new Vector3(-30, 7.6, 23),
        new Vector3(-58, 7.2, 6),
        new Vector3(-42, 6.4, -15),
        new Vector3(0, 6.2, -16),
        new Vector3(38, 6.4, -15),
        new Vector3(62, 6.8, -24),
        new Vector3(70, 7.4, -2),
        new Vector3(58, 7.6, 22),
        new Vector3(26, 7.6, 25),
      ],
      24,
      true
    );
    this.train.curvePoints = railCurve.getPoints();

    const deckMat = new StandardMaterial('rail_deck_m', scene);
    deckMat.diffuseTexture = getStoneWallTex(scene, 2, 1);
    deckMat.specularColor.set(0.06, 0.06, 0.06);
    const railSteel = makePBRMat(scene, 'rail_steel', '#5a6670', 0.35);

    const pts = this.train.curvePoints;
    for (let i = 0; i < pts.length; i += 2) {
      const p0 = pts[i];
      const p1 = pts[(i + 2) % pts.length];
      const segLen = Vector3.Distance(p0, p1) + 0.35;
      const mid = Vector3.Lerp(p0, p1, 0.5);
      const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);

      const seg = MeshBuilder.CreateBox(`vdeck_${i}`, { width: 2.4, height: 0.65, depth: segLen }, scene);
      seg.position.set(mid.x, mid.y - 0.12, mid.z);
      seg.rotation.y = yaw;
      seg.material = deckMat;
      seg.receiveShadows = true;
      seg.parent = this.root;

      for (const rx of [-0.62, 0.62]) {
        const r = MeshBuilder.CreateBox(`vrail_${i}_${rx}`, { width: 0.12, height: 0.14, depth: segLen }, scene);
        r.position.set(rx, 0.38, 0);
        r.material = railSteel;
        r.parent = seg;
      }
    }

    const pillarMat = new StandardMaterial('viad_p', scene);
    pillarMat.diffuseTexture = getStoneWallTex(scene, 1, 2);
    pillarMat.specularColor.set(0.06, 0.06, 0.06);
    for (let i = 0; i < this.train.curvePoints.length; i += 10) {
      const pt = this.train.curvePoints[i];
      const groundY = Math.max(-2.5, getTerrainHeight(pt.x, pt.z));
      const hPil = Math.max(2.0, pt.y - groundY + 0.6);
      const pil = MeshBuilder.CreateBox(`vp_${i}`, { width: 1.5, height: hPil, depth: 1.5 }, scene);
      pil.position.set(pt.x, groundY + hPil * 0.5 - 0.5, pt.z);
      pil.material = pillarMat;
      pil.receiveShadows = true;
      pil.parent = this.root;
      shadowGen.addShadowCaster(pil);
    }

    const trainWinMat = new StandardMaterial('train_win_m', scene);
    trainWinMat.diffuseColor = Color3.FromHexString('#ffebb8');
    trainWinMat.emissiveColor = new Color3(0.55, 0.42, 0.22);
    tod.registerWindowMaterial(trainWinMat);

    for (let c = 0; c < 3; c++) {
      const car = new TransformNode(`train_car_${c}`, scene);
      const body = MeshBuilder.CreateBox(`tc_b_${c}`, { width: 2.1, height: 1.85, depth: 4.4 }, scene);
      body.position.y = 1.12;
      body.material = makePBRMat(scene, `tcm_${c}`, c === 0 ? '#c9574e' : '#fff4e0');
      body.parent = car;
      shadowGen.addShadowCaster(body);

      const stripe = MeshBuilder.CreateBox(`tc_st_${c}`, { width: 2.16, height: 0.36, depth: 4.46 }, scene);
      stripe.position.y = 0.68;
      stripe.material = makePBRMat(scene, `tcstm_${c}`, c === 0 ? '#f2c557' : '#4a858c');
      stripe.parent = car;

      // Glowing vintage train windows on both sides
      for (const sx of [-1.07, 1.07]) {
        for (let w = -1; w <= 1; w++) {
          const win = MeshBuilder.CreateBox(`tc_w_${c}_${sx}_${w}`, { width: 0.05, height: 0.62, depth: 0.85 }, scene);
          win.position.set(sx, 1.38, w * 1.25);
          win.material = trainWinMat;
          win.parent = car;
        }
      }

      const rf = MeshBuilder.CreateBox(`tc_r_${c}`, { width: 2.28, height: 0.3, depth: 4.6 }, scene);
      rf.position.y = 2.16;
      rf.material = makePBRMat(scene, `tcrm_${c}`, '#46575e');
      rf.parent = car;

      if (c === 0) {
        const stack = MeshBuilder.CreateCylinder('tc_stack', { diameterTop: 0.42, diameterBottom: 0.32, height: 0.72 }, scene);
        stack.position.set(0, 2.6, 1.4);
        stack.material = makePBRMat(scene, 'tc_stk_m', '#3a444a');
        stack.parent = car;
        const lamp = MeshBuilder.CreateSphere('tc_hl', { diameter: 0.4, segments: 10 }, scene);
        lamp.position.set(0, 1.32, 2.24);
        lamp.material = trainWinMat;
        lamp.parent = car;
      }

      car.parent = this.root;
      this.train.cars.push(car);
    }

    // =========================================================
    // DRIVEABLE 3-SLOT PUDDLE POST CARGO BOAT!
    // =========================================================
    const boatBuilt = createPuddlePostBoat(scene, shadowGen);
    boatBuilt.root.parent = this.root;
    this.boat.root = boatBuilt.root;
    this.boat.cargoMeshes = boatBuilt.cargoMeshes;

    // =========================================================
    // BUILDABLE VILLAGE PROJECTS (Greenhouse, Market Stall, Lantern Arch, Driftwood Tree!)
    // =========================================================
    const gh = new TransformNode('proj_greenhouse', scene);
    const ghBox = MeshBuilder.CreateBox('gh_gl', { width: 4.5, height: 2.8, depth: 5.2 }, scene);
    ghBox.position.y = 1.4;
    const ghMat = makePBRMat(scene, 'gh_m', '#d8f6ff', 0.15);
    ghMat.alpha = 0.5;
    ghBox.material = ghMat;
    ghBox.parent = gh;
    placeOnGround(gh, -53, 4);
    this.projectMeshes.greenhouse = gh;

    const stall = new TransformNode('proj_stall', scene);
    const stBox = MeshBuilder.CreateBox('st_b', { width: 3.6, height: 1.1, depth: 1.8 }, scene);
    stBox.position.y = 0.55;
    stBox.material = bedFrameMat;
    stBox.parent = stall;
    const stRoof = MeshBuilder.CreateBox('st_r', { width: 4.0, height: 0.25, depth: 2.2 }, scene);
    stRoof.position.y = 2.4;
    stRoof.material = poleRed;
    stRoof.parent = stall;
    placeOnGround(stall, 12, 8);
    this.projectMeshes.market_stall = stall;

    const arch = new TransformNode('proj_arch', scene);
    for (const ax of [-2.8, 2.8]) {
      const p = MeshBuilder.CreateCylinder(`ar_${ax}`, { diameter: 0.25, height: 3.4 }, scene);
      p.position.set(ax, 1.7, 0);
      p.material = pilingMat;
      p.parent = arch;
    }
    const aBeam = MeshBuilder.CreateBox('ar_b', { width: 6.2, height: 0.22, depth: 0.22 }, scene);
    aBeam.position.y = 3.3;
    aBeam.material = pilingMat;
    aBeam.parent = arch;
    placeOnGround(arch, 0, -18.5);
    this.projectMeshes.lantern_arch = arch;

    const xmas = new TransformNode('proj_tree', scene);
    for (let i = 0; i < 3; i++) {
      const cn = MeshBuilder.CreateCylinder(`xm_${i}`, { diameterTop: 0.2, diameterBottom: 3.2 - i * 0.8, height: 1.8, tessellation: 8 }, scene);
      cn.position.y = 1.1 + i * 1.25;
      cn.material = makePBRMat(scene, `xmm_${i}`, '#5c8c64');
      cn.parent = xmas;
    }
    const star = MeshBuilder.CreatePolyhedron('xm_star', { type: 1, size: 0.45 }, scene);
    star.position.y = 4.9;
    star.material = bellGold;
    star.parent = xmas;
    placeOnGround(xmas, -9, -1.5);
    this.projectMeshes.driftwood_tree = xmas;
    this.refreshProjectVisuals();

    // =========================================================
    // TREES, VINTAGE STREETLAMPS, DOORWAY RINGS, CLOUDS, HAVOK PROPS & NPCs!
    // =========================================================
    const trees: [number, number, 'oak' | 'pine' | 'sakura', number][] = [
      [-9, 16, 'sakura', 1.35],
      [10, 15, 'sakura', 1.3],
      [17, 11, 'oak', 1.2],
      [-26, 15, 'oak', 1.35],
      [-33, 12, 'sakura', 1.15],
      [-54, 15, 'oak', 1.45],
      [-54, -4, 'oak', 1.25],
      [-32, 34, 'oak', 1.3],
      [-48, 44, 'oak', 1.3],
      [-64, 52, 'pine', 1.4],
      [64, 14, 'oak', 1.35],
      [64, -36, 'sakura', 1.25],
      [50, -48, 'oak', 1.2],
      [34, 62, 'pine', 1.5],
      [56, 48, 'pine', 1.55],
      [72, 66, 'pine', 1.6],
      [26, 48, 'pine', 1.4],
      [62, 85, 'pine', 1.45],
      [42, 74, 'pine', 1.55],
      [18, 36, 'pine', 1.35],
      [48, 72, 'pine', 1.5],
      [70, 56, 'pine', 1.45],
      [28, 60, 'pine', 1.4],
    ];
    trees.forEach(([tx, tz, v, sc]) => {
      const tr = createSculptedTree(scene, v, sc, shadowGen);
      placeOnGround(tr, tx, tz);
    });

    // Automatic Dusk-Glowing Vintage Streetlamps along the footpaths!
    const lampCoords: [number, number][] = [
      [-8, 3],
      [8, 3],
      [-24, 3],
      [-38, 4],
      [22, 3],
      [38, 4],
      [50, -20],
      [55, -36],
      [-48, 36],
      [46, 54],
    ];
    lampCoords.forEach(([lx, lz]) => {
      const lp = createLampPost(scene, tod, new Vector3(lx, getTerrainHeight(lx, lz), lz));
      lp.parent = this.root;
    });

    // Glowing Doorway Rings at all 6 Open Doors!
    const ringMat = new StandardMaterial('door_ring_m', scene);
    ringMat.emissiveColor = Color3.FromHexString('#ffdf78');
    ringMat.disableLighting = true;
    ringMat.alpha = 0.78;
    this.doorways.forEach((d) => {
      const r = MeshBuilder.CreateTorus(`dr_${d.id}`, { diameter: 1.5, thickness: 0.12, tessellation: 24 }, scene);
      r.position.set(d.x, getTerrainHeight(d.x, d.z) + 0.08, d.z);
      r.material = ringMat;
      r.parent = this.root;
      this.doorRings.push(r);
    });

    // Havok Dynamic Pushable Striped Harbor Beach Ball in Clock Square!
    const ball = MeshBuilder.CreateSphere('havok_ball', { diameter: 1.05, segments: 20 }, scene);
    ball.position.set(4.5, getTerrainHeight(4.5, -5) + 1.5, -5);
    const ballMat = new StandardMaterial('hb_m', scene);
    ballMat.diffuseTexture = getBeachBallTex(scene);
    ballMat.specularColor = new Color3(0.45, 0.45, 0.45);
    ballMat.specularPower = 48;
    ball.material = ballMat;
    ball.parent = this.root;
    shadowGen.addShadowCaster(ball);
    new PhysicsAggregate(ball, PhysicsShapeType.SPHERE, { mass: 1.2, restitution: 0.65, friction: 0.35 }, scene);

    // Drifting Fluffy 3D Clouds high above the mountain & harbor!
    const cloudMat = new StandardMaterial('cloud_m', scene);
    cloudMat.emissiveColor = new Color3(0.95, 0.96, 0.98);
    cloudMat.disableLighting = true;
    cloudMat.alpha = 0.85;
    for (let i = 0; i < 9; i++) {
      const cn = new TransformNode(`cloud_${i}`, scene);
      for (const [cx, cy, cz, r] of [
        [0, 0, 0, 4.5],
        [3.6, -0.5, 0.4, 3.2],
        [-3.5, -0.6, -0.3, 3.4],
      ]) {
        const p = MeshBuilder.CreateSphere(`cp_${i}_${cx}`, { diameter: r * 2, segments: 10 }, scene);
        p.scaling.set(1.2, 0.55, 0.85);
        p.position.set(cx, cy, cz);
        p.material = cloudMat;
        p.parent = cn;
      }
      cn.position.set(-90 + i * 24, 42 + (i % 3) * 6, 40 - (i % 4) * 28);
      cn.parent = this.root;
      this.skyClouds.push({ node: cn, speed: 0.7 + (i % 3) * 0.25 });
    }

    // Outdoor Town NPCs (Miso the Tabby, Juniper White Florist, Dot Seal Conductor, Gray Lighthouse Seal!)
    const miso = new CatEntity(scene, 'tabby', shadowGen);
    miso.x = -35;
    miso.z = 2;
    miso.y = getTerrainHeight(-35, 2);
    miso.root.parent = this.root;
    this.npcCats.push(miso);

    const juniper = new CatEntity(scene, 'white', shadowGen);
    juniper.x = 24;
    juniper.z = 2;
    juniper.y = getTerrainHeight(24, 2);
    juniper.root.parent = this.root;
    this.npcCats.push(juniper);

    const lhSeal = new SealEntity(scene, shadowGen);
    lhSeal.applyCoat(1);
    lhSeal.setOutfits({ hat: 'tin_bell_sailor', eyewear: null, neck: 'hot_cocoa_scarf' });
    lhSeal.x = -52;
    lhSeal.z = 54;
    lhSeal.y = getTerrainHeight(-52, 54);
    lhSeal.root.parent = this.root;
    this.npcSeals.push(lhSeal);

    const parkSeal = new SealEntity(scene, shadowGen);
    parkSeal.applyCoat(2);
    parkSeal.setOutfits({ hat: 'lemon_sun_hat', eyewear: 'starfish_sunglasses', neck: null });
    parkSeal.x = 56;
    parkSeal.z = -38;
    parkSeal.y = getTerrainHeight(56, -38);
    parkSeal.root.parent = this.root;
    this.npcSeals.push(parkSeal);

    // Floating Golden Waypoint Beacon!
    this.beaconGroup = new TransformNode('waypoint_beacon', scene);
    const gem = MeshBuilder.CreatePolyhedron('wp_gem', { type: 1, size: 0.65 }, scene);
    const gm = new StandardMaterial('wp_gm', scene);
    gm.emissiveColor = Color3.FromHexString('#ffd95c');
    gm.disableLighting = true;
    gem.material = gm;
    gem.parent = this.beaconGroup;
    this.beaconGroup.setEnabled(false);
    this.beaconGroup.parent = this.root;

    // 3D Weather Drops (Rain / Snowflakes around the camera!)
    const wMat = new StandardMaterial('weather_m', scene);
    wMat.emissiveColor = Color3.White();
    wMat.disableLighting = true;
    wMat.alpha = 0.72;
    for (let i = 0; i < 65; i++) {
      const drop = MeshBuilder.CreateBox(`wd_${i}`, { width: 0.08, height: 0.45, depth: 0.08 }, scene);
      drop.material = wMat;
      drop.setEnabled(false);
      drop.parent = this.root;
      this.weatherDrops.push(drop);
    }
  }

  public refreshFarmVisuals(): void {
    this.economy.state.farmBeds.forEach((bed, i) => {
      const m = this.farmBedPositions[i];
      if (!m) return;
      m.holder.getChildMeshes().forEach((ch) => ch.dispose());
      m.soilMat.diffuseColor = bed.watered ? Color3.FromHexString('#8a7364') : Color3.White();

      if (bed.stage === 1) {
        const gMat = makePBRMat(this.scene, `spr_${i}`, '#7ca872');
        for (const sx of [-0.55, 0, 0.55]) {
          const lf = MeshBuilder.CreateSphere(`sl_${i}_${sx}`, { diameter: 0.34 }, this.scene);
          lf.position.set(sx, 0.16, 0);
          lf.scaling.set(1.2, 0.55, 0.8);
          lf.material = gMat;
          lf.parent = m.holder;
        }
      } else if (bed.stage === 2) {
        const crop = CROP_TYPES.find((c) => c.id === bed.cropId) ?? CROP_TYPES[0];
        const cMat = makePBRMat(this.scene, `crp_${i}_${crop.id}`, crop.color);
        for (const sx of [-0.6, 0, 0.6]) {
          const fr = MeshBuilder.CreateSphere(`cf_${i}_${sx}`, { diameter: 0.48 }, this.scene);
          fr.position.set(sx, 0.28, 0);
          fr.scaling.set(0.95, 1.25, 0.95);
          fr.material = cMat;
          fr.parent = m.holder;
        }
      }
    });
  }

  public refreshProjectVisuals(): void {
    for (const [id, node] of Object.entries(this.projectMeshes)) {
      node.setEnabled(this.economy.state.builtProjects.includes(id));
    }
  }

  public getActiveBeaconTarget(): LandmarkPoint | null {
    const job = this.economy.state.activeJob;
    if (job) {
      const key = job.phase === 'pickup' ? job.pickup : job.dropoff;
      return this.landmarks[key] ?? null;
    }
    const letter = this.economy.getActiveStoryLetter();
    if (letter) {
      return this.landmarks[letter.locationKey] ?? null;
    }
    return null;
  }

  public update(
    dt: number,
    time: number,
    seal: SealEntity,
    moveX: number,
    moveZ: number,
    onBellGate: () => void
  ): void {
    // Scroll water caustics
    this.waterTex.uOffset = (time * 0.022) % 1;
    this.waterTex.vOffset = Math.sin(time * 0.35) * 0.04;
    this.waterMesh.position.y = Math.sin(time * 1.7) * 0.05;

    // Animate Clock Square Seal Fountain arcing water droplets!
    this.fountainDroplets.forEach((drop, i) => {
      const stream = i % 4;
      const ang = (stream / 4) * Math.PI * 2 + Math.PI / 4;
      const t = ((time * 1.15 + Math.floor(i / 4) * 0.25) % 1 + 1) % 1;
      const r = 0.55 + t * 1.12;
      const y = 2.02 + Math.sin(t * Math.PI) * 0.48 - t * 1.38;
      drop.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      const sc = 0.65 + Math.sin(t * Math.PI) * 0.55;
      drop.scaling.setAll(sc);
    });

    // Spin Seabreeze Park Carousel & Postbox Ferris Wheel!
    this.carouselSpinner.rotation.y += dt * 0.55;
    this.ferrisWheel.rotation.z += dt * 0.22;
    this.ferrisCabins.forEach((c) => (c.rotation.z = -this.ferrisWheel.rotation.z));

    // Rotate Harbor Lighthouse Beam once Letter #1 or any delivery is done!
    const lit = this.economy.state.completedStoryIds.includes('letter_1') || this.economy.state.deliveriesCount > 0;
    this.lhBeamPivot.setEnabled(lit);
    this.lhGlassMat.emissiveColor = lit ? new Color3(1, 0.85, 0.45) : new Color3(0.2, 0.16, 0.08);
    if (lit) this.lhBeamPivot.rotation.y = time * 0.55;

    // Animate Bell Loop 3-Car Local Train smoothly along elevated viaduct!
    const pts = this.train.curvePoints;
    if (pts.length > 2) {
      this.train.t = (this.train.t + this.train.speed * dt) % 1;
      const n = pts.length;
      this.train.cars.forEach((car, idx) => {
        const ct = (this.train.t - idx * 0.02 + 1) % 1;
        const fIdx = ct * n;
        const i0 = Math.floor(fIdx) % n;
        const i1 = (i0 + 1) % n;
        const frac = fIdx - Math.floor(fIdx);
        const pos = Vector3.Lerp(pts[i0], pts[i1], frac);
        const dir = pts[i1].subtract(pts[i0]);
        car.position.set(pos.x, pos.y + 0.35, pos.z);
        car.rotation.y = Math.atan2(dir.x, dir.z);
        if (idx === 0) {
          this.train.leadPos.copyFrom(car.position);
          this.train.leadYaw = car.rotation.y;
        }
      });
    }

    // Drive Puddle Post 3-Slot Cargo Boat!
    if (this.boat.piloted) {
      const spd = 11.5;
      this.boat.vx += (moveX * spd - this.boat.vx) * (1 - Math.exp(-3.5 * dt));
      this.boat.vz += (moveZ * spd - this.boat.vz) * (1 - Math.exp(-3.5 * dt));
      if (Math.hypot(moveX, moveZ) > 0.08) {
        const des = Math.atan2(moveX, moveZ);
        let diff = des - this.boat.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.boat.yaw += diff * (1 - Math.exp(-4.5 * dt));
      }
      const nx = Math.max(-86, Math.min(86, this.boat.x + this.boat.vx * dt));
      const nz = Math.max(-92, Math.min(-19, this.boat.z + this.boat.vz * dt));
      // Keep boat in open water (avoid grounding on land!)
      if (getTerrainHeight(nx, nz) < 0.25) {
        this.boat.x = nx;
        this.boat.z = nz;
      }
      seal.x = this.boat.x + Math.sin(this.boat.yaw) * 0.3;
      seal.z = this.boat.z + Math.cos(this.boat.yaw) * 0.3;
      seal.y = 0.65;
      seal.yaw = this.boat.yaw;
      seal.grounded = true;
      seal.inWater = false;
    } else {
      this.boat.vx *= Math.exp(-4 * dt);
      this.boat.vz *= Math.exp(-4 * dt);
    }
    this.boat.root.position.set(this.boat.x, Math.sin(time * 2.1) * 0.07, this.boat.z);
    this.boat.root.rotation.y = this.boat.yaw;
    this.boat.root.rotation.z = Math.sin(time * 1.8) * 0.035;

    // Steaming Hot Spring & Snow Peak Bell Gates!
    this.steamPuffs.forEach((s) => {
      const cyc = ((time * 0.4 + s.phase) % 1 + 1) % 1;
      s.mesh.position.y = s.baseY + cyc * 2.6;
      s.mesh.position.x = s.baseX + Math.sin(time * 1.6 + s.phase) * 0.35;
      s.mesh.scaling.setAll(0.7 + cyc * 1.2);
    });

    this.bellGates.forEach((g) => {
      if (g.cooldown > 0) g.cooldown = Math.max(0, g.cooldown - dt);
      if (g.cooldown <= 0 && Math.hypot(seal.x - g.x, seal.z - g.z) < 2.6) {
        g.cooldown = 2.5;
        onBellGate();
      }
      g.bell.rotation.z = g.cooldown > 1.3 ? Math.sin(time * 28) * 0.45 : 0;
    });

    // Drifting clouds, pulsing doorway rings, NPC animations
    this.skyClouds.forEach((c) => {
      c.node.position.x += c.speed * dt;
      if (c.node.position.x > 110) c.node.position.x = -110;
    });
    this.doorRings.forEach((r, i) => {
      const sc = 0.94 + Math.sin(time * 3.6 + i) * 0.08;
      r.scaling.set(sc, 1, sc);
    });
    this.npcSeals.forEach((s) => s.updateAnimation(dt, time, 0, false, 0));
    this.npcCats.forEach((c) => c.updateAnimation(dt, time, 0));

    // Floating Waypoint Beacon!
    const target = this.getActiveBeaconTarget();
    if (target) {
      this.beaconGroup.setEnabled(true);
      const ty = Math.max(0.5, getTerrainHeight(target.x, target.z));
      this.beaconGroup.position.set(target.x, ty + 4.8 + Math.sin(time * 3.5) * 0.4, target.z);
      this.beaconGroup.rotation.y = time * 2.2;
    } else {
      this.beaconGroup.setEnabled(false);
    }

    // 3D Rain / Snowfall Weather Particles around P1!
    const weather = this.economy.state.weather;
    const activeWeather = weather === 'Rain' || weather === 'Snow';
    this.weatherDrops.forEach((d, i) => {
      d.setEnabled(activeWeather);
      if (!activeWeather) return;
      const spd = weather === 'Rain' ? 22 : 3.2;
      d.scaling.set(weather === 'Snow' ? 1.8 : 0.7, weather === 'Snow' ? 0.35 : 1.5, weather === 'Snow' ? 1.8 : 0.7);
      const cyc = ((time * (spd / 14) + i * 0.137) % 1 + 1) % 1;
      const ang = i * 2.39996;
      const rad = 2 + (i % 15) * 1.4;
      d.position.set(
        seal.x + Math.cos(ang) * rad + (weather === 'Snow' ? Math.sin(time * 2 + i) * 0.9 : 0),
        seal.y + 13 - cyc * 14,
        seal.z + Math.sin(ang) * rad
      );
    });
  }
}
