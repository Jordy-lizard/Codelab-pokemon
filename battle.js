/* ═══════════════════════════════════════════════════════════
   POKÉMON BATTLE ARENA — with Status Effects
   Status: Burn 🔥 | Poison ☠️ | Sleep 😴 | Paralysis ⚡ | Freeze ❄️
═══════════════════════════════════════════════════════════ */

const TYPE_COLORS = {
  fire:'#f08030', water:'#6890f0', grass:'#78c850', electric:'#f8d030',
  ground:'#e0c068', rock:'#b8a038', normal:'#a8a878', poison:'#a040a0',
  psychic:'#f85888', ice:'#98d8d8', dragon:'#7038f8', dark:'#705848',
  fairy:'#ee99ac', fighting:'#c03028', flying:'#a890f0', ghost:'#705898',
  bug:'#a8b820', steel:'#b8b8d0'
};

const typeChart = {
  normal:   { rock:0.5, ghost:0, steel:0.5 },
  fire:     { fire:0.5, water:0.5, grass:2, ice:2, bug:2, rock:0.5, dragon:0.5, steel:2 },
  water:    { fire:2, water:0.5, grass:0.5, ground:2, rock:2, dragon:0.5 },
  electric: { water:2, electric:0.5, grass:0.5, ground:0, flying:2, dragon:0.5 },
  grass:    { fire:0.5, water:2, grass:0.5, poison:0.5, ground:2, flying:0.5, bug:0.5, rock:2, dragon:0.5, steel:0.5 },
  ice:      { fire:0.5, water:0.5, grass:2, ice:0.5, ground:2, flying:2, dragon:2, steel:0.5 },
  fighting: { normal:2, ice:2, poison:0.5, flying:0.5, psychic:0.5, bug:0.5, rock:2, ghost:0, dark:2, steel:2, fairy:0.5 },
  poison:   { grass:2, poison:0.5, ground:0.5, rock:0.5, ghost:0.5, steel:0, fairy:2 },
  ground:   { fire:2, electric:2, grass:0.5, poison:2, flying:0, bug:0.5, rock:2, steel:2 },
  flying:   { electric:0.5, grass:2, fighting:2, bug:2, rock:0.5, steel:0.5 },
  psychic:  { fighting:2, poison:2, psychic:0.5, dark:0, steel:0.5 },
  bug:      { fire:0.5, grass:2, fighting:0.5, flying:0.5, psychic:2, ghost:0.5, dark:2, steel:0.5, fairy:0.5 },
  rock:     { fire:2, ice:2, fighting:0.5, ground:0.5, flying:2, bug:2, steel:0.5 },
  ghost:    { normal:0, psychic:2, ghost:2, dark:0.5 },
  dragon:   { dragon:2, steel:0.5, fairy:0 },
  dark:     { fighting:0.5, psychic:2, ghost:2, dark:0.5, fairy:0.5 },
  steel:    { fire:0.5, water:0.5, electric:0.5, ice:2, rock:2, steel:0.5, fairy:2 },
  fairy:    { fire:0.5, fighting:2, poison:0.5, dragon:2, dark:2, steel:0.5 }
};

/* ════════════════════════════════
   STATUS EFFECT DEFINITIONS
   Each move type that can inflict a status,
   and the chance (0-1) of inflicting it.
════════════════════════════════ */
const STATUS = {
  burn:       { emoji: '🔥', label: 'Burned',     color: '#f08030' },
  poison:     { emoji: '☠️',  label: 'Poisoned',   color: '#a040a0' },
  sleep:      { emoji: '😴', label: 'Asleep',     color: '#8892b0' },
  paralysis:  { emoji: '⚡', label: 'Paralyzed',  color: '#f8d030' },
  freeze:     { emoji: '❄️',  label: 'Frozen',     color: '#98d8d8' },
};

// Types that are immune to certain statuses
const STATUS_IMMUNITY = {
  burn:      ['fire'],
  poison:    ['poison', 'steel'],
  freeze:    ['ice', 'fire'],
  paralysis: ['electric'],
  sleep:     [],
};

