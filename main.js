// main.js - Volchi web core
const PetKey = "volchi_save_v1";

const defaultData = {
  level: 1,
  exp: 0,
  expToNext: 50,
  coins: 100,
  hunger: 50,
  energy: 50,
  happiness: 50,
  cleanliness: 50,
  dailyActions: 0,
  decoGua: false
};

const DECAY_INTERVAL_MS = 40000; // status turun setiap 40 detik
const BASE_DECAY_AMOUNT = 5;
const BASE_STAT_BONUSES = {
  hunger: 20,
  happiness: 15,
  energy: 30,
  cleanliness: 25
};

function getDecayAmount() {
  return Math.max(1, BASE_DECAY_AMOUNT - Math.floor(level / 5));
}

function getStatBonus(stat) {
  let base = BASE_STAT_BONUSES[stat];
  return Math.max(1, base - Math.floor(level / 5) * 3);
}

let state = loadState();

let level = state.level;
let exp = state.exp;
let expToNext = 50 + (level - 1) * 25;

// UI refs
const petSprite = document.getElementById("petSprite");
const bgImage = document.getElementById("bgImage");
const hungerBar = document.getElementById("hunger");
const energyBar = document.getElementById("energy");
const happinessBar = document.getElementById("happiness");
const cleanlinessBar = document.getElementById("cleanliness");
const coinsText = document.getElementById("coins");
const levelText = document.getElementById("levelText");
const expText = document.getElementById("expText");
const expNeededText = document.getElementById("expNeeded");
const petStateText = document.getElementById("petState");
const levelInfo = document.getElementById("level-info");
const expBar = document.getElementById("exp-bar");

const feedBtn = document.getElementById("feedBtn");
const playBtn = document.getElementById("playBtn");
const sleepBtn = document.getElementById("sleepBtn");
const cleanBtn = document.getElementById("cleanBtn");
const saveBtn = document.getElementById("saveBtn");
const resetBtn = document.getElementById("resetBtn");
const shopList = document.getElementById("shopList");

// shop data (simple)
const shopItems = [
  { id: "food_1", name: "Makanan Api", price: 20, hunger: 25, happiness: 5, emoji: "🔥" },
  { id: "toy_1", name: "Mainan Naga", price: 30, hunger: 0, happiness: 30, emoji: "🧸" },
  { id: "deco_1", name: "Dekorasi Gua", price: 50, hunger: 0, happiness: 10, emoji: "🏔️" }
];

// helpers

function loadState(){
  try {
    const raw = localStorage.getItem(PetKey);
    if(!raw) return {...defaultData};
    return JSON.parse(raw);
  } catch(e){
    console.warn("Load failed", e);
    return {...defaultData};
  }
}

function saveState(){
  state.level = level;
  state.exp = exp;
  state.expToNext = expToNext;
  localStorage.setItem(PetKey, JSON.stringify(state));
  renderUI();
}

function resetState(){
  state = {...defaultData};
  level = state.level;
  exp = state.exp;
  expToNext = state.expToNext;
  saveState();
}

// actions
function addExp(amount) {
  exp += amount;
  updateExpBar();
  if (exp >= expToNext) {
    levelUp();
  }
}

function levelUp() {
  level++;
  exp = 0;
  expToNext += 25;
  state.coins += 10;
  updateVolchiSprite();
  updateExpBar();

  // Efek animasi
  let expBar = document.getElementById("exp-bar");
  let sprite = document.getElementById("petSprite");
  let levelInfo = document.getElementById("level-info");

  expBar.classList.add("level-up");
  sprite.classList.add("level-up");
  levelInfo.classList.add("level-up");

  if (level % 5 === 0) {
    let stars = document.getElementById("stars");
    stars.classList.add("show");
    setTimeout(() => {
      stars.classList.remove("show");
    }, 2000);
    document.getElementById("roarSound").play();
    alert(`🔥 Volchi naik ke level ${level}!`);
  }

  setTimeout(() => {
    expBar.classList.remove("level-up");
    sprite.classList.remove("level-up");
    levelInfo.classList.remove("level-up");
  }, 2000);

  saveState();
}

function modifyStat(stat, delta){
  if(state.dailyActions >= 9999) return; // no strict daily limit here
  state[stat] = Math.max(0, Math.min(100, state[stat] + delta));
  state.dailyActions++;
  saveState();
}

function feedVolchi() { modifyStat("hunger", getStatBonus("hunger")); addExp(20); }
function playWithVolchi() { modifyStat("happiness", getStatBonus("happiness")); addExp(25); }
function sleepVolchi() { modifyStat("energy", getStatBonus("energy")); addExp(15); }
function cleanVolchi() { modifyStat("cleanliness", getStatBonus("cleanliness")); addExp(18); }

function buyItem(itemId){
  const it = shopItems.find(s=>s.id===itemId);
  if(!it) return;
  if(state.coins < it.price) { alert("Koin tidak cukup."); return; }
  state.coins -= it.price;
  state.hunger = Math.min(100, state.hunger + it.hunger);
  state.happiness = Math.min(100, state.happiness + it.happiness);
  if(itemId === "deco_1") { state.decoGua = true; }
  saveState();
}

