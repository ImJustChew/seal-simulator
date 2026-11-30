import {
  BOARD_JOB_TEMPLATES,
  BoardJobTemplate,
  CROP_TYPES,
  MenuItem,
  OutfitSlot,
  POSTER_LEASES,
  STORY_LETTERS,
  StoryLetter,
  TAILOR_CATALOG,
  VILLAGE_PROJECTS,
} from '../data/catalog.ts';

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';
export type Weather = 'Clear' | 'Rain' | 'Snow';

export const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const WEATHERS: Weather[] = ['Clear', 'Rain', 'Snow'];

export interface ActiveJob extends BoardJobTemplate {
  uid: string;
  phase: 'pickup' | 'dropoff';
  progress: number;
}

export interface FarmBedState {
  id: number;
  cropId: string | null;
  stage: 0 | 1 | 2;
  watered: boolean;
}

export interface ActiveLease {
  id: string;
  title: string;
  daysLeft: number;
  payout: number;
}

export interface EconomySave {
  day: number;
  seasonIdx: number;
  weather: Weather;
  shells: number;
  ownedOutfits: string[];
  equipped: Record<OutfitSlot, string | null>;
  builtProjects: string[];
  farmBeds: FarmBedState[];
  produceBag: number;
  completedStoryIds: string[];
  activeStoryId: string | null;
  completedJobIds: string[];
  boardJobs: ActiveJob[];
  activeJob: ActiveJob | null;
  activeLeases: ActiveLease[];
  deliveriesCount: number;
  mealsEaten: number;
  txCounter: number;
}

const SAVE_KEY = 'seal_mail_babylon_v1';

function defaultState(): EconomySave {
  return {
    day: 1,
    seasonIdx: 0,
    weather: 'Clear',
    shells: 65,
    ownedOutfits: [],
    equipped: { hat: null, eyewear: null, neck: null },
    builtProjects: [],
    farmBeds: Array.from({ length: 6 }, (_, i) => ({
      id: i,
      cropId: i < 2 ? 'cucumber' : null,
      stage: i < 2 ? 1 : 0,
      watered: i === 0,
    })),
    produceBag: 1,
    completedStoryIds: [],
    activeStoryId: 'letter_1',
    completedJobIds: [],
    boardJobs: [],
    activeJob: null,
    activeLeases: [],
    deliveriesCount: 0,
    mealsEaten: 0,
    txCounter: 1,
  };
}

export class EconomyManager {
  public state: EconomySave;

