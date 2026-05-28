let pokemonData1 = null;
let pokemonData2 = null;

// Eventlisteners voor zoeken
document.getElementById('pokemon-button-1').addEventListener('click', () => {
  const name = document.getElementById('pokemon-search-1').value.toLowerCase().trim();
  if (!name) return;
  fetchPokemonSpecies(name, 1);
});
document.getElementById('pokemon-button-2').addEventListener('click', () => {
  const name = document.getElementById('pokemon-search-2').value.toLowerCase().trim();
  if (!name) return;
  fetchPokemonSpecies(name, 2);
});

// Eventlisteners voor shiny & back toggles
['1','2'].forEach(i => {
  document.getElementById('shiny-toggle-' + i).addEventListener('change', () => {
    if ((i === '1' ? pokemonData1 : pokemonData2)) updatePokemonSprite(parseInt(i));
  });
  document.getElementById('back-toggle-' + i).addEventListener('change', () => {
    if ((i === '1' ? pokemonData1 : pokemonData2)) updatePokemonSprite(parseInt(i));
  });
  // Variant dropdown
  document.getElementById('variant-select-' + i).addEventListener('change', function () {
    fetchPokemonData(this.value, parseInt(i));
  });
});

// Functie om species data op te halen (voor variants)
function fetchPokemonSpecies(name, index) {
  fetch(`https://pokeapi.co/api/v2/pokemon-species/${name}`)
    .then(res => {
      if (!res.ok) {
        displayNotFound(index);
        throw new Error('Species niet gevonden');
      }
      return res.json();
    })
    .then(speciesData => {
      const variants = speciesData.varieties;
      const variantSelect = document.getElementById('variant-select-' + index);
      variantSelect.innerHTML = '';
      if (variants.length > 1) {
        variantSelect.style.display = 'inline-block';
        variants.forEach(variant => {
          const option = document.createElement('option');
          option.value = variant.pokemon.name;
          option.textContent = variant.pokemon.name.replace(/-/g, ' ');
          if (variant.is_default) option.selected = true;
          variantSelect.appendChild(option);
        });
      } else {
        variantSelect.style.display = 'none';
      }

      // Laad standaard variant
      const defaultVar = variants.find(v => v.is_default);
      if (defaultVar) {
        fetchPokemonData(defaultVar.pokemon.name, index);
      } else {
        fetchPokemonData(name, index);
      }
    })
    .catch(() => displayNotFound(index));
}

// Functie om Pokémon data te laden en tonen
function fetchPokemonData(name, index) {
  fetch(`https://pokeapi.co/api/v2/pokemon/${name}`)
    .then(res => {
      if (!res.ok) {
        displayNotFound(index);
        throw new Error('Pokémon niet gevonden');
      }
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
  document.getElementById('pokemon-name-' + index).textContent = 'Pokémon niet gevonden';
  document.getElementById('pokemon-img-' + index).src = '';
  document.getElementById('pokemon-details-' + index).innerHTML = '';
  if (index === 1) pokemonData1 = null;
  else pokemonData2 = null;
}

function updatePokemonSprite(index) {
  const data = index === 1 ? pokemonData1 : pokemonData2;
  if (!data) return;

  const shiny = document.getElementById('shiny-toggle-' + index).checked;
  const back = document.getElementById('back-toggle-' + index).checked;

  // Kies de sprite op basis van shiny & back/front
  // Gebruik animated sprites indien beschikbaar, anders default sprites
  const animated = data.sprites.versions?.['generation-v']?.['black-white']?.animated;

  let spriteUrl = null;

  if (animated) {
    if (shiny && back) spriteUrl = animated.back_shiny || data.sprites.back_shiny;
    else if (shiny && !back) spriteUrl = animated.front_shiny || data.sprites.front_shiny;
    else if (!shiny && back) spriteUrl = animated.back_default || data.sprites.back_default;
    else spriteUrl = animated.front_default || data.sprites.front_default;
  } else {
    // fallback gewone sprites
    if (shiny && back) spriteUrl = data.sprites.back_shiny;
    else if (shiny && !back) spriteUrl = data.sprites.front_shiny;
    else if (!shiny && back) spriteUrl = data.sprites.back_default;
    else spriteUrl = data.sprites.front_default;
  }

  document.getElementById('pokemon-img-' + index).src = spriteUrl || '';
}

function updatePokemonInfo(index, data) {
  const types = data.types.map(t => t.type.name).join(', ');
  const abilities = data.abilities.map(a => a.ability.name).join(', ');
  const forms = data.forms.map(f => f.name).join(', ');
  const stats = data.stats.map(s => `${s.stat.name}: ${s.base_stat}`).join('<br>');

  // Moves lijst maken
  let moveList = '<ul>';
  data.moves.forEach(move => {
    const moveName = move.move.name;
    const details = move.version_group_details[0];
    const method = details.move_learn_method.name;
    const level = details.level_learned_at;
    moveList += `<li>${moveName} — <em>${method}</em>${level > 0 ? ' (lvl ' + level + ')' : ''}</li>`;
  });
  moveList += '</ul>';

  document.getElementById('pokemon-name-' + index).textContent = data.name;
  document.getElementById('pokemon-details-' + index).innerHTML = `
    <p><strong>Types:</strong> ${types}</p>
    <p><strong>Abilities:</strong> ${abilities}</p>
    <p><strong>Forms:</strong> ${forms}</p>
    <p><strong>Stats:</strong><br>${stats}</p>
    <p><strong>Alle mogelijke moves:</strong></p>
    <div class="moves">${moveList}</div>
  `;
}
