const game = {
  players: {
    1: null,
    2: null
  },
  busy: false
};

let allPokemon = [];

/* ---------------- TYPE CHART ---------------- */
const typeChart = {
  fire:     { grass: 2, water: 0.5, fire: 0.5 },
  water:    { fire: 2, grass: 0.5, water: 0.5 },
  grass:    { water: 2, fire: 0.5, grass: 0.5 },

  electric: { water: 2, grass: 0.5 },
  ground:   { electric: 2, fire: 2 },
  rock:     { fire: 2 },
  normal:   {}
};

/* ---------------- INIT POKEMON LIST ---------------- */
async function fetchPokemonList(){
  const res = await fetch("https://pokeapi.co/api/v2/pokemon?limit=1300");
  const data = await res.json();
  allPokemon = data.results;
}

/* ---------------- LOAD POKEMON ---------------- */
async function loadPokemon(player, name){

  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${name}`);
  const data = await res.json();

  const hp = data.stats[0].base_stat * 2;

  game.players[player] = {
    name: data.name,
    hp,
    currentHp: hp,
    attack: data.stats[1].base_stat,
    defense: data.stats[2].base_stat,
    speed: data.stats[5].base_stat,
    types: data.types.map(t => t.type.name),
    sprite: data.sprites.front_default,
    moves: data.moves.slice(0, 10)
  };

  document.getElementById(`p${player}-img`).src = data.sprites.front_default;

  renderMoves(player);
  updateHP(player);

  log(`${data.name} gekozen!`);
}

/* ---------------- AUTOCOMPLETE ---------------- */
function setupAutocomplete(player){

  const input = document.getElementById(`p${player}-name`);
  const box = document.getElementById(`p${player}-suggestions`);

  let list = [];

  input.addEventListener("input", () => {

    const val = input.value.toLowerCase();
    box.innerHTML = "";

    if(val.length < 1) return;

    list = allPokemon
      .filter(p => p.name.startsWith(val))
      .slice(0, 8);

    list.forEach(p => {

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
    if(!input.contains(e.target) && !box.contains(e.target)){
      box.innerHTML = "";
    }
  });
}

/* ---------------- MOVE UI ---------------- */
function renderMoves(player){

  const container = document.getElementById(`p${player}-moves`);
  container.innerHTML = "";

  const moves = game.players[player].moves.slice(0, 4);

  moves.forEach(m => {

    const btn = document.createElement("button");
    btn.textContent = m.move.name;

    btn.onclick = async () => {

      if(game.busy) return;

      const p1Move = m.move.name;
      const p2Move = aiMove(2);

      await takeTurn(p1Move, p2Move);
    };

    container.appendChild(btn);
  });
}

/* ---------------- TURN SYSTEM ---------------- */
async function takeTurn(move1, move2){

  game.busy = true;

  const p1 = game.players[1];
  const p2 = game.players[2];

  const first = p1.speed >= p2.speed ? 1 : 2;
  const second = first === 1 ? 2 : 1;

  await executeMove(first, second, first === 1 ? move1 : move2);

  if(game.players[second].currentHp <= 0){
    endGame(first);
    return;
  }

  await executeMove(second, first, first === 1 ? move1 : move2);

  if(game.players[first].currentHp <= 0){
    endGame(second);
    return;
  }

  game.busy = false;
}

/* ---------------- DAMAGE + TYPE SYSTEM ---------------- */
async function executeMove(attacker, defender, moveName){

  const res = await fetch(`https://pokeapi.co/api/v2/move/${moveName}`);
  const move = await res.json();

  const pA = game.players[attacker];
  const pD = game.players[defender];

  const power = move.power || 40;
  const moveType = move.type.name;

  const multiplier = getTypeMultiplier(moveType, pD.types);

  const baseDamage =
    ((2 * pA.attack / pD.defense) * power) / 50 + 2;

  const damage = Math.floor(baseDamage * multiplier);

  pD.currentHp -= damage;
  if(pD.currentHp < 0) pD.currentHp = 0;

  updateHP(defender);

  let msg = `${pA.name} used ${move.name}`;

  if(multiplier > 1) msg += " 🔥 super effective!";
  else if(multiplier < 1) msg += " 🧊 not very effective";

  log(`${msg} → ${damage} dmg`);
}

/* ---------------- TYPE MULTIPLIER ---------------- */
function getTypeMultiplier(moveType, defenderTypes){

  let multiplier = 1;

  defenderTypes.forEach(defType => {

    const chart = typeChart[moveType];

    if(chart && chart[defType] !== undefined){
      multiplier *= chart[defType];
    }

  });

  return multiplier;
}

/* ---------------- AI ---------------- */
function aiMove(player){

  const p = game.players[player];

  return p.moves.slice(0,4)[
    Math.floor(Math.random()*4)
  ].move.name;
}

/* ---------------- HP ---------------- */
function updateHP(player){

  const p = game.players[player];

  const percent = (p.currentHp / p.hp) * 100;

  document.getElementById(`p${player}-hp`).style.width = `${percent}%`;

  document.getElementById(`p${player}-hp-text`).textContent =
    `${p.currentHp} / ${p.hp}`;
}

/* ---------------- LOG ---------------- */
function log(text){
  document.getElementById("battle-log").innerHTML += `<p>${text}</p>`;
}

/* ---------------- END GAME ---------------- */
function endGame(winner){
  log(`🏆 Player ${winner} wins!`);
  game.busy = true;
}

/* ---------------- INIT ---------------- */
async function init(){
  await fetchPokemonList();
  setupAutocomplete(1);
  setupAutocomplete(2);
}

init();