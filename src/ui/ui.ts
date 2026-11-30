import {
  MenuItem,
  POSTER_LEASES,
  STORY_LETTERS,
  TAILOR_CATALOG,
  VENUE_MENUS,
  VILLAGE_PROJECTS,
} from '../data/catalog.ts';
import { EconomyManager, SEASONS, WEATHERS, Weather } from '../systems/economy.ts';
import { FOOTPATHS, WORLD_SIZE } from '../world/terrain.ts';

export type ModalTab = 'letters' | 'board' | 'tailor' | 'townhall' | 'menu';

export interface UICallbacks {
  onSelectLetter: (letterId: string) => void;
  onAcceptJob: (uid: string) => void;
  onAbandonJob: () => void;
  onRefreshBoard: () => void;
  onBuyOutfit: (id: string) => void;
  onBuildProject: (id: string) => void;
  onStartLease: (id: string) => void;
  onSetSeason: (idx: number) => void;
  onSetWeather: (w: Weather) => void;
  onOrderMeal: (item: MenuItem) => void;
  onAdvanceDay: () => void;
}

export class SealMailUI {
  private readonly backdrop = document.getElementById('modal-backdrop')!;
  private readonly bodyEl = document.getElementById('modal-body')!;
  private readonly titleEl = document.getElementById('modal-title')!;
  private readonly statusEl = document.getElementById('status-pill-text')!;
  private readonly questEl = document.getElementById('quest-pill')!;
  private readonly contextEl = document.getElementById('context-pill')!;
  private readonly mapCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
  private readonly mapCtx = this.mapCanvas.getContext('2d')!;

  private currentTab: ModalTab | null = null;
  private activeMenuVenue = 'sushi';
  private readonly economy: EconomyManager;
  private readonly cb: UICallbacks;

