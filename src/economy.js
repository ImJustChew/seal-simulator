/**
 * Seal Mail — Persistent Town Economy, Rotating Mail & Freight Board,
 * Button & Flipper Tailor Catalog, Farm Crops, and Village Projects.
 */

const SAVE_KEY = 'seal_mail_save_v1';

export const TAILOR_CATALOG = [
  // Eyewear slot
  { id: 'honey_sunglasses', slot: 'eyewear', name: 'Honey Round Sunglasses', price: 22, desc: 'Amber lenses & honey-gold frames.' },
  { id: 'heart_sunglasses', slot: 'eyewear', name: 'Strawberry Heart Glasses', price: 28, desc: 'Pink heart frames for sunny harbor dates.' },
  { id: 'starfish_sunglasses', slot: 'eyewear', name: 'Starfish Sunglasses', price: 32, desc: 'Two bright gold stars for poolside glamour.' },
  { id: 'shell_half_rims', slot: 'eyewear', name: 'Shell Half-Rims', price: 24, desc: 'Cozy reading glasses like Button the calico.' },

  // Hat slot
  { id: 'paper_boat_hat', slot: 'hat', name: 'Folded Paper Boat Hat', price: 12, desc: 'A creased paper cap with a harbor map.' },
  { id: 'rolled_towel_hat', slot: 'hat', name: 'Rolled-Towel Hat', price: 12, desc: 'Classic hot-spring folded towel that wobbles!' },
  { id: 'tin_bell_sailor', slot: 'hat', name: 'Tin-Bell Sailor Cap', price: 18, desc: 'Crisp white sailor cap with a brass bell.' },
  { id: 'cat_ear_baker', slot: 'hat', name: 'Cat-Ear Baker Hat', price: 18, desc: 'Cream baker cap with cute dough-shaped ears.' },
  { id: 'blueberry_beret', slot: 'hat', name: 'Blueberry Beret', price: 25, desc: 'Soft blue knit cap with a stitched leaf.' },
  { id: 'lemon_sun_hat', slot: 'hat', name: 'Lemon Sun Hat', price: 25, desc: 'Wide straw hat with a sunny lemon ribbon.' },
  { id: 'royal_crown', slot: 'hat', name: 'Golden Paper Crown', price: 35, desc: 'For the undisputed monarch of Harbor Town.' },

  // Neckwear slot
  { id: 'gingerbread_bow', slot: 'neck', name: 'Gingerbread Bow', price: 10, desc: 'Warm spice-brown bow with cream stitching.' },
  { id: 'fish_bow_tie', slot: 'neck', name: 'Fish-Dry Bow Tie', price: 12, desc: 'Mustard bow tie printed with tiny fish.' },
  { id: 'hot_cocoa_scarf', slot: 'neck', name: 'Hot Cocoa Scarf', price: 20, desc: 'Cozy striped knit scarf for snowy harbor winds.' },
];

export const VILLAGE_PROJECTS = [
  {
    id: 'greenhouse',
    name: 'Glass Greenhouse',
    price: 90,
    desc: 'Builds a sunny glasshouse beside Cottage Lane and doubles crop harvest payouts!',
    reward: 'Crops grow faster & sell for +10 bonus shells',
  },
  {
    id: 'market_stall',
    name: 'Harbor Market Stall',
    price: 75,
    desc: 'Opens a cozy striped produce stall in Clock Square run by Miso the tabby!',
    reward: 'Unlocks daily passive market income (+20 shells each morning)',
  },
  {
    id: 'lantern_arch',
    name: 'Lantern Pier Archway',
    price: 60,
    desc: 'Strings warm paper lanterns across Clock Square Pier for cozy evening sailings.',
    reward: 'Makes Harbor Town glow warmly & boosts freight tips (+10 shells)',
  },
];

export const CROP_TYPES = [
  { id: 'radish', name: 'Harbor Radish', seedCost: 5, sellValue: 16, color: 0xe86c7a, growDays: 1 },
  { id: 'cucumber', name: 'Crisp Cucumber', seedCost: 8, sellValue: 24, color: 0x67a872, growDays: 1 },
  { id: 'corn', name: 'Sweet Farm Corn', seedCost: 12, sellValue: 34, color: 0xf4c94e, growDays: 2 },
];