/* ── PokeAPI ailment name → our status key ── */
const AILMENT_MAP = {
  'burn':         'burn',
  'poison':       'poison',
  'paralysis':    'paralysis',
  'sleep':        'sleep',
  'freeze':       'freeze',
  'badly-poisoned': 'poison',
};

/* ── Pure status moves (no damage, guaranteed effect) ── */
const STATUS_MOVES = {
  // Sleep
  'spore':          { status: 'sleep',     accuracy: 1.00 },
  'sleep-powder':   { status: 'sleep',     accuracy: 0.75 },
  'hypnosis':       { status: 'sleep',     accuracy: 0.60 },
  'sing':           { status: 'sleep',     accuracy: 0.55 },
  'lovely-kiss':    { status: 'sleep',     accuracy: 0.75 },
  'grass-whistle':  { status: 'sleep',     accuracy: 0.55 },
  'yawn':           { status: 'sleep',     accuracy: 1.00 },
  // Poison
  'poison-powder':  { status: 'poison',    accuracy: 0.75 },
  'toxic':          { status: 'poison',    accuracy: 0.90 },
  'poison-gas':     { status: 'poison',    accuracy: 0.90 },
  // Paralysis
  'stun-spore':     { status: 'paralysis', accuracy: 0.75 },
  'thunder-wave':   { status: 'paralysis', accuracy: 0.90 },
  'glare':          { status: 'paralysis', accuracy: 0.90 },
  // Burn
  'will-o-wisp':    { status: 'burn',      accuracy: 0.85 },
  // Freeze (no pure freeze moves in mainline games, but adding for fun)
};

const game = {
  players: { 1: null, 2: null },
  busy: false,
  started: false,
  moveCache: {}
};

let allPokemon = [];

const modal = {
  player: null,
  allMoves: [],
  selected: [],
  filter: ''
};

/* ════════════════════════════════
   FETCH POKEMON LIST
════════════════════════════════ */
async function fetchPokemonList() {
  try {
    const res  = await fetch("https://pokeapi.co/api/v2/pokemon?limit=1300");
    const data = await res.json();
    allPokemon = data.results;
    log("Ready! Search for a Pokémon to begin.", "log-info");
  } catch(e) {
    log("⚠️ Could not load Pokémon list. Check your connection.", "log-info");
  }
}