// UI render
const STATUS_THRESHOLDS = {
  hunger: 35,
  energy: 40,
  happiness: 40,
  cleanliness: 40
};

const STATUS_ORDER = ["hunger", "energy", "happiness", "cleanliness"];
const STATUS_LABELS = {
  hunger: "Kelaparan",
  energy: "Mengantuk",
  happiness: "Sedih",
  cleanliness: "Kotor"
};

const STATUS_SPRITES = {
  hunger: "assets/volchi_hungry.png",
  energy: "assets/volchi_sleepy.png",
  happiness: "assets/volchi_bored.png",
  cleanliness: "assets/volchi_dirty.png"
};

function getCurrentStatus(){
  return STATUS_ORDER.find(stat => state[stat] < STATUS_THRESHOLDS[stat]) || "healthy";
}

function updateExpBar() {
  let progress = (exp / expToNext) * 100;
  document.getElementById("exp-bar").style.width = progress + "%";
  document.getElementById("level-info").innerText =
    `Level ${level} – ${exp}/${expToNext} EXP`;
}

function updateBackground() {
  if (state.decoGua) {
    bgImage.src = "assets/bg_shop.png";
  } else {
    bgImage.src = "assets/bg_cave_lava.png";
  }
}

function updateVolchiSprite() {
  const currentStatus = getCurrentStatus();

  // Efek transisi halus
  petSprite.style.transition = "opacity 0.5s ease, transform 0.5s ease";
  petSprite.style.opacity = 0.3;
  petSprite.style.transform = "scale(0.95)";

  petSprite.onerror = () => {
    petSprite.onerror = null;
    petSprite.src = "assets/volchi_lvl1.png";
  };

  setTimeout(() => {
    if (currentStatus !== "healthy") {
      petSprite.src = STATUS_SPRITES[currentStatus];
    } else {
      petSprite.src = level >= 15
        ? "assets/volchi_lvl15.png"
        : level >= 10
          ? "assets/volchi_lvl10.png"
          : level >= 5
            ? "assets/volchi_lvl5.png"
            : "assets/volchi_lvl1.png";
    }

    // Kembalikan opacity dan scale
    petSprite.style.opacity = 1;
    petSprite.style.transform = "scale(1)";
  }, 300);
}

function getStateDescription(){
  const status = getCurrentStatus();
  if(status === "healthy"){
    return level >= 15 ? "Evolved: Api Petir" : "Sehat";
  }
  return STATUS_LABELS[status];
}

function renderUI(){
  hungerBar.value = state.hunger;
  energyBar.value = state.energy;
  happinessBar.value = state.happiness;
  cleanlinessBar.value = state.cleanliness;
  coinsText.textContent = state.coins;
  levelText.textContent = "Lvl " + level;
  expText.textContent = exp;
  expNeededText.textContent = expToNext;
  petStateText.textContent = getStateDescription();
  updateExpBar();
  updateBackground();
  updateVolchiSprite();
  renderShop();
}

function renderShop(){
  shopList.innerHTML = "";
  shopItems.forEach(it=>{
    const div = document.createElement("div");
    div.className = "shop-item";
    div.innerHTML = `
      <div class="item-icon">${it.emoji}</div>
      <div class="meta">
        <div class="name">${it.name}</div>
        <div class="price">${it.price} coins</div>
      </div>
      <button data-id="${it.id}">Buy</button>
    `;
    shopList.appendChild(div);
    div.querySelector("button").addEventListener("click", ()=> buyItem(it.id));
  });
}

// event bindings
saveBtn.addEventListener("click", ()=> { saveState(); alert("Saved."); });
resetBtn.addEventListener("click", ()=> {
  if(confirm("Reset progress?")) { resetState(); renderUI(); }
});

function decayStatsOverTime(){
  let decay = getDecayAmount();
  ["hunger", "energy", "happiness", "cleanliness"].forEach(stat => {
    state[stat] = Math.max(0, state[stat] - decay);
  });
  saveState();
}

function startStatusDecayTimer(){
  setInterval(() => {
    decayStatsOverTime();
  }, DECAY_INTERVAL_MS);
}

// initial render
renderUI();
startStatusDecayTimer();

let bgMusic = document.getElementById("bgMusic");
let musicBtn = document.getElementById("musicBtn");
let isMusicPlaying = true; // assume playing

// Try to play on load
bgMusic.play().then(() => {
  musicBtn.textContent = "🔊 Music";
}).catch(() => {
  isMusicPlaying = false;
  musicBtn.textContent = "🔇 Music";
});

musicBtn.addEventListener("click", () => {
  if (isMusicPlaying) {
    bgMusic.pause();
    musicBtn.textContent = "🔇 Music";
  } else {
    bgMusic.play();
    musicBtn.textContent = "🔊 Music";
  }
  isMusicPlaying = !isMusicPlaying;
});