export const SUSHI_MENU = [
  { id: 'salmon_nigiri', name: 'Salmon Blanket Nigiri', price: 22, color: 0xf48c6b },
  { id: 'bonito_paw', name: 'Bonito Paw Roll', price: 16, color: 0xd98a7c },
  { id: 'snowy_maki', name: 'Snowy Seal Maki', price: 19, color: 0xfaf7f2 },
  { id: 'cucumber_roll', name: 'Flipper Cucumber Roll', price: 12, color: 0x7eb885 },
];

const JOB_TEMPLATES = [
  {
    kind: 'mail',
    badge: 'Mail Run',
    title: 'Postcard for Button Island',
    desc: 'Pick up a dry postcard at the Post Office and deliver it to the Gray Seal Keeper on Button Island (swim or take the Puddle Post boat!).',
    pickup: 'post_office',
    dropoff: 'button_island',
    cargo: 'Wax-Sealed Postcard',
    reward: 45,
    storyLetter: 'Letter #1 — "The sunken mailbag washed up near Kelp Bay, yet every stamp stayed dry. Thank you for bringing Harbor Town back to life!"',
  },
  {
    kind: 'mail',
    badge: 'Mail Run',
    title: 'Sushi Recipe for Spotted Chef',
    desc: 'Deliver an envelope of sleepy-seal nigiri sketches from the Post Office to Flipper Sushi Counter.',
    pickup: 'post_office',
    dropoff: 'sushi_counter',
    cargo: 'Recipe Envelope',
    reward: 35,
    storyLetter: 'Letter #2 — "With these sketches, the Salmon Blanket Nigiri finally has the right whisker curl! Come work a shift anytime."',
  },
  {
    kind: 'mail',
    badge: 'Mail Run',
    title: 'Ribbon Parcel for the Tailor',
    desc: 'Bring a box of shell buttons from Bath Lane Dock to the Tuxedo Cat at Button & Flipper Tailor.',
    pickup: 'bath_lane',
    dropoff: 'tailor_shop',
    cargo: 'Shell Button Box',
    reward: 40,
    storyLetter: 'Letter #3 — "Every sailor cap in town needs a proper brass bell and shell trim. Try something on at the mirror!"',
  },
  {
    kind: 'freight',
    badge: 'Harbor Freight',
    title: 'Corn Crates: Farm Gate → Bath Lane',
    desc: 'Sail the 3-slot Puddle Post cargo boat to Farm Gate Dock to load 2 corn crates, then berth at Bath Lane Dock to unload.',
    pickup: 'farm_gate',
    dropoff: 'bath_lane',
    cargo: '2× Farm Corn Crates',
    slots: 2,
    reward: 55,
    storyLetter: 'Letter #4 — "Whisker Noodle House can make Corn Cloud Ramen all week thanks to your smooth harbor docking!"',
  },
  {
    kind: 'freight',
    badge: 'Harbor Freight',
    title: 'Tea Barter: Clock Pier → Button Island',
    desc: 'Load a tailor trim crate at Clock Square Pier and sail across the harbor to barter with Button Island Tea Room.',
    pickup: 'clock_pier',
    dropoff: 'button_island',
    cargo: 'Tailor Trim Crate',
    slots: 1,
    reward: 60,
    storyLetter: 'Letter #5 — "Here is toasted rice tea and a lantern thank-you from Button Island. The tea terrace is always open for you and Button."',
  },
  {
    kind: 'sushi',
    badge: 'Sushi Shift',
    title: 'Flipper Sushi Counter Shift',
    desc: 'Balance 3 freshly plated sushi orders on your nose at Flipper Sushi Counter and bark (E) at the hungry diner to serve!',
    pickup: 'sushi_counter',
    dropoff: 'sushi_counter',
    cargo: '3× Sushi Plates',
    targetCount: 3,
    reward: 50,
    storyLetter: 'Letter #6 — "Three plates served without a single topple! The cats on Market Street are already lining up for tomorrow."',
  },
  {
    kind: 'farm',
    badge: 'Produce Order',
    title: 'Fresh Harvest for the Kitchen',
    desc: 'Harvest any 2 ripe crops from your Cottage Lane farm beds (plant, water, and advance day if needed) and bring them to Flipper Sushi Counter!',
    pickup: 'farm_beds',
    dropoff: 'sushi_counter',
    cargo: '2× Fresh Produce',
    reward: 48,
    storyLetter: 'Letter #7 — "Nothing beats cucumbers watered by flipper-power right next door. Your garden is turning Cottage Lane green!"',
  },
];