  constructor() {
    this.state = defaultState();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<EconomySave>;
        this.state = {
          ...defaultState(),
          ...parsed,
          equipped: { ...defaultState().equipped, ...(parsed.equipped ?? {}) },
        };
      }
    } catch {
      this.state = defaultState();
    }
    if (this.state.boardJobs.length < 3) this.rollBoard(true);
  }

  public save(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage restrictions
    }
  }

  public getSeason(): Season {
    return SEASONS[this.state.seasonIdx] ?? 'Spring';
  }

  public rollBoard(force = false): ActiveJob[] {
    if (!force && this.state.boardJobs.length >= 3) return this.state.boardJobs;
    const freights = BOARD_JOB_TEMPLATES.filter((j) => j.kind === 'freight');
    const mails = BOARD_JOB_TEMPLATES.filter((j) => j.kind === 'mail');
    const shifts = BOARD_JOB_TEMPLATES.filter((j) => j.kind === 'sushi' || j.kind === 'farm');
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

    this.state.boardJobs = [pick(mails), pick(freights), pick(shifts)].map((tpl, idx) => ({
      ...tpl,
      uid: `job_${this.state.day}_${this.state.txCounter++}_${idx}`,
      phase: 'pickup',
      progress: 0,
    }));
    this.save();
    return this.state.boardJobs;
  }

  public getActiveStoryLetter(): StoryLetter | null {
    if (!this.state.activeStoryId) return null;
    return STORY_LETTERS.find((l) => l.id === this.state.activeStoryId) ?? null;
  }

  public selectStoryLetter(letterId: string): StoryLetter | null {
    const letter = STORY_LETTERS.find((l) => l.id === letterId);
    if (!letter || this.state.completedStoryIds.includes(letterId)) return null;
    if (letter.isFinal && this.state.completedStoryIds.length < 9) return null;
    this.state.activeStoryId = letterId;
    this.save();
    return letter;
  }

  public completeStoryLetter(letterId: string): { letter: StoryLetter; pay: number } | null {
    const letter = STORY_LETTERS.find((l) => l.id === letterId);
    if (!letter || this.state.completedStoryIds.includes(letterId)) return null;
    const bonus = this.state.builtProjects.includes('driftwood_tree') ? 15 : 0;
    const pay = letter.reward + bonus;
    this.state.shells += pay;
    this.state.deliveriesCount += 1;
    this.state.completedStoryIds.push(letterId);

    const remaining = STORY_LETTERS.filter(
      (l) => !l.isFinal && !this.state.completedStoryIds.includes(l.id)
    );
    if (remaining.length > 0) this.state.activeStoryId = remaining[0].id;
    else if (!this.state.completedStoryIds.includes('letter_10')) this.state.activeStoryId = 'letter_10';
    else this.state.activeStoryId = null;

    this.save();
    return { letter, pay };
  }

  public acceptJob(uid: string): ActiveJob | null {
    const job = this.state.boardJobs.find((j) => j.uid === uid);
    if (!job) return null;
    this.state.activeJob = { ...job, phase: 'pickup', progress: 0 };
    this.save();
    return this.state.activeJob;
  }

  public abandonJob(): void {
    this.state.activeJob = null;
    this.save();
  }

  public completeActiveJob(): { pay: number; job: ActiveJob } | null {
    const job = this.state.activeJob;
    if (!job) return null;
    if (this.state.completedJobIds.includes(job.uid)) {
      this.state.activeJob = null;
      this.save();
      return null;
    }
    const bonus = job.kind === 'freight' && this.state.builtProjects.includes('lantern_arch') ? 12 : 0;
    const pay = job.reward + bonus;
    this.state.shells += pay;
    this.state.deliveriesCount += 1;
    this.state.completedJobIds.push(job.uid);
    this.state.boardJobs = this.state.boardJobs.filter((j) => j.uid !== job.uid);
    this.state.activeJob = null;
    if (this.state.boardJobs.length < 3) this.rollBoard(true);
    this.save();
    return { pay, job };
  }

  public addShells(amount: number): number {
    this.state.shells = Math.max(0, this.state.shells + amount);
    this.save();
    return this.state.shells;
  }

  public buyOrEquipOutfit(itemId: string): { ok: boolean; purchased?: boolean; name?: string; reason?: string } {
    const item = TAILOR_CATALOG.find((x) => x.id === itemId);
    if (!item) return { ok: false, reason: 'Not found' };
    if (this.state.ownedOutfits.includes(itemId)) {
      this.state.equipped[item.slot] = this.state.equipped[item.slot] === itemId ? null : itemId;
      this.save();
      return { ok: true, purchased: false, name: item.name };
    }
    if (this.state.shells < item.price) return { ok: false, reason: `Need ${item.price} 🐚` };
    this.state.shells -= item.price;
    this.state.ownedOutfits.push(itemId);
    this.state.equipped[item.slot] = itemId;
    this.save();
    return { ok: true, purchased: true, name: item.name };
  }

  public orderMeal(item: MenuItem): { ok: boolean; reason?: string } {
    if (this.state.shells < item.price) return { ok: false, reason: `Need ${item.price} 🐚` };
    this.state.shells -= item.price;
    this.state.mealsEaten += 1;
    this.save();
    return { ok: true };
  }

  public buildProject(projectId: string): { ok: boolean; name?: string; reason?: string } {
    const proj = VILLAGE_PROJECTS.find((p) => p.id === projectId);
    if (!proj) return { ok: false, reason: 'Unknown' };
    if (this.state.builtProjects.includes(projectId)) return { ok: false, reason: 'Already built' };
    if (this.state.shells < proj.price) return { ok: false, reason: `Need ${proj.price} 🐚` };
    this.state.shells -= proj.price;
    this.state.builtProjects.push(projectId);
    this.save();
    return { ok: true, name: proj.name };
  }

  public startPosterLease(leaseId: string): { ok: boolean; reason?: string } {
    const tpl = POSTER_LEASES.find((l) => l.id === leaseId);
    if (!tpl) return { ok: false };
    if (this.state.activeLeases.some((l) => l.id === leaseId)) return { ok: false, reason: 'Already active' };
    this.state.activeLeases.push({ id: tpl.id, title: tpl.title, daysLeft: tpl.days, payout: tpl.payout });
    this.save();
    return { ok: true };
  }

  public setSeason(idx: number): Season {
    this.state.seasonIdx = ((idx % SEASONS.length) + SEASONS.length) % SEASONS.length;
    if (this.getSeason() === 'Winter' && this.state.weather === 'Rain') this.state.weather = 'Snow';
    this.save();
    return this.getSeason();
  }

  public setWeather(w: Weather): Weather {
    this.state.weather = w;
    this.save();
    return w;
  }

  public interactFarmBed(bedIdx: number): { action: string; cropName?: string; earned?: number; instantRipe?: boolean } | null {
    const bed = this.state.farmBeds[bedIdx];
    if (!bed) return null;

    if (bed.stage === 0) {
      const crop = CROP_TYPES[bedIdx % CROP_TYPES.length];
      const cost = this.state.shells >= crop.seedCost ? crop.seedCost : 0;
      this.state.shells -= cost;
      bed.cropId = crop.id;
      bed.stage = 1;
      bed.watered = this.state.weather === 'Rain';
      this.save();
      return { action: 'planted', cropName: crop.name };
    }

    if (bed.stage === 1 && !bed.watered) {
      bed.watered = true;
      if (this.state.builtProjects.includes('greenhouse')) bed.stage = 2;
      this.save();
      return { action: 'watered', instantRipe: bed.stage === 2 };
    }

    if (bed.stage === 2) {
      const crop = CROP_TYPES.find((c) => c.id === bed.cropId) ?? CROP_TYPES[0];
      const bonus = this.state.builtProjects.includes('greenhouse') ? 10 : 0;
      const earned = crop.sellValue + bonus;
      this.state.shells += earned;
      this.state.produceBag += 1;
      bed.cropId = null;
      bed.stage = 0;
      bed.watered = false;
      this.save();
      return { action: 'harvested', cropName: crop.name, earned };
    }

    return { action: 'growing' };
  }

  public advanceDay(): { day: number; season: Season; grewCount: number; marketBonus: number; leasePayout: number } {
    this.state.day += 1;
    if ((this.state.day - 1) % 7 === 0) {
      this.state.seasonIdx = (this.state.seasonIdx + 1) % SEASONS.length;
    }

    let grewCount = 0;
    const isWinter = this.getSeason() === 'Winter';
    const hasGH = this.state.builtProjects.includes('greenhouse');
    for (const bed of this.state.farmBeds) {
      if (bed.stage === 1 && (bed.watered || this.state.weather === 'Rain' || hasGH) && (!isWinter || hasGH)) {
        bed.stage = 2;
        bed.watered = false;
        grewCount++;
      }
    }

    const marketBonus = this.state.builtProjects.includes('market_stall') ? 25 : 0;
    if (marketBonus > 0) this.state.shells += marketBonus;

    let leasePayout = 0;
    const nextLeases: ActiveLease[] = [];
    for (const l of this.state.activeLeases) {
      l.daysLeft -= 1;
      if (l.daysLeft <= 0) {
        leasePayout += l.payout;
        this.state.shells += l.payout;
      } else {
        nextLeases.push(l);
      }
    }
    this.state.activeLeases = nextLeases;

    this.rollBoard(true);
    this.save();
    return {
      day: this.state.day,
      season: this.getSeason(),
      grewCount,
      marketBonus,
      leasePayout,
    };
  }
}
