(function () {
  const STORAGE_KEY = "sp_checklist_state_v1";

  const ICONS = {
    youtube:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z"/></svg>',
    instagram:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
    facebook:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.6 21v-8.2h2.7l.4-3.2h-3.1V7.6c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.4v3.2h2.8V21h3.4Z"/></svg>',
    tiktok:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3v12.4a2.6 2.6 0 1 1-1.8-2.5V9.8a5.6 5.6 0 1 0 4.8 5.6V9.1a7.2 7.2 0 0 0 4.2 1.3V7.4a4.3 4.3 0 0 1-3.1-1.6Z"/></svg>'
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderChannels(channels) {
    const container = document.getElementById("channel-list");
    container.innerHTML = channels
      .map(
        (ch) => `
      <a class="channel-card" id="channel-${escapeHtml(ch.id)}" href="${escapeHtml(ch.url)}" target="_blank" rel="noopener noreferrer">
        <div class="channel-left">
          <div class="channel-icon">${ICONS[ch.id] || ""}</div>
          <div class="channel-meta">
            <div class="channel-title-row">
              <span class="channel-name">${escapeHtml(ch.name)}</span>
              <span class="channel-handle">${escapeHtml(ch.handle)}</span>
            </div>
            <p class="channel-desc">${escapeHtml(ch.desc)}</p>
          </div>
        </div>
        <span class="channel-arrow" aria-hidden="true">&rarr;</span>
      </a>`
      )
      .join("");
  }

  function renderRecommendations(recs, activeCategory) {
    const container = document.getElementById("recommendation-list");
    const filtered =
      activeCategory === "semua"
        ? recs
        : recs.filter((item) => item.category === activeCategory);

    container.innerHTML = filtered
      .map((item) => {
        const hasUrl = Boolean(item.affiliate_url && item.affiliate_url.trim());
        const actionHtml = hasUrl
          ? `<a class="rec-action rec-action--live" id="rec-link-${escapeHtml(item.id)}" href="${escapeHtml(item.affiliate_url)}" target="_blank" rel="noopener noreferrer sponsored">Cek harga &amp; ulasan &rarr;</a>`
          : `<span class="rec-action rec-action--soon">Tautan segera aktif — pantau di video terbaru</span>`;
        return `
      <article class="rec-card" id="rec-${escapeHtml(item.id)}">
        <div class="rec-top">
          <span class="rec-cat">${escapeHtml(item.category_label)}</span>
        </div>
        <h3 class="rec-name">${escapeHtml(item.name)}</h3>
        <p class="rec-benefit">${escapeHtml(item.benefit)}</p>
        <p class="rec-tip"><strong>Tips:</strong> ${escapeHtml(item.tip)}</p>
        ${actionHtml}
      </article>`;
      })
      .join("");
  }

  function renderFilters(categories, recs) {
    const bar = document.getElementById("filter-bar");
    let active = "semua";

    function draw() {
      bar.innerHTML = categories
        .map(
          (cat) => `
        <button
          type="button"
          class="filter-tab"
          role="tab"
          id="filter-${escapeHtml(cat.id)}"
          aria-selected="${cat.id === active ? "true" : "false"}"
          data-cat="${escapeHtml(cat.id)}"
        >${escapeHtml(cat.label)}</button>`
        )
        .join("");
      bar.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          active = btn.getAttribute("data-cat");
          draw();
          renderRecommendations(recs, active);
        });
      });
    }

    draw();
    renderRecommendations(recs, active);
  }

  function renderChecklists(checklists) {
    const container = document.getElementById("checklist-list");
    const state = loadState();

    function draw() {
      container.innerHTML = checklists
        .map((group, gIdx) => {
          const doneCount = group.items.filter((_, idx) => Boolean(state[`${group.id}_${idx}`])).length;
          const isDone = doneCount === group.items.length;
          const rows = group.items
            .map((text, idx) => {
              const key = `${group.id}_${idx}`;
              const checked = Boolean(state[key]);
              return `
            <label class="check-row ${checked ? "is-checked" : ""}" for="chk-${escapeHtml(key)}">
              <input
                type="checkbox"
                id="chk-${escapeHtml(key)}"
                data-key="${escapeHtml(key)}"
                ${checked ? "checked" : ""}
              />
              <span>${escapeHtml(text)}</span>
            </label>`;
            })
            .join("");

          return `
        <details class="check-card" id="group-${escapeHtml(group.id)}" ${gIdx === 0 ? "open" : ""}>
          <summary class="check-summary">
            <div>
              <span class="check-code">${escapeHtml(group.code)}</span>
              <span class="check-title">${escapeHtml(group.title)}</span>
              <span class="check-sub">${escapeHtml(group.subtitle)}</span>
            </div>
            <span class="check-progress ${isDone ? "is-done" : ""}">${doneCount}/${group.items.length}</span>
          </summary>
          <div class="check-items">${rows}</div>
        </details>`;
        })
        .join("");

      container.querySelectorAll('input[type="checkbox"]').forEach((input) => {
        input.addEventListener("change", () => {
          const key = input.getAttribute("data-key");
          state[key] = input.checked;
          saveState(state);
          const label = input.closest("label");
          if (label) label.classList.toggle("is-checked", input.checked);
          const details = input.closest("details");
          if (details) {
            const total = details.querySelectorAll('input[type="checkbox"]').length;
            const done = details.querySelectorAll('input[type="checkbox"]:checked').length;
            const badge = details.querySelector(".check-progress");
            if (badge) {
              badge.textContent = `${done}/${total}`;
              badge.classList.toggle("is-done", done === total);
            }
          }
        });
      });
    }

    draw();

    const resetBtn = document.getElementById("reset-checklists");
    resetBtn.addEventListener("click", () => {
      Object.keys(state).forEach((k) => delete state[k]);
      saveState(state);
      draw();
    });
  }

  document.getElementById("year").textContent = String(new Date().getFullYear());

  fetch("links.json")
    .then((res) => {
      if (!res.ok) throw new Error(`Gagal memuat links.json (${res.status})`);
      return res.json();
    })
    .then((data) => {
      renderChannels(data.channels || []);
      renderFilters(data.categories || [], data.recommendations || []);
      renderChecklists(data.checklists || []);
    })
    .catch((err) => {
      console.error(err);
      document.getElementById("channel-list").innerHTML =
        '<p style="color:#52615a;font-size:0.9rem;">Data tautan sedang dimuat ulang. Coba refresh halaman ini.</p>';
    });
})();