/* ════════════════════════════════
   LOAD POKEMON
════════════════════════════════ */
async function loadPokemon(player, name) {
  try {
    log(`Loading ${name}…`, "log-info");
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${name.toLowerCase()}`);
    if (!res.ok) throw new Error("Not found");
    const data = await res.json();

    const hp = data.stats[0].base_stat * 2;

    game.players[player] = {
      name:    data.name,
      hp, currentHp: hp,
      attack:  data.stats[1].base_stat,
      defense: data.stats[2].base_stat,
      spAtk:   data.stats[3].base_stat,
      spDef:   data.stats[4].base_stat,
      speed:   data.stats[5].base_stat,
      types:   data.types.map(t => t.type.name),
      sprite:  data.sprites.front_default,
      moves:   [],
      status:  null,       // current status effect
      sleepTurns: 0,       // turns left asleep
    };

    showPokemonUI(player, data);
    await openMovePicker(player, data);

  } catch(e) {
    log(`⚠️ Could not load "${name}". Try another name.`, "log-info");
  }
}

/* ── Show Pokémon in card ── */
function showPokemonUI(player, data) {
  const placeholder = document.getElementById(`p${player}-placeholder`);
  const sprite      = document.getElementById(`p${player}-img`);
  const pname       = document.getElementById(`p${player}-pname`);

  placeholder.style.display = "none";
  sprite.src = data.sprites.front_default;
  sprite.style.display = "block";
  pname.textContent = data.name;
  pname.style.display = "block";

  const typesEl = document.getElementById(`p${player}-types`);
  typesEl.innerHTML = data.types.map(t =>
    `<span class="type-badge type-${t.type.name}">${t.type.name}</span>`
  ).join("");

  document.getElementById(`p${player}-atk`).textContent = data.stats[1].base_stat;
  document.getElementById(`p${player}-def`).textContent = data.stats[2].base_stat;
  document.getElementById(`p${player}-spd`).textContent = data.stats[5].base_stat;
  document.getElementById(`p${player}-stats`).style.display = "flex";
  document.getElementById(`p${player}-hp-section`).style.display = "block";
  updateHP(player);
}

/* ════════════════════════════════
   MOVE PICKER MODAL
════════════════════════════════ */
async function openMovePicker(player, pokeData) {
  modal.player   = player;
  modal.selected = [];
  modal.filter   = '';
  modal.allMoves = [];

  document.getElementById("modal-sprite").src = pokeData.sprites.front_default;
  document.getElementById("modal-title").textContent = pokeData.name;
  document.getElementById("modal-search").value = '';
  document.getElementById("btn-confirm").disabled = true;

  renderSelectedPreview();
  document.getElementById("move-list").innerHTML =
    `<div style="grid-column:1/-1;text-align:center;padding:24px;color:var(--muted);font-size:13px">⏳ Loading moves…</div>`;

  document.getElementById("move-modal").classList.add("open");

  const learnset = pokeData.moves.map(m => m.move.name);
  const results  = [];
  const batchSize = 15;

  for (let i = 0; i < learnset.length; i += batchSize) {
    const batch = learnset.slice(i, i + batchSize);
    const fetched = await Promise.all(batch.map(async name => {
      if (game.moveCache[name]) return game.moveCache[name];
      try {
        const r = await fetch(`https://pokeapi.co/api/v2/move/${name}`);
        const d = await r.json();
        // Extract ailment info from API meta
        const ailmentName = d.meta?.ailment?.name;
        const ailmentChance = d.meta?.ailment_chance || 0;
        d._ailment = AILMENT_MAP[ailmentName] || null;
        d._ailmentChance = ailmentChance / 100; // API gives 0-100, we use 0-1
        game.moveCache[name] = d;
        return d;
      } catch(_) {
        return { name, power: null, type: { name: 'normal' }, damage_class: { name: 'physical' } };
      }
    }));
    results.push(...fetched);
  }

  modal.allMoves = results
    .filter(m => (m.power && m.power > 0) || STATUS_MOVES[m.name])
    .sort((a, b) => {
      // Status moves go to the bottom, sorted among themselves
      const aStatus = !!STATUS_MOVES[a.name];
      const bStatus = !!STATUS_MOVES[b.name];
      if (aStatus !== bStatus) return aStatus ? 1 : -1;
      return a.type.name.localeCompare(b.type.name) || a.name.localeCompare(b.name);
    });

  renderMoveList();
}

/* ── Render move list ── */
function renderMoveList() {
  const list   = document.getElementById("move-list");
  const filter = modal.filter.toLowerCase();
  const moves  = modal.allMoves.filter(m => !filter || m.name.includes(filter));
  const isFull = modal.selected.length >= 4;

  if (!moves.length) {
    list.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:24px;color:var(--muted)">No moves found.</div>`;
    return;
  }

  list.innerHTML = moves.map(m => {
    const isSelected = modal.selected.includes(m.name);
    const cls   = isSelected ? 'move-option selected' : isFull ? 'move-option full' : 'move-option';
    const color = TYPE_COLORS[m.type.name] || '#aaa';
    const dmgClass = m.damage_class?.name || 'physical';
    // Show status badge if this move has a side-effect ailment (from API)
    const sideAilment = !STATUS_MOVES[m.name] && m._ailment && m._ailmentChance > 0;
    const statusBadge = sideAilment
      ? `<span style="margin-left:4px" title="${m._ailmentChance*100}% ${m._ailment}">${STATUS[m._ailment]?.emoji || ''}</span>`
      : '';

    const isStatusMove = !!STATUS_MOVES[m.name];
    if (isStatusMove) {
      const sm = STATUS_MOVES[m.name];
      const si = STATUS[sm.status];
      return `<div class="${cls} status-move-option" data-move="${m.name}">
        <div class="mo-name">${m.name.replace(/-/g,' ')} ${si.emoji}</div>
        <div class="mo-meta">
          <span class="mo-type-pip" style="background:${color}"></span>
          <span style="color:${color}">${m.type.name}</span>
          <span style="color:${si.color}">· ${si.label} (${Math.round(sm.accuracy*100)}% acc)</span>
        </div>
      </div>`;
    }

    return `<div class="${cls}" data-move="${m.name}">
      <div class="mo-name">${m.name.replace(/-/g,' ')}${statusBadge}</div>
      <div class="mo-meta">
        <span class="mo-type-pip" style="background:${color}"></span>
        <span style="color:${color}">${m.type.name}</span>
        <span>· PWR ${m.power}</span>
        <span style="color:var(--muted)">· ${dmgClass}</span>
      </div>
    </div>`;
  }).join('');

  list.querySelectorAll('.move-option').forEach(el => {
    el.addEventListener('click', () => {
      const name = el.dataset.move;
      if (modal.selected.includes(name)) return;
      if (modal.selected.length >= 4) return;
      modal.selected.push(name);
      renderSelectedPreview();
      renderMoveList();
      document.getElementById("btn-confirm").disabled = modal.selected.length < 1;
    });
  });
}

