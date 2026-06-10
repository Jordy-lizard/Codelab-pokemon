/* ═══════════════════════════════════════════════════
   POKÉMON VERGELIJKER — with autocomplete
═══════════════════════════════════════════════════ */

let pokemonData1 = null;
let pokemonData2 = null;
let allPokemon   = [];

const TYPE_COLORS = {
  fire:'#f08030', water:'#6890f0', grass:'#78c850', electric:'#f8d030',
  ground:'#e0c068', rock:'#b8a038', normal:'#a8a878', poison:'#a040a0',
  psychic:'#f85888', ice:'#98d8d8', dragon:'#7038f8', dark:'#705848',
  fairy:'#ee99ac', fighting:'#c03028', flying:'#a890f0', ghost:'#705898',
  bug:'#a8b820', steel:'#b8b8d0'
};

function statColor(val) {
  if (val >= 100) return '#4caf50';
  if (val >= 70)  return '#8bc34a';
  if (val >= 50)  return '#ffc107';
  if (val >= 30)  return '#ff9800';
  return '#f44336';
}

/* ════════════════════════════════
   FETCH POKEMON LIST
════════════════════════════════ */
async function fetchPokemonList() {
  try {
    const res  = await fetch("https://pokeapi.co/api/v2/pokemon?limit=1300");
    const data = await res.json();
    allPokemon = data.results;
  } catch(e) {
    console.warn("Kon Pokémon lijst niet laden:", e);
  }
}

/* ════════════════════════════════
   AUTOCOMPLETE
════════════════════════════════ */
function setupAutocomplete(index) {
  const input = document.getElementById(`pokemon-search-${index}`);
  const box   = document.getElementById(`suggestions-${index}`);

  function closeSuggestions() {
    box.innerHTML = "";
    box.style.display = "none";
  }

  function search(val) {
    box.innerHTML = "";
    if (!val || val.length < 1) { closeSuggestions(); return; }

    const matches = allPokemon
      .filter(p => p.name.startsWith(val.toLowerCase()))
      .slice(0, 8);

    if (!matches.length) { closeSuggestions(); return; }

    matches.forEach(p => {
      const div = document.createElement("div");
      div.className = "suggestion-item";
      div.textContent = p.name;
      // Use mousedown so it fires before the input's blur event
      div.addEventListener("mousedown", e => {
        e.preventDefault();
        input.value = p.name;
        closeSuggestions();
        fetchPokemonSpecies(p.name, index);
      });
      box.appendChild(div);
    });

    box.style.display = "block";
  }

  input.addEventListener("input", () => search(input.value.trim()));

  input.addEventListener("blur", () => {
    // Small delay so mousedown on a suggestion fires first
    setTimeout(closeSuggestions, 150);
  });

  input.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      closeSuggestions();
      const val = input.value.trim();
      if (val) fetchPokemonSpecies(val, index);
    }
    if (e.key === "Escape") closeSuggestions();
  });
}

/* ════════════════════════════════
   ZOEK BUTTON & TOGGLES
════════════════════════════════ */
['1', '2'].forEach(i => {
  document.getElementById('pokemon-button-' + i).addEventListener('click', () => {
    const val = document.getElementById('pokemon-search-' + i).value.trim();
    if (val) fetchPokemonSpecies(val, parseInt(i));
  });

  document.getElementById('shiny-toggle-' + i).addEventListener('change', () => {
    if (i === '1' ? pokemonData1 : pokemonData2) updatePokemonSprite(parseInt(i));
  });
  document.getElementById('back-toggle-' + i).addEventListener('change', () => {
    if (i === '1' ? pokemonData1 : pokemonData2) updatePokemonSprite(parseInt(i));
  });
  document.getElementById('variant-select-' + i).addEventListener('change', function () {
    fetchPokemonData(this.value, parseInt(i));
  });
});

/* ════════════════════════════════
   FETCH SPECIES (variant support)
════════════════════════════════ */
function fetchPokemonSpecies(name, index) {
  fetch(`https://pokeapi.co/api/v2/pokemon-species/${name.toLowerCase()}`)
    .then(res => {
      if (!res.ok) throw new Error('not found');
      return res.json();
    })
    .then(speciesData => {
      const variants = speciesData.varieties;
      const sel = document.getElementById('variant-select-' + index);
      sel.innerHTML = '';

      if (variants.length > 1) {
        sel.style.display = 'block';
        variants.forEach(v => {
          const opt = document.createElement('option');
          opt.value = v.pokemon.name;
          opt.textContent = v.pokemon.name.replace(/-/g, ' ');
          if (v.is_default) opt.selected = true;
          sel.appendChild(opt);
        });
      } else {
        sel.style.display = 'none';
      }

      const defaultVar = variants.find(v => v.is_default);
      fetchPokemonData(defaultVar ? defaultVar.pokemon.name : name, index);
    })
    .catch(() => fetchPokemonData(name.toLowerCase(), index));
}

