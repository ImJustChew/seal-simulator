import { TAILOR_CATALOG, VILLAGE_PROJECTS } from './economy.js';

/**
 * Storybook Paper Modal UI for:
 * - Rotating Mail & Freight Board + Story Letters
 * - Button & Flipper Tailor 3D Wardrobe Shop
 * - Harbor Town Village Projects
 */
export function createSealMailUI(economy, callbacks) {
  const backdrop = document.getElementById('modal-backdrop');
  const modalBody = document.getElementById('modal-body');
  const modalTitle = document.getElementById('modal-title');
  const shellsEl = document.getElementById('shells-count');
  const dayEl = document.getElementById('day-count');
  const activeJobBanner = document.getElementById('active-job-banner');
  const activeJobText = document.getElementById('active-job-text');

  let currentTab = null; // 'board' | 'tailor' | 'projects' | null

  function isOpen() {
    return currentTab !== null;
  }

  function closeModal() {
    currentTab = null;
    backdrop.classList.add('hidden');
  }

  function refreshHud() {
    const st = economy.state;
    shellsEl.textContent = `${st.shells}`;
    dayEl.textContent = `Day ${st.day}`;

    if (st.activeJob) {
      const j = st.activeJob;
      const stepHint =
        j.kind === 'sushi'
          ? `Serve plates (${j.progress || 0}/${j.targetCount || 3})`
          : j.phase === 'pickup'
            ? `Pick up: ${j.cargo} (follow golden beacon)`
            : `Deliver: ${j.cargo} (follow golden beacon)`;
      activeJobText.textContent = `${j.badge}: ${j.title} — ${stepHint}`;
      activeJobBanner.classList.remove('hidden');
    } else {
      activeJobBanner.classList.add('hidden');
    }

    if (currentTab) renderModal();
  }

  function openModal(tab = 'board') {
    currentTab = tab;
    backdrop.classList.remove('hidden');
    renderModal();
  }

  function renderModal() {
    const st = economy.state;
    document.querySelectorAll('.modal-tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.modalTab === currentTab);
    });

    if (currentTab === 'board') {
      modalTitle.textContent = '📮 Post Office Mail & Freight Board';
      const activeHtml = st.activeJob
        ? `
          <div class="active-job-card">
            <div>
              <span class="job-badge">${st.activeJob.badge} · ACTIVE</span>
              <h3>${st.activeJob.title}</h3>
              <p>${st.activeJob.desc}</p>
            </div>
            <button class="btn-secondary" data-abandon-job>Cancel</button>
          </div>
        `
        : '';

      const jobsHtml = st.boardJobs
        .map((j) => {
          const isCurrent = st.activeJob?.uid === j.uid;
          return `
            <div class="shop-card">
              <div class="shop-card-top">
                <span class="job-badge">${j.badge}</span>
                <span class="price-tag">+${j.reward} 🐚</span>
              </div>
              <h3>${j.title}</h3>
              <p>${j.desc}</p>
              <button class="btn-primary" data-accept-job="${j.uid}" ${isCurrent ? 'disabled' : ''}>
                ${isCurrent ? 'In Progress' : 'Accept Job'}
              </button>
            </div>
          `;
        })
        .join('');

      const lettersHtml = st.unlockedLetters
        .slice()
        .reverse()
        .map((txt) => `<li class="letter-item">${txt}</li>`)
        .join('');

      modalBody.innerHTML = `
        ${activeHtml}
        <div class="modal-section-row">
          <h4>Today's Offers (Day ${st.day})</h4>
          <button class="btn-secondary" data-refresh-board>🔄 Refresh Board</button>
        </div>
        <div class="card-grid">${jobsHtml}</div>
        <h4 class="letters-heading">✉️ Collected Harbor Letters (${st.unlockedLetters.length})</h4>
        <ul class="letters-list">${lettersHtml}</ul>
      `;

      modalBody.querySelectorAll('[data-accept-job]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const job = economy.acceptJob(btn.dataset.acceptJob);
          if (job) {
            callbacks.onJobAccepted?.(job);
            refreshHud();
            closeModal();
          }
        });
      });

      const abandonBtn = modalBody.querySelector('[data-abandon-job]');
      if (abandonBtn) {
        abandonBtn.addEventListener('click', () => {
          economy.abandonJob();
          callbacks.onJobAbandoned?.();
          refreshHud();
        });
      }

      const refBtn = modalBody.querySelector('[data-refresh-board]');
      if (refBtn) {
        refBtn.addEventListener('click', () => {
          economy.rollBoard(true);
          callbacks.onBoardRefreshed?.();
          renderModal();
        });
      }
      return;
    }

    if (currentTab === 'tailor') {
      modalTitle.textContent = `👒 Button & Flipper Tailor (${st.shells} 🐚)`;
      const slots = [
        { key: 'eyewear', label: '🕶️ Eyewear' },
        { key: 'hat', label: '👒 Hats & Caps' },
        { key: 'neck', label: '🎀 Bow Ties & Scarves' },
      ];
      modalBody.innerHTML = slots
        .map((s) => {
          const items = TAILOR_CATALOG.filter((item) => item.slot === s.key)
            .map((item) => {
              const owned = st.ownedOutfits.includes(item.id);
              const equipped = st.equipped[item.slot] === item.id;
              const canAfford = st.shells >= item.price;
              const btnLabel = equipped ? 'Equipped ✓' : owned ? 'Wear' : `Buy (${item.price} 🐚)`;
              return `
                <div class="shop-card${equipped ? ' equipped' : ''}">
                  <div class="shop-card-top">
                    <span class="job-badge">${owned ? 'Owned' : 'In Stock'}</span>
                    <span class="price-tag">${item.price} 🐚</span>
                  </div>
                  <h3>${item.name}</h3>
                  <p>${item.desc}</p>
                  <button class="${equipped ? 'btn-secondary' : 'btn-primary'}" data-buy-outfit="${item.id}" ${!owned && !canAfford ? 'disabled' : ''}>
                    ${btnLabel}
                  </button>
                </div>
              `;
            })
            .join('');
          return `<h4 class="slot-heading">${s.label}</h4><div class="card-grid">${items}</div>`;
        })
        .join('');

      modalBody.querySelectorAll('[data-buy-outfit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = economy.buyOutfit(btn.dataset.buyOutfit);
          if (res.ok) {
            callbacks.onOutfitChanged?.(res);
            refreshHud();
          }
        });
      });
      return;
    }

    if (currentTab === 'projects') {
      modalTitle.textContent = `🏗️ Harbor Town Projects (${st.shells} 🐚)`;
      modalBody.innerHTML = `
        <p class="projects-intro">Spend earned shells to build lasting landmarks around Harbor Town!</p>
        <div class="card-grid">
          ${VILLAGE_PROJECTS.map((p) => {
            const built = st.builtProjects.includes(p.id);
            const canAfford = st.shells >= p.price;
            return `
              <div class="shop-card${built ? ' equipped' : ''}">
                <div class="shop-card-top">
                  <span class="job-badge">${built ? 'Built ✓' : 'Blueprint'}</span>
                  <span class="price-tag">${p.price} 🐚</span>
                </div>
                <h3>${p.name}</h3>
                <p>${p.desc}</p>
                <p class="reward-note">★ ${p.reward}</p>
                <button class="${built ? 'btn-secondary' : 'btn-primary'}" data-build-project="${p.id}" ${built || !canAfford ? 'disabled' : ''}>
                  ${built ? 'Open in Town ✓' : `Build (${p.price} 🐚)`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;

      modalBody.querySelectorAll('[data-build-project]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = economy.buildProject(btn.dataset.buildProject);
          if (res.ok) {
            callbacks.onProjectBuilt?.(res.project);
            refreshHud();
          }
        });
      });
    }
  }

  document.getElementById('modal-close').addEventListener('click', closeModal);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });
  document.querySelectorAll('.modal-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentTab = btn.dataset.modalTab;
      renderModal();
    });
  });

  refreshHud();

  return {
    openModal,
    closeModal,
    isOpen,
    refreshHud,
  };
}