/* ── Selected moves preview ── */
function renderSelectedPreview() {
  const el = document.getElementById("selected-preview");
  const remaining = 4 - modal.selected.length;

  const tags = modal.selected.map(name =>
    `<div class="selected-tag">
      ${name.replace(/-/g,' ')}
      <span class="remove-tag" data-remove="${name}">✕</span>
    </div>`
  ).join('');

  const slots = Array(remaining).fill('<div class="empty-slot"></div>').join('');
  el.innerHTML = tags + `<div class="empty-slots">${slots}</div>`;

  el.querySelectorAll('.remove-tag').forEach(btn => {
    btn.addEventListener('click', () => {
      modal.selected = modal.selected.filter(n => n !== btn.dataset.remove);
      renderSelectedPreview();
      renderMoveList();
      document.getElementById("btn-confirm").disabled = modal.selected.length < 1;
    });
  });
}

document.getElementById("btn-random").addEventListener("click", () => {
  const pool = modal.allMoves.filter(m => !modal.selected.includes(m.name));
  modal.selected = pool.sort(() => Math.random() - 0.5).slice(0, 4).map(m => m.name);
  renderSelectedPreview();
  renderMoveList();
  document.getElementById("btn-confirm").disabled = false;
});

document.getElementById("modal-search").addEventListener("input", e => {
  modal.filter = e.target.value.trim();
  renderMoveList();
});

document.getElementById("btn-confirm").addEventListener("click", () => {
  if (modal.selected.length === 0) return;
  const player = modal.player;
  game.players[player].moves = modal.selected.map(name => ({ move: { name } }));
  document.getElementById("move-modal").classList.remove("open");
  renderMoveBtns(player);
  log(`<b style="text-transform:capitalize">${game.players[player].name}</b> ready with ${modal.selected.length} moves!`, "log-info");
  checkReadyState();
});

/* ════════════════════════════════
   RENDER MOVE BUTTONS
════════════════════════════════ */
function renderMoveBtns(player) {
  const container = document.getElementById(`p${player}-moves`);
  container.innerHTML = "";
  const p = game.players[player];
  if (!p || !p.moves.length) return;

  p.moves.forEach(m => {
    const cached = game.moveCache[m.move.name];
    const btn    = document.createElement("button");
    btn.className = "move-btn";
    btn.disabled  = true;

    const power  = cached?.power || "—";
    const type   = cached?.type?.name || "normal";
    const isStatusMove = !!STATUS_MOVES[m.move.name];
    const cached2 = game.moveCache[m.move.name];
    const sideEmoji = (!isStatusMove && cached2?._ailment && cached2?._ailmentChance > 0)
      ? ` ${STATUS[cached2._ailment]?.emoji || ''}` : '';

    if (isStatusMove) {
      const sm = STATUS_MOVES[m.move.name];
      const si = STATUS[sm.status];
      btn.innerHTML = `${m.move.name.replace(/-/g," ")} ${si.emoji}<span class="move-sub">${type} · ${si.label} · ${Math.round(sm.accuracy*100)}% acc</span>`;
      btn.style.borderColor = si.color + '55';
    } else {
      btn.innerHTML = `${m.move.name.replace(/-/g," ")}${sideEmoji}<span class="move-sub">${type} · PWR ${power}</span>`;
    }

    if (player === 1) {
      btn.onclick = () => {
        if (game.busy || !game.started) return;
        takeTurn(m.move.name, aiMove(2));
      };
    }

    container.appendChild(btn);
  });
}

/* ════════════════════════════════
   AUTOCOMPLETE
════════════════════════════════ */
function setupAutocomplete(player) {
  const input = document.getElementById(`p${player}-name`);
  const box   = document.getElementById(`p${player}-suggestions`);

  input.addEventListener("input", () => {
    const val = input.value.toLowerCase().trim();
    box.innerHTML = "";
    if (val.length < 1) return;

    allPokemon.filter(p => p.name.startsWith(val)).slice(0, 8).forEach(p => {
      const div = document.createElement("div");
      div.className = "suggestion-item";
      div.textContent = p.name;
      div.onclick = async () => {
        input.value = p.name;
        box.innerHTML = "";
        await loadPokemon(player, p.name);
      };
      box.appendChild(div);
    });
  });

  document.addEventListener("click", e => {
    if (!input.contains(e.target) && !box.contains(e.target)) box.innerHTML = "";
  });
}

/* ════════════════════════════════
   BATTLE START
════════════════════════════════ */
function checkReadyState() {
  const p1ready = game.players[1]?.moves?.length > 0;
  const p2ready = game.players[2]?.moves?.length > 0;
  const ready   = p1ready && p2ready;
  document.getElementById("start-btn").disabled = !ready;

  const banner = document.getElementById("status-banner");
  if (!p1ready && !p2ready)     banner.textContent = "Choose both Pokémon to start!";
  else if (!p1ready)            banner.textContent = "Waiting for Player 1 to pick moves…";
  else if (!p2ready)            banner.textContent = "Waiting for Player 2 to pick moves…";
  else                          banner.textContent = "Both Pokémon ready — press START BATTLE!";
  banner.className = "status-banner visible waiting";
}

document.getElementById("start-btn").addEventListener("click", () => {
  if (!game.players[1]?.moves?.length || !game.players[2]?.moves?.length) return;
  startBattle();
});

function startBattle() {
  game.started = true;
  game.busy    = false;

  for (const p of [1, 2]) {
    game.players[p].currentHp  = game.players[p].hp;
    game.players[p].status     = null;
    game.players[p].sleepTurns = 0;
    updateHP(p);
    updateStatusBadge(p);
  }

  document.querySelectorAll("#p1-moves .move-btn").forEach(b => b.disabled = false);
  document.getElementById("start-btn").disabled = true;

  const banner = document.getElementById("status-banner");
  banner.textContent = "⚔️ Battle started! Choose a move!";
  banner.className   = "status-banner visible fighting";

  log("━━━ BATTLE START ━━━", "log-win");
  const p1 = game.players[1], p2 = game.players[2];
  log(`${cap(p1.name)} (SPD:${p1.speed}) vs ${cap(p2.name)} (SPD:${p2.speed})`, "log-info");
  log(p1.speed >= p2.speed ? `${cap(p1.name)} goes first!` : `${cap(p2.name)} goes first!`, "log-info");
}