function createDefaultState() {
  return {
    day: 1,
    shells: 45, // Starter shells so player can try seeds or an early accessory right away!
    ownedOutfits: [],
    equipped: {
      hat: null,
      eyewear: null,
      neck: null,
    },
    builtProjects: [],
    // 6 farm beds beside Cottage Lane
    farmBeds: Array.from({ length: 6 }, (_, i) => ({
      id: i,
      cropId: i < 2 ? 'cucumber' : null,
      stage: i < 2 ? 1 : 0, // 0=empty, 1=sprout, 2=ripe
      watered: false,
    })),
    produceBag: 0,
    completedJobIds: [],
    unlockedLetters: [
      'Letter #0 — "Welcome home, young postie! You swam back with a sunken mailbag. Visit the Post Office board to start delivering around Harbor Town."',
    ],
    boardJobs: [],
    activeJob: null,
    deliveriesCount: 0,
    txCounter: 1,
  };
}

export function createEconomy() {
  let data = createDefaultState();

  // Load persisted save safely
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      data = {
        ...createDefaultState(),
        ...parsed,
        equipped: { ...createDefaultState().equipped, ...(parsed.equipped || {}) },
      };
    }
  } catch {
    data = createDefaultState();
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }

  function rollBoard(forceNew = false) {
    if (!forceNew && data.boardJobs.length >= 3) return data.boardJobs;
    // Always include 1 easy mail run, 1 freight boat run, and 1 venue/sushi/farm job
    const mails = JOB_TEMPLATES.filter((j) => j.kind === 'mail');
    const freights = JOB_TEMPLATES.filter((j) => j.kind === 'freight');
    const shifts = JOB_TEMPLATES.filter((j) => j.kind === 'sushi' || j.kind === 'farm');

    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const chosen = [pick(mails), pick(freights), pick(shifts)].map((tpl, idx) => ({
      ...tpl,
      uid: `job_${data.day}_${data.txCounter++}_${idx}`,
      phase: 'pickup', // 'pickup' -> 'dropoff'
      progress: 0,
    }));
    data.boardJobs = chosen;
    save();
    return data.boardJobs;
  }

  if (data.boardJobs.length < 3) {
    rollBoard(true);
  }

  function acceptJob(uid) {
    const job = data.boardJobs.find((j) => j.uid === uid);
    if (!job) return null;
    data.activeJob = { ...job, phase: 'pickup', progress: 0 };
    save();
    return data.activeJob;
  }

  function abandonJob() {
    data.activeJob = null;
    save();
  }

  function completeActiveJob() {
    if (!data.activeJob) return null;
    const job = data.activeJob;
    // Prevent duplicate payout via transaction ID check
    if (data.completedJobIds.includes(job.uid)) {
      data.activeJob = null;
      save();
      return null;
    }
    const lanternBonus = job.kind === 'freight' && data.builtProjects.includes('lantern_arch') ? 10 : 0;
    const totalPay = job.reward + lanternBonus;
    data.shells += totalPay;
    data.deliveriesCount += 1;
    data.completedJobIds.push(job.uid);
    if (job.storyLetter && !data.unlockedLetters.includes(job.storyLetter)) {
      data.unlockedLetters.push(job.storyLetter);
    }
    // Replace completed slot on the board
    data.boardJobs = data.boardJobs.filter((j) => j.uid !== job.uid);
    data.activeJob = null;
    if (data.boardJobs.length < 3) {
      rollBoard(true);
    }
    save();
    return { pay: totalPay, job };
  }

  function addShells(amount) {
    data.shells = Math.max(0, data.shells + amount);
    save();
    return data.shells;
  }

  function buyOutfit(itemId) {
    const item = TAILOR_CATALOG.find((x) => x.id === itemId);
    if (!item) return { ok: false, reason: 'Not found' };
    if (data.ownedOutfits.includes(itemId)) {
      return equipOutfit(itemId);
    }
    if (data.shells < item.price) {
      return { ok: false, reason: `Need ${item.price} shells` };
    }
    data.shells -= item.price;
    data.ownedOutfits.push(itemId);
    data.equipped[item.slot] = itemId;
    save();
    return { ok: true, purchased: true, item };
  }

  function equipOutfit(itemId) {
    const item = TAILOR_CATALOG.find((x) => x.id === itemId);
    if (!item) return { ok: false };
    if (!data.ownedOutfits.includes(itemId)) return { ok: false };
    // Toggle off if already worn
    data.equipped[item.slot] = data.equipped[item.slot] === itemId ? null : itemId;
    save();
    return { ok: true, equipped: data.equipped[item.slot] === itemId, item };
  }

  function buildProject(projectId) {
    const proj = VILLAGE_PROJECTS.find((p) => p.id === projectId);
    if (!proj) return { ok: false, reason: 'Unknown project' };
    if (data.builtProjects.includes(projectId)) return { ok: false, reason: 'Already built' };
    if (data.shells < proj.price) return { ok: false, reason: `Need ${proj.price} shells` };
    data.shells -= proj.price;
    data.builtProjects.push(projectId);
    save();
    return { ok: true, project: proj };
  }

  function interactFarmBed(bedIdx) {
    const bed = data.farmBeds[bedIdx];
    if (!bed) return null;

    if (bed.stage === 0) {
      // Plant a crisp cucumber or radish (starter seeds free if broke, else 5 shells!)
      const crop = CROP_TYPES[bedIdx % CROP_TYPES.length];
      const cost = data.shells >= crop.seedCost ? crop.seedCost : 0;
      data.shells -= cost;
      bed.cropId = crop.id;
      bed.stage = 1;
      bed.watered = false;
      save();
      return { action: 'planted', crop, cost };
    }

    if (bed.stage === 1 && !bed.watered) {
      bed.watered = true;
      // With Greenhouse built, watering makes crops sprout ripe right away!
      if (data.builtProjects.includes('greenhouse')) {
        bed.stage = 2;
      }
      save();
      return { action: 'watered', instantRipe: bed.stage === 2 };
    }

    if (bed.stage === 2) {
      const crop = CROP_TYPES.find((c) => c.id === bed.cropId) || CROP_TYPES[0];
      const bonus = data.builtProjects.includes('greenhouse') ? 10 : 0;
      const earned = crop.sellValue + bonus;
      data.shells += earned;
      data.produceBag += 1;
      bed.cropId = null;
      bed.stage = 0;
      bed.watered = false;
      save();
      return { action: 'harvested', crop, earned };
    }

    return { action: 'growing' };
  }

  function advanceDay() {
    data.day += 1;
    let grewCount = 0;
    for (const bed of data.farmBeds) {
      if (bed.stage === 1 && (bed.watered || data.builtProjects.includes('greenhouse'))) {
        bed.stage = 2;
        bed.watered = false;
        grewCount++;
      }
    }
    let marketBonus = 0;
    if (data.builtProjects.includes('market_stall')) {
      marketBonus = 20;
      data.shells += marketBonus;
    }
    rollBoard(true);
    save();
    return { day: data.day, grewCount, marketBonus };
  }

  return {
    get state() {
      return data;
    },
    save,
    rollBoard,
    acceptJob,
    abandonJob,
    completeActiveJob,
    addShells,
    buyOutfit,
    equipOutfit,
    buildProject,
    interactFarmBed,
    advanceDay,
  };
}
