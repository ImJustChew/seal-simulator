import {
  Color3,
  Curve3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  PhysicsAggregate,
  PhysicsShapeType,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  TransformNode,
  Vector3,
} from '@babylonjs/core';
import { CROP_TYPES } from '../data/catalog.ts';
import type { EconomyManager } from '../systems/economy.ts';
import type { TimeOfDaySystem } from '../systems/timeOfDay.ts';
import { CollisionWorld } from '../systems/collisions.ts';
import { getBeachBallTex, getSoilTex, getStoneWallTex, getWaterCausticsTex, getWoodPlankTex, makePBRMat } from './textures.ts';
import {
  BuildingOpts,
  createClockTower,
  createCoastalBoulder,
  createFloweringBush,
  createLampPost,
  createParkBench,
  createPuddlePostBoat,
  createSculptedTree,
  createSealFountain,
  createStoneArchBridge,
  createTimberBuilding,
  createWaterBusStation,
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
  public readonly collisions: CollisionWorld;
  public readonly doorways: DoorPortal[];
  public readonly landmarks: Record<string, LandmarkPoint>;

  // Interactive world actors
  public readonly boat = {
    x: 10.5,
    z: -37.5,
    vx: 0,
    vz: 0,
    yaw: -0.35,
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
    t: 0.12,
    speed: 0.013,
    riding: false,
    leadPos: new Vector3(),
    leadYaw: 0,
    cars: [] as TransformNode[],
    curvePoints: [] as Vector3[],
  };

  // Unobstructed Ski Lift & 8 Downhill Bell Gates on MASSIVE +56m Snow Peak Mountain!
  public readonly skiLiftBase = new Vector3(58, getTerrainHeight(58, 36), 36);
  public readonly skiSummit = new Vector3(120, getTerrainHeight(120, 128) + 0.2, 128);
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
    this.collisions = new CollisionWorld();

    // 1. GRAND 380x380 SCULPTED TERRAIN + CANAL + +56m SNOW PEAK + HAVOK MESH COLLIDER!
    const { terrainMesh } = buildWorldTerrain(scene);
    terrainMesh.parent = this.root;

    // 2. SEAMLESS SHIMMERING INFINITE HARBOR BAY & CANAL OCEAN SURFACE!
    this.waterTex = getWaterCausticsTex(scene, 42, 42);
    const waterMat = new StandardMaterial('ocean_mat', scene);
    waterMat.diffuseTexture = this.waterTex;
    waterMat.specularColor = new Color3(0.45, 0.55, 0.62);
    waterMat.specularPower = 54;
    waterMat.alpha = 0.86;
    this.waterMesh = MeshBuilder.CreateGround('ocean_water', { width: 640, height: 640 }, scene);
    this.waterMesh.position.y = 0.0;
    this.waterMesh.material = waterMat;
    this.waterMesh.receiveShadows = true;
    this.waterMesh.parent = this.root;

    // 3. LANDMARKS & 6 OPEN WALK-IN DOORWAYS (Faithful to Page 1 Concept Art!)
    this.landmarks = {
      post_office: { key: 'post_office', label: 'Post Office Central', x: 0, z: 22.4 },
      town_hall: { key: 'town_hall', label: 'Town Hall & Bakery', x: -29, z: 13.5 },
      cottage: { key: 'cottage', label: 'Your Cozy Cottage', x: -67, z: 12.6 },
      farm_beds: { key: 'farm_beds', label: 'Cottage Lane Farm', x: -60, z: -5.5 },
      farm_gate: { key: 'farm_gate', label: 'West Pier', x: -14, z: -29 },
      clock_pier: { key: 'clock_pier', label: 'Water Bus Pier', x: 0, z: -33 },
      sushi_counter: { key: 'sushi_counter', label: 'Flipper Sushi Counter', x: 28, z: 13.6 },
      tailor_shop: { key: 'tailor_shop', label: 'Button & Flipper Tailor', x: 28.5, z: -5.8 },
      noodle_house: { key: 'noodle_house', label: 'Whisker Noodle House', x: 64, z: -7.2 },
      bath_lane: { key: 'bath_lane', label: 'Bath Lane Canal', x: 59, z: 12 },
      seabreeze_park: { key: 'seabreeze_park', label: 'Seabreeze Park', x: 72, z: -45 },
      cinema_dock: { key: 'cinema_dock', label: 'Floating Cinema Dock', x: -28, z: -34 },
      lighthouse: { key: 'lighthouse', label: 'Harbor Lighthouse', x: -24, z: 82 },
      hot_spring: { key: 'hot_spring', label: 'Snow Peak Hot Spring Inn', x: 110, z: 62 },
      button_island: { key: 'button_island', label: 'Button Island Tea Room', x: 28, z: -80 },
    };

    this.doorways = [
      { id: 'cottage', name: 'Your Cozy Cottage', x: -67, z: 12.4, exitYaw: Math.PI },
      { id: 'post_office', name: 'Post Office Central', x: 0, z: 22.4, exitYaw: Math.PI },
      { id: 'sushi', name: 'Flipper Sushi Counter', x: 28, z: 13.6, exitYaw: Math.PI },
      { id: 'tailor', name: 'Button & Flipper Tailor', x: 28.5, z: -5.8, exitYaw: Math.PI },
      { id: 'noodle_house', name: 'Whisker Noodle House', x: 64, z: -7.2, exitYaw: Math.PI },
      { id: 'island_hut', name: 'Button Island Tea Room', x: 28, z: -80.4, exitYaw: 0 },
    ];

    // Helpers for ground placement + automatic solid collision registration!
    const placeOnGround = (node: TransformNode, x: number, z: number, rotY = 0, yOff = 0) => {
      node.position.set(x, getTerrainHeight(x, z) + yOff, z);
      node.rotation.y = rotY;
      node.parent = this.root;
    };

    const placeBuilding = (opts: BuildingOpts, x: number, z: number, rotY = 0) => {
      const b = createTimberBuilding(scene, opts, tod, shadowGen);
      const gy = getTerrainHeight(x, z);
      b.position.set(x, gy, z);
      b.rotation.y = rotY;
      b.parent = this.root;
      // Solid building footprint collider (prevents walking through ANY building wall!)
      this.collisions.addBox(x, z, opts.width + 0.55, opts.depth + 0.55, rotY, gy - 2, gy + opts.height + opts.ridgeHeight + 3, opts.name);
      return b;
    };

    // =========================================================
    // DISTRICT A: GRAND CLOCK SQUARE HUB (Post Office, Clock Tower, Seal Fountain, Library, Bakery, Photo Studio)
    // =========================================================
    const postOffice = placeBuilding(
      {
        name: 'post_office_bldg',
        width: 15.5,
        height: 6.8,
        depth: 8.2,
        ridgeHeight: 3.8,
        wallHex: '#fff5e4',
        shingle: ['#c8564c', '#a03b32', '#df7268'],
        shutterHex: '#4f828a',
        awningHex: '#c8564c',
        stories: 2,
      },
      0,
      28.0
    );

    // Iconic Giant Folded Envelope Crest + Twin Roof Flags on Grand Post Office!
    const envTrim = MeshBuilder.CreateBox('po_env_tr', { width: 5.4, height: 3.3, depth: 0.28 }, scene);
    envTrim.position.set(0, 10.6, -4.2);
    envTrim.material = makePBRMat(scene, 'po_env_trm', '#c8564c');
    envTrim.parent = postOffice;
    const envBox = MeshBuilder.CreateBox('po_env', { width: 5.0, height: 2.95, depth: 0.34 }, scene);
    envBox.position.set(0, 10.6, -4.32);
    envBox.material = makePBRMat(scene, 'po_env_m', '#fffaf0');
    envBox.parent = postOffice;
    const envWax = MeshBuilder.CreateCylinder('po_wax', { diameter: 1.05, height: 0.2, tessellation: 20 }, scene);
    envWax.rotation.x = Math.PI / 2;
    envWax.position.set(0, 10.45, -4.52);
    envWax.material = makePBRMat(scene, 'po_wax_m', '#d94842', 0.3);
    envWax.parent = postOffice;
    for (const fx of [-5.4, 5.4]) {
      const pole = MeshBuilder.CreateCylinder(`po_fp_${fx}`, { diameter: 0.14, height: 3.0 }, scene);
      pole.position.set(fx, 11.4, -2.0);
      pole.material = makePBRMat(scene, `po_fpm_${fx}`, '#e2b857', 0.3);
      pole.parent = postOffice;
      const flag = MeshBuilder.CreateBox(`po_fl_${fx}`, { width: 1.6, height: 0.95, depth: 0.08 }, scene);
      flag.position.set(fx + 0.82, 12.35, -2.0);
      flag.material = makePBRMat(scene, `po_flm_${fx}`, fx < 0 ? '#f2c44e' : '#d9534f');
      flag.parent = postOffice;
    }

    // Grand Stone Clock Tower standing tall behind the Seal Fountain!
    const clockTower = createClockTower(scene, tod, shadowGen);
    const ctY = getTerrainHeight(0, 14.2);
    placeOnGround(clockTower, 0, 14.2);
    this.collisions.addBox(0, 14.2, 3.3, 3.3, 0, ctY - 1, ctY + 12, 'clock_tower');

    // Tiered Clock Square Seal Fountain!
    const fBuilt = createSealFountain(scene, shadowGen);
    this.fountainDroplets = fBuilt.droplets;
    const fY = getTerrainHeight(0, 3.5);
    placeOnGround(fBuilt.root, 0, 3.5);
    this.collisions.addCircle(0, 3.5, 2.45, fY - 1, fY + 3.5, 'seal_fountain');

    // Flanking Multi-Story Town Bowl Row (Left: Library + Town Hall/Bakery; Right: Photo Studio + Sushi + Tailor!)
    placeBuilding(
      {
        name: 'harbor_library',
        width: 9.2,
        height: 5.8,
        depth: 6.2,
        ridgeHeight: 2.8,
        wallHex: '#f7eedc',
        shingle: ['#567d8f', '#3d5e6e', '#7098ab'],
        shutterHex: '#c97e4a',
        awningHex: '#567d8f',
        stories: 2,
      },
      -17.0,
      24.5,
      -0.16
    );

    placeBuilding(
      {
        name: 'town_hall_bakery',
        width: 8.8,
        height: 4.8,
        depth: 6.0,
        ridgeHeight: 2.5,
        wallHex: '#fff3e0',
        shingle: ['#cf6b58', '#a84f3e', '#e58673'],
        shutterHex: '#63937e',
        awningHex: '#cf6b58',
        stories: 1,
      },
      -29.0,
      18.0,
      -0.32
    );

    // Harbor Photo Studio with Giant Retro Camera Lens Facade!
    const photoStudio = placeBuilding(
      {
        name: 'photo_studio',
        width: 8.4,
        height: 5.4,
        depth: 6.0,
        ridgeHeight: 2.4,
        wallHex: '#f9f1e4',
        shingle: ['#5a6875', '#424e59', '#748494'],
        shutterHex: '#e67d6a',
        awningHex: '#d96e7a',
        stories: 2,
      },
      16.0,
      24.2,
      0.16
    );
    const camLensRim = MeshBuilder.CreateCylinder('ps_lens_r', { diameter: 2.2, height: 0.75, tessellation: 22 }, scene);
    camLensRim.rotation.x = Math.PI / 2;
    camLensRim.position.set(0, 6.2, -3.2);
    camLensRim.material = makePBRMat(scene, 'ps_lrm', '#3c454f', 0.4);
    camLensRim.parent = photoStudio;
    const camLensGlass = MeshBuilder.CreateCylinder('ps_lens_g', { diameter: 1.55, height: 0.82, tessellation: 20 }, scene);
    camLensGlass.rotation.x = Math.PI / 2;
    camLensGlass.position.set(0, 6.2, -3.24);
    camLensGlass.material = makePBRMat(scene, 'ps_lgm', '#5baec9', 0.15);
    camLensGlass.parent = photoStudio;

    // Flipper Sushi Counter with Giant Salmon Nigiri Roof Emblem!
    const sushiShop = placeBuilding(
      {
        name: 'sushi_bldg',
        width: 9.2,
        height: 4.5,
        depth: 6.2,
        ridgeHeight: 2.4,
        wallHex: '#fff4e0',
        shingle: ['#427d87', '#2d5c66', '#5e9aa4'],
        shutterHex: '#d87a62',
        awningHex: '#427d87',
        stories: 1,
      },
      28.0,
      18.2,
      0.24
    );
    const sRice = MeshBuilder.CreateBox('sr_r', { width: 3.4, height: 1.05, depth: 1.5 }, scene);
    sRice.position.set(0, 6.8, -2.5);
    sRice.material = makePBRMat(scene, 'sr_rm', '#ffffff');
    sRice.parent = sushiShop;
    const sSal = MeshBuilder.CreateBox('sr_s', { width: 3.8, height: 0.5, depth: 1.65 }, scene);
    sSal.position.set(0, 7.42, -2.5);
    sSal.material = makePBRMat(scene, 'sr_sm', '#f28260');
    sSal.parent = sushiShop;

    // Button & Flipper Tailor Shop (cleanly clear of the Stone Arch Canal Bridge abutment!)
    placeBuilding(
      {
        name: 'tailor_bldg',
        width: 7.8,
        height: 4.4,
        depth: 5.6,
        ridgeHeight: 2.3,
        wallHex: '#fef2e8',
        shingle: ['#729c7e', '#557d62', '#8db899'],
        shutterHex: '#e88b73',
        awningHex: '#e87b64',
        stories: 1,
      },
      28.5,
      -1.5,
      0.0
    );

    // Cozy Clock Square Benches, Hedges & Festive Bunting!
    const benchSpots: [number, number, number][] = [
      [-9.5, 3.5, Math.PI / 2],
      [9.5, 3.5, -Math.PI / 2],
      [-8.5, 13.5, 0.3],
      [8.5, 13.5, -0.3],
      [-12, -8, 0],
      [12, -8, 0],
      [22, -2, 0],
      [-26, 2, 0],
    ];
    benchSpots.forEach(([bx, bz, rot]) => {
      const b = createParkBench(scene, shadowGen);
      const by = getTerrainHeight(bx, bz);
      placeOnGround(b, bx, bz, rot);
      this.collisions.addBox(bx, bz, 2.05, 0.72, rot, by - 0.5, by + 1.0, 'bench');
    });

    const bushSpots: [number, number, boolean][] = [
      [-9.4, 23.6, true],
      [9.4, 23.6, true],
      [-23.5, 20.5, true],
      [22.0, 20.0, true],
      [-15, -4, true],
      [15, -4, true],
      [-50, 8, true],
      [54, 14, true],
      [66, 12, true],
    ];
    bushSpots.forEach(([bx, bz, fl]) => {
      const bu = createFloweringBush(scene, fl);
      const by = getTerrainHeight(bx, bz);
      placeOnGround(bu, bx, bz);
      this.collisions.addCircle(bx, bz, 0.65, by - 0.5, by + 1.0, 'bush');
    });

    // Festive Harbor Town Bunting Strings across Clock Square!
    const buntingCols = ['#e86d5c', '#f4c54f', '#5ca9bd', '#84ba8f', '#f49cb2'];
    const addBunting = (ax: number, az: number, bx: number, bz: number) => {
      const ay = getTerrainHeight(ax, az) + 4.0;
      const by = getTerrainHeight(bx, bz) + 4.0;
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const fx = ax + (bx - ax) * t;
        const fz = az + (bz - az) * t;
        const fy = ay + (by - ay) * t - Math.sin(t * Math.PI) * 1.1;
        const flag = MeshBuilder.CreateCylinder(`bunt_${ax}_${i}`, { diameterTop: 0.45, diameterBottom: 0.02, height: 0.48, tessellation: 3 }, scene);
        flag.position.set(fx, fy - 0.24, fz);
        flag.scaling.set(1, 1, 0.25);
        flag.material = makePBRMat(scene, `bm_${ax}_${i}`, buntingCols[i % buntingCols.length]);
        flag.parent = this.root;
      }
    };
    addBunting(-14, 10, 14, 10);
    addBunting(-12, -5, 12, -5);

    // =========================================================
    // DISTRICT B: WEST — COTTAGE LANE, CARPENTER WORKSHOP, GLASS GREENHOUSE & FARM!
    // =========================================================
    placeBuilding(
      {
        name: 'carpenter_workshop',
        width: 8.4,
        height: 4.4,
        depth: 5.8,
        ridgeHeight: 2.3,
        wallHex: '#f0dfca',
        shingle: ['#8a5f42', '#69462f', '#a67758'],
        shutterHex: '#5c8a72',
        awningHex: '#8a5f42',
        stories: 1,
      },
      -42.0,
      16.0,
      -0.12
    );

    // Gleaming Glass Conservatory Greenhouse (Permanent cozy structure; unlocked plots fill inside!)
    const gh = new TransformNode('glass_greenhouse', scene);
    const ghW = 8.4;
    const ghD = 6.4;
    const ghFrame = makePBRMat(scene, 'gh_fr', '#f4f0e4');
    const ghGlassMat = makePBRMat(scene, 'gh_gl', '#c8f0ff', 0.12);
    ghGlassMat.alpha = 0.42;
    const ghBase = MeshBuilder.CreateBox('gh_bs', { width: ghW, height: 0.9, depth: ghD }, scene);
    ghBase.position.y = 0.45;
    ghBase.material = makePBRMat(scene, 'gh_bm', '#c9bfb0');
    ghBase.parent = gh;
    const ghBody = MeshBuilder.CreateBox('gh_bd', { width: ghW - 0.2, height: 3.1, depth: ghD - 0.2 }, scene);
    ghBody.position.y = 2.45;
    ghBody.material = ghGlassMat;
    ghBody.parent = gh;
    const ghArch = MeshBuilder.CreateCylinder('gh_ar', { diameter: ghW - 0.2, height: ghD - 0.2, tessellation: 16, arc: 0.5 }, scene);
    ghArch.rotation.x = Math.PI / 2;
    ghArch.position.y = 4.0;
    ghArch.material = ghGlassMat;
    ghArch.parent = gh;
    for (const sx of [-ghW / 2, 0, ghW / 2]) {
      const rib = MeshBuilder.CreateBox(`gh_rb_${sx}`, { width: 0.16, height: 3.2, depth: ghD + 0.1 }, scene);
      rib.position.set(sx, 2.45, 0);
      rib.material = ghFrame;
      rib.parent = gh;
    }
    const ghY = getTerrainHeight(-54.5, 15.0);
    placeOnGround(gh, -54.5, 15.0);
    this.collisions.addBox(-54.5, 15.0, ghW + 0.4, ghD + 0.4, 0, ghY - 1, ghY + 7, 'greenhouse');
    this.projectMeshes.greenhouse = new TransformNode('proj_greenhouse_interior', scene);
    for (let p = 0; p < 6; p++) {
      const plant = createFloweringBush(scene, true);
      plant.position.set(-2.4 + (p % 3) * 2.4, 0.9, -1.3 + Math.floor(p / 3) * 2.6);
      plant.parent = this.projectMeshes.greenhouse;
    }
    placeOnGround(this.projectMeshes.greenhouse, -54.5, 15.0);

    // Your Cozy 2-Story Cottage!
    placeBuilding(
      {
        name: 'player_cottage',
        width: 8.6,
        height: 4.8,
        depth: 6.0,
        ridgeHeight: 2.5,
        wallHex: '#fff7e8',
        shingle: ['#6f9fbf', '#507d9e', '#8dbad8'],
        shutterHex: '#f2c563',
        awningHex: '#84ad8f',
        stories: 2,
      },
      -67.0,
      17.0
    );

    // Coastal West Cliff Cottage
    placeBuilding(
      {
        name: 'west_cliff_cottage',
        width: 7.4,
        height: 4.0,
        depth: 5.4,
        ridgeHeight: 2.1,
        wallHex: '#fceee4',
        shingle: ['#7aa3b8', '#5b8296', '#99bed1'],
        shutterHex: '#e67b64',
        awningHex: '#7aa3b8',
        stories: 1,
      },
      -73.0,
      -8.0,
      0.28
    );

    // 6 Generous Raised Farm Beds in Cottage Lane!
    const soilTex = getSoilTex(scene);
    const bedFrameMat = new StandardMaterial('bed_frame_m', scene);
    bedFrameMat.diffuseTexture = getWoodPlankTex(scene, '#b88352', 1, 1);
    for (let i = 0; i < 6; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const bx = -66 + col * 4.8;
      const bz = -2.5 - row * 4.2;
      const by = getTerrainHeight(bx, bz);

      const bedNode = new TransformNode(`farm_bed_${i}`, scene);
      bedNode.position.set(bx, by, bz);
      bedNode.parent = this.root;

      const fr = MeshBuilder.CreateBox(`fb_fr_${i}`, { width: 3.4, height: 0.34, depth: 2.6 }, scene);
      fr.position.y = 0.17;
      fr.material = bedFrameMat;
      fr.parent = bedNode;

      const sMat = new StandardMaterial(`soil_m_${i}`, scene);
      sMat.diffuseTexture = soilTex;
      sMat.specularColor.set(0.04, 0.04, 0.04);
      const soil = MeshBuilder.CreateBox(`fb_s_${i}`, { width: 2.95, height: 0.26, depth: 2.15 }, scene);
      soil.position.y = 0.22;
      soil.material = sMat;
      soil.parent = bedNode;

      const holder = new TransformNode(`fb_h_${i}`, scene);
      holder.position.y = 0.35;
      holder.parent = bedNode;

      this.farmBedPositions.push({ idx: i, x: bx, z: bz, holder, soilMat: sMat });
    }
    this.refreshFarmVisuals();

    // =========================================================
    // DISTRICT C: HARBOR CANAL STONE ARCH BRIDGE & BATH LANE!
    // =========================================================
    const canalBridge = createStoneArchBridge(scene, 19.0, 5.8, 2.4, shadowGen);
    canalBridge.position.set(45.0, 5.2, 6.0);
    canalBridge.parent = this.root;
    // Walkable arch bridge surface + solid stone side parapets!
    this.collisions.addArchBridgeX(45.0, 6.0, 20.5, 5.2, 5.2, 2.4, 0);
    this.collisions.addBox(45.0, 6.0 + 2.85, 19.0, 0.55, 0, 4.5, 10.0, 'bridge_wall_n');
    this.collisions.addBox(45.0, 6.0 - 2.85, 19.0, 0.55, 0, 4.5, 10.0, 'bridge_wall_s');

    // Bath Lane Buildings (East of Canal: Rainy-Day Laundry, Bath Goods Workshop, Whisker Noodle House!)
    placeBuilding(
      {
        name: 'rainy_day_laundry',
        width: 8.4,
        height: 4.8,
        depth: 5.8,
        ridgeHeight: 2.3,
        wallHex: '#f6f2e8',
        shingle: ['#5f8da8', '#446d87', '#7aa9c4'],
        shutterHex: '#8eb89c',
        awningHex: '#5f8da8',
        stories: 2,
      },
      59.0,
      18.0
    );

    placeBuilding(
      {
        name: 'bath_goods_workshop',
        width: 8.2,
        height: 4.8,
        depth: 5.8,
        ridgeHeight: 2.4,
        wallHex: '#fef4e4',
        shingle: ['#5d8aa8', '#426b87', '#7ca7c4'],
        shutterHex: '#f2c563',
        awningHex: '#e6b253',
        stories: 2,
      },
      72.0,
      16.0,
      0.14
    );

    placeBuilding(
      {
        name: 'noodle_bldg',
        width: 8.6,
        height: 4.4,
        depth: 5.8,
        ridgeHeight: 2.2,
        wallHex: '#f8edd8',
        shingle: ['#9a5b47', '#784231', '#b8745e'],
        shutterHex: '#e6b253',
        awningHex: '#c95f56',
        stories: 1,
      },
      64.0,
      -2.8
    );

    // =========================================================
    // DISTRICT D: WATERFRONT — WATER BUS STATION, 3 WALKABLE TIMBER PIERS, FLOATING CINEMA & CRESCENT POOL!
    // =========================================================
    const wbStation = createWaterBusStation(scene, tod, shadowGen);
    const wbY = getTerrainHeight(0, -19.2);
    placeOnGround(wbStation, 0, -19.2);
    // Solid side pillar colliders only — center hall stays wide open to walk straight through onto the ferry pier!
    this.collisions.addBox(-3.6, -19.2, 1.7, 4.9, 0, wbY - 1, wbY + 6, 'wbs_pillar_w');
    this.collisions.addBox(3.6, -19.2, 1.7, 4.9, 0, wbY - 1, wbY + 6, 'wbs_pillar_e');

    const pierMat = new StandardMaterial('pier_wood_m', scene);
    pierMat.diffuseTexture = getWoodPlankTex(scene, '#c99765', 3, 4);
    pierMat.specularColor.set(0.06, 0.06, 0.06);
    const pilingMat = makePBRMat(scene, 'piling_m', '#6e4e35');

    const buildPier = (name: string, x: number, z: number, w: number, len: number, deckY = 1.85, topY = 5.2) => {
      const p = new TransformNode(name, scene);
      p.position.set(x, 0, z);
      p.parent = this.root;
      const deck = MeshBuilder.CreateBox(`${name}_d`, { width: w, height: 0.3, depth: len }, scene);
      deck.position.y = deckY - 0.15;
      deck.material = pierMat;
      deck.receiveShadows = true;
      deck.parent = p;
      shadowGen.addShadowCaster(deck);
      new PhysicsAggregate(deck, PhysicsShapeType.BOX, { mass: 0, friction: 0.5 }, scene);
      this.collisions.addFlatDeck(x, z, w, len, deckY);

      for (const px of [-w / 2 + 0.4, w / 2 - 0.4]) {
        for (const pz of [-len / 2 + 0.6, 0, len / 2 - 0.6]) {
          const post = MeshBuilder.CreateCylinder(`${name}_p_${px}_${pz}`, { diameter: 0.36, height: deckY + 3.2 }, scene);
          post.position.set(px, deckY * 0.5 - 0.6, pz);
          post.material = pilingMat;
          post.parent = p;
        }
      }

      // Smooth walkable wooden ramp descending from coastal plateau (+topY) onto pier (+deckY)!
      const rampDepth = 7.8;
      const rampMidZ = z + len * 0.5 + rampDepth * 0.5 - 0.3;
      const rise = topY - deckY;
      const rampLen = Math.hypot(rampDepth, rise);
      const ramp = MeshBuilder.CreateBox(`${name}_r`, { width: w * 0.88, height: 0.26, depth: rampLen }, scene);
      ramp.position.set(0, (topY + deckY) * 0.5 - 0.12, len * 0.5 + rampDepth * 0.5 - 0.3);
      ramp.rotation.x = -Math.atan2(rise, rampDepth);
      ramp.material = pierMat;
      ramp.receiveShadows = true;
      ramp.parent = p;
      new PhysicsAggregate(ramp, PhysicsShapeType.BOX, { mass: 0, friction: 0.5 }, scene);
      this.collisions.addRampZ(x, rampMidZ, w * 0.92, rampDepth + 0.6, deckY, topY);
    };

    buildPier('clock_square_pier', 0, -33.0, 8.2, 16.0);
    buildPier('west_transfer_pier', -14.0, -29.5, 5.6, 10.0);
    buildPier('east_transfer_pier', 14.0, -29.5, 5.6, 10.0);

    // Coastal Cliff Rock Outcrops along Harbor Seawall, Crescent Pool & Button Island!
    const cliffRocks: [number, number, number][] = [
      [-26, -21, 3.6],
      [-35, -22, 4.2],
      [-43, -24, 3.8],
      [-64, -24, 4.4],
      [-70, -32, 3.8],
      [25, -21, 3.5],
      [34, -22, 3.8],
      [54, -23, 3.6],
      [56, -34, 4.0],
      [94, -44, 4.5],
      [12, -88, 3.2],
      [34, -92, 3.5],
      [46, -84, 3.6],
    ];
    cliffRocks.forEach(([rx, rz, rad]) => {
      const rock = createCoastalBoulder(scene, rad, shadowGen);
      const ry = Math.max(-0.6, getTerrainHeight(rx, rz));
      rock.position.set(rx, ry + rad * 0.35, rz);
      rock.parent = this.root;
      this.collisions.addCircle(rx, rz, rad * 0.92, ry - 2, ry + rad * 1.4, 'cliff_rock');
    });

    // Crescent Seawater Pool (-54, 0.6, -36) + Walkable Wooden Cliff Stairs down to Pool!
    const poolWall = MeshBuilder.CreateTorus('sea_pool_w', { diameter: 18.0, thickness: 2.0, tessellation: 30 }, scene);
    poolWall.position.set(-54, 0.7, -36);
    const spMat = new StandardMaterial('sp_m', scene);
    spMat.diffuseTexture = getStoneWallTex(scene, 8, 1);
    poolWall.material = spMat;
    poolWall.receiveShadows = true;
    poolWall.parent = this.root;
    // Wooden stairs descending from West Cliff (-54, -19, +5.2m) down to Crescent Pool (-54, -27, +1.5m)!
    buildPier('pool_steps_dock', -54, -27.5, 4.6, 4.0, 1.6, 5.2);

    // Floating Cinema Dock (-28, 0.25, -36) with Giant Moonlit Seal Movie Screen & Rowboats!
    const cinema = new TransformNode('floating_cinema', scene);
    cinema.position.set(-28, 0.25, -36);
    cinema.parent = this.root;
    const barge = MeshBuilder.CreateBox('cin_b', { width: 13.0, height: 0.55, depth: 6.4 }, scene);
    barge.material = pierMat;
    barge.receiveShadows = true;
    barge.parent = cinema;
    this.collisions.addFlatDeck(-28, -36, 13.0, 6.4, 0.55);

    const scrFr = MeshBuilder.CreateBox('cin_fr', { width: 10.2, height: 5.8, depth: 0.45 }, scene);
    scrFr.position.set(0, 3.6, 1.9);
    scrFr.material = makePBRMat(scene, 'cfr_m', '#4a372a');
    scrFr.parent = cinema;
    this.collisions.addBox(-28, -34.1, 10.4, 0.7, 0, 0, 7, 'cinema_screen');

    const scrTex = new DynamicTexture('cinema_art', 512, scene, true);
    const sctx = scrTex.getContext() as unknown as CanvasRenderingContext2D;
    const sgrad = sctx.createLinearGradient(0, 0, 0, 512);
    sgrad.addColorStop(0, '#2e3a6e');
    sgrad.addColorStop(0.6, '#645c96');
    sgrad.addColorStop(1, '#c98a7c');
    sctx.fillStyle = sgrad;
    sctx.fillRect(0, 0, 512, 512);
    sctx.fillStyle = '#fff5cf';
    sctx.beginPath();
    sctx.arc(256, 225, 115, 0, Math.PI * 2);
    sctx.fill();
    sctx.fillStyle = '#333b66';
    sctx.beginPath();
    sctx.ellipse(256, 320, 82, 46, -0.1, 0, Math.PI * 2);
    sctx.fill();
    sctx.beginPath();
    sctx.arc(298, 250, 34, 0, Math.PI * 2);
    sctx.fill();
    scrTex.update(true);
    const scrGlow = MeshBuilder.CreatePlane('cin_scr', { width: 9.5, height: 5.1 }, scene);
    scrGlow.position.set(0, 3.6, 1.65);
    const scrMat = new StandardMaterial('cscr_m', scene);
    scrMat.emissiveTexture = scrTex;
    scrMat.disableLighting = true;
    scrGlow.material = scrMat;
    scrGlow.parent = cinema;

    // =========================================================
    // DISTRICT E: MASSIVE UNOBSTRUCTED SNOW PEAK SKI MOUNTAIN (+56m!) & HEADLAND LIGHTHOUSE (+28m!)
    // =========================================================
    // Summit Warm Hut (cleanly BEHIND summit launch gate at 132, 138!)
    placeBuilding(
      {
        name: 'summit_warm_hut',
        width: 7.4,
        height: 3.6,
        depth: 5.2,
        ridgeHeight: 2.2,
        wallHex: '#f4e4ce',
        shingle: ['#586c82', '#405163', '#eef4fa'],
        shutterHex: '#c95f56',
        awningHex: '#c95f56',
        stories: 1,
      },
      132.0,
      138.0,
      -0.75
    );

    // Grand 2-Story Snow Peak Hot Spring Inn (cleanly 36m EAST of ski piste at 114, 68!)
    placeBuilding(
      {
        name: 'snow_peak_inn',
        width: 12.2,
        height: 5.4,
        depth: 7.4,
        ridgeHeight: 3.0,
        wallHex: '#f5e7d0',
        shingle: ['#485461', '#323c47', '#dce8f2'],
        shutterHex: '#c95f56',
        awningHex: '#52888c',
        stories: 2,
      },
      114.0,
      71.0,
      -0.35
    );

    // Steaming Outdoor Stone Rock Hot Spring Pools beside Snow Peak Inn!
    const onsenWater = MeshBuilder.CreateCylinder('onsen_w', { diameter: 8.6, height: 0.34, tessellation: 26 }, scene);
    const owMat = makePBRMat(scene, 'ow_m', '#8ce3e3', 0.15);
    owMat.emissiveColor = new Color3(0.15, 0.35, 0.38);
    onsenWater.material = owMat;
    placeOnGround(onsenWater, 108, 61, 0, 0.16);

    const steamMat = new StandardMaterial('steam_m', scene);
    steamMat.diffuseColor = Color3.White();
    steamMat.alpha = 0.34;
    for (let i = 0; i < 8; i++) {
      const sp = MeshBuilder.CreateSphere(`st_${i}`, { diameter: 1.15 }, scene);
      const bx = 105.5 + (i % 4) * 1.65;
      const bz = 59.5 + Math.floor(i / 4) * 2.4;
      const by = getTerrainHeight(bx, bz) + 0.7;
      sp.position.set(bx, by, bz);
      sp.material = steamMat;
      sp.parent = this.root;
      this.steamPuffs.push({ mesh: sp, baseX: bx, baseY: by, phase: i * 0.9 });
    }

    // 8 RINGING DOWNHILL SKI BELL GATES + RED SKI SAFETY FENCES DOWN THE 100% UNOBSTRUCTED SKI PISTE!
    const gateSpots: [number, number][] = [
      [115, 122],
      [107, 112],
      [99, 101],
      [91, 90],
      [84, 79],
      [78, 67],
      [73, 55],
      [68, 43],
    ];
    const poleRed = makePBRMat(scene, 'gate_red', '#d6564c');
    const bellGold = makePBRMat(scene, 'gate_gold', '#f2c44e', 0.25);
    gateSpots.forEach(([gx, gz], idx) => {
      const gy = getTerrainHeight(gx, gz);
      const gg = new TransformNode(`ski_gate_${idx}`, scene);
      gg.position.set(gx, gy, gz);
      gg.rotation.y = 0.58;
      gg.parent = this.root;

      for (const sx of [-3.6, 3.6]) {
        const p = MeshBuilder.CreateCylinder(`gp_${idx}_${sx}`, { diameter: 0.28, height: 4.4 }, scene);
        p.position.set(sx, 2.2, 0);
        p.material = poleRed;
        p.parent = gg;
      }
      const bar = MeshBuilder.CreateCylinder(`gb_${idx}`, { diameter: 0.2, height: 7.4 }, scene);
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 4.25;
      bar.material = makePBRMat(scene, `gw_${idx}`, '#fff8ec');
      bar.parent = gg;

      const bell = MeshBuilder.CreateCylinder(`gbell_${idx}`, { diameterTop: 0.16, diameterBottom: 0.68, height: 0.68 }, scene);
      bell.position.y = 3.8;
      bell.material = bellGold;
      bell.parent = gg;

      this.bellGates.push({ x: gx, y: gy, z: gz, bell, cooldown: 0 });
    });

    // Red Alpine Ski Safety Fences lining the outer sides of the wide piste!
    for (let i = 0; i < gateSpots.length - 1; i++) {
      const [x0, z0] = gateSpots[i];
      const [x1, z1] = gateSpots[i + 1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const nx = -dz / len;
      const nz = dx / len;
      for (const side of [-1, 1]) {
        const mx = (x0 + x1) * 0.5 + nx * side * 7.4;
        const mz = (z0 + z1) * 0.5 + nz * side * 7.4;
        const my = getTerrainHeight(mx, mz);
        const rail = MeshBuilder.CreateBox(`sf_${i}_${side}`, { width: 0.16, height: 0.85, depth: len }, scene);
        rail.position.set(mx, my + 0.55, mz);
        rail.rotation.y = Math.atan2(dx, dz);
        rail.material = poleRed;
        rail.parent = this.root;
      }
    }

    // Alpine Timber Ski-Lift Base Station (at 58, 36) + Lift Towers & Cable ascending WEST of piste!
    const liftNode = new TransformNode('ski_lift_station', scene);
    const liftWood = makePBRMat(scene, 'sl_w', '#6e4b32');
    for (const sx of [-1.8, 1.8]) {
      const post = MeshBuilder.CreateCylinder(`slp_${sx}`, { diameter: 0.34, height: 4.2 }, scene);
      post.position.set(sx, 2.1, 0);
      post.material = liftWood;
      post.parent = liftNode;
      shadowGen.addShadowCaster(post);
    }
    const liftRoof = MeshBuilder.CreateBox('sl_rf', { width: 4.6, height: 0.38, depth: 2.6 }, scene);
    liftRoof.position.y = 4.35;
    liftRoof.material = poleRed;
    liftRoof.parent = liftNode;
    placeOnGround(liftNode, this.skiLiftBase.x, this.skiLiftBase.z, -0.5);

    const towerCoords: [number, number][] = [
      [58, 36],
      [66, 72],
      [82, 102],
      [106, 130],
    ];
    const cablePts = towerCoords.map(([tx, tz], idx) => {
      const ty = getTerrainHeight(tx, tz);
      if (idx > 0) {
        const tw = MeshBuilder.CreateCylinder(`lift_tw_${idx}`, { diameter: 0.36, height: 6.5 }, scene);
        tw.position.set(tx, ty + 3.2, tz);
        tw.material = makePBRMat(scene, `ltm_${idx}`, '#4a5862');
        tw.parent = this.root;
        this.collisions.addCircle(tx, tz, 0.45, ty - 1, ty + 7, 'lift_tower');
      }
      return new Vector3(tx, ty + 6.2, tz);
    });
    const cable = MeshBuilder.CreateTube('ski_lift_cable', { path: cablePts, radius: 0.08, tessellation: 6 }, scene);
    cable.material = makePBRMat(scene, 'sl_cab', '#3d474f', 0.4);
    cable.parent = this.root;

    // TOWERING 21m HEADLAND HARBOR LIGHTHOUSE (+28m Bluff overlooking Clock Square!)
    const lh = new TransformNode('harbor_lighthouse', scene);
    const lhTower = MeshBuilder.CreateCylinder('lh_tw', { diameterTop: 3.4, diameterBottom: 5.4, height: 17.5, tessellation: 20 }, scene);
    lhTower.position.y = 8.75;
    lhTower.material = makePBRMat(scene, 'lh_w', '#fff8ee');
    lhTower.parent = lh;
    shadowGen.addShadowCaster(lhTower);

    for (const [by, bh] of [
      [6.5, 3.2],
      [12.8, 3.0],
    ]) {
      const lhBand = MeshBuilder.CreateCylinder(`lh_bd_${by}`, { diameterTop: 4.5 - by * 0.08, diameterBottom: 4.8 - by * 0.08, height: bh, tessellation: 20 }, scene);
      lhBand.position.y = by;
      lhBand.material = makePBRMat(scene, `lh_r_${by}`, '#d6564c');
      lhBand.parent = lh;
    }

    this.lhGlassMat = new StandardMaterial('lh_glass_m', scene);
    this.lhGlassMat.diffuseColor = Color3.FromHexString('#ffe69c');
    this.lhGlassMat.emissiveColor = new Color3(0.35, 0.28, 0.14);
    const lhGlass = MeshBuilder.CreateCylinder('lh_gl', { diameter: 3.2, height: 2.4, tessellation: 16 }, scene);
    lhGlass.position.y = 18.4;
    lhGlass.material = this.lhGlassMat;
    lhGlass.parent = lh;

    const lhRoof = MeshBuilder.CreateCylinder('lh_rf', { diameterTop: 0.14, diameterBottom: 4.2, height: 2.8, tessellation: 16 }, scene);
    lhRoof.position.y = 21.0;
    lhRoof.material = makePBRMat(scene, 'lh_rm', '#d6564c');
    lhRoof.parent = lh;

    this.lhBeamPivot = new TransformNode('lh_beam_piv', scene);
    this.lhBeamPivot.position.y = 18.4;
    this.lhBeamPivot.parent = lh;
    const beam = MeshBuilder.CreateCylinder('lh_beam', { diameterTop: 0.5, diameterBottom: 15.0, height: 64 }, scene);
    beam.rotation.z = -Math.PI / 2;
    beam.position.x = 32;
    const beamMat = new StandardMaterial('lh_bm', scene);
    beamMat.emissiveColor = Color3.FromHexString('#ffe685');
    beamMat.disableLighting = true;
    beamMat.alpha = 0.2;
    beam.material = beamMat;
    beam.parent = this.lhBeamPivot;
    const lhY = getTerrainHeight(-24, 88);
    placeOnGround(lh, -24, 88);
    this.collisions.addCircle(-24, 88, 2.9, lhY - 2, lhY + 22, 'lighthouse');

    // =========================================================
    // DISTRICT F: SEABREEZE PARK PENINSULA (Grand Carousel, 19m Ferris Wheel, Boat Playground, Paper Boat Cavern!)
    // =========================================================
    const parkNode = new TransformNode('seabreeze_park_node', scene);
    const pkY = getTerrainHeight(74, -46);
    placeOnGround(parkNode, 74, -46);

    // Grand 11m Spinning Fish Tin Carousel!
    const carBase = MeshBuilder.CreateCylinder('car_b', { diameter: 11.2, height: 0.75, tessellation: 28 }, scene);
    carBase.position.set(-7.5, 0.38, -1.0);
    carBase.material = makePBRMat(scene, 'car_bm', '#f2e4cc');
    carBase.parent = parkNode;
    this.collisions.addCircle(74 - 7.5, -46 - 1.0, 5.7, pkY - 1, pkY + 8, 'carousel');

    this.carouselSpinner = new TransformNode('car_spin', scene);
    this.carouselSpinner.position.set(-7.5, 0.75, -1.0);
    this.carouselSpinner.parent = parkNode;

    const cPole = MeshBuilder.CreateCylinder('c_pole', { diameter: 1.2, height: 6.2 }, scene);
    cPole.position.y = 3.1;
    cPole.material = bellGold;
    cPole.parent = this.carouselSpinner;

    const cCanopy = MeshBuilder.CreateCylinder('c_can', { diameterTop: 0.25, diameterBottom: 12.2, height: 3.1, tessellation: 14 }, scene);
    cCanopy.position.y = 6.9;
    cCanopy.material = makePBRMat(scene, 'c_canm', '#e66b5a');
    cCanopy.parent = this.carouselSpinner;

    const tinCols = ['#7cb6d9', '#f4c75c', '#8fb398', '#f4a4bc', '#e87b64', '#c8bad8', '#6fbab0', '#f7b279'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tin = MeshBuilder.CreateCylinder(`tin_${i}`, { diameter: 1.65, height: 0.85 }, scene);
      tin.position.set(Math.cos(a) * 3.9, 1.45, Math.sin(a) * 3.9);
      tin.material = makePBRMat(scene, `tm_${i}`, tinCols[i], 0.35);
      tin.parent = this.carouselSpinner;
    }

    // Giant 19m Red Postbox Ferris Wheel!
    const ferrisBase = new TransformNode('ferris_base', scene);
    ferrisBase.position.set(6.5, 0, 7.5);
    ferrisBase.rotation.y = 0.45;
    ferrisBase.parent = parkNode;
    for (const s of [-1, 1]) {
      const leg = MeshBuilder.CreateCylinder(`fl_${s}`, { diameter: 0.55, height: 12.6 }, scene);
      leg.position.set(s * 2.8, 5.8, 0);
      leg.rotation.z = s * 0.24;
      leg.material = poleRed;
      leg.parent = ferrisBase;
    }
    this.collisions.addCircle(74 + 6.5, -46 + 7.5, 4.0, pkY - 1, pkY + 14, 'ferris_base');

    this.ferrisWheel = new TransformNode('ferris_hub', scene);
    this.ferrisWheel.position.set(0, 11.4, 0);
    this.ferrisWheel.parent = ferrisBase;
    const fwRim = MeshBuilder.CreateTorus('fw_rim', { diameter: 16.4, thickness: 0.42, tessellation: 36 }, scene);
    fwRim.rotation.x = Math.PI / 2;
    fwRim.material = makePBRMat(scene, 'fw_rm', '#fff5e4');
    fwRim.parent = this.ferrisWheel;

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const spk = MeshBuilder.CreateCylinder(`fsp_${i}`, { diameter: 0.14, height: 16.4 }, scene);
      spk.rotation.z = a;
      spk.material = bellGold;
      spk.parent = this.ferrisWheel;

      const cab = new TransformNode(`fcab_${i}`, scene);
      cab.position.set(Math.cos(a) * 8.2, Math.sin(a) * 8.2, 0);
      cab.parent = this.ferrisWheel;
      const box = MeshBuilder.CreateBox(`fcbox_${i}`, { width: 1.55, height: 1.85, depth: 1.55 }, scene);
      box.position.y = -0.92;
      box.material = makePBRMat(scene, `fcbm_${i}`, i % 2 === 0 ? '#d9534f' : '#f4c75c');
      box.parent = cab;
      this.ferrisCabins.push(cab);
    }

    // Wooden Boat Playground + Paper Boat Cavern Crest!
    const pgBoat = MeshBuilder.CreateBox('pg_boat', { width: 6.2, height: 2.2, depth: 3.2 }, scene);
    pgBoat.position.set(7.5, 1.1, -9.5);
    pgBoat.material = makePBRMat(scene, 'pg_bm', '#a86e42');
    pgBoat.parent = parkNode;
    this.collisions.addBox(74 + 7.5, -46 - 9.5, 6.4, 3.4, 0, pkY - 1, pkY + 4, 'boat_playground');

    const cavernRock = createCoastalBoulder(scene, 6.2, shadowGen);
    cavernRock.position.set(94, 3.8, -36);
    cavernRock.parent = this.root;
    const origBoat = MeshBuilder.CreateCylinder('orig_boat', { diameterTop: 0.2, diameterBottom: 5.5, height: 3.2, tessellation: 4 }, scene);
    origBoat.position.set(93, 9.2, -36);
    origBoat.material = makePBRMat(scene, 'orig_bm', '#f6f4ef');
    origBoat.parent = this.root;

    // =========================================================
    // DISTRICT G: BUTTON ISLAND SANCTUARY (Shuttered Post Hut, Uphill Tea Room, Sakura Grove & Toro Lantern!)
    // =========================================================
    placeBuilding(
      {
        name: 'button_post_hut',
        width: 6.0,
        height: 3.2,
        depth: 4.4,
        ridgeHeight: 1.8,
        wallHex: '#e8d7be',
        shingle: ['#6e5645', '#523e31', '#8a6f5b'],
        shutterHex: '#c95f56',
        awningHex: '#c95f56',
        stories: 1,
      },
      16.0,
      -78.5,
      Math.PI * 0.85
    );

    placeBuilding(
      {
        name: 'button_island_hut',
        width: 7.4,
        height: 3.6,
        depth: 5.2,
        ridgeHeight: 2.1,
        wallHex: '#f5e7cf',
        shingle: ['#b55a4c', '#914236', '#cf7465'],
        shutterHex: '#6f9e88',
        awningHex: '#52888c',
        stories: 1,
      },
      28.0,
      -86.0,
      Math.PI
    );

    // Button Island Walkable Jetty & Glowing Outer Stone Toro Lantern!
    buildPier('button_island_jetty', 11, -68, 4.4, 7.5, 1.5, 3.8);
    const toro = createLampPost(scene, tod, new Vector3(46, getTerrainHeight(46, -84) + 1.8, -84));
    toro.scaling.setAll(1.55);
    toro.parent = this.root;

    // =========================================================
    // THE BELL LOOP RAILWAY (Grand Arched Stone Viaduct Encircling the Entire Town Bowl!)
    // Cleanly stays in open valley & waterfront edge — ZERO terrain/building clipping!
    // =========================================================
    const railCurve = Curve3.CreateCatmullRomSpline(
      [
        new Vector3(0, 10.6, 39),
        new Vector3(-36, 10.4, 37),
        new Vector3(-76, 10.0, 26),
        new Vector3(-84, 9.4, 2),
        new Vector3(-62, 8.8, -16),
        new Vector3(-22, 8.8, -15.5),
        new Vector3(22, 8.8, -15.5),
        new Vector3(58, 9.0, -18),
        new Vector3(88, 9.4, -26),
        new Vector3(92, 9.8, 8),
        new Vector3(76, 10.4, 28),
        new Vector3(45, 10.6, 33),
      ],
      28,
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
      const segLen = Vector3.Distance(p0, p1) + 0.4;
      const mid = Vector3.Lerp(p0, p1, 0.5);
      const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);

      const seg = MeshBuilder.CreateBox(`vdeck_${i}`, { width: 2.7, height: 0.72, depth: segLen }, scene);
      seg.position.set(mid.x, mid.y - 0.14, mid.z);
      seg.rotation.y = yaw;
      seg.material = deckMat;
      seg.receiveShadows = true;
      seg.parent = this.root;

      for (const rx of [-0.7, 0.7]) {
        const r = MeshBuilder.CreateBox(`vrail_${i}_${rx}`, { width: 0.14, height: 0.16, depth: segLen }, scene);
        r.position.set(rx, 0.42, 0);
        r.material = railSteel;
        r.parent = seg;
      }
    }

    const pillarMat = new StandardMaterial('viad_p', scene);
    pillarMat.diffuseTexture = getStoneWallTex(scene, 1, 2);
    pillarMat.specularColor.set(0.06, 0.06, 0.06);
    for (let i = 0; i < pts.length; i += 11) {
      const pt = pts[i];
      // Keep direct center road / bridge openings clear of pillars!
      if (Math.abs(pt.x) < 6 && pt.z < 0) continue;
      if (Math.abs(pt.x - 45) < 5 && pt.z > 28) continue;
      const groundY = Math.max(-3.0, getTerrainHeight(pt.x, pt.z));
      const hPil = Math.max(2.5, pt.y - groundY + 0.6);
      const pil = MeshBuilder.CreateBox(`vp_${i}`, { width: 1.8, height: hPil, depth: 1.8 }, scene);
      pil.position.set(pt.x, groundY + hPil * 0.5 - 0.5, pt.z);
      pil.material = pillarMat;
      pil.receiveShadows = true;
      pil.parent = this.root;
      shadowGen.addShadowCaster(pil);
      this.collisions.addBox(pt.x, pt.z, 1.9, 1.9, 0, groundY - 1, pt.y, 'viaduct_pillar');
    }

    const trainWinMat = new StandardMaterial('train_win_m', scene);
    trainWinMat.diffuseColor = Color3.FromHexString('#ffebb8');
    trainWinMat.emissiveColor = new Color3(0.55, 0.42, 0.22);
    tod.registerWindowMaterial(trainWinMat);

    for (let c = 0; c < 3; c++) {
      const car = new TransformNode(`train_car_${c}`, scene);
      const body = MeshBuilder.CreateBox(`tc_b_${c}`, { width: 2.35, height: 2.1, depth: 5.0 }, scene);
      body.position.y = 1.25;
      body.material = makePBRMat(scene, `tcm_${c}`, c === 0 ? '#c9574e' : '#fff4e0');
      body.parent = car;
      shadowGen.addShadowCaster(body);

      const stripe = MeshBuilder.CreateBox(`tc_st_${c}`, { width: 2.42, height: 0.4, depth: 5.06 }, scene);
      stripe.position.y = 0.72;
      stripe.material = makePBRMat(scene, `tcstm_${c}`, c === 0 ? '#f2c557' : '#4a858c');
      stripe.parent = car;

      for (const sx of [-1.2, 1.2]) {
        for (let w = -1; w <= 1; w++) {
          const win = MeshBuilder.CreateBox(`tc_w_${c}_${sx}_${w}`, { width: 0.06, height: 0.72, depth: 0.95 }, scene);
          win.position.set(sx, 1.52, w * 1.4);
          win.material = trainWinMat;
          win.parent = car;
        }
      }

      const rf = MeshBuilder.CreateBox(`tc_r_${c}`, { width: 2.52, height: 0.34, depth: 5.2 }, scene);
      rf.position.y = 2.45;
      rf.material = makePBRMat(scene, `tcrm_${c}`, '#46575e');
      rf.parent = car;

      if (c === 0) {
        const stack = MeshBuilder.CreateCylinder('tc_stack', { diameterTop: 0.48, diameterBottom: 0.36, height: 0.8 }, scene);
        stack.position.set(0, 2.95, 1.6);
        stack.material = makePBRMat(scene, 'tc_stk_m', '#3a444a');
        stack.parent = car;
      }
      car.parent = this.root;
      this.train.cars.push(car);
    }

    // =========================================================
    // DRIVEABLE 3-SLOT PUDDLE POST CARGO BOAT!
    // =========================================================
    const boatBuilt = createPuddlePostBoat(scene, shadowGen);
    boatBuilt.root.scaling.setAll(1.22);
    boatBuilt.root.parent = this.root;
    this.boat.root = boatBuilt.root;
    this.boat.cargoMeshes = boatBuilt.cargoMeshes;

    // =========================================================
    // BUILDABLE VILLAGE PROJECTS (Market Stall, Lantern Arch, Driftwood Tree!)
    // =========================================================
    const stall = new TransformNode('proj_stall', scene);
    const stBox = MeshBuilder.CreateBox('st_b', { width: 4.2, height: 1.2, depth: 2.2 }, scene);
    stBox.position.y = 0.6;
    stBox.material = bedFrameMat;
    stBox.parent = stall;
    const stRoof = MeshBuilder.CreateBox('st_r', { width: 4.8, height: 0.28, depth: 2.6 }, scene);
    stRoof.position.y = 2.8;
    stRoof.material = poleRed;
    stRoof.parent = stall;
    placeOnGround(stall, 16, 4);
    this.projectMeshes.market_stall = stall;

    const arch = new TransformNode('proj_arch', scene);
    for (const ax of [-3.4, 3.4]) {
      const p = MeshBuilder.CreateCylinder(`ar_${ax}`, { diameter: 0.3, height: 4.0 }, scene);
      p.position.set(ax, 2.0, 0);
      p.material = pilingMat;
      p.parent = arch;
    }
    const aBeam = MeshBuilder.CreateBox('ar_b', { width: 7.4, height: 0.28, depth: 0.28 }, scene);
    aBeam.position.y = 3.9;
    aBeam.material = pilingMat;
    aBeam.parent = arch;
    placeOnGround(arch, 0, -10.5);
    this.projectMeshes.lantern_arch = arch;

    const xmas = new TransformNode('proj_tree', scene);
    for (let i = 0; i < 3; i++) {
      const cn = MeshBuilder.CreateCylinder(`xm_${i}`, { diameterTop: 0.2, diameterBottom: 3.6 - i * 0.85, height: 2.1, tessellation: 10 }, scene);
      cn.position.y = 1.2 + i * 1.45;
      cn.material = makePBRMat(scene, `xmm_${i}`, '#5c8c64');
      cn.parent = xmas;
    }
    const star = MeshBuilder.CreatePolyhedron('xm_star', { type: 1, size: 0.52 }, scene);
    star.position.y = 5.6;
    star.material = bellGold;
    star.parent = xmas;
    placeOnGround(xmas, -15, 2);
    this.projectMeshes.driftwood_tree = xmas;
    this.refreshProjectVisuals();

    // =========================================================
    // LUSH FORESTS, SAKURA GROVES, DISTANT PALMS, STREETLAMPS & DOORWAY RINGS!
    // =========================================================
    const trees: [number, number, 'oak' | 'pine' | 'sakura', number][] = [
      // Town Bowl & Hills backdrop
      [-12, 34, 'oak', 1.6],
      [14, 35, 'sakura', 1.55],
      [-26, 32, 'oak', 1.7],
      [-48, 28, 'oak', 1.65],
      [-76, 26, 'oak', 1.7],
      [-78, 4, 'sakura', 1.45],
      [-34, 62, 'oak', 1.8],
      [-14, 72, 'oak', 1.85],
      [-40, 82, 'pine', 1.9],
      [8, 66, 'oak', 1.9],
      [28, 56, 'oak', 1.8],
      // Canal & Bath Lane
      [36, 22, 'oak', 1.55],
      [40, 14, 'sakura', 1.4],
      [51, 24, 'oak', 1.55],
      [82, 16, 'sakura', 1.65],
      [84, 0, 'oak', 1.6],
      // Seabreeze Park & Button Island Sakura Grove!
      [60, -38, 'sakura', 1.55],
      [84, -46, 'oak', 1.45],
      [33, -84, 'sakura', 1.85],
      [29, -91, 'sakura', 1.55],
      [22, -88, 'sakura', 1.45],
      // Dense Alpine Pine Forest Framing Snow Peak Ski Run (Cleanly OUTSIDE the piste!)
      [50, 54, 'pine', 1.95],
      [54, 70, 'pine', 2.05],
      [60, 88, 'pine', 2.1],
      [70, 108, 'pine', 2.1],
      [86, 126, 'pine', 2.15],
      [104, 142, 'pine', 2.0],
      [94, 48, 'pine', 2.0],
      [100, 58, 'sakura', 1.5],
      [124, 64, 'pine', 2.1],
      [124, 84, 'pine', 2.2],
      [114, 96, 'pine', 2.15],
      [126, 108, 'pine', 2.2],
      [142, 124, 'pine', 2.25],
      [144, 148, 'pine', 2.1],
      // Distant Sunset Oasis Island Palms/Trees
      [-132, 90, 'oak', 1.8],
      [-140, 86, 'oak', 1.6],
    ];
    trees.forEach(([tx, tz, v, sc]) => {
      const tr = createSculptedTree(scene, v, sc, shadowGen);
      const ty = getTerrainHeight(tx, tz);
      placeOnGround(tr, tx, tz);
      this.collisions.addCircle(tx, tz, 0.55 * sc, ty - 1, ty + 4 * sc, 'tree_trunk');
    });

    // Vintage Harbor Streetlamps along all avenues & plazas!
    const lampCoords: [number, number][] = [
      [-12, 10],
      [12, 10],
      [-12, -2],
      [12, -2],
      [-28, 10],
      [-48, 8],
      [-64, 8],
      [26, 8],
      [56, 10],
      [70, 8],
      [66, -24],
      [66, -38],
      [-32, 46],
      [104, 66],
    ];
    lampCoords.forEach(([lx, lz]) => {
      const ly = getTerrainHeight(lx, lz);
      const lp = createLampPost(scene, tod, new Vector3(lx, ly, lz));
      lp.parent = this.root;
      this.collisions.addCircle(lx, lz, 0.35, ly - 1, ly + 4, 'lamp_post');
    });

    // Glowing Doorway Rings at all 6 Open Doors!
    const ringMat = new StandardMaterial('door_ring_m', scene);
    ringMat.emissiveColor = Color3.FromHexString('#ffdf78');
    ringMat.disableLighting = true;
    ringMat.alpha = 0.82;
    this.doorways.forEach((d) => {
      const r = MeshBuilder.CreateTorus(`dr_${d.id}`, { diameter: 1.8, thickness: 0.14, tessellation: 24 }, scene);
      r.position.set(d.x, getTerrainHeight(d.x, d.z) + 0.1, d.z);
      r.material = ringMat;
      r.parent = this.root;
      this.doorRings.push(r);
    });

    // Havok Dynamic Pushable Striped Harbor Beach Ball in Clock Square!
    const ball = MeshBuilder.CreateSphere('havok_ball', { diameter: 1.15, segments: 20 }, scene);
    ball.position.set(6.5, getTerrainHeight(6.5, -2) + 1.5, -2);
    const ballMat = new StandardMaterial('hb_m', scene);
    ballMat.diffuseTexture = getBeachBallTex(scene);
    ballMat.specularColor = new Color3(0.45, 0.45, 0.45);
    ballMat.specularPower = 48;
    ball.material = ballMat;
    ball.parent = this.root;
    shadowGen.addShadowCaster(ball);
    new PhysicsAggregate(ball, PhysicsShapeType.SPHERE, { mass: 1.2, restitution: 0.65, friction: 0.35 }, scene);

    // Drifting Fluffy 3D Clouds high above Snow Peak & Harbor Bay!
    const cloudMat = new StandardMaterial('cloud_m', scene);
    cloudMat.emissiveColor = new Color3(0.95, 0.96, 0.98);
    cloudMat.disableLighting = true;
    cloudMat.alpha = 0.84;
    for (let i = 0; i < 12; i++) {
      const cn = new TransformNode(`cloud_${i}`, scene);
      for (const [cx, cy, cz, r] of [
        [0, 0, 0, 6.2],
        [4.8, -0.7, 0.5, 4.4],
        [-4.6, -0.8, -0.4, 4.6],
      ]) {
        const p = MeshBuilder.CreateSphere(`cp_${i}_${cx}`, { diameter: r * 2, segments: 10 }, scene);
        p.scaling.set(1.25, 0.52, 0.85);
        p.position.set(cx, cy, cz);
        p.material = cloudMat;
        p.parent = cn;
      }
      cn.position.set(-150 + i * 28, 66 + (i % 3) * 8, 70 - (i % 4) * 38);
      cn.parent = this.root;
      this.skyClouds.push({ node: cn, speed: 0.85 + (i % 3) * 0.25 });
    }

    // Outdoor Town NPCs (Strict Two-Species Rule: Only Cats & Seals!)
    const miso = new CatEntity(scene, 'tabby', shadowGen);
    miso.x = -38;
    miso.z = 8;
    miso.y = getTerrainHeight(-38, 8);
    miso.root.parent = this.root;
    this.npcCats.push(miso);

    const juniper = new CatEntity(scene, 'white', shadowGen);
    juniper.x = 24;
    juniper.z = 7;
    juniper.y = getTerrainHeight(24, 7);
    juniper.root.parent = this.root;
    this.npcCats.push(juniper);

    const bathCat = new CatEntity(scene, 'tuxedo', shadowGen);
    bathCat.x = 60;
    bathCat.z = 8;
    bathCat.y = getTerrainHeight(60, 8);
    bathCat.root.parent = this.root;
    this.npcCats.push(bathCat);

    const lhSeal = new SealEntity(scene, shadowGen);
    lhSeal.applyCoat(1);
    lhSeal.setOutfits({ hat: 'tin_bell_sailor', eyewear: null, neck: 'hot_cocoa_scarf' });
    lhSeal.x = -24;
    lhSeal.z = 80;
    lhSeal.y = getTerrainHeight(-24, 80);
    lhSeal.root.parent = this.root;
    this.npcSeals.push(lhSeal);

    const parkSeal = new SealEntity(scene, shadowGen);
    parkSeal.applyCoat(2);
    parkSeal.setOutfits({ hat: 'lemon_sun_hat', eyewear: 'starfish_sunglasses', neck: null });
    parkSeal.x = 70;
    parkSeal.z = -42;
    parkSeal.y = getTerrainHeight(70, -42);
    parkSeal.root.parent = this.root;
    this.npcSeals.push(parkSeal);

    const onsenSeal = new SealEntity(scene, shadowGen);
    onsenSeal.applyCoat(3);
    onsenSeal.setOutfits({ hat: 'hot_spring_towel', eyewear: null, neck: null });
    onsenSeal.x = 108;
    onsenSeal.z = 61;
    onsenSeal.y = getTerrainHeight(108, 61);
    onsenSeal.root.parent = this.root;
    this.npcSeals.push(onsenSeal);

    // Floating Golden Waypoint Beacon!
    this.beaconGroup = new TransformNode('waypoint_beacon', scene);
    const gem = MeshBuilder.CreatePolyhedron('wp_gem', { type: 1, size: 0.9 }, scene);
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
        for (const sx of [-0.75, 0, 0.75]) {
          const lf = MeshBuilder.CreateSphere(`sl_${i}_${sx}`, { diameter: 0.42 }, this.scene);
          lf.position.set(sx, 0.2, 0);
          lf.scaling.set(1.2, 0.55, 0.8);
          lf.material = gMat;
          lf.parent = m.holder;
        }
      } else if (bed.stage === 2) {
        const crop = CROP_TYPES.find((c) => c.id === bed.cropId) ?? CROP_TYPES[0];
        const cMat = makePBRMat(this.scene, `crp_${i}_${crop.id}`, crop.color);
        for (const sx of [-0.8, 0, 0.8]) {
          const fr = MeshBuilder.CreateSphere(`cf_${i}_${sx}`, { diameter: 0.62 }, this.scene);
          fr.position.set(sx, 0.34, 0);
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
    // Scroll seamless water caustics
    this.waterTex.uOffset = (time * 0.018) % 1;
    this.waterTex.vOffset = Math.sin(time * 0.35) * 0.03;
    this.waterMesh.position.y = Math.sin(time * 1.6) * 0.05;

    // Animate Clock Square Seal Fountain arcing water droplets!
    this.fountainDroplets.forEach((drop, i) => {
      const stream = i % 4;
      const ang = (stream / 4) * Math.PI * 2 + Math.PI / 4;
      const t = ((time * 1.15 + Math.floor(i / 4) * 0.25) % 1 + 1) % 1;
      const r = 0.55 + t * 1.15;
      const y = 2.04 + Math.sin(t * Math.PI) * 0.48 - t * 1.3;
      drop.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      drop.scaling.setAll(0.65 + Math.sin(t * Math.PI) * 0.55);
    });

    // Spin Seabreeze Park Carousel & Giant Postbox Ferris Wheel!
    this.carouselSpinner.rotation.y += dt * 0.48;
    this.ferrisWheel.rotation.z += dt * 0.18;
    this.ferrisCabins.forEach((c) => (c.rotation.z = -this.ferrisWheel.rotation.z));

    // Rotate Harbor Lighthouse Beam!
    const lit = this.economy.state.completedStoryIds.includes('letter_1') || this.economy.state.deliveriesCount > 0;
    this.lhBeamPivot.setEnabled(lit);
    this.lhGlassMat.emissiveColor = lit ? new Color3(1, 0.85, 0.45) : new Color3(0.35, 0.28, 0.14);
    if (lit) this.lhBeamPivot.rotation.y = time * 0.52;

    // Animate Bell Loop 3-Car Local Train smoothly around the entire Town Bowl!
    const pts = this.train.curvePoints;
    if (pts.length > 2) {
      this.train.t = (this.train.t + this.train.speed * dt) % 1;
      const n = pts.length;
      this.train.cars.forEach((car, idx) => {
        const ct = (this.train.t - idx * 0.014 + 1) % 1;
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

    // Drive Puddle Post 3-Slot Cargo Boat across Harbor Bay!
    if (this.boat.piloted) {
      const spd = 14.5;
      this.boat.vx += (moveX * spd - this.boat.vx) * (1 - Math.exp(-3.5 * dt));
      this.boat.vz += (moveZ * spd - this.boat.vz) * (1 - Math.exp(-3.5 * dt));
      if (Math.hypot(moveX, moveZ) > 0.08) {
        const des = Math.atan2(moveX, moveZ);
        let diff = des - this.boat.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.boat.yaw += diff * (1 - Math.exp(-4.5 * dt));
      }
      const nx = Math.max(-140, Math.min(140, this.boat.x + this.boat.vx * dt));
      const nz = Math.max(-135, Math.min(-24, this.boat.z + this.boat.vz * dt));
      if (getTerrainHeight(nx, nz) < 0.25) {
        this.boat.x = nx;
        this.boat.z = nz;
      }
      seal.x = this.boat.x + Math.sin(this.boat.yaw) * 0.35;
      seal.z = this.boat.z + Math.cos(this.boat.yaw) * 0.35;
      seal.y = 0.78;
      seal.yaw = this.boat.yaw;
      seal.grounded = true;
      seal.inWater = false;
    } else {
      this.boat.vx *= Math.exp(-4 * dt);
      this.boat.vz *= Math.exp(-4 * dt);
    }
    this.boat.root.position.set(this.boat.x, Math.sin(time * 2.1) * 0.08, this.boat.z);
    this.boat.root.rotation.y = this.boat.yaw;
    this.boat.root.rotation.z = Math.sin(time * 1.8) * 0.035;

    // Steaming Hot Spring & Snow Peak Bell Gates!
    this.steamPuffs.forEach((s) => {
      const cyc = ((time * 0.38 + s.phase) % 1 + 1) % 1;
      s.mesh.position.y = s.baseY + cyc * 3.4;
      s.mesh.position.x = s.baseX + Math.sin(time * 1.5 + s.phase) * 0.45;
      s.mesh.scaling.setAll(0.75 + cyc * 1.3);
    });

    this.bellGates.forEach((g) => {
      if (g.cooldown > 0) g.cooldown = Math.max(0, g.cooldown - dt);
      if (g.cooldown <= 0 && Math.hypot(seal.x - g.x, seal.z - g.z) < 3.8) {
        g.cooldown = 2.5;
        onBellGate();
      }
      g.bell.rotation.z = g.cooldown > 1.3 ? Math.sin(time * 28) * 0.45 : 0;
    });

    // Drifting clouds, pulsing doorway rings, NPC animations
    this.skyClouds.forEach((c) => {
      c.node.position.x += c.speed * dt;
      if (c.node.position.x > 180) c.node.position.x = -180;
    });
    this.doorRings.forEach((r, i) => {
      const sc = 0.94 + Math.sin(time * 3.6 + i) * 0.08;
      r.scaling.set(sc, 1, sc);
    });
    this.npcSeals.forEach((s) => s.updateAnimation(dt, time, 0, false, 0));
    this.npcCats.forEach((c) => c.updateAnimation(dt, time, 0));

    // Floating Golden Waypoint Beacon!
    const target = this.getActiveBeaconTarget();
    if (target) {
      this.beaconGroup.setEnabled(true);
      const ty = Math.max(1.0, getTerrainHeight(target.x, target.z));
      this.beaconGroup.position.set(target.x, ty + 7.5 + Math.sin(time * 3.5) * 0.5, target.z);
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
      const rad = 2 + (i % 15) * 1.6;
      d.position.set(
        seal.x + Math.cos(ang) * rad + (weather === 'Snow' ? Math.sin(time * 2 + i) * 0.9 : 0),
        seal.y + 15 - cyc * 16,
        seal.z + Math.sin(ang) * rad
      );
    });
  }
}