/* ════════════════════════════════
   TURN SYSTEM
════════════════════════════════ */
async function takeTurn(move1, move2) {
  if (game.busy) return;
  game.busy = true;
  document.querySelectorAll("#p1-moves .move-btn").forEach(b => b.disabled = true);

  const p1     = game.players[1];
  const p2     = game.players[2];
  // Paralysis halves speed for ordering purposes
  const spd1   = p1.status === 'paralysis' ? Math.floor(p1.speed / 2) : p1.speed;
  const spd2   = p2.status === 'paralysis' ? Math.floor(p2.speed / 2) : p2.speed;
  const first  = spd1 >= spd2 ? 1 : 2;
  const second = first === 1 ? 2 : 1;
  const moveOf = { 1: move1, 2: move2 };

  // ── First attacker ──
  await delay(400);
  const firstSkipped = await applyPreTurnStatus(first);
  if (!firstSkipped) {
    await executeMove(first, second, moveOf[first]);
  }
  if (game.players[second].currentHp <= 0) { endGame(first); return; }

  // ── Second attacker ──
  await delay(500);
  const secondSkipped = await applyPreTurnStatus(second);
  if (!secondSkipped) {
    await executeMove(second, first, moveOf[second]);
  }
  if (game.players[first].currentHp <= 0) { endGame(second); return; }

  // ── End-of-turn status damage (burn & poison) ──
  await delay(400);
  for (const p of [first, second]) {
    const dead = await applyEndOfTurnStatus(p);
    if (dead) {
      endGame(p === 1 ? 2 : 1);
      return;
    }
  }

  game.busy = false;
  document.querySelectorAll("#p1-moves .move-btn").forEach(b => b.disabled = false);
}

/* ════════════════════════════════
   STATUS LOGIC — PRE-TURN
   Returns true if the Pokémon's turn is skipped
════════════════════════════════ */
async function applyPreTurnStatus(player) {
  const p = game.players[player];
  if (!p.status) return false;

  if (p.status === 'sleep') {
    if (p.sleepTurns > 0) {
      p.sleepTurns--;
      log(`${STATUS.sleep.emoji} ${cap(p.name)} is fast asleep!`, "log-status");
      await delay(300);
      return true; // skip turn
    } else {
      // Wake up
      p.status = null;
      updateStatusBadge(player);
      log(`${cap(p.name)} woke up!`, "log-status-cure");
      return false;
    }
  }

  if (p.status === 'freeze') {
    // 20% chance to thaw each turn
    if (Math.random() < 0.20) {
      p.status = null;
      updateStatusBadge(player);
      log(`${STATUS.freeze.emoji} ${cap(p.name)} thawed out!`, "log-status-cure");
      return false;
    } else {
      log(`${STATUS.freeze.emoji} ${cap(p.name)} is frozen solid!`, "log-status");
      await delay(300);
      return true;
    }
  }

  if (p.status === 'paralysis') {
    // 25% chance to be fully paralyzed and lose turn
    if (Math.random() < 0.25) {
      log(`${STATUS.paralysis.emoji} ${cap(p.name)} is fully paralyzed!`, "log-status");
      await delay(300);
      return true;
    }
  }

  return false;
}

/* ════════════════════════════════
   STATUS LOGIC — END OF TURN
   Returns true if the Pokémon fainted from status damage
════════════════════════════════ */
async function applyEndOfTurnStatus(player) {
  const p = game.players[player];
  if (!p.status) return false;

  if (p.status === 'burn') {
    const dmg = Math.max(1, Math.floor(p.hp / 16));
    p.currentHp = Math.max(0, p.currentHp - dmg);
    updateHP(player);
    log(`${STATUS.burn.emoji} ${cap(p.name)} is hurt by its burn! (−${dmg})`, "log-status");
    await delay(300);
    if (p.currentHp <= 0) return true;
  }

  if (p.status === 'poison') {
    const dmg = Math.max(1, Math.floor(p.hp / 8));
    p.currentHp = Math.max(0, p.currentHp - dmg);
    updateHP(player);
    log(`${STATUS.poison.emoji} ${cap(p.name)} is hurt by poison! (−${dmg})`, "log-status");
    await delay(300);
    if (p.currentHp <= 0) return true;
  }

  return false;
}