/* ════════════════════════════════
   FETCH POKEMON DATA
════════════════════════════════ */
function fetchPokemonData(name, index) {
  fetch(`https://pokeapi.co/api/v2/pokemon/${name}`)
    .then(res => {
      if (!res.ok) throw new Error('not found');
      return res.json();
    })
    .then(data => {
      if (index === 1) pokemonData1 = data;
      else pokemonData2 = data;
      updatePokemonSprite(index);
      updatePokemonInfo(index, data);
      document.getElementById('pokemon-search-' + index).value = '';
    })
    .catch(() => displayNotFound(index));
}

function displayNotFound(index) {
  document.getElementById('pokemon-name-' + index).textContent = 'Niet gevonden';
  document.getElementById('pokemon-img-' + index).style.display = 'none';
  document.getElementById('placeholder-' + index).style.display = 'block';
  document.getElementById('pokemon-details-' + index).innerHTML = '';
  if (index === 1) pokemonData1 = null;
  else pokemonData2 = null;
}

/* ════════════════════════════════
   UPDATE SPRITE
════════════════════════════════ */
function updatePokemonSprite(index) {
  const data = index === 1 ? pokemonData1 : pokemonData2;
  if (!data) return;

  const shiny = document.getElementById('shiny-toggle-' + index).checked;
  const back  = document.getElementById('back-toggle-' + index).checked;
  const anim  = data.sprites.versions?.['generation-v']?.['black-white']?.animated;

  let url = null;
  if (anim) {
    if (shiny && back)   url = anim.back_shiny    || data.sprites.back_shiny;
    else if (shiny)      url = anim.front_shiny   || data.sprites.front_shiny;
    else if (back)       url = anim.back_default  || data.sprites.back_default;
    else                 url = anim.front_default || data.sprites.front_default;
  } else {
    if (shiny && back)   url = data.sprites.back_shiny;
    else if (shiny)      url = data.sprites.front_shiny;
    else if (back)       url = data.sprites.back_default;
    else                 url = data.sprites.front_default;
  }

  const img = document.getElementById('pokemon-img-' + index);
  const ph  = document.getElementById('placeholder-' + index);

  if (url) {
    img.src = url;
    img.style.display = 'block';
    ph.style.display  = 'none';
  } else {
    img.style.display = 'none';
    ph.style.display  = 'block';
  }
}

/* ════════════════════════════════
   RENDER POKEMON INFO
════════════════════════════════ */
function updatePokemonInfo(index, data) {
  const types     = data.types.map(t => t.type.name);
  const abilities = data.abilities;

  document.getElementById('pokemon-name-' + index).textContent = data.name;

  let html = '';

  // Types
  html += `<div class="type-badges">`;
  types.forEach(t => { html += `<span class="type-badge type-${t}">${t}</span>`; });
  html += `</div>`;

  // Abilities
  html += `<div class="section-label">Abilities</div><div class="ability-chips">`;
  abilities.forEach(a => {
    const hidden = a.is_hidden;
    html += `<span class="ability-chip${hidden ? ' hidden' : ''}">${a.ability.name.replace(/-/g,' ')}${hidden ? ' (hidden)' : ''}</span>`;
  });
  html += `</div>`;

  // Stats
  html += `<div class="section-label">Base Stats</div>`;
  const statNames = {
    'hp':'HP','attack':'Attack','defense':'Defense',
    'special-attack':'Sp. Atk','special-defense':'Sp. Def','speed':'Speed'
  };
  data.stats.forEach(s => {
    const label = statNames[s.stat.name] || s.stat.name;
    const val   = s.base_stat;
    const pct   = Math.min(100, (val / 255) * 100);
    html += `<div class="stat-row">
      <span class="stat-name">${label}</span>
      <span class="stat-val">${val}</span>
      <div class="stat-track"><div class="stat-fill" style="width:${pct}%;background:${statColor(val)}"></div></div>
    </div>`;
  });

  // Moves
  html += `<div class="moves-section"><div class="section-label">Alle Moves</div><div class="moves"><ul>`;
  data.moves.forEach(m => {
    const moveName = m.move.name.replace(/-/g, ' ');
    const details  = m.version_group_details[0];
    const method   = details.move_learn_method.name.replace(/-/g, ' ');
    const level    = details.level_learned_at;
    html += `<li><span>${moveName}</span><span class="move-method">${level > 0 ? 'lvl ' + level : method}</span></li>`;
  });
  html += `</ul></div></div>`;

  document.getElementById('pokemon-details-' + index).innerHTML = html;
}

/* ════════════════════════════════
   INIT
════════════════════════════════ */
async function init() {
  await fetchPokemonList();
  setupAutocomplete(1);
  setupAutocomplete(2);
}

init();