  constructor(economy: EconomyManager, cb: UICallbacks) {
    this.economy = economy;
    this.cb = cb;

    document.getElementById('modal-close')!.addEventListener('click', () => this.closeModal());
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.closeModal();
    });
    document.querySelectorAll<HTMLButtonElement>('.modal-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.modalTab as ModalTab;
        if (tab) this.openModal(tab);
      });
    });
  }

  public isModalOpen(): boolean {
    return this.currentTab !== null;
  }

  public closeModal(): void {
    this.currentTab = null;
    this.backdrop.classList.add('hidden');
  }

  public openModal(tab: ModalTab, venueKey?: string): void {
    this.currentTab = tab;
    if (venueKey) this.activeMenuVenue = venueKey;
    this.backdrop.classList.remove('hidden');
    this.renderModal();
  }

  public updateStatusBar(clockStr: string, timeIcon: string, district: string): void {
    const st = this.economy.state;
    const wIcon = st.weather === 'Rain' ? '🌧️' : st.weather === 'Snow' ? '❄️' : timeIcon;
    this.statusEl.textContent = `🐚 ${st.shells}  ·  Day ${st.day} (${this.economy.getSeason()})  ·  ${clockStr} ${wIcon}  ·  ${district}`;

    if (st.activeJob) {
      const j = st.activeJob;
      const step = j.phase === 'pickup' ? `Pick up ${j.cargo}` : `Deliver ${j.cargo}`;
      this.questEl.textContent = `📦 ${j.title} — ${step}`;
      this.questEl.classList.remove('hidden');
    } else {
      const ltr = this.economy.getActiveStoryLetter();
      if (ltr) {
        this.questEl.textContent = `✉️ ${ltr.title} (${st.completedStoryIds.length}/10)`;
        this.questEl.classList.remove('hidden');
      } else {
        this.questEl.classList.add('hidden');
      }
    }
  }

  public setContextPrompt(text: string | null): void {
    if (!text) {
      this.contextEl.classList.add('hidden');
    } else {
      this.contextEl.textContent = text;
      this.contextEl.classList.remove('hidden');
    }
  }

  public drawMinimap(
    p1: { x: number; z: number },
    p2: { x: number; z: number },
    boat: { x: number; z: number },
    beacon: { x: number; z: number } | null
  ): void {
    const ctx = this.mapCtx;
    const s = this.mapCanvas.width;
    const toPx = (wx: number, wz: number): [number, number] => [
      ((wx / WORLD_SIZE) + 0.5) * s,
      (0.5 - wz / WORLD_SIZE) * s,
    ];

    // Bay ocean
    ctx.fillStyle = '#47a9c2';
    ctx.fillRect(0, 0, s, s);

    // Mainland terrace (z > -20)
    const [, coastY] = toPx(0, -20);
    ctx.fillStyle = '#86b56f';
    ctx.fillRect(0, 0, s, coastY);

    // Harbor Canal cut
    const [canX, canTop] = toPx(45, 36);
    ctx.fillStyle = '#47a9c2';
    ctx.fillRect(canX - 2, canTop, 4, coastY - canTop + 2);

    // Massive +106m Snow Peak Alpine Massif (NE)
    const [spX, spY] = toPx(168, 152);
    ctx.fillStyle = '#eef5fb';
    ctx.beginPath();
    ctx.arc(spX, spY, 44, 0, Math.PI * 2);
    ctx.fill();

    // Seabreeze Park peninsula (SE)
    const [pkX, pkY] = toPx(74, -46);
    ctx.fillStyle = '#dec49e';
    ctx.beginPath();
    ctx.arc(pkX, pkY, 12, 0, Math.PI * 2);
    ctx.fill();

    // Button Island (South Bay)
    const [biX, biY] = toPx(22, -82);
    ctx.fillStyle = '#f2d9a8';
    ctx.beginPath();
    ctx.arc(biX, biY, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Footpaths
    ctx.strokeStyle = 'rgba(244, 232, 208, 0.88)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const p of FOOTPATHS) {
      ctx.beginPath();
      p.points.forEach(([x, z], i) => {
        const [cx, cy] = toPx(x, z);
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
    }

    // Boat marker
    const [bx, by] = toPx(boat.x, boat.z);
    ctx.fillStyle = '#fff5e4';
    ctx.fillRect(bx - 3, by - 3, 6, 6);

    // Active Golden Beacon
    if (beacon) {
      const [gx, gy] = toPx(beacon.x, beacon.z);
      ctx.fillStyle = '#ffd95c';
      ctx.beginPath();
      ctx.arc(gx, gy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3c342e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // P2 Cat dot (orange)
    const [c2x, c2y] = toPx(p2.x, p2.z);
    ctx.fillStyle = '#e69553';
    ctx.beginPath();
    ctx.arc(c2x, c2y, 4, 0, Math.PI * 2);
    ctx.fill();

    // P1 Seal dot (white with dark outline)
    const [c1x, c1y] = toPx(p1.x, p1.z);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c1x, c1y, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2d2622';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  public renderModal(): void {
    const st = this.economy.state;
    document.querySelectorAll<HTMLButtonElement>('.modal-tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.modalTab === this.currentTab);
    });

    if (this.currentTab === 'letters') {
      this.titleEl.textContent = `✉️ The 10 Sunken Mailbag Letters (${st.completedStoryIds.length}/10)`;
      const nineDone = st.completedStoryIds.filter((id) => id !== 'letter_10').length;
      this.bodyEl.innerHTML = `
        <p class="modal-intro">Deliver the nine rescued letters in any order to restore Harbor Town and unlock Letter #10!</p>
        <div class="card-grid">
          ${STORY_LETTERS.map((l) => {
            const done = st.completedStoryIds.includes(l.id);
            const active = st.activeStoryId === l.id;
            const locked = Boolean(l.isFinal && nineDone < 9);
            return `
              <div class="shop-card${done ? ' equipped' : ''}">
                <div class="shop-card-top">
                  <span class="job-badge">${done ? 'Delivered ✓' : locked ? 'Locked (9/9)' : active ? 'Tracking ★' : `Letter #${l.num}`}</span>
                  <span class="price-tag">+${l.reward} 🐚</span>
                </div>
                <h3>${l.title}</h3>
                <p>${done ? l.body : l.summary}</p>
                ${
                  !done && !locked
                    ? `<button class="${active ? 'btn-secondary' : 'btn-primary'}" data-track-letter="${l.id}">${active ? 'Tracking on Map' : 'Track Letter'}</button>`
                    : ''
                }
              </div>
            `;
          }).join('')}
        </div>
      `;
      this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-track-letter]').forEach((b) => {
        b.addEventListener('click', () => {
          this.cb.onSelectLetter(b.dataset.trackLetter!);
          this.closeModal();
        });
      });
      return;
    }

    if (this.currentTab === 'board') {
      this.titleEl.textContent = `📮 Rotating Mail & Harbor Freight Board (Day ${st.day})`;
      const activeHtml = st.activeJob
        ? `
          <div class="active-job-card">
            <div>
              <span class="job-badge">${st.activeJob.badge} · ACTIVE</span>
              <h3>${st.activeJob.title}</h3>
              <p>${st.activeJob.desc}</p>
            </div>
            <button class="btn-secondary" data-abandon>Cancel</button>
          </div>
        `
        : '';
      this.bodyEl.innerHTML = `
        ${activeHtml}
        <div class="modal-section-row">
          <h4>Today's Offers</h4>
          <button class="btn-secondary" data-refresh>🔄 Refresh Board</button>
        </div>
        <div class="card-grid">
          ${st.boardJobs
            .map((j) => {
              const cur = st.activeJob?.uid === j.uid;
              return `
                <div class="shop-card">
                  <div class="shop-card-top">
                    <span class="job-badge">${j.badge}</span>
                    <span class="price-tag">+${j.reward} 🐚</span>
                  </div>
                  <h3>${j.title}</h3>
                  <p>${j.desc}</p>
                  <button class="btn-primary" data-accept="${j.uid}" ${cur ? 'disabled' : ''}>${cur ? 'Active' : 'Accept Contract'}</button>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
      this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-accept]').forEach((b) => {
        b.addEventListener('click', () => {
          this.cb.onAcceptJob(b.dataset.accept!);
          this.closeModal();
        });
      });
      this.bodyEl.querySelector('[data-abandon]')?.addEventListener('click', () => {
        this.cb.onAbandonJob();
        this.renderModal();
      });
      this.bodyEl.querySelector('[data-refresh]')?.addEventListener('click', () => {
        this.cb.onRefreshBoard();
        this.renderModal();
      });
      return;
    }

    if (this.currentTab === 'tailor') {
      this.titleEl.textContent = `👒 The Button & Flipper Tailor (${st.shells} 🐚)`;
      const slots: { key: 'eyewear' | 'hat' | 'neck'; label: string }[] = [
        { key: 'eyewear', label: '🕶️ Eyewear' },
        { key: 'hat', label: '👒 Hats & Caps' },
        { key: 'neck', label: '🧥 Scarves, Satchels & Seal-Fit Coats' },
      ];
      this.bodyEl.innerHTML = slots
        .map(
          (s) => `
          <h4 class="slot-heading">${s.label}</h4>
          <div class="card-grid">
            ${TAILOR_CATALOG.filter((i) => i.slot === s.key)
              .map((item) => {
                const owned = st.ownedOutfits.includes(item.id);
                const eq = st.equipped[item.slot] === item.id;
                const afford = st.shells >= item.price;
                return `
                  <div class="shop-card${eq ? ' equipped' : ''}">
                    <div class="shop-card-top">
                      <span class="job-badge">${owned ? 'Owned' : 'In Stock'}</span>
                      <span class="price-tag">${item.price} 🐚</span>
                    </div>
                    <h3>${item.name}</h3>
                    <p>${item.desc}</p>
                    <button class="${eq ? 'btn-secondary' : 'btn-primary'}" data-buy-outfit="${item.id}" ${!owned && !afford ? 'disabled' : ''}>
                      ${eq ? 'Equipped ✓' : owned ? 'Wear' : `Buy (${item.price} 🐚)`}
                    </button>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        )
        .join('');
      this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-buy-outfit]').forEach((b) => {
        b.addEventListener('click', () => {
          this.cb.onBuyOutfit(b.dataset.buyOutfit!);
          this.renderModal();
        });
      });
      return;
    }

    if (this.currentTab === 'townhall') {
      this.titleEl.textContent = `🏛️ Harbor Town Hall — Weather, Projects & Posters (${st.shells} 🐚)`;
      this.bodyEl.innerHTML = `
        <div class="townhall-controls">
          <div>
            <strong>Season:</strong>
            ${SEASONS.map((sn, idx) => `<button class="${st.seasonIdx === idx ? 'btn-primary' : 'btn-secondary'}" data-season="${idx}">${sn}</button>`).join(' ')}
          </div>
          <div>
            <strong>Weather:</strong>
            ${WEATHERS.map((w) => `<button class="${st.weather === w ? 'btn-primary' : 'btn-secondary'}" data-weather="${w}">${w}</button>`).join(' ')}
          </div>
          <div>
            <button class="btn-primary" data-next-day>🌅 Sleep / Advance to Next Morning</button>
          </div>
        </div>

        <h4 class="slot-heading">🏗️ Village Building Projects</h4>
        <div class="card-grid">
          ${VILLAGE_PROJECTS.map((p) => {
            const built = st.builtProjects.includes(p.id);
            const afford = st.shells >= p.price;
            return `
              <div class="shop-card${built ? ' equipped' : ''}">
                <div class="shop-card-top">
                  <span class="job-badge">${built ? 'Built ✓' : 'Blueprint'}</span>
                  <span class="price-tag">${p.price} 🐚</span>
                </div>
                <h3>${p.name}</h3>
                <p>${p.desc}</p>
                <p class="reward-note">★ ${p.reward}</p>
                <button class="${built ? 'btn-secondary' : 'btn-primary'}" data-build="${p.id}" ${built || !afford ? 'disabled' : ''}>
                  ${built ? 'Built in Town ✓' : `Build (${p.price} 🐚)`}
                </button>
              </div>
            `;
          }).join('')}
        </div>

        <h4 class="slot-heading">📢 Town Advertising Poster Leases (Earn Shells!)</h4>
        <div class="card-grid">
          ${POSTER_LEASES.map((l) => {
            const act = st.activeLeases.find((x) => x.id === l.id);
            return `
              <div class="shop-card${act ? ' equipped' : ''}">
                <div class="shop-card-top">
                  <span class="job-badge">${act ? `${act.daysLeft}d left` : `${l.days} days`}</span>
                  <span class="price-tag">+${l.payout} 🐚</span>
                </div>
                <h3>${l.title}</h3>
                <p>${l.desc}</p>
                <button class="${act ? 'btn-secondary' : 'btn-primary'}" data-lease="${l.id}" ${act ? 'disabled' : ''}>
                  ${act ? 'Posted ✓' : 'Lease Board'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;

      this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-season]').forEach((b) =>
        b.addEventListener('click', () => {
          this.cb.onSetSeason(Number(b.dataset.season));
          this.renderModal();
        })
      );
      this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach((b) =>
        b.addEventListener('click', () => {
          this.cb.onSetWeather(b.dataset.weather as Weather);
          this.renderModal();
        })
      );
      this.bodyEl.querySelector('[data-next-day]')?.addEventListener('click', () => {
        this.cb.onAdvanceDay();
        this.renderModal();
      });
      this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-build]').forEach((b) =>
        b.addEventListener('click', () => {
          this.cb.onBuildProject(b.dataset.build!);
          this.renderModal();
        })
      );
      this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-lease]').forEach((b) =>
        b.addEventListener('click', () => {
          this.cb.onStartLease(b.dataset.lease!);
          this.renderModal();
        })
      );
      return;
    }

    if (this.currentTab === 'menu') {
      const venue = VENUE_MENUS[this.activeMenuVenue] ?? VENUE_MENUS.sushi;
      this.titleEl.textContent = `🍽️ ${venue.name} Menu (${st.shells} 🐚)`;
      this.bodyEl.innerHTML = `
        <div class="card-grid">
          ${venue.items
            .map((item) => {
              const afford = st.shells >= item.price;
              return `
                <div class="shop-card">
                  <div class="shop-card-top">
                    <span class="job-badge">${item.tag}</span>
                    <span class="price-tag">${item.price} 🐚</span>
                  </div>
                  <h3>${item.name}</h3>
                  <button class="btn-primary" data-order-meal="${item.id}" ${!afford ? 'disabled' : ''}>Order &amp; Enjoy (${item.price} 🐚)</button>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
      this.bodyEl.querySelectorAll<HTMLButtonElement>('[data-order-meal]').forEach((b) => {
        b.addEventListener('click', () => {
          const item = venue.items.find((x) => x.id === b.dataset.orderMeal);
          if (item) {
            this.cb.onOrderMeal(item);
            this.renderModal();
          }
        });
      });
    }
  }
}