/* ════════════════════════════════
   INFLICT STATUS
════════════════════════════════ */
function tryInflictStatus(attacker, defender, moveName) {
  const p    = game.players[defender];
  const move = game.moveCache[moveName];

  // Can't inflict if already has a status
  if (p.status) return;

  // Use API ailment data — only moves that actually have a side effect
  if (!move?._ailment || move._ailmentChance <= 0) return;

  const status = move._ailment;
  const chance = move._ailmentChance;

  // Check immunity (type-based)
  const immune = STATUS_IMMUNITY[status] || [];
  if (p.types.some(t => immune.includes(t))) return;

  // Roll the dice using the actual API chance
  if (Math.random() > chance) return;

  // Apply!
  p.status = status;
  if (status === 'sleep') {
    p.sleepTurns = Math.floor(Math.random() * 3) + 1;
  }

  updateStatusBadge(defender);
  const info = STATUS[status];
  log(`${info.emoji} ${cap(p.name)} is now ${info.label.toLowerCase()}!`, "log-status");
}

/* ════════════════════════════════
   UPDATE STATUS BADGE IN UI
════════════════════════════════ */
function updateStatusBadge(player) {
  // Remove existing badge
  const existing = document.getElementById(`p${player}-status-badge`);
  if (existing) existing.remove();

  const p = game.players[player];
  if (!p || !p.status) return;

  const info  = STATUS[p.status];
  const badge = document.createElement("div");
  badge.id = `p${player}-status-badge`;
  badge.className = "status-badge";
  badge.style.background = info.color + '33';
  badge.style.border = `1px solid ${info.color}`;
  badge.style.color  = info.color;
  badge.textContent  = `${info.emoji} ${info.label}`;

  // Insert after the pokemon name
  const pname = document.getElementById(`p${player}-pname`);
  pname.insertAdjacentElement('afterend', badge);
}

/* ════════════════════════════════
   EXECUTE MOVE
════════════════════════════════ */
async function executeMove(attacker, defender, moveName) {
  if (!game.moveCache[moveName]) {
    try {
      const r = await fetch(`https://pokeapi.co/api/v2/move/${moveName}`);
      game.moveCache[moveName] = await r.json();
    } catch(_) {
      game.moveCache[moveName] = { name: moveName, power: 40, type: { name: "normal" }, damage_class: { name: "physical" } };
    }
  }

  const move = game.moveCache[moveName];
  const pA   = game.players[attacker];
  const pD   = game.players[defender];
  const moveType = move.type.name;

  log(`${cap(pA.name)} used <b>${moveName.replace(/-/g," ")}</b>!`, "log-info");

  // ── Pure status move (no damage) ──
  const sm = STATUS_MOVES[moveName];
  if (sm) {
    const si = STATUS[sm.status];
    // Miss check
    if (Math.random() > sm.accuracy) {
      log(`${cap(pA.name)}'s attack missed!`, "log-resist");
      return;
    }
    // Already has a status?
    if (pD.status) {
      log(`${cap(pD.name)} is already affected by a status!`, "log-resist");
      return;
    }
    // Immunity check
    const immune = STATUS_IMMUNITY[sm.status] || [];
    if (pD.types.some(t => immune.includes(t))) {
      log(`${cap(pD.name)} is immune to ${sm.status}!`, "log-resist");
      return;
    }
    // Apply
    pD.status = sm.status;
    if (sm.status === 'sleep') pD.sleepTurns = Math.floor(Math.random() * 3) + 1;
    updateStatusBadge(defender);
    log(`${si.emoji} ${cap(pD.name)} is now ${si.label.toLowerCase()}!`, "log-status");
    return;
  }

  // ── Damaging move ──
  const power     = move.power || 40;
  const isSpecial = move.damage_class?.name === "special";

  // Burn halves physical attack
  let atkStat = isSpecial ? pA.spAtk : pA.attack;
  if (pA.status === 'burn' && !isSpecial) atkStat = Math.floor(atkStat / 2);

  const defStat = isSpecial ? pD.spDef  : pD.defense;
  const mult    = getTypeMultiplier(moveType, pD.types);

  const damage = Math.max(1, Math.floor(
    (((2 * 50 / 5 + 2) * power * atkStat / defStat) / 50 + 2) * mult
  ));

  pD.currentHp = Math.max(0, pD.currentHp - damage);
  updateHP(defender);

  // Shake
  const card = document.getElementById(`card${defender}`);
  card.classList.remove("shake");
  void card.offsetWidth;
  card.classList.add("shake");
  setTimeout(() => card.classList.remove("shake"), 500);

  let cls = "log-damage", extra = "";
  if (mult > 1)        { extra = " 🔥 <b>Super effective!</b>"; cls = "log-super"; }
  else if (mult === 0) { extra = " 💨 No effect!"; cls = "log-resist"; }
  else if (mult < 1)   { extra = " 🧊 Not very effective…"; cls = "log-resist"; }

  log(`→ ${damage} damage${extra}`, cls);

  // Try to inflict status as side effect
  if (pD.currentHp > 0) {
    tryInflictStatus(attacker, defender, moveName);
  }
}

/* ════════════════════════════════
   HELPERS
════════════════════════════════ */
function getTypeMultiplier(moveType, defTypes) {
  let m = 1;
  const chart = typeChart[moveType] || {};
  defTypes.forEach(dt => { if (chart[dt] !== undefined) m *= chart[dt]; });
  return m;
}

function aiMove(player) {
  const p    = game.players[player];
  const move = p.moves[Math.floor(Math.random() * p.moves.length)];
  return move.move.name;
}

function updateHP(player) {
  const p   = game.players[player];
  const pct = (p.currentHp / p.hp) * 100;
  const fill = document.getElementById(`p${player}-hp`);
  fill.style.width = `${pct}%`;
  fill.className   = "hp-fill" + (pct <= 20 ? " low" : pct <= 50 ? " medium" : "");
  document.getElementById(`p${player}-hp-text`).textContent = `${p.currentHp} / ${p.hp}`;
}

function log(html, cls = "") {
  const el = document.getElementById("battle-log");
  const p  = document.createElement("div");
  p.className = `log-entry ${cls}`;
  p.innerHTML = html;
  el.appendChild(p);
  el.scrollTop = el.scrollHeight;
}

function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

/* ════════════════════════════════
   END GAME / RESET
════════════════════════════════ */
function endGame(winner) {
  const loser = winner === 1 ? 2 : 1;
  game.players[loser].currentHp = 0;
  updateHP(loser);
  const winName = cap(game.players[winner].name);
  log(`━━━ ${winName} WINS! ━━━`, "log-win");
  const banner = document.getElementById("status-banner");
  banner.textContent = `🏆 ${winName} wins the battle!`;
  banner.className   = "status-banner visible waiting";
  document.querySelectorAll(".move-btn").forEach(b => b.disabled = true);
  game.busy    = true;
  game.started = false;
}

document.getElementById("reset-btn").addEventListener("click", () => {
  game.players[1] = null;
  game.players[2] = null;
  game.busy    = false;
  game.started = false;

  for (const p of [1, 2]) {
    document.getElementById(`p${p}-placeholder`).style.display = "flex";
    document.getElementById(`p${p}-img`).style.display    = "none";
    document.getElementById(`p${p}-pname`).style.display  = "none";
    document.getElementById(`p${p}-types`).innerHTML      = "";
    document.getElementById(`p${p}-stats`).style.display  = "none";
    document.getElementById(`p${p}-hp-section`).style.display = "none";
    document.getElementById(`p${p}-moves`).innerHTML      = "";
    document.getElementById(`p${p}-name`).value           = "";
    const badge = document.getElementById(`p${p}-status-badge`);
    if (badge) badge.remove();
  }

  document.getElementById("start-btn").disabled = true;
  document.getElementById("battle-log").innerHTML = "";
  const banner = document.getElementById("status-banner");
  banner.textContent = "Choose both Pokémon to start!";
  banner.className   = "status-banner visible waiting";
  log("Game reset. Choose your fighters!", "log-info");
});

document.getElementById("clear-log").addEventListener("click", () => {
  document.getElementById("battle-log").innerHTML = "";
});

/* ════════════════════════════════
   INIT
════════════════════════════════ */
async function init() {
  document.getElementById("start-btn").disabled = true;
  setupAutocomplete(1);
  setupAutocomplete(2);
  await fetchPokemonList();
}

init();
