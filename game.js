// ============================================================
// STICKMAN SWING — the whole game lives in this one file.
//
//   1. SETTINGS      numbers you can tweak to change how the game feels
//   2. LEVELS        where the anchors, trampolines and finish line are
//   3. PHYSICS       the rules of movement (no drawing in here)
//   4. SCENE         three.js camera, lights and sky
//   5. MODELS        islands, anchors, trampolines, the stickman
//   6. EFFECTS       particles, sound effects and music
//   7. INPUT         keyboard, mouse and touch
//   8. GAME LOOP     ties everything together
// ============================================================
import * as THREE from './vendor/three/three.module.js';

/*<PHYSICS>*/
// ============================================================
// 1. SETTINGS
// ============================================================
const SETTINGS = {
  gravity: 38,          // how hard the stickman is pulled down
  moonGravity: 0.32,     // gravity inside a 🌙 moon zone, as a share of normal (floaty!)
  hookRange: 13,        // how far away an anchor can be grabbed
  reelFraction: 0.68,   // a fresh rope reels in until it is this fraction of its length
  reelSpeed: 14,        // how fast the rope reels in (units per second)
  ropeMin: 4,           // the rope never gets shorter than this...
  ropeMax: 8,           // ...or longer than this once it has reeled in
  catchKeep: 0.92,      // share of your speed that survives when the rope snaps tight
  releaseBoost: 1.05,   // small speed bonus for letting go
  rehookDelay: 0.7,     // seconds before the anchor you just left can be grabbed again
  maxSpeed: 44,         // top speed
  pumpAccel: 16,        // push from A/D while swinging
  airAccel: 9,          // push from A/D while flying
  runSpeed: 7,          // A/D speed on the ground
  gameRunSpeed: 11.5,  // faster running in the jump-only Game World levels
  gameAirAccel: 16,    // snappier steering in mid-jump in Game World levels
  jumpSpeed: 18,        // upward speed of a jump with the bottom arrow key (↓)
  airJumpSpeed: 15,     // upward speed of the one bonus mid-air jump (↓ again)
  padBounce: 27,        // upward speed from a trampoline
  landBounce: 0.35,     // how bouncy the ground is (0 = no bounce, 1 = full bounce)
};

// Hardcore mode: after the first hook, this lava wall advances at a steady
// speed. It starts just beyond the left edge of the opening camera view.
const HARDCORE = { lavaSpeed: 31.0, lavaSpeedGame: 12.5, startBehind: 22, touchRadius: 0.55, coinMultiplier: 1.5 };
// (Mushroom levels mostly run on foot, so their Hardcore lava creeps at
// lavaSpeedGame — just a little faster than a Game World run — instead of
// the full swinging speed. Swing to stay ahead!)

// Archers give a visible warning while drawing, then fire a straight arrow.
// Individual levels can override the range, timing and speed for each archer.
const SLOW_ZONE_RULES = { scale: 0.45 };
const COIN_CACHE_RULES = { value: 25, radius: 2.2 };

const ARCHER_RULES = {
  drawTime: 0.8,
  range: 29,
  interval: 3.4,
  reloadMultiplier: 0.65, // every archer reloads 35% faster than its level's base timing
  aimLead: 0.85,         // aim most of the way towards where a moving player is heading
  delay: 1.5,
  arrowSpeed: 22,
  arrowLife: 4.5,
  arrowGravity: 3,
  hitRadius: 0.85,
  muzzleHeight: 1.35,
};

// Coins are deliberately scarce: a normal gold run pays 20, while Hardcore
// pays 50% more. Premium items are long-term goals earned by replaying levels.
const COIN_REWARDS = { finish: 5, silver: 12, gold: 20 };
const FLIGHT_POTION = { price: 500, duration: 6, cacheChance: 0.12 };
// The one secret shop code. Capitals, extra spaces, hyphens and underscores do
// not matter (see normalizeSecretCode). It works once per save, ever, and wins
// a RANDOM one of the five 10,000-coin Mythic skins you do not own yet.
const SECRET_CODE = 'time to swing';
const MYTHIC_SKIN_PRICE = 10000;
const SKINS = [
  { id: 'classic', name: 'Classic', price: 0, color: 0x2a2d45, scarf: 0xff3b30, rarity: 'common', desc: 'The original look' },
  { id: 'cherry', name: 'Cherry', price: 50, color: 0xe84393, scarf: 0xffe14d, rarity: 'common', desc: 'Bright pink and bold' },
  { id: 'ocean', name: 'Ocean', price: 80, color: 0x168de2, scarf: 0x63ff8f, rarity: 'common', desc: 'Cool as a sea breeze' },
  { id: 'gold', name: 'Golden', price: 120, color: 0xf5b700, scarf: 0xffffff, rarity: 'rare', desc: 'For speedy swingers' },
  { id: 'ninja', name: 'Shadow Ninja', price: 200, color: 0x25213d, scarf: 0xe84393, accessory: 'visor', rarity: 'rare', desc: 'A mysterious neon visor' },
  { id: 'magma', name: 'Magma', price: 300, color: 0xa92d25, scarf: 0xffb21f, accessory: 'horns', glow: 0x5a1008, trail: [0xff5a36, 0xffc21a], rarity: 'epic', desc: 'Horns and a fiery trail' },
  { id: 'neon', name: 'Neon Rider', price: 450, color: 0x17365e, scarf: 0x36ffe1, accessory: 'visor', glow: 0x063d50, trail: [0x36ffe1, 0xff4fd8], rarity: 'epic', desc: 'Glows with electric speed' },
  { id: 'royal', name: 'Royal', price: 650, color: 0x663399, scarf: 0xffd21f, accessory: 'crown', trail: [0xffd21f, 0xffffff], rarity: 'epic', desc: 'A crown fit for a champion' },
  { id: 'galaxy', name: 'Galaxy', price: 900, color: 0x35245f, scarf: 0x8f7bff, accessory: 'halo', glow: 0x251b68, trail: [0x8f7bff, 0x36ffe1, 0xffffff], rarity: 'legendary', desc: 'A halo and a stardust trail' },
  { id: 'diamond', name: 'Diamond', price: 1200, color: 0x8eeeff, scarf: 0xffffff, accessory: 'gem', glow: 0x267a99, trail: [0xffffff, 0x8eeeff, 0xffe14d], rarity: 'legendary', desc: 'The ultimate sparkling flex' },
  { id: 'frost', name: 'Frost Spirit', price: 550, color: 0x75dfff, scarf: 0xffffff, accessory: 'crystal', glow: 0x164f78, trail: [0xffffff, 0x75dfff, 0x8f7bff], rarity: 'epic', isNew: true, desc: 'Ice crystals and a freezing trail' },
  { id: 'void', name: 'Voidwalker', price: 1000, color: 0x171329, scarf: 0xc368ff, accessory: 'halo', glow: 0x3d1464, trail: [0xc368ff, 0x5b2cff, 0x36ffe1], rarity: 'legendary', isNew: true, desc: 'A dark halo and dimensional energy' },
  { id: 'prism', name: 'Prism Legend', price: 1500, color: 0xff4fd8, scarf: 0xffffff, accessory: 'gem', glow: 0x4a147a, trail: [0xff4fd8, 0xffe14d, 0x36ffe1, 0x8f7bff], rarity: 'legendary', isNew: true, desc: 'Animated rainbow armor and four-color trail' },
  // The Video Game Person: a hero who stepped straight out of a video game —
  // boxy pixel cap, a glowing screen face and a game controller on the chest
  // (all from their accessory, see MODELS).
  { id: 'game-person', name: 'Video Game Person', price: 800, color: 0x36a8e0, scarf: 0xff4fd8, accessory: 'game-person', trail: [0x36a8e0, 0xff4fd8, 0xffe14d], rarity: 'legendary', isNew: true, desc: 'A real video game person! Pixel cap, screen face and a controller on the chest — press Start!' },
  // Mythic skins: the five ultimate flexes. Each costs 10,000 coins — or type
  // the secret code in the shop to win ONE of them at random, for free.
  { id: 'solar-titan', name: 'Solar Titan', price: MYTHIC_SKIN_PRICE, color: 0xffb300, scarf: 0xff5a36, accessory: 'wings', wingColor: 0xffd21f, glow: 0x8a5200, trail: [0xffd21f, 0xff8a36, 0xffffff, 0xff4fd8, 0x36ffe1], rarity: 'mythic', mythic: true, animated: true, isNew: true, desc: 'Living sunlight with blazing wings and a five-colour fire trail!' },
  { id: 'void-emperor', name: 'Void Emperor', price: MYTHIC_SKIN_PRICE, color: 0x171329, scarf: 0xc368ff, accessory: 'halo', glow: 0x3d1464, trail: [0xc368ff, 0xff4fd8, 0x36ffe1, 0xffffff, 0x5b2cff], rarity: 'mythic', mythic: true, animated: true, isNew: true, desc: 'A black-hole halo and swirling cosmic energy from beyond the stars!' },
  { id: 'crystal-sovereign', name: 'Crystal Sovereign', price: MYTHIC_SKIN_PRICE, color: 0x75dfff, scarf: 0x8f7bff, accessory: 'crystal', glow: 0x164f78, trail: [0x75dfff, 0xffffff, 0x8f7bff, 0xff4fd8, 0xffe14d], rarity: 'mythic', mythic: true, animated: true, isNew: true, desc: 'A floating mega-crystal crown and a sparkling rainbow-crystal trail!' },
  { id: 'neon-overlord', name: 'Neon Overlord', price: MYTHIC_SKIN_PRICE, color: 0x0b1026, scarf: 0x36ffe1, accessory: 'visor', glow: 0x063d50, trail: [0x36ffe1, 0xff4fd8, 0xff9d6c, 0xffe14d, 0xffffff], rarity: 'mythic', mythic: true, animated: true, isNew: true, desc: 'A glowing cyber visor and a neon trail faster than the eye!' },
  { id: 'diamond-empress', name: 'Diamond Empress', price: MYTHIC_SKIN_PRICE, color: 0xe8fbff, scarf: 0xffffff, accessory: 'gem', glow: 0x267a99, trail: [0xffffff, 0x8eeeff, 0xffe14d, 0xff4fd8, 0x8f7bff], rarity: 'mythic', mythic: true, animated: true, isNew: true, desc: 'The hardest shine in the sky, with a gem that sparkles like fireworks!' },
  // New shop skins from the great Game World expansion:
  { id: 'shroom-hero', name: 'Pixel Hero', price: 700, color: 0xd94f3d, scarf: 0xffffff, accessory: 'crown', trail: [0xd94f3d, 0xffffff, 0xffd21f], rarity: 'epic', isNew: true, desc: 'A brave pixel adventurer, ready to stomp any glitchbug!' },
  { id: 'bubblegum-pop', name: 'Bubblegum Pop', price: 650, color: 0xff8ad8, scarf: 0x36ffe1, accessory: 'halo', glow: 0x8a2a6b, trail: [0xff8ad8, 0x36ffe1, 0xffffff], rarity: 'epic', isNew: true, desc: 'Sweet pink energy with a bubble halo' },
  { id: 'toxic-venom', name: 'Toxic Venom', price: 1250, color: 0x5aa832, scarf: 0xc368ff, accessory: 'horns', glow: 0x1e4d00, trail: [0x7dff4d, 0xc368ff, 0xffffff], rarity: 'legendary', isNew: true, desc: 'Poison-green horns and a fizzing venom trail' },
  { id: 'inferno-knight', name: 'Inferno Knight', price: 1800, color: 0x8a2015, scarf: 0xffb21f, accessory: 'wings', wingColor: 0xff6a00, glow: 0x5a1008, trail: [0xff5a36, 0xffc21a, 0xffffff], rarity: 'legendary', isNew: true, desc: 'Blazing dragon wings for the bravest knights' },
  // THE coolest skin ever: nobody can buy it. Beat the final Mushroom level
  // (The Everything Fortress) and it is yours forever — see grantFinalRewards.
  { id: 'omni-king', name: 'KING OF EVERYTHING', price: 0, color: 0xffffff, scarf: 0xffd21f, accessory: 'wings', wingColor: 0xffd21f, glow: 0x6b21b8, trail: [0xffd21f, 0xffffff, 0xff4fd8, 0x36ffe1, 0xff5a36, 0x7dff4d], rarity: 'final', finalReward: true, animated: true, isNew: true, desc: 'THE skin. Rainbow living light, golden wings and a six-colour trail — earned ONLY by beating The Everything Fortress!' },
  // Milestone skins cannot be bought with coins. Finish the number of levels in
  // requiredLevels and the skin is added to your collection automatically
  // (see grantMilestoneSkins). One new skin unlocks every 50 levels finished.
  { id: 'legend50', name: '50-Star Legend', price: 0, color: 0xffd21f, scarf: 0xff4fd8, accessory: 'wings', wingColor: 0xffd21f, glow: 0x8a5200, trail: [0xffd21f, 0xffffff, 0xff4fd8, 0x36ffe1], rarity: 'milestone', requiredLevels: 50, animated: true, isNew: true, desc: 'Rainbow armor, golden wings and a star trail — earned by finishing 50 levels!' },
  { id: 'legend100', name: 'Century Phoenix', price: 0, color: 0xff5a36, scarf: 0xffe14d, accessory: 'wings', wingColor: 0xff8a36, glow: 0x7a1e00, trail: [0xff5a36, 0xffc21a, 0xffffff], rarity: 'milestone', requiredLevels: 100, isNew: true, desc: 'A fiery phoenix with blazing wings — earned by finishing 100 levels!' },
  { id: 'legend150', name: 'Eternal Nova', price: 0, color: 0x35245f, scarf: 0x36ffe1, accessory: 'wings', wingColor: 0x36ffe1, glow: 0x251b68, trail: [0x8f7bff, 0x36ffe1, 0xffffff], rarity: 'milestone', requiredLevels: 150, animated: true, isNew: true, desc: 'A living supernova with cosmic wings — earned by finishing 150 levels!' },
  { id: 'legend200', name: 'Universe Crown', price: 0, color: 0xffffff, scarf: 0xffd21f, accessory: 'wings', wingColor: 0xffd21f, glow: 0x4a147a, trail: [0xff4fd8, 0xffe14d, 0x36ffe1, 0x8f7bff, 0xffffff], rarity: 'milestone', requiredLevels: 200, animated: true, isNew: true, desc: 'The crown of the whole universe — earned by finishing 200 levels!' },
];
const HATS = [
  { id: 'none', name: 'No Hat', price: 0, rarity: 'common', desc: 'Keep your head bare' },
  { id: 'cap', name: 'Red Cap', price: 40, rarity: 'common', desc: 'A classic swinging cap' },
  { id: 'beanie', name: 'Cozy Beanie', price: 75, rarity: 'common', desc: 'Warm, with a pom-pom' },
  { id: 'party', name: 'Party Hat', price: 110, rarity: 'rare', desc: 'Every swing is a party' },
  { id: 'cowboy', name: 'Cowboy Hat', price: 170, rarity: 'rare', desc: 'Yeehaw! Ride the rope' },
  { id: 'top', name: 'Top Hat', price: 250, rarity: 'epic', desc: 'A very fancy swinger' },
  { id: 'propeller', name: 'Propeller Hat', price: 400, rarity: 'legendary', desc: 'It really spins!' },
  { id: 'wizard', name: 'Wizard Hat', price: 280, rarity: 'epic', isNew: true, desc: 'A starry hat for magical swings' },
  { id: 'viking', name: 'Viking Helmet', price: 380, rarity: 'epic', isNew: true, desc: 'Golden horns and battle-ready steel' },
  { id: 'spacehat', name: 'Space Helmet', price: 550, rarity: 'legendary', isNew: true, desc: 'A glass dome for sky explorers' },
  { id: 'flowercrown', name: 'Flower Crown', price: 220, rarity: 'rare', isNew: true, desc: 'A ring of happy garden flowers' },
  { id: 'sharkfin', name: 'Shark Fin Hat', price: 340, rarity: 'rare', isNew: true, desc: 'Chomp! A fin for fearsome swimmers' },
  { id: 'angelhalo', name: 'Angel Halo', price: 480, rarity: 'epic', isNew: true, desc: 'A glowing ring that floats above your head' },
  { id: 'knighthelm', name: 'Knight Helmet', price: 800, rarity: 'legendary', isNew: true, desc: 'Steel helm with a red plume — charge!' },
  { id: 'omni-crown', name: 'Crown of Everything', price: 0, rarity: 'final', finalReward: true, isNew: true, desc: 'A giant golden crown stuffed with rubies, sapphires and amethysts — beat The Everything Fortress to wear it!' },
];
const SHIRTS = [
  { id: 'none', name: 'No Shirt', price: 0, rarity: 'common', desc: 'Show off your skin' },
  { id: 'tee', name: 'Red Tee', price: 35, rarity: 'common', desc: 'Simple and sporty' },
  { id: 'hoodie', name: 'Blue Hoodie', price: 90, rarity: 'common', desc: 'A cozy hood and pocket' },
  { id: 'stripes', name: 'Striped Shirt', price: 140, rarity: 'rare', desc: 'Bold blue and white' },
  { id: 'star', name: 'Star Shirt', price: 200, rarity: 'rare', desc: 'A superstar on the course' },
  { id: 'tux', name: 'Tuxedo', price: 300, rarity: 'epic', desc: 'Swing in formal style' },
  { id: 'hero', name: 'Hero Suit', price: 500, rarity: 'legendary', desc: 'For a true sky hero' },
  { id: 'cape', name: 'Royal Cape', price: 320, rarity: 'epic', isNew: true, desc: 'A flowing cape with a golden clasp' },
  { id: 'armor', name: 'Dragon Armor', price: 600, rarity: 'legendary', isNew: true, desc: 'Spiked shoulders and a dragon emblem' },
  { id: 'space', name: 'Astro Suit', price: 700, rarity: 'legendary', isNew: true, desc: 'A control panel and oxygen backpack' },
  { id: 'rainbowtee', name: 'Rainbow Tee', price: 260, rarity: 'rare', isNew: true, desc: 'Six stripes of pure speed' },
  { id: 'shroomtee', name: 'Pixel Tee', price: 380, rarity: 'epic', isNew: true, desc: 'A lucky pixel heart on your chest' },
  { id: 'bolttee', name: 'Lightning Tee', price: 420, rarity: 'epic', isNew: true, desc: 'A crackling bolt, worn proudly' },
  { id: 'cosmiccape', name: 'Cosmic Cape', price: 850, rarity: 'legendary', isNew: true, desc: 'A starry cape from deep space' },
  { id: 'omni-regalia', name: 'Regalia of Everything', price: 0, rarity: 'final', finalReward: true, isNew: true, desc: 'Rainbow armour, gold trim, a royal cape and the Star of Everything — beat The Everything Fortress to wear it!' },
];
// Pants are a clothing slot of their own, just like hats and shirts: pick a
// pair (or No Pants) and it shows up as real 3D trousers on the stickman.
const PANTS = [
  { id: 'none', name: 'No Pants', price: 0, rarity: 'common', desc: 'Bare stick legs — pure swinging!' },
  { id: 'jeans', name: 'Blue Jeans', price: 60, rarity: 'common', desc: 'Classic blue jeans for every swing' },
  { id: 'redshorts', name: 'Red Shorts', price: 90, rarity: 'common', desc: 'Short, sporty and speedy' },
  { id: 'camo', name: 'Camo Pants', price: 160, rarity: 'rare', desc: 'Blend in with the trees (not really)' },
  { id: 'sporty', name: 'Sporty Shorts', price: 180, rarity: 'rare', desc: 'With a go-fast stripe down the side' },
  { id: 'rainbowpants', name: 'Rainbow Pants', price: 350, rarity: 'epic', isNew: true, desc: 'Every colour of the rainbow, on your legs' },
  { id: 'knightlegs', name: 'Knight Leggings', price: 380, rarity: 'epic', isNew: true, desc: 'Steel leggings fit for a champion' },
  { id: 'starrys', name: 'Starry Pants', price: 480, rarity: 'epic', isNew: true, desc: 'A deep-space sky, worn like trousers' },
  { id: 'astropants', name: 'Astro Pants', price: 520, rarity: 'legendary', isNew: true, desc: 'A space suit for your legs' },
  { id: 'goldpants', name: 'Gold Pants', price: 420, rarity: 'legendary', isNew: true, desc: 'Shiny golden legs of glory' },
  { id: 'omni-pants', name: 'Pants of Everything', price: 0, rarity: 'final', finalReward: true, isNew: true, desc: 'Rainbow pants with gold trim — beat The Everything Fortress to wear them!' },
];
const DANCES = [
  { id: 'cheer', name: 'Cheer', price: 0, rarity: 'common', desc: 'Jump for joy!' },
  { id: 'robot', name: 'Robot', price: 60, rarity: 'common', desc: 'Beep boop. You win.' },
  { id: 'disco', name: 'Disco', price: 90, rarity: 'common', desc: 'Groove at the finish' },
  { id: 'backflip', name: 'Backflip', price: 130, rarity: 'rare', desc: 'Flip out with style' },
  { id: 'worm', name: 'The Worm', price: 220, rarity: 'rare', desc: 'Wiggle across the finish' },
  { id: 'moonwalk', name: 'Moonwalk', price: 400, rarity: 'epic', desc: 'Slide like a pop star' },
  { id: 'tornado', name: 'Tornado', price: 750, rarity: 'legendary', desc: 'Spin into victory' },
  { id: 'heropose', name: 'Hero Pose', price: 300, rarity: 'epic', isNew: true, desc: 'A mighty floating victory stance' },
  { id: 'prismparty', name: 'Prism Party', price: 900, rarity: 'legendary', isNew: true, desc: 'Spin, jump and light up the finish' },
  { id: 'shuffle', name: 'Happy Shuffle', price: 180, rarity: 'rare', isNew: true, desc: 'Slide side to side with a grin' },
  { id: 'starjump', name: 'Star Jump', price: 550, rarity: 'epic', isNew: true, desc: 'Jump like a shooting star' },
  { id: 'dab', name: 'Mega Dab', price: 450, rarity: 'epic', isNew: true, desc: 'The ultimate victory dab' },
  { id: 'breakdance', name: 'Breakdance Spin', price: 650, rarity: 'legendary', isNew: true, desc: 'Spinning on your head like a pro' },
  { id: 'omni-celebration', name: 'KING OF EVERYTHING Dance', price: 0, rarity: 'final', finalReward: true, isNew: true, desc: 'The spinniest, jumpiest, sparkliest celebration ever — beat The Everything Fortress to dance it!' },
];
// The same buying, saving and equipping code works for every kind of cosmetic.
const SHOP_TYPES = {
  Skins: { items: SKINS, owned: 'ownedSkins', selected: 'selectedSkin' },
  Hats: { items: HATS, owned: 'ownedHats', selected: 'selectedHat' },
  Shirts: { items: SHIRTS, owned: 'ownedShirts', selected: 'selectedShirt' },
  Pants: { items: PANTS, owned: 'ownedPants', selected: 'selectedPants' },
  Dances: { items: DANCES, owned: 'ownedDances', selected: 'selectedDance' },
};

// Achievements are trophies you can never buy — you earn them by doing
// something amazing. Right now there is one, and it is the hardest of all:
// beat the final Mushroom level, The Everything Fortress.
const ACHIEVEMENTS = [
  { id: 'everything-conquered', name: 'EVERYTHING CONQUERED', desc: 'Beat The Everything Fortress — every data tube, portal and archer in the Game World — and lived to tell the tale!' },
];
const FINAL_LEVEL_FLAG = 'finalMushroom';   // the level property marking the one true final level

// ============================================================
// 2. LEVELS
// ============================================================
// x grows to the right, y grows upwards. One unit is roughly half a stickman height.
const LEVELS = [
  {
    name: 'Sunny Meadow',
    camMinY: 8,                 // the camera never sinks lower than this
    start: { x: -2, y: 0 },     // where the stickman stands at the start
    platforms: [                // solid ground: x = middle, y = top surface, w = width
      { x: -3, y: 0, w: 12 },   // start island
      { x: 266, y: 3, w: 36 },  // finish island
    ],
    anchors: [                  // the hook points
      { x: 5, y: 9 }, { x: 16, y: 10 }, { x: 27, y: 10 }, { x: 38, y: 11 }, { x: 49, y: 12 },        // warm-up
      { x: 61, y: 14.5 }, { x: 73, y: 17 }, { x: 85, y: 19.5 }, { x: 97, y: 22 },                    // the climb
      { x: 110, y: 23 }, { x: 124, y: 24 },                                                          // up high
      { x: 142, y: 22 },                                                                         // the big gap
      { x: 155, y: 18 }, { x: 168, y: 14.5 }, { x: 181, y: 12 },                                     // swooping down
      { x: 194, y: 10 }, { x: 207, y: 10 }, { x: 220, y: 11 }, { x: 233, y: 12 }, { x: 246, y: 13 }, // home stretch
    ],
    pads: [                     // trampolines: x = middle, y = top surface, w = width
      { x: 10.5, y: -4, w: 3.2 }, { x: 21.5, y: -4, w: 3.2 }, { x: 32.5, y: -4, w: 3.2 }, { x: 43.5, y: -3.5, w: 3.2 },
      { x: 135, y: 9, w: 7 },    // safety net under the big gap
    ],
    finishX: 247.5,             // reach this line (above finishY) to win
    finishY: 3,
    coinTimes: { gold: 50, silver: 70 }, // seconds; gold also beats silver
  },
  {
    name: 'Cloudy Peaks',        // level 2: longer, with bigger gaps and fewer trampolines
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 359, y: 13.5, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 10 }, { x: 29, y: 10.5 }, { x: 42, y: 12 }, { x: 55, y: 12 },         // no safety net
      { x: 67, y: 14.5 }, { x: 79, y: 17 }, { x: 91, y: 19.5 }, { x: 103, y: 22 }, { x: 116, y: 24.5 }, // the long climb
      { x: 131, y: 26 }, { x: 148, y: 26 }, { x: 165, y: 25 }, { x: 183, y: 23 },                        // big gaps, high up
      { x: 198, y: 18.5 }, { x: 212, y: 14 }, { x: 226, y: 10.5 },                                       // the drop
      { x: 241, y: 9.5 }, { x: 256, y: 9.5 }, { x: 271, y: 10.5 }, { x: 286, y: 12 },                    // low and fast
      { x: 300, y: 15 }, { x: 313, y: 18 }, { x: 326, y: 21 }, { x: 339, y: 23.5 },                      // last climb
    ],
    pads: [
      { x: 174, y: 10, w: 7 },    // under the big gaps
      { x: 263, y: -3, w: 5 },    // under the low run
      { x: 306, y: 0, w: 6 },     // under the last climb
    ],
    finishX: 340.5,
    finishY: 13.5,
    coinTimes: { gold: 65, silver: 90 },
  },
  {
    name: 'Stormy Ridge',        // level 3: moving anchors and a trampoline bridge
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 405, y: 14, w: 36 },
    ],
    anchors: [                  // an anchor with "move" slides back and forth: dx/dy = how far, seconds = one trip
      { x: 5, y: 9 }, { x: 17, y: 10 }, { x: 30, y: 10.5, move: { dx: 2.5, dy: 0, seconds: 3.2 } }, { x: 43, y: 12 }, { x: 56, y: 12 },   // warm-up with one slider
      { x: 97, y: 12 }, { x: 110, y: 14.5 }, { x: 122, y: 17 }, { x: 134, y: 19.5 }, { x: 146, y: 22 }, { x: 159, y: 24.5 },             // the long climb
      { x: 174, y: 25 }, { x: 192, y: 25.5 }, { x: 211, y: 25, move: { dx: 0, dy: 2, seconds: 4 } }, { x: 230, y: 23.5 },               // big gaps, high up
      { x: 244, y: 18.5 }, { x: 258, y: 14 }, { x: 272, y: 10.5 },                                                                       // the drop
      { x: 287, y: 9, move: { dx: 2.5, dy: 0, seconds: 3 } }, { x: 302, y: 9.5 },                                                        // low run with sliders
      { x: 317, y: 10, move: { dx: 2, dy: 0, seconds: 3 } }, { x: 332, y: 11 },
      { x: 346, y: 15 }, { x: 359, y: 18 }, { x: 372, y: 21 }, { x: 385, y: 24 },                                                         // last climb
    ],
    pads: [
      { x: 30, y: -4, w: 5 },     // under the first slider
      { x: 62, y: -1, w: 9.5 }, { x: 71.5, y: -1, w: 9.5 }, { x: 81, y: -1, w: 9.5 }, { x: 90.5, y: -1, w: 9.5 },   // the trampoline bridge
      { x: 220, y: 11, w: 8 },    // under the big gaps
      { x: 265, y: 1, w: 5 },     // under the drop
    ],
    finishX: 386.5,
    finishY: 14,
    coinTimes: { gold: 80, silver: 110 },
  },
  {
    name: 'Skyline Slalom',       // level 4: swooping waves followed by a trampoline bridge
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 469, y: 18, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 10 }, { x: 29, y: 12, move: { dx: 0, dy: 1.5, seconds: 3.4 } }, { x: 41, y: 15 },
      { x: 53, y: 18 }, { x: 65, y: 15 }, { x: 77, y: 12 }, { x: 89, y: 9 },                            // first downhill wave
      { x: 103, y: 12 }, { x: 117, y: 16 }, { x: 131, y: 20, move: { dx: 2, dy: 0, seconds: 3 } }, { x: 145, y: 24 },
      { x: 159, y: 20 }, { x: 173, y: 16 }, { x: 187, y: 12 }, { x: 201, y: 9 },                       // high wave and long drop
      { x: 215, y: 12 }, { x: 229, y: 15 }, { x: 243, y: 18 },                                           // climb into the bridge
      { x: 275, y: 12, move: { dx: 2.5, dy: 0, seconds: 2.8 } }, { x: 289, y: 15 }, { x: 303, y: 18 }, // cross the bridge to here
      { x: 317, y: 15 }, { x: 331, y: 12 }, { x: 345, y: 9 },                                            // another downhill run
      { x: 359, y: 13, move: { dx: 0, dy: 2, seconds: 3.6, start: 1 } }, { x: 375, y: 17 }, { x: 391, y: 21 },
      { x: 407, y: 18 }, { x: 423, y: 15 }, { x: 437, y: 17 }, { x: 450, y: 20 },                      // final slalom to the finish
    ],
    pads: [
      { x: 29, y: -4, w: 5 },
      { x: 75, y: 2, w: 6 }, { x: 137, y: 8, w: 7 }, { x: 179, y: 0, w: 6 },
      { x: 250, y: -1, w: 9 }, { x: 260, y: -1, w: 9 }, { x: 270, y: -1, w: 9 },                     // no anchors above this bridge
      { x: 331, y: -2, w: 6 }, { x: 392, y: 7, w: 7 },
    ],
    finishX: 450.5,
    finishY: 18,
    coinTimes: { gold: 90, silver: 120 },
  },
  {
    name: "Champion's Gauntlet",  // level 5: the longest course, mixing every previous challenge
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 529, y: 20, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 30, y: 13, move: { dx: 2.5, dy: 0, seconds: 2.8 } }, { x: 43, y: 10 },
      { x: 56, y: 14 }, { x: 69, y: 18 }, { x: 82, y: 22, move: { dx: 0, dy: 2, seconds: 3.2 } },       // moving opening climb
      { x: 96, y: 18 }, { x: 110, y: 14 }, { x: 124, y: 10 }, { x: 138, y: 14 }, { x: 152, y: 18 },
      { x: 169, y: 22 }, { x: 187, y: 24 }, { x: 205, y: 20, move: { dx: 2.5, dy: 0, seconds: 2.6 } }, { x: 223, y: 16 }, // high-speed gaps
      { x: 238, y: 11 }, { x: 253, y: 8, move: { dx: 3, dy: 0, seconds: 2.4 } }, { x: 268, y: 11 }, { x: 283, y: 15 }, // low, fast sliders
      { x: 326, y: 12, move: { dx: 2, dy: 0, seconds: 2.5, start: 2 } },                              // the trampoline bridge ends here
      { x: 340, y: 16 }, { x: 354, y: 20 }, { x: 368, y: 24, move: { dx: 0, dy: 2, seconds: 2.8 } },
      { x: 382, y: 20 }, { x: 396, y: 16 }, { x: 410, y: 12 },                                           // steep descent
      { x: 424, y: 16 }, { x: 438, y: 20, move: { dx: 3, dy: 0, seconds: 2.5, start: 1 } }, { x: 452, y: 24 },
      { x: 466, y: 20 }, { x: 480, y: 16 }, { x: 494, y: 19 }, { x: 510, y: 22 },                      // championship stretch
    ],
    pads: [
      { x: 30, y: -4, w: 5 }, { x: 80, y: 8, w: 5 }, { x: 125, y: -2, w: 5 },
      { x: 176, y: 10, w: 7 }, { x: 195, y: 12, w: 6 }, { x: 247, y: -3, w: 5 },
      { x: 291, y: -1, w: 9 }, { x: 301, y: -1, w: 9 }, { x: 311, y: -1, w: 9 }, { x: 321, y: -1, w: 9 }, // longest trampoline bridge
      { x: 365, y: 10, w: 6 }, { x: 430, y: 5, w: 5 }, { x: 480, y: 2, w: 5 },
    ],
    finishX: 510.5,
    finishY: 20,
    coinTimes: { gold: 105, silver: 140 },
  },
  {
    name: 'Turbo Towers',         // level 6: an introduction to boost rings and their huge gaps
    tip: 'Fly through cyan boost rings to launch across the huge gaps!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 435, y: 16, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 10 }, { x: 29, y: 11 }, { x: 41, y: 13 }, { x: 53, y: 15 }, { x: 65, y: 17 },
      { x: 112, y: 15 }, { x: 124, y: 18 }, { x: 136, y: 21 }, { x: 148, y: 24 },                    // first boost crosses to 112
      { x: 205, y: 18 }, { x: 220, y: 15 }, { x: 234, y: 12 }, { x: 248, y: 15 }, { x: 260, y: 18 }, // second boost crosses to 205
      { x: 325, y: 24 }, { x: 340, y: 20 }, { x: 354, y: 16 }, { x: 368, y: 13 },                    // third boost crosses to 325
      { x: 416, y: 18 },                                                                                 // final boost to the finish
    ],
    boosts: [
      { x: 78, y: 13, vx: 28, vy: 12 },
      { x: 165, y: 21, vx: 30, vy: 12 },
      { x: 278, y: 19, vx: 32, vy: 24 },
      { x: 382, y: 13, vx: 30, vy: 14 },
    ],
    pads: [
      { x: 92, y: 0, w: 8 }, { x: 183, y: 7, w: 8 },
      { x: 299, y: 4, w: 9 }, { x: 397, y: 0, w: 6 },
    ],
    finishX: 416.5,
    finishY: 16,
    coinTimes: { gold: 85, silver: 115 },
  },
  {
    name: 'Supersonic Skyline',   // level 7: longer boost gaps mixed with moving anchors
    tip: 'Chain boost rings and moving anchors to reach supersonic speed!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 509, y: 22, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13, move: { dx: 2, dy: 0, seconds: 2.8 } }, { x: 43, y: 15 },
      { x: 102, y: 17 }, { x: 115, y: 21, move: { dx: 0, dy: 2, seconds: 3 } }, { x: 128, y: 24 },
      { x: 190, y: 26 }, { x: 204, y: 22 }, { x: 218, y: 18 },
      { x: 281, y: 13, move: { dx: 3, dy: 0, seconds: 2.5 } }, { x: 295, y: 17 }, { x: 309, y: 21 },
      { x: 372, y: 28, move: { dx: 0, dy: 2, seconds: 2.6, start: 1 } }, { x: 386, y: 24 }, { x: 400, y: 20 },
      { x: 462, y: 20 }, { x: 476, y: 22 }, { x: 490, y: 24 },
    ],
    boosts: [
      { x: 57, y: 13, vx: 30, vy: 22 },
      { x: 144, y: 22, vx: 32, vy: 20 },
      { x: 233, y: 15, vx: 34, vy: 16 },
      { x: 326, y: 23, vx: 32, vy: 22 },
      { x: 416, y: 17, vx: 34, vy: 20 },
    ],
    pads: [
      { x: 29, y: -4, w: 5 }, { x: 76, y: 2, w: 7 }, { x: 160, y: 8, w: 7 },
      { x: 253, y: 0, w: 7 }, { x: 343, y: 10, w: 7 }, { x: 435, y: 4, w: 7 },
    ],
    finishX: 490.5,
    finishY: 22,
    coinTimes: { gold: 100, silver: 135 },
  },
  {
    name: 'Trampoline Trail',     // level 8: four long trampoline bridges with quiet stretches between
    tip: 'Keep steering right on the trampolines to cross the long bridges!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 430, y: 10, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 10 }, { x: 29, y: 11 }, { x: 41, y: 12 },
      { x: 95, y: 14 }, { x: 108, y: 17 }, { x: 121, y: 20 }, { x: 134, y: 17 },
      { x: 177, y: 13 }, { x: 190, y: 10 }, { x: 203, y: 13 }, { x: 216, y: 16 },
      { x: 260, y: 18 }, { x: 273, y: 21 }, { x: 286, y: 18 }, { x: 299, y: 15 },
      { x: 343, y: 14 }, { x: 356, y: 17 }, { x: 369, y: 20 }, { x: 382, y: 17 }, { x: 395, y: 14 }, { x: 411, y: 12 },
    ],
    pads: [
      { x: 49, y: -1, w: 9 }, { x: 59, y: -1, w: 9 }, { x: 69, y: -1, w: 9 }, { x: 79, y: -1, w: 9 }, { x: 89, y: -1, w: 9 },
      { x: 141, y: 4, w: 9 }, { x: 151, y: 4, w: 9 }, { x: 161, y: 4, w: 9 }, { x: 171, y: 4, w: 9 },
      { x: 224, y: 0, w: 9 }, { x: 234, y: 0, w: 9 }, { x: 244, y: 0, w: 9 }, { x: 254, y: 0, w: 9 },
      { x: 307, y: 3, w: 9 }, { x: 317, y: 3, w: 9 }, { x: 327, y: 3, w: 9 }, { x: 337, y: 3, w: 9 },
    ],
    finishX: 411.5,
    finishY: 10,
    coinTimes: { gold: 80, silver: 110 },
  },
  {
    name: 'Ring Runner',          // level 9: a fast chain of six boost-ring crossings
    tip: 'Keep moving from ring to ring—every launch sets up the next one!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 475, y: 24, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13 },
      { x: 88, y: 16 }, { x: 101, y: 20 },
      { x: 160, y: 26 }, { x: 174, y: 22 },
      { x: 235, y: 18 }, { x: 249, y: 22 },
      { x: 310, y: 30 }, { x: 324, y: 26 },
      { x: 385, y: 20 }, { x: 399, y: 24 },
      { x: 456, y: 28 },
    ],
    boosts: [
      { x: 43, y: 13, vx: 30, vy: 22 },
      { x: 115, y: 21, vx: 32, vy: 22 },
      { x: 188, y: 20, vx: 34, vy: 20 },
      { x: 263, y: 24, vx: 32, vy: 24 },
      { x: 338, y: 22, vx: 34, vy: 22 },
      { x: 413, y: 25, vx: 34, vy: 22 },
    ],
    pads: [
      { x: 65, y: 0, w: 8 }, { x: 136, y: 7, w: 8 }, { x: 207, y: 4, w: 8 },
      { x: 282, y: 10, w: 8 }, { x: 358, y: 6, w: 8 }, { x: 435, y: 12, w: 8 },
    ],
    finishX: 456.5,
    finishY: 24,
    coinTimes: { gold: 75, silver: 105 },
  },
  {
    name: 'Moving Madness',       // level 10: nearly every anchor slides along a rail
    tip: 'Moving anchors are everywhere. Watch their rhythm before you release!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 450, y: 18, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 },
      { x: 17, y: 11, move: { dx: 2, dy: 0, seconds: 3 } }, { x: 30, y: 13, move: { dx: 0, dy: 1.5, seconds: 2.8 } },
      { x: 43, y: 11, move: { dx: 2.5, dy: 0, seconds: 2.6 } }, { x: 56, y: 15, move: { dx: 0, dy: 2, seconds: 3.2 } },
      { x: 70, y: 19, move: { dx: 2, dy: 0, seconds: 2.4 } }, { x: 84, y: 23, move: { dx: 0, dy: 2.5, seconds: 3.4 } },
      { x: 98, y: 20, move: { dx: 3, dy: 0, seconds: 2.7 } }, { x: 112, y: 16, move: { dx: 0, dy: 2, seconds: 2.9 } },
      { x: 126, y: 12, move: { dx: 2.5, dy: 0, seconds: 2.5 } }, { x: 140, y: 15, move: { dx: 2, dy: 2, seconds: 3.1 } },
      { x: 154, y: 19, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 168, y: 23, move: { dx: 2, dy: 0, seconds: 2.8 } },
      { x: 182, y: 20, move: { dx: 0, dy: 2.5, seconds: 3.2 } }, { x: 196, y: 16, move: { dx: 3, dy: 0, seconds: 2.4 } },
      { x: 210, y: 12, move: { dx: 0, dy: 1.5, seconds: 2.7 } }, { x: 224, y: 15, move: { dx: 2, dy: 0, seconds: 3 } },
      { x: 238, y: 19, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 252, y: 23, move: { dx: 2.5, dy: 0, seconds: 2.9 } },
      { x: 266, y: 20, move: { dx: 0, dy: 2, seconds: 3.3 } }, { x: 280, y: 16, move: { dx: 3, dy: 0, seconds: 2.6 } },
      { x: 294, y: 12, move: { dx: 0, dy: 2, seconds: 2.8 } }, { x: 308, y: 15, move: { dx: 2, dy: 0, seconds: 2.4 } },
      { x: 322, y: 19, move: { dx: 0, dy: 2, seconds: 3.1 } }, { x: 336, y: 23, move: { dx: 2.5, dy: 0, seconds: 2.7 } },
      { x: 350, y: 20, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 364, y: 16, move: { dx: 3, dy: 0, seconds: 3 } },
      { x: 378, y: 13, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 392, y: 16, move: { dx: 2, dy: 0, seconds: 2.8 } },
      { x: 406, y: 20, move: { dx: 0, dy: 2, seconds: 3.2 } }, { x: 420, y: 18, move: { dx: 2, dy: 0, seconds: 2.5 } },
      { x: 431, y: 20 },
    ],
    pads: [
      { x: 70, y: 0, w: 6 }, { x: 140, y: 2, w: 6 }, { x: 210, y: -2, w: 6 },
      { x: 280, y: 0, w: 6 }, { x: 350, y: 4, w: 6 }, { x: 415, y: 2, w: 6 },
    ],
    finishX: 431.5,
    finishY: 18,
    coinTimes: { gold: 90, silver: 125 },
  },
  {
    name: 'Cloudbreaker',         // level 11: boost-assisted climbs higher than any previous course
    tip: 'Use the boost rings to break through the highest cloud layer!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 520, y: 28, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14 }, { x: 41, y: 17 },
      { x: 53, y: 20 }, { x: 65, y: 23 }, { x: 77, y: 26 }, { x: 89, y: 29 },
      { x: 149, y: 34 }, { x: 163, y: 30 }, { x: 177, y: 26 },
      { x: 238, y: 22, move: { dx: 2, dy: 0, seconds: 2.8 } }, { x: 252, y: 26 }, { x: 266, y: 30 }, { x: 280, y: 34 },
      { x: 341, y: 38, move: { dx: 0, dy: 2, seconds: 3 } }, { x: 355, y: 34 }, { x: 369, y: 30 }, { x: 383, y: 26 },
      { x: 444, y: 24, move: { dx: 3, dy: 0, seconds: 2.5 } }, { x: 458, y: 28 }, { x: 472, y: 32 }, { x: 486, y: 30 }, { x: 501, y: 30 },
    ],
    boosts: [
      { x: 103, y: 27, vx: 30, vy: 24 },
      { x: 191, y: 23, vx: 34, vy: 18 },
      { x: 294, y: 31, vx: 32, vy: 26 },
      { x: 397, y: 22, vx: 34, vy: 20 },
    ],
    pads: [
      { x: 41, y: 0, w: 6 }, { x: 122, y: 12, w: 8 }, { x: 210, y: 5, w: 8 },
      { x: 315, y: 16, w: 8 }, { x: 418, y: 8, w: 8 },
    ],
    finishX: 501.5,
    finishY: 28,
    coinTimes: { gold: 90, silver: 120 },
  },
  {
    name: 'Mega Zipline',         // level 12: a short climb followed by a huge high-speed cable ride
    tip: 'Hold SPACE and touch the golden zipline handle. Release to jump off early!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 84, y: 24, w: 22 },  // launch island
      { x: 440, y: 8, w: 80 },  // the zipline carries you over this enormous gap
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 13 }, { x: 29, y: 17 }, { x: 41, y: 21 },
      { x: 53, y: 25 }, { x: 65, y: 29 }, { x: 77, y: 33 }, { x: 84, y: 36 },
    ],
    ziplines: [
      { start: { x: 92, y: 38 }, end: { x: 400, y: 14 }, startBaseY: 24, endBaseY: 8, radius: 5 },
    ],
    pads: [
      { x: 14, y: -3, w: 6 }, { x: 38, y: 2, w: 7 }, { x: 62, y: 10, w: 7 },
    ],
    finishX: 421.5,
    finishY: 8,
    coinTimes: { gold: 45, silver: 65 },
  },
  {
    name: 'Grand Finale',         // level 13: the longest mix of boosts, moving anchors and bridges
    tip: 'The Grand Finale mixes every challenge. Stay calm and keep swinging!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 590, y: 24, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13, move: { dx: 2, dy: 0, seconds: 2.7 } },
      { x: 88, y: 18 }, { x: 101, y: 22, move: { dx: 0, dy: 2, seconds: 3 } }, { x: 114, y: 26 },
      { x: 160, y: 24, move: { dx: 2, dy: 0, seconds: 2.6 } }, { x: 174, y: 20 }, { x: 188, y: 16 },
      { x: 249, y: 20 }, { x: 263, y: 24, move: { dx: 0, dy: 2, seconds: 2.8 } }, { x: 277, y: 28 },
      { x: 338, y: 34 }, { x: 352, y: 30, move: { dx: 2, dy: 0, seconds: 2.5 } }, { x: 366, y: 26 }, { x: 380, y: 22 },
      { x: 426, y: 20, move: { dx: 3, dy: 0, seconds: 2.6 } }, { x: 440, y: 24 }, { x: 454, y: 28 },
      { x: 515, y: 30, move: { dx: 0, dy: 2, seconds: 2.7 } }, { x: 529, y: 26 },
      { x: 571, y: 26 },
    ],
    boosts: [
      { x: 43, y: 14, vx: 30, vy: 22 },
      { x: 202, y: 15, vx: 34, vy: 20 },
      { x: 291, y: 27, vx: 32, vy: 26 },
      { x: 468, y: 27, vx: 34, vy: 24 },
      { x: 543, y: 22, vx: 34, vy: 20 },
    ],
    pads: [
      { x: 64, y: 2, w: 8 },
      { x: 122, y: 8, w: 9 }, { x: 132, y: 8, w: 9 }, { x: 142, y: 8, w: 9 }, { x: 152, y: 8, w: 9 },
      { x: 225, y: 4, w: 8 }, { x: 315, y: 12, w: 8 },
      { x: 388, y: 4, w: 9 }, { x: 398, y: 4, w: 9 }, { x: 408, y: 4, w: 9 }, { x: 418, y: 4, w: 9 },
      { x: 491, y: 10, w: 8 },
    ],
    finishX: 571.5,
    finishY: 24,
    coinTimes: { gold: 105, silver: 140 },
  },
  {
    name: 'Arrow Alley',          // level 14: a gentle introduction to dodging arrows
    tip: 'Archers glow red while drawing. Keep moving to dodge their arrows!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 330, y: 12, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 10 }, { x: 29, y: 11 }, { x: 41, y: 12 }, { x: 53, y: 13 },
      { x: 67, y: 15 }, { x: 81, y: 17 }, { x: 95, y: 15 }, { x: 109, y: 12 },
      { x: 124, y: 14 }, { x: 139, y: 17 }, { x: 154, y: 20 }, { x: 169, y: 17 }, { x: 184, y: 14 },
      { x: 199, y: 11 }, { x: 214, y: 13 }, { x: 229, y: 16 }, { x: 244, y: 19 }, { x: 259, y: 16 },
      { x: 274, y: 13 }, { x: 288, y: 14 }, { x: 302, y: 16 },
    ],
    archers: [
      { x: 58, y: 0, range: 26, delay: 2, interval: 4.2, speed: 18 },
      { x: 158, y: 4, range: 27, delay: 1.8, interval: 4, speed: 19 },
      { x: 253, y: 2, range: 28, delay: 1.7, interval: 3.8, speed: 19 },
    ],
    pads: [
      { x: 90, y: -2, w: 7 }, { x: 178, y: 1, w: 7 }, { x: 270, y: 0, w: 7 },
    ],
    finishX: 311.5,
    finishY: 12,
    coinTimes: { gold: 70, silver: 95 },
  },
  {
    name: "Bowman's Bluff",       // level 15: moving anchors make the player a shifting target
    tip: 'Moving anchors can carry you out of an archer’s sights!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 420, y: 20, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11, move: { dx: 2, dy: 0, seconds: 3 } }, { x: 30, y: 13 },
      { x: 43, y: 15, move: { dx: 0, dy: 1.5, seconds: 3.2 } }, { x: 56, y: 12 }, { x: 70, y: 15 },
      { x: 85, y: 19, move: { dx: 2.5, dy: 0, seconds: 2.8 } }, { x: 100, y: 22 }, { x: 115, y: 18 },
      { x: 130, y: 14, move: { dx: 0, dy: 2, seconds: 3 } }, { x: 145, y: 12 }, { x: 160, y: 15 },
      { x: 175, y: 19, move: { dx: 2.5, dy: 0, seconds: 2.7 } }, { x: 190, y: 23 }, { x: 205, y: 20 },
      { x: 220, y: 16, move: { dx: 0, dy: 2, seconds: 2.8 } }, { x: 235, y: 12 }, { x: 250, y: 14 },
      { x: 265, y: 17, move: { dx: 3, dy: 0, seconds: 2.6 } }, { x: 280, y: 21 }, { x: 295, y: 24 },
      { x: 310, y: 20, move: { dx: 0, dy: 2, seconds: 3.1 } }, { x: 325, y: 16 }, { x: 340, y: 13 },
      { x: 355, y: 16, move: { dx: 2.5, dy: 0, seconds: 2.5 } }, { x: 370, y: 20 }, { x: 385, y: 24 }, { x: 400, y: 25 },
    ],
    archers: [
      { x: 70, y: 1, range: 28, interval: 3.8, speed: 20 },
      { x: 165, y: 4, range: 29, interval: 3.6, speed: 20 },
      { x: 266, y: 3, range: 29, delay: 1.3, interval: 3.5, speed: 21 },
      { x: 361, y: 5, range: 30, delay: 1.3, interval: 3.4, speed: 21 },
    ],
    pads: [
      { x: 55, y: -2, w: 6 }, { x: 145, y: 0, w: 7 }, { x: 240, y: -1, w: 7 },
      { x: 335, y: 2, w: 7 }, { x: 392, y: 8, w: 6 },
    ],
    finishX: 401.5,
    finishY: 20,
    coinTimes: { gold: 85, silver: 115 },
  },
  {
    name: 'Quiver Quarry',        // level 16: trampoline crossings watched by five archers
    tip: 'Bounce high and steer right—arching shots can sneak under the anchors!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 455, y: 10, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13 }, { x: 41, y: 15 },
      { x: 105, y: 17 }, { x: 118, y: 20 }, { x: 131, y: 17 },
      { x: 190, y: 14 }, { x: 203, y: 11 }, { x: 216, y: 14 },
      { x: 278, y: 18 }, { x: 291, y: 21 }, { x: 304, y: 18 },
      { x: 365, y: 14, move: { dx: 2, dy: 0, seconds: 2.8 } }, { x: 378, y: 17 }, { x: 391, y: 20 },
      { x: 404, y: 17 }, { x: 417, y: 14 }, { x: 435, y: 13 },
    ],
    archers: [
      { x: 48, y: 0, range: 27, interval: 3.7, speed: 20 },
      { x: 139, y: 3, range: 28, interval: 3.5, speed: 20 },
      { x: 224, y: 0, range: 29, interval: 3.4, speed: 21 },
      { x: 315, y: 3, range: 29, interval: 3.3, speed: 21 },
      { x: 407, y: 1, range: 30, interval: 3.2, speed: 22 },
    ],
    pads: [
      { x: 50, y: -1, w: 9 }, { x: 60, y: -1, w: 9 }, { x: 70, y: -1, w: 9 }, { x: 80, y: -1, w: 9 }, { x: 90, y: -1, w: 9 },
      { x: 140, y: 3, w: 9 }, { x: 150, y: 3, w: 9 }, { x: 160, y: 3, w: 9 }, { x: 170, y: 3, w: 9 }, { x: 180, y: 3, w: 9 },
      { x: 225, y: 0, w: 9 }, { x: 235, y: 0, w: 9 }, { x: 245, y: 0, w: 9 }, { x: 255, y: 0, w: 9 }, { x: 265, y: 0, w: 9 },
      { x: 315, y: 2, w: 9 }, { x: 325, y: 2, w: 9 }, { x: 335, y: 2, w: 9 }, { x: 345, y: 2, w: 9 }, { x: 355, y: 2, w: 9 },
    ],
    finishX: 436.5,
    finishY: 10,
    coinTimes: { gold: 90, silver: 125 },
  },
  {
    name: 'Crossfire Canyon',     // level 17: boost-ring jumps through five firing positions
    tip: 'Crossfire! Watch both sides, then use the boost rings to escape!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 490, y: 24, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13 },
      { x: 91, y: 18 }, { x: 105, y: 22 }, { x: 119, y: 19 },
      { x: 181, y: 15 }, { x: 195, y: 19, move: { dx: 2, dy: 0, seconds: 2.8 } }, { x: 209, y: 23 },
      { x: 273, y: 27 }, { x: 287, y: 23 }, { x: 301, y: 19 },
      { x: 365, y: 16 }, { x: 379, y: 20 }, { x: 393, y: 24, move: { dx: 0, dy: 2, seconds: 3 } },
      { x: 455, y: 27 }, { x: 473, y: 29 },
    ],
    boosts: [
      { x: 44, y: 13, vx: 30, vy: 20 },
      { x: 134, y: 18, vx: 31, vy: 18 },
      { x: 224, y: 21, vx: 32, vy: 22 },
      { x: 316, y: 18, vx: 32, vy: 20 },
      { x: 408, y: 23, vx: 32, vy: 20 },
    ],
    archers: [
      { x: 77, y: 1, range: 28, direction: 1, delay: 1.8, interval: 4, speed: 21 },
      { x: 166, y: 4, range: 29, interval: 3.5, speed: 21 },
      { x: 258, y: 7, range: 29, interval: 3.4, speed: 22 },
      { x: 349, y: 3, range: 30, interval: 3.3, speed: 22 },
      { x: 443, y: 10, range: 30, interval: 3.2, speed: 22 },
    ],
    pads: [
      { x: 65, y: 0, w: 8 }, { x: 155, y: 2, w: 8 }, { x: 246, y: 5, w: 8 },
      { x: 338, y: 1, w: 8 }, { x: 430, y: 9, w: 8 },
    ],
    finishX: 471.5,
    finishY: 24,
    coinTimes: { gold: 85, silver: 120 },
  },
  {
    name: 'Falcon Fortress',      // level 18: a high climb through six elevated watchtowers
    tip: 'Climb steadily and change height to spoil the fortress archers’ aim!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 530, y: 32, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14 }, { x: 41, y: 17 }, { x: 53, y: 20 },
      { x: 65, y: 23 }, { x: 77, y: 26 }, { x: 89, y: 29 }, { x: 101, y: 32 },
      { x: 116, y: 29, move: { dx: 2, dy: 0, seconds: 2.8 } }, { x: 131, y: 26 }, { x: 146, y: 23 },
      { x: 161, y: 26 }, { x: 176, y: 30 }, { x: 191, y: 34 }, { x: 206, y: 38 },
      { x: 221, y: 35, move: { dx: 0, dy: 2, seconds: 3 } }, { x: 236, y: 31 }, { x: 251, y: 27 },
      { x: 266, y: 30 }, { x: 281, y: 34 }, { x: 296, y: 38 }, { x: 311, y: 42 },
      { x: 326, y: 39, move: { dx: 2.5, dy: 0, seconds: 2.6 } }, { x: 341, y: 35 }, { x: 356, y: 31 },
      { x: 371, y: 34 }, { x: 386, y: 38 }, { x: 401, y: 42 }, { x: 416, y: 39 },
      { x: 431, y: 35, move: { dx: 0, dy: 2, seconds: 2.8 } }, { x: 446, y: 32 }, { x: 461, y: 35 },
      { x: 476, y: 39 }, { x: 491, y: 37 }, { x: 510, y: 36 },
    ],
    archers: [
      { x: 55, y: 5, range: 29, interval: 3.5, speed: 21 },
      { x: 139, y: 10, range: 29, interval: 3.4, speed: 21 },
      { x: 225, y: 16, range: 30, interval: 3.3, speed: 22 },
      { x: 315, y: 22, range: 30, interval: 3.2, speed: 22 },
      { x: 405, y: 20, range: 30, interval: 3.1, speed: 23 },
      { x: 488, y: 20, range: 30, interval: 3.1, speed: 23 },
    ],
    pads: [
      { x: 72, y: 3, w: 7 }, { x: 151, y: 8, w: 7 }, { x: 241, y: 12, w: 7 },
      { x: 331, y: 18, w: 7 }, { x: 421, y: 17, w: 7 }, { x: 496, y: 20, w: 7 },
    ],
    finishX: 511.5,
    finishY: 32,
    coinTimes: { gold: 105, silver: 140 },
  },
  {
    name: 'Arrowstorm Ascent',    // level 19: quick sliders, boosts and shorter firing intervals
    tip: 'The Arrowstorm is quicker here. Flow from boost to anchor without stopping!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 565, y: 26, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11, move: { dx: 2, dy: 0, seconds: 2.6 } }, { x: 29, y: 14 },
      { x: 88, y: 20, move: { dx: 0, dy: 2, seconds: 2.7 } }, { x: 102, y: 24 }, { x: 116, y: 21 },
      { x: 175, y: 17, move: { dx: 2.5, dy: 0, seconds: 2.5 } }, { x: 189, y: 21 }, { x: 203, y: 25 },
      { x: 264, y: 29, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 278, y: 33 }, { x: 292, y: 29 },
      { x: 353, y: 24, move: { dx: 3, dy: 0, seconds: 2.4 } }, { x: 367, y: 20 }, { x: 381, y: 24 },
      { x: 442, y: 30, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 456, y: 34 }, { x: 470, y: 30 },
      { x: 530, y: 25, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 546, y: 29 },
    ],
    boosts: [
      { x: 44, y: 14, vx: 31, vy: 21 },
      { x: 131, y: 20, vx: 32, vy: 19 },
      { x: 218, y: 24, vx: 33, vy: 22 },
      { x: 307, y: 28, vx: 33, vy: 20 },
      { x: 396, y: 23, vx: 33, vy: 23 },
      { x: 485, y: 28, vx: 32, vy: 18 },
    ],
    archers: [
      { x: 72, y: 2, range: 29, delay: 1.2, interval: 3.1, speed: 22 },
      { x: 158, y: 5, range: 30, delay: 1.2, interval: 3, speed: 22 },
      { x: 248, y: 10, range: 30, delay: 1.1, interval: 3, speed: 23 },
      { x: 338, y: 7, range: 30, delay: 1.1, interval: 2.9, speed: 23 },
      { x: 427, y: 11, range: 31, delay: 1.1, interval: 2.9, speed: 23 },
      { x: 515, y: 8, range: 31, delay: 1, interval: 2.8, speed: 24 },
    ],
    pads: [
      { x: 59, y: 0, w: 8 }, { x: 146, y: 3, w: 8 }, { x: 235, y: 8, w: 8 },
      { x: 324, y: 5, w: 8 }, { x: 413, y: 8, w: 8 }, { x: 502, y: 5, w: 8 },
    ],
    finishX: 546.5,
    finishY: 26,
    coinTimes: { gold: 100, silver: 135 },
  },
  {
    name: 'Siege of the Sky',     // level 20: a huge zipline crossing through an arrow siege
    tip: 'Hold the golden zipline through the time bubble. The landing is now forgiving!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 150, y: 24, w: 28 },
      { x: 480, y: 14, w: 70 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13, move: { dx: 2, dy: 0, seconds: 2.8 } },
      { x: 41, y: 15 }, { x: 53, y: 17 }, { x: 65, y: 19 }, { x: 77, y: 21 },
      { x: 89, y: 23, move: { dx: 0, dy: 1.5, seconds: 3 } }, { x: 101, y: 25 }, { x: 113, y: 27 },
      { x: 125, y: 29 }, { x: 137, y: 31 }, { x: 149, y: 33 },
    ],
    ziplines: [
      { start: { x: 160, y: 36 }, end: { x: 420, y: 20 }, startBaseY: 24, endBaseY: 14, radius: 6 },
    ],
    slowZones: [
      { x: 290, y: 26, w: 64, h: 26, scale: 0.45 },
    ],
    archers: [
      { x: 48, y: 1, range: 28, interval: 3.8, speed: 21 },
      { x: 105, y: 9, range: 28, delay: 1.8, interval: 3.8, speed: 21 },
      { x: 143, y: 24, range: 25, delay: 2, interval: 4, speed: 20 },
      { x: 220, y: 3, range: 23, delay: 2.2, interval: 4.4, speed: 20 },
      { x: 315, y: 5, range: 24, delay: 2.8, interval: 4.2, speed: 20 },
      { x: 455, y: 14, range: 25, delay: 2.2, interval: 4.2, speed: 20 },
    ],
    pads: [
      { x: 35, y: -2, w: 7 }, { x: 80, y: 5, w: 7 }, { x: 122, y: 12, w: 7 },
    ],
    finishX: 444.5,
    finishY: 14,
    coinTimes: { gold: 65, silver: 90 },
  },
  {
    name: 'Royal Arrow Gauntlet', // level 21: a gentler five-archer course with a large time bubble
    tip: 'Take it easy! Use the huge time bubble, gentle guards and wide safety pads!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 640, y: 30, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11, move: { dx: 2, dy: 0, seconds: 2.6 } }, { x: 29, y: 14 },
      { x: 88, y: 19 }, { x: 102, y: 23, move: { dx: 0, dy: 2, seconds: 2.7 } }, { x: 116, y: 27 },
      { x: 175, y: 24 }, { x: 189, y: 20, move: { dx: 2.5, dy: 0, seconds: 2.5 } }, { x: 203, y: 16 },
      { x: 262, y: 19 }, { x: 276, y: 23 }, { x: 290, y: 27, move: { dx: 0, dy: 2, seconds: 2.6 } },
      { x: 352, y: 31, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 366, y: 27 }, { x: 380, y: 23 },
      { x: 438, y: 20 }, { x: 452, y: 24, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 466, y: 28 },
      { x: 526, y: 34 }, { x: 540, y: 30, move: { dx: 3, dy: 0, seconds: 2.4 } }, { x: 554, y: 26 },
      { x: 604, y: 30, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 620, y: 34 },
    ],
    boosts: [
      { x: 44, y: 14, vx: 31, vy: 21, radius: 2.8 },
      { x: 131, y: 25, vx: 32, vy: 19, radius: 2.8 },
      { x: 218, y: 16, vx: 33, vy: 22, radius: 2.8 },
      { x: 305, y: 27, vx: 33, vy: 22, radius: 2.8 },
      { x: 481, y: 28, vx: 33, vy: 23, radius: 2.8 },
      { x: 569, y: 26, vx: 31, vy: 20, radius: 2.8 },
    ],
    slowZones: [
      { x: 335, y: 22, w: 90, h: 45, scale: 0.35 },
    ],
    archers: [
      { x: 72, y: 2, range: 22, delay: 3, interval: 8, speed: 15, aimLead: 0.2 },
      { x: 246, y: 4, range: 22, delay: 3.2, interval: 8.2, speed: 15, aimLead: 0.2 },
      { x: 335, y: 12, range: 23, delay: 3, interval: 8, speed: 16, aimLead: 0.2 },
      { x: 510, y: 13, range: 22, delay: 3, interval: 8, speed: 15, aimLead: 0.2 },
      { x: 624, y: 30, range: 20, delay: 3.5, interval: 8.5, speed: 14, aimLead: 0.15 },
    ],
    pads: [
      { x: 59, y: 0, w: 12 }, { x: 145, y: 5, w: 12 }, { x: 233, y: 2, w: 12 },
      { x: 321, y: 9, w: 12 }, { x: 350, y: 12, w: 12 },
      { x: 392, y: 3, w: 11 }, { x: 402, y: 3, w: 11 }, { x: 412, y: 3, w: 11 },
      { x: 496, y: 10, w: 12 }, { x: 581, y: 6, w: 12 }, { x: 615, y: 18, w: 10 },
    ],
    finishX: 621.5,
    finishY: 30,
    coinTimes: { gold: 120, silver: 160 },
  },
  {
    name: 'Time Bubble Trail',    // level 22: three gentle slow-motion zones
    tip: 'Enter a glowing clock zone for slow motion. Exit it to speed back up!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 370, y: 14, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 10 }, { x: 29, y: 11 }, { x: 41, y: 12 }, { x: 53, y: 14 },
      { x: 67, y: 16 }, { x: 81, y: 18 }, { x: 95, y: 16 }, { x: 109, y: 13 },
      { x: 124, y: 15 }, { x: 139, y: 18 }, { x: 154, y: 21 }, { x: 169, y: 18 },
      { x: 184, y: 15 }, { x: 199, y: 12 }, { x: 214, y: 15 }, { x: 229, y: 18 },
      { x: 244, y: 21 }, { x: 259, y: 18 }, { x: 274, y: 15 }, { x: 289, y: 12 },
      { x: 304, y: 14 }, { x: 319, y: 17 }, { x: 334, y: 19 }, { x: 351, y: 18 },
    ],
    slowZones: [
      { x: 74, y: 10, w: 20, h: 27, scale: 0.45 },
      { x: 184, y: 13, w: 23, h: 30, scale: 0.4 },
      { x: 296, y: 11, w: 22, h: 28, scale: 0.5 },
    ],
    archers: [
      { x: 42, y: 0, range: 27, interval: 3.8, speed: 21 },
      { x: 145, y: 4, range: 28, interval: 3.6, speed: 22 },
      { x: 255, y: 3, range: 29, interval: 3.5, speed: 22 },
    ],
    pads: [
      { x: 105, y: -1, w: 7 }, { x: 214, y: 0, w: 7 }, { x: 325, y: 3, w: 7 },
    ],
    finishX: 351.5,
    finishY: 14,
    coinTimes: { gold: 80, silver: 110 },
  },
  {
    name: 'Archer Avalanche',     // level 23: a normal-speed downhill run through five archers
    tip: 'No time bubbles here—ride the downhill waves and stay ahead of the arrows!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 450, y: 8, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 12 }, { x: 29, y: 16 }, { x: 41, y: 20 }, { x: 53, y: 24 },
      { x: 67, y: 27 }, { x: 81, y: 24 }, { x: 95, y: 20 }, { x: 109, y: 16 },
      { x: 123, y: 12 }, { x: 137, y: 9 }, { x: 151, y: 12 }, { x: 165, y: 16 },
      { x: 179, y: 20, move: { dx: 2, dy: 0, seconds: 2.7 } }, { x: 193, y: 24 }, { x: 207, y: 27 },
      { x: 221, y: 24 }, { x: 235, y: 20 }, { x: 249, y: 16 }, { x: 263, y: 12 },
      { x: 277, y: 9, move: { dx: 0, dy: 1.5, seconds: 2.8 } }, { x: 291, y: 12 }, { x: 305, y: 16 },
      { x: 319, y: 20 }, { x: 333, y: 23 }, { x: 347, y: 20 }, { x: 361, y: 16 },
      { x: 375, y: 12 }, { x: 389, y: 9 }, { x: 403, y: 11 }, { x: 417, y: 13 }, { x: 431, y: 12 },
    ],
    archers: [
      { x: 74, y: 7, range: 29, interval: 3.3, speed: 23 },
      { x: 162, y: 1, range: 30, interval: 3.2, speed: 23 },
      { x: 252, y: 2, range: 30, interval: 3.1, speed: 24 },
      { x: 342, y: 5, range: 30, interval: 3, speed: 24 },
      { x: 421, y: 0, range: 29, interval: 3, speed: 24 },
    ],
    pads: [
      { x: 105, y: 3, w: 7 }, { x: 195, y: 8, w: 7 }, { x: 285, y: -2, w: 7 }, { x: 380, y: -3, w: 7 },
    ],
    finishX: 431.5,
    finishY: 8,
    coinTimes: { gold: 90, silver: 125 },
  },
  {
    name: 'Slowmo Springs',       // level 24: slow zones above three trampoline bridges
    tip: 'Slow-motion bouncing gives you more time to steer across the long bridges!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 480, y: 12, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13 }, { x: 41, y: 15 },
      { x: 110, y: 17 }, { x: 123, y: 20 }, { x: 136, y: 17 },
      { x: 195, y: 14 }, { x: 208, y: 11 }, { x: 221, y: 14 },
      { x: 285, y: 18 }, { x: 298, y: 21 }, { x: 311, y: 18 },
      { x: 370, y: 14, move: { dx: 2, dy: 0, seconds: 2.8 } }, { x: 383, y: 17 },
      { x: 445, y: 16 }, { x: 461, y: 15 },
    ],
    slowZones: [
      { x: 76, y: 7, w: 38, h: 25, scale: 0.45 },
      { x: 245, y: 8, w: 38, h: 27, scale: 0.4 },
      { x: 410, y: 9, w: 38, h: 28, scale: 0.45 },
    ],
    archers: [
      { x: 126, y: 3, range: 29, interval: 3.4, speed: 22 },
      { x: 199, y: 0, range: 29, interval: 3.3, speed: 23 },
      { x: 320, y: 4, range: 30, interval: 3.2, speed: 23 },
      { x: 450, y: 2, range: 30, interval: 3.1, speed: 24 },
    ],
    pads: [
      { x: 50, y: -1, w: 9 }, { x: 60, y: -1, w: 9 }, { x: 70, y: -1, w: 9 }, { x: 80, y: -1, w: 9 }, { x: 90, y: -1, w: 9 }, { x: 100, y: -1, w: 9 },
      { x: 140, y: 3, w: 9 }, { x: 150, y: 3, w: 9 }, { x: 160, y: 3, w: 9 }, { x: 170, y: 3, w: 9 }, { x: 180, y: 3, w: 9 },
      { x: 230, y: 0, w: 9 }, { x: 240, y: 0, w: 9 }, { x: 250, y: 0, w: 9 }, { x: 260, y: 0, w: 9 }, { x: 270, y: 0, w: 9 },
      { x: 320, y: 3, w: 9 }, { x: 330, y: 3, w: 9 }, { x: 340, y: 3, w: 9 }, { x: 350, y: 3, w: 9 }, { x: 360, y: 3, w: 9 },
      { x: 395, y: 1, w: 9 }, { x: 405, y: 1, w: 9 }, { x: 415, y: 1, w: 9 }, { x: 425, y: 1, w: 9 },
    ],
    finishX: 461.5,
    finishY: 12,
    coinTimes: { gold: 105, silver: 140 },
  },
  {
    name: 'Hourglass Heights',    // level 25: slow bubbles punctuate a high fortress climb
    tip: 'Use the hourglass bubbles to line up your next hook, then launch out at full speed!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 520, y: 32, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14 }, { x: 41, y: 17 }, { x: 53, y: 20 },
      { x: 65, y: 23 }, { x: 77, y: 26 }, { x: 89, y: 29 }, { x: 101, y: 32 },
      { x: 116, y: 29 }, { x: 131, y: 26, move: { dx: 2, dy: 0, seconds: 2.7 } }, { x: 146, y: 29 },
      { x: 161, y: 33 }, { x: 176, y: 37 }, { x: 191, y: 34 }, { x: 206, y: 30 },
      { x: 221, y: 27 }, { x: 236, y: 30 }, { x: 251, y: 34 }, { x: 266, y: 38 },
      { x: 281, y: 42, move: { dx: 0, dy: 2, seconds: 2.8 } }, { x: 296, y: 38 }, { x: 311, y: 34 },
      { x: 326, y: 31 }, { x: 341, y: 34 }, { x: 356, y: 38 }, { x: 371, y: 42 },
      { x: 386, y: 39, move: { dx: 2.5, dy: 0, seconds: 2.5 } }, { x: 401, y: 35 }, { x: 416, y: 32 },
      { x: 431, y: 35 }, { x: 446, y: 39 }, { x: 461, y: 37 }, { x: 476, y: 34 }, { x: 501, y: 36 },
    ],
    slowZones: [
      { x: 105, y: 24, w: 24, h: 34, scale: 0.4 },
      { x: 270, y: 31, w: 26, h: 36, scale: 0.45 },
      { x: 425, y: 30, w: 26, h: 36, scale: 0.4 },
    ],
    archers: [
      { x: 59, y: 5, range: 29, interval: 3.3, speed: 23 },
      { x: 155, y: 14, range: 30, interval: 3.2, speed: 23 },
      { x: 238, y: 15, range: 30, interval: 3.1, speed: 24 },
      { x: 345, y: 20, range: 31, interval: 3, speed: 24 },
      { x: 468, y: 20, range: 31, interval: 3, speed: 24 },
    ],
    pads: [
      { x: 80, y: 5, w: 7 }, { x: 182, y: 12, w: 7 }, { x: 306, y: 16, w: 7 }, { x: 446, y: 20, w: 7 },
    ],
    finishX: 501.5,
    finishY: 32,
    coinTimes: { gold: 115, silver: 150 },
  },
  {
    name: 'Quicksilver Quarry',   // level 26: six archers and fast rails without slow zones
    tip: 'Quicksilver is full-speed only. Read the moving rails and keep flowing!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 500, y: 18, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11, move: { dx: 2, dy: 0, seconds: 2.5 } }, { x: 29, y: 14 },
      { x: 41, y: 17, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 53, y: 20 }, { x: 65, y: 17, move: { dx: 2.5, dy: 0, seconds: 2.4 } },
      { x: 77, y: 14 }, { x: 89, y: 11, move: { dx: 0, dy: 1.5, seconds: 2.5 } }, { x: 101, y: 14 },
      { x: 113, y: 18, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 125, y: 22 }, { x: 137, y: 25, move: { dx: 0, dy: 2, seconds: 2.6 } },
      { x: 149, y: 22 }, { x: 161, y: 18, move: { dx: 3, dy: 0, seconds: 2.3 } }, { x: 173, y: 14 },
      { x: 185, y: 11, move: { dx: 0, dy: 1.5, seconds: 2.4 } }, { x: 197, y: 14 }, { x: 209, y: 18, move: { dx: 2.5, dy: 0, seconds: 2.4 } },
      { x: 221, y: 22 }, { x: 233, y: 26, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 245, y: 23 },
      { x: 257, y: 19, move: { dx: 3, dy: 0, seconds: 2.3 } }, { x: 269, y: 15 }, { x: 281, y: 12, move: { dx: 0, dy: 2, seconds: 2.4 } },
      { x: 293, y: 15 }, { x: 305, y: 19, move: { dx: 2.5, dy: 0, seconds: 2.3 } }, { x: 317, y: 23 },
      { x: 329, y: 26, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 341, y: 22 }, { x: 353, y: 18, move: { dx: 3, dy: 0, seconds: 2.4 } },
      { x: 365, y: 14 }, { x: 377, y: 12, move: { dx: 0, dy: 1.5, seconds: 2.4 } }, { x: 389, y: 15 },
      { x: 401, y: 19, move: { dx: 2.5, dy: 0, seconds: 2.3 } }, { x: 413, y: 23 }, { x: 425, y: 26, move: { dx: 0, dy: 2, seconds: 2.5 } },
      { x: 437, y: 22 }, { x: 449, y: 19, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 463, y: 18 }, { x: 481, y: 21 },
    ],
    archers: [
      { x: 70, y: 2, range: 30, interval: 3, speed: 24 },
      { x: 155, y: 5, range: 30, interval: 3, speed: 24 },
      { x: 240, y: 7, range: 31, interval: 2.9, speed: 24 },
      { x: 325, y: 6, range: 31, interval: 2.9, speed: 25 },
      { x: 410, y: 5, range: 31, interval: 2.8, speed: 25 },
      { x: 475, y: 5, range: 29, interval: 2.8, speed: 25 },
    ],
    pads: [
      { x: 90, y: -2, w: 7 }, { x: 180, y: -2, w: 7 }, { x: 270, y: 0, w: 7 },
      { x: 360, y: 1, w: 7 }, { x: 450, y: 2, w: 7 },
    ],
    finishX: 481.5,
    finishY: 18,
    coinTimes: { gold: 100, silver: 135 },
  },
  {
    name: 'Warp Ring Crossing',   // level 27: boost gaps and four slow-motion safety bubbles
    tip: 'Use the new rescue anchors between rings, and grab the 75-coin chest in the middle bubble!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 560, y: 28, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14 }, { x: 65, y: 18, rescue: true },
      { x: 91, y: 19 }, { x: 105, y: 23, move: { dx: 0, dy: 2, seconds: 2.7 } }, { x: 119, y: 20 }, { x: 150, y: 22, rescue: true },
      { x: 181, y: 16 }, { x: 195, y: 20, move: { dx: 2, dy: 0, seconds: 2.5 } }, { x: 209, y: 24 }, { x: 240, y: 27, rescue: true },
      { x: 271, y: 28 }, { x: 285, y: 32 }, { x: 299, y: 28, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 330, y: 29, rescue: true },
      { x: 361, y: 23 }, { x: 375, y: 19, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 389, y: 23 }, { x: 420, y: 26, rescue: true },
      { x: 451, y: 29 }, { x: 465, y: 33, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 479, y: 29 }, { x: 510, y: 30, rescue: true },
      { x: 539, y: 31 },
    ],
    boosts: [
      { x: 44, y: 14, vx: 31, vy: 23, radius: 3.1 },
      { x: 134, y: 19, vx: 32, vy: 21, radius: 3.1 },
      { x: 224, y: 23, vx: 33, vy: 24, radius: 3.1 },
      { x: 314, y: 27, vx: 33, vy: 22, radius: 3.1 },
      { x: 404, y: 22, vx: 33, vy: 25, radius: 3.1 },
      { x: 494, y: 28, vx: 32, vy: 22, radius: 3.1 },
    ],
    coinCaches: [
      { x: 260, y: 24, value: 75, radius: 2.8 },
    ],
    slowZones: [
      { x: 80, y: 14, w: 30, h: 28, scale: 0.35 },
      { x: 260, y: 22, w: 36, h: 32, scale: 0.35 },
      { x: 440, y: 23, w: 32, h: 32, scale: 0.35 },
      { x: 525, y: 24, w: 30, h: 30, scale: 0.4 },
    ],
    archers: [
      { x: 145, y: 4, range: 22, delay: 3.2, interval: 8, speed: 15, aimLead: 0.2 },
      { x: 330, y: 10, range: 23, delay: 3.2, interval: 8.2, speed: 16, aimLead: 0.2 },
      { x: 480, y: 12, range: 22, delay: 3.2, interval: 8.2, speed: 15, aimLead: 0.2 },
      { x: 545, y: 12, range: 20, delay: 3.5, interval: 8.5, speed: 14, aimLead: 0.15 },
    ],
    pads: [
      { x: 65, y: 0, w: 12 }, { x: 155, y: 3, w: 12 }, { x: 245, y: 7, w: 12 },
      { x: 335, y: 7, w: 12 }, { x: 425, y: 6, w: 12 }, { x: 515, y: 11, w: 12 }, { x: 545, y: 16, w: 10 },
    ],
    finishX: 541.5,
    finishY: 28,
    coinTimes: { gold: 110, silver: 145 },
  },
  {
    name: 'Temporal Zipline',     // level 28: two slow zones on the approach and cable
    tip: 'Hold the zipline through the time bubbles—the endpoint now leads safely to the finish!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 160, y: 26, w: 28 },
      { x: 540, y: 16, w: 70 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13, move: { dx: 2, dy: 0, seconds: 2.7 } },
      { x: 41, y: 15 }, { x: 53, y: 17 }, { x: 65, y: 19 }, { x: 77, y: 21 },
      { x: 89, y: 23 }, { x: 101, y: 25, move: { dx: 0, dy: 1.5, seconds: 2.8 } },
      { x: 113, y: 27 }, { x: 125, y: 29 }, { x: 137, y: 31 }, { x: 149, y: 33 }, { x: 160, y: 35 },
    ],
    ziplines: [
      { start: { x: 172, y: 38 }, end: { x: 480, y: 22 }, startBaseY: 26, endBaseY: 16, radius: 6 },
    ],
    slowZones: [
      { x: 94, y: 17, w: 24, h: 30, scale: 0.45 },
      { x: 305, y: 27, w: 36, h: 25, scale: 0.4 },
    ],
    archers: [
      { x: 52, y: 1, range: 26, delay: 2, interval: 4.2, speed: 21 },
      { x: 135, y: 12, range: 26, delay: 2, interval: 4.2, speed: 21 },
      { x: 225, y: 5, range: 24, delay: 2.4, interval: 4.4, speed: 21 },
      { x: 355, y: 7, range: 24, delay: 2.8, interval: 4.4, speed: 20 },
      { x: 455, y: 16, range: 23, delay: 2.2, interval: 4.2, speed: 21 },
    ],
    pads: [
      { x: 38, y: -2, w: 7 }, { x: 82, y: 5, w: 7 }, { x: 128, y: 13, w: 7 },
    ],
    finishX: 504.5,
    finishY: 16,
    coinTimes: { gold: 85, silver: 115 },
  },
  {
    name: 'Crossfire Crown',      // level 29: seven full-speed archers fire from both sides
    tip: 'The crown is gentler now: use rescue anchors, two time bubbles and seven big boost rings!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 600, y: 24, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11, move: { dx: 2, dy: 0, seconds: 3.2 } }, { x: 29, y: 14 }, { x: 65, y: 18, rescue: true },
      { x: 88, y: 19 }, { x: 102, y: 23, move: { dx: 0, dy: 2, seconds: 3.2 } }, { x: 116, y: 27 }, { x: 150, y: 25, rescue: true },
      { x: 175, y: 24 }, { x: 189, y: 20, move: { dx: 2.5, dy: 0, seconds: 3.1 } }, { x: 203, y: 16 }, { x: 240, y: 22, rescue: true },
      { x: 262, y: 19 }, { x: 276, y: 23 }, { x: 290, y: 27, move: { dx: 0, dy: 2, seconds: 3.1 } }, { x: 330, y: 30, rescue: true },
      { x: 352, y: 31, move: { dx: 2.5, dy: 0, seconds: 3 } }, { x: 366, y: 27 }, { x: 380, y: 23 }, { x: 410, y: 25, rescue: true },
      { x: 438, y: 20 }, { x: 452, y: 24, move: { dx: 0, dy: 2, seconds: 3.1 } }, { x: 466, y: 28 }, { x: 505, y: 31, rescue: true },
      { x: 526, y: 32 }, { x: 540, y: 28, move: { dx: 3, dy: 0, seconds: 3 } }, { x: 554, y: 24 },
      { x: 582, y: 27 },
    ],
    boosts: [
      { x: 44, y: 14, vx: 31, vy: 23, radius: 2.8 },
      { x: 131, y: 25, vx: 32, vy: 21, radius: 2.8 },
      { x: 218, y: 16, vx: 33, vy: 24, radius: 2.8 },
      { x: 305, y: 27, vx: 33, vy: 24, radius: 2.8 },
      { x: 395, y: 25, vx: 33, vy: 23, radius: 2.8 },
      { x: 481, y: 28, vx: 33, vy: 25, radius: 2.8 },
      { x: 566, y: 25, vx: 29, vy: 20, radius: 2.8 },
    ],
    slowZones: [
      { x: 175, y: 20, w: 50, h: 32, scale: 0.4 },
      { x: 440, y: 24, w: 55, h: 34, scale: 0.4 },
    ],
    archers: [
      { x: 75, y: 2, range: 22, direction: 1, delay: 3, interval: 8, speed: 15, aimLead: 0.2 },
      { x: 245, y: 4, range: 22, delay: 3.2, interval: 8.2, speed: 15, aimLead: 0.2 },
      { x: 425, y: 5, range: 22, direction: 1, delay: 3.2, interval: 8.2, speed: 15, aimLead: 0.2 },
      { x: 580, y: 10, range: 20, delay: 3.5, interval: 8.5, speed: 14, aimLead: 0.15 },
    ],
    pads: [
      { x: 59, y: 0, w: 12 }, { x: 145, y: 5, w: 12 }, { x: 233, y: 2, w: 12 },
      { x: 321, y: 9, w: 12 }, { x: 350, y: 14, w: 12 },
      { x: 392, y: 3, w: 12 }, { x: 402, y: 3, w: 12 }, { x: 412, y: 3, w: 12 },
      { x: 440, y: 8, w: 12 }, { x: 496, y: 10, w: 12 }, { x: 568, y: 7, w: 12 }, { x: 590, y: 18, w: 10 },
    ],
    finishX: 581.5,
    finishY: 24,
    coinTimes: { gold: 115, silver: 155 },
  },
  {
    name: 'Chronosphere Crown',   // level 30: five time bubbles and the final eight-archer gauntlet
    tip: 'Bounce beneath every time bubble to collect five 50-coin caches—250 coins in all!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [
      { x: -3, y: 0, w: 12 },
      { x: 700, y: 36, w: 36 },
    ],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14, move: { dx: 2, dy: 0, seconds: 2.5 } },
      { x: 88, y: 20 }, { x: 102, y: 24, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 116, y: 28 },
      { x: 175, y: 25 }, { x: 189, y: 21, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 203, y: 17 },
      { x: 262, y: 20 }, { x: 276, y: 24 }, { x: 290, y: 28, move: { dx: 0, dy: 2, seconds: 2.5 } },
      { x: 352, y: 34 }, { x: 366, y: 30, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 380, y: 26 },
      { x: 438, y: 23 }, { x: 452, y: 27, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 466, y: 31 },
      { x: 526, y: 37 }, { x: 540, y: 33, move: { dx: 3, dy: 0, seconds: 2.4 } }, { x: 554, y: 29 },
      { x: 612, y: 31 }, { x: 626, y: 35, move: { dx: 0, dy: 2, seconds: 2.4 } }, { x: 640, y: 39 },
      { x: 654, y: 36, move: { dx: 2.5, dy: 0, seconds: 2.3 } }, { x: 680, y: 40 },
    ],
    boosts: [
      { x: 44, y: 14, vx: 31, vy: 22 },
      { x: 131, y: 26, vx: 32, vy: 19 },
      { x: 218, y: 17, vx: 33, vy: 22 },
      { x: 395, y: 25, vx: 33, vy: 21 },
      { x: 481, y: 31, vx: 33, vy: 24 },
      { x: 569, y: 29, vx: 32, vy: 20 },
    ],
    slowZones: [
      { x: 80, y: 14, w: 22, h: 29, scale: 0.45 },
      { x: 250, y: 18, w: 24, h: 31, scale: 0.4 },
      { x: 350, y: 27, w: 24, h: 34, scale: 0.45 },
      { x: 525, y: 30, w: 25, h: 35, scale: 0.4 },
      { x: 640, y: 31, w: 26, h: 35, scale: 0.45 },
    ],
    coinCaches: [
      { x: 80, y: 4, value: 50, radius: 3 },
      { x: 250, y: 7, value: 50, radius: 3 },
      { x: 350, y: 15, value: 50, radius: 3 },
      { x: 525, y: 17.5, value: 50, radius: 3 },
      { x: 640, y: 18.5, value: 50, radius: 3 },
    ],
    archers: [
      { x: 145, y: 7, range: 30, interval: 3, speed: 24 },
      { x: 205, y: 5, range: 30, direction: 1, delay: 1.5, interval: 3.4, speed: 24 },
      { x: 315, y: 11, range: 31, interval: 2.9, speed: 24 },
      { x: 415, y: 8, range: 31, interval: 2.9, speed: 25 },
      { x: 490, y: 14, range: 31, direction: 1, delay: 1.5, interval: 3.3, speed: 25 },
      { x: 585, y: 12, range: 31, interval: 2.8, speed: 25 },
      { x: 655, y: 18, range: 31, interval: 2.8, speed: 25 },
      { x: 684, y: 36, range: 27, delay: 1.4, interval: 3.1, speed: 23 },
    ],
    pads: [
      { x: 59, y: 0, w: 8 }, { x: 145, y: 5, w: 8 }, { x: 233, y: 2, w: 8 },
      { x: 305, y: 12, w: 9 }, { x: 315, y: 12, w: 9 }, { x: 325, y: 12, w: 9 }, { x: 335, y: 12, w: 9 },
      { x: 408, y: 4, w: 9 }, { x: 418, y: 4, w: 9 }, { x: 428, y: 4, w: 9 },
      { x: 500, y: 12, w: 8 }, { x: 595, y: 8, w: 8 }, { x: 666, y: 20, w: 7 },
      // One wide trampoline along the bottom edge of every slow-motion zone.
      { x: 80, y: -0.5, w: 20 }, { x: 250, y: 2.5, w: 22 }, { x: 350, y: 10, w: 22 },
      { x: 525, y: 12.5, w: 23 }, { x: 640, y: 13.5, w: 24 },
    ],
    finishX: 681.5,
    finishY: 36,
    coinTimes: { gold: 140, silver: 185 },
  },
  {
    name: 'Treasure Trail',       // level 31: three easy-to-reach introductory coin caches
    tip: 'Touch golden chests to open coin caches. Their shop coins are yours immediately!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 380, y: 16, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 10 }, { x: 29, y: 11 }, { x: 41, y: 12 }, { x: 53, y: 14 },
      { x: 67, y: 16 }, { x: 81, y: 18 }, { x: 95, y: 16 }, { x: 109, y: 13 },
      { x: 124, y: 15 }, { x: 139, y: 18 }, { x: 154, y: 20 }, { x: 169, y: 17 },
      { x: 184, y: 14 }, { x: 199, y: 12 }, { x: 214, y: 15 }, { x: 229, y: 18 },
      { x: 244, y: 20 }, { x: 259, y: 17 }, { x: 274, y: 14 }, { x: 289, y: 12 },
      { x: 304, y: 14 }, { x: 319, y: 17 }, { x: 334, y: 19 }, { x: 360, y: 20 },
    ],
    coinCaches: [
      { x: 65, y: 8, value: 25 }, { x: 185, y: 7, value: 30 }, { x: 300, y: 7, value: 35 },
    ],
    archers: [
      { x: 45, y: 0, range: 24, delay: 2.5, interval: 5, speed: 18, aimLead: 0.5 },
      { x: 155, y: 4, range: 25, delay: 2.3, interval: 4.8, speed: 19, aimLead: 0.5 },
      { x: 270, y: 3, range: 25, delay: 2.2, interval: 4.6, speed: 19, aimLead: 0.5 },
    ],
    pads: [{ x: 105, y: -1, w: 8 }, { x: 210, y: 0, w: 8 }, { x: 320, y: 3, w: 8 }],
    finishX: 361.5,
    finishY: 16,
    coinTimes: { gold: 80, silver: 110 },
  },
  {
    name: 'Golden Gust',          // level 32: full-speed moving rails with one time bubble
    tip: 'No treasure on this course—ride the golden rails and enjoy the speed!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 450, y: 20, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11, move: { dx: 2, dy: 0, seconds: 2.7 } }, { x: 29, y: 14 },
      { x: 43, y: 17, move: { dx: 0, dy: 2, seconds: 2.8 } }, { x: 57, y: 20 }, { x: 71, y: 17 },
      { x: 85, y: 14, move: { dx: 2.5, dy: 0, seconds: 2.6 } }, { x: 99, y: 11 }, { x: 113, y: 14 },
      { x: 127, y: 18 }, { x: 141, y: 22, move: { dx: 0, dy: 2, seconds: 2.7 } }, { x: 155, y: 19 },
      { x: 169, y: 15 }, { x: 183, y: 12, move: { dx: 2.5, dy: 0, seconds: 2.5 } }, { x: 197, y: 15 },
      { x: 211, y: 19 }, { x: 225, y: 23 }, { x: 239, y: 26, move: { dx: 0, dy: 2, seconds: 2.6 } },
      { x: 253, y: 22 }, { x: 267, y: 18 }, { x: 281, y: 14, move: { dx: 3, dy: 0, seconds: 2.5 } },
      { x: 295, y: 12 }, { x: 309, y: 15 }, { x: 323, y: 19, move: { dx: 0, dy: 2, seconds: 2.6 } },
      { x: 337, y: 23 }, { x: 351, y: 26 }, { x: 365, y: 22, move: { dx: 2.5, dy: 0, seconds: 2.5 } },
      { x: 379, y: 18 }, { x: 393, y: 15 }, { x: 407, y: 18 }, { x: 430, y: 23 },
    ],
    slowZones: [{ x: 240, y: 19, w: 26, h: 32, scale: 0.45 }],
    archers: [
      { x: 70, y: 2, range: 27, interval: 4, speed: 21 }, { x: 165, y: 4, range: 28, interval: 3.8, speed: 21 },
      { x: 285, y: 3, range: 28, interval: 3.6, speed: 22 }, { x: 395, y: 5, range: 29, interval: 3.5, speed: 22 },
    ],
    pads: [{ x: 95, y: -2, w: 7 }, { x: 190, y: 0, w: 7 }, { x: 290, y: 0, w: 7 }, { x: 390, y: 3, w: 7 }],
    finishX: 431.5,
    finishY: 20,
    coinTimes: { gold: 90, silver: 125 },
  },
  {
    name: 'Bandit Bounce',        // level 33: four caches hidden along trampoline routes
    tip: 'Bandits left treasure near the trampolines. Bounce through every golden chest!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 480, y: 12, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13 }, { x: 41, y: 15 },
      { x: 110, y: 17 }, { x: 123, y: 20 }, { x: 136, y: 17 }, { x: 195, y: 14 },
      { x: 208, y: 11 }, { x: 221, y: 14 }, { x: 285, y: 18 }, { x: 298, y: 21 },
      { x: 311, y: 18 }, { x: 370, y: 14, move: { dx: 2, dy: 0, seconds: 2.8 } },
      { x: 383, y: 17 }, { x: 445, y: 16 }, { x: 461, y: 15 },
    ],
    coinCaches: [
      { x: 75, y: 3, value: 30 }, { x: 170, y: 7, value: 30 },
      { x: 280, y: 4, value: 30 }, { x: 410, y: 5, value: 30 },
    ],
    slowZones: [{ x: 255, y: 9, w: 45, h: 28, scale: 0.4 }],
    archers: [
      { x: 125, y: 3, range: 27, interval: 4, speed: 21 }, { x: 200, y: 0, range: 28, interval: 3.8, speed: 21 },
      { x: 325, y: 4, range: 28, interval: 3.7, speed: 22 }, { x: 450, y: 2, range: 29, interval: 3.5, speed: 22 },
    ],
    pads: [
      { x: 50, y: -1, w: 9 }, { x: 60, y: -1, w: 9 }, { x: 70, y: -1, w: 9 }, { x: 80, y: -1, w: 9 }, { x: 90, y: -1, w: 9 }, { x: 100, y: -1, w: 9 },
      { x: 140, y: 3, w: 9 }, { x: 150, y: 3, w: 9 }, { x: 160, y: 3, w: 9 }, { x: 170, y: 3, w: 9 }, { x: 180, y: 3, w: 9 },
      { x: 230, y: 0, w: 9 }, { x: 240, y: 0, w: 9 }, { x: 250, y: 0, w: 9 }, { x: 260, y: 0, w: 9 }, { x: 270, y: 0, w: 9 },
      { x: 320, y: 3, w: 9 }, { x: 330, y: 3, w: 9 }, { x: 340, y: 3, w: 9 }, { x: 350, y: 3, w: 9 }, { x: 360, y: 3, w: 9 },
      { x: 395, y: 1, w: 9 }, { x: 405, y: 1, w: 9 }, { x: 415, y: 1, w: 9 }, { x: 425, y: 1, w: 9 },
    ],
    finishX: 461.5,
    finishY: 12,
    coinTimes: { gold: 105, silver: 140 },
  },
  {
    name: 'Chestkeeper Cliffs',   // level 34: three valuable caches on a high climbing route
    tip: 'The Chestkeepers guard valuable loot. Use the time bubbles to plan each detour!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 520, y: 30, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14 }, { x: 41, y: 17 }, { x: 53, y: 20 },
      { x: 65, y: 23 }, { x: 77, y: 26 }, { x: 89, y: 29 }, { x: 101, y: 32 },
      { x: 116, y: 29 }, { x: 131, y: 26, move: { dx: 2, dy: 0, seconds: 2.8 } }, { x: 146, y: 29 },
      { x: 161, y: 33 }, { x: 176, y: 36 }, { x: 191, y: 33 }, { x: 206, y: 29 },
      { x: 221, y: 26 }, { x: 236, y: 29 }, { x: 251, y: 33 }, { x: 266, y: 37 },
      { x: 281, y: 40, move: { dx: 0, dy: 2, seconds: 2.8 } }, { x: 296, y: 36 }, { x: 311, y: 32 },
      { x: 326, y: 29 }, { x: 341, y: 32 }, { x: 356, y: 36 }, { x: 371, y: 39 },
      { x: 386, y: 36, move: { dx: 2.5, dy: 0, seconds: 2.6 } }, { x: 401, y: 32 }, { x: 416, y: 29 },
      { x: 431, y: 32 }, { x: 446, y: 35 }, { x: 461, y: 33 }, { x: 476, y: 30 }, { x: 501, y: 34 },
    ],
    coinCaches: [
      { x: 110, y: 23, value: 35 }, { x: 275, y: 29, value: 40 }, { x: 440, y: 25, value: 45 },
    ],
    slowZones: [{ x: 115, y: 25, w: 28, h: 34, scale: 0.45 }, { x: 420, y: 28, w: 30, h: 34, scale: 0.4 }],
    archers: [
      { x: 60, y: 5, range: 28, interval: 3.8, speed: 21 }, { x: 155, y: 14, range: 29, interval: 3.7, speed: 22 },
      { x: 240, y: 15, range: 29, interval: 3.6, speed: 22 }, { x: 345, y: 20, range: 30, interval: 3.5, speed: 23 },
      { x: 468, y: 20, range: 30, interval: 3.4, speed: 23 },
    ],
    pads: [{ x: 80, y: 5, w: 8 }, { x: 182, y: 12, w: 8 }, { x: 306, y: 16, w: 8 }, { x: 446, y: 20, w: 8 }],
    finishX: 501.5,
    finishY: 30,
    coinTimes: { gold: 115, silver: 150 },
  },
  {
    name: 'Ruby Ring Rush',       // level 35: boost rings and slow zones, but no treasure
    tip: 'Ruby rings mark the fastest line. Boost through the bubbles and do not look back!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 550, y: 26, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14 }, { x: 91, y: 19 },
      { x: 105, y: 23, move: { dx: 0, dy: 2, seconds: 2.7 } }, { x: 119, y: 20 },
      { x: 181, y: 16 }, { x: 195, y: 20, move: { dx: 2, dy: 0, seconds: 2.5 } }, { x: 209, y: 24 },
      { x: 271, y: 28 }, { x: 285, y: 32 }, { x: 299, y: 28, move: { dx: 0, dy: 2, seconds: 2.6 } },
      { x: 361, y: 23 }, { x: 375, y: 19, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 389, y: 23 },
      { x: 451, y: 29 }, { x: 465, y: 33, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 479, y: 29 }, { x: 531, y: 29 },
    ],
    boosts: [
      { x: 44, y: 14, vx: 31, vy: 21 }, { x: 134, y: 19, vx: 32, vy: 19 },
      { x: 224, y: 23, vx: 33, vy: 22 }, { x: 314, y: 27, vx: 33, vy: 20 },
      { x: 404, y: 22, vx: 33, vy: 23 }, { x: 494, y: 28, vx: 32, vy: 20 },
    ],
    slowZones: [{ x: 90, y: 15, w: 24, h: 29, scale: 0.45 }, { x: 450, y: 25, w: 26, h: 32, scale: 0.4 }],
    archers: [
      { x: 145, y: 4, range: 29, interval: 3.6, speed: 22 }, { x: 205, y: 5, range: 29, interval: 3.5, speed: 22 },
      { x: 330, y: 10, range: 30, interval: 3.4, speed: 23 }, { x: 385, y: 6, range: 30, interval: 3.3, speed: 23 },
      { x: 480, y: 12, range: 30, interval: 3.2, speed: 24 },
    ],
    pads: [{ x: 65, y: 0, w: 9 }, { x: 155, y: 3, w: 9 }, { x: 245, y: 7, w: 9 }, { x: 335, y: 7, w: 9 }, { x: 425, y: 6, w: 9 }, { x: 515, y: 11, w: 9 }],
    finishX: 531.5,
    finishY: 26,
    coinTimes: { gold: 105, silver: 140 },
  },
  {
    name: 'Vault in the Clouds',  // level 36: five caches along the approach, zipline and finish
    tip: 'The cloud vault is open! Collect chests on the way up and during the zipline ride!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 160, y: 26, w: 28 }, { x: 540, y: 16, w: 70 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13, move: { dx: 2, dy: 0, seconds: 2.8 } },
      { x: 41, y: 15 }, { x: 53, y: 17 }, { x: 65, y: 19 }, { x: 77, y: 21 }, { x: 89, y: 23 },
      { x: 101, y: 25, move: { dx: 0, dy: 1.5, seconds: 2.8 } }, { x: 113, y: 27 },
      { x: 125, y: 29 }, { x: 137, y: 31 }, { x: 149, y: 33 }, { x: 160, y: 35 },
    ],
    ziplines: [{ start: { x: 172, y: 38 }, end: { x: 480, y: 22 }, startBaseY: 26, endBaseY: 16, radius: 6 }],
    coinCaches: [
      { x: 80, y: 15, value: 30 }, { x: 150, y: 29, value: 30 }, { x: 250, y: 31, value: 30 },
      { x: 360, y: 26, value: 30 }, { x: 470, y: 20, value: 30 },
    ],
    slowZones: [{ x: 305, y: 27, w: 36, h: 25, scale: 0.45 }],
    archers: [
      { x: 52, y: 1, range: 26, delay: 2, interval: 4.2, speed: 21 }, { x: 135, y: 12, range: 26, delay: 2, interval: 4.2, speed: 21 },
      { x: 225, y: 5, range: 24, delay: 2.4, interval: 4.4, speed: 21 }, { x: 355, y: 7, range: 24, delay: 2.6, interval: 4.4, speed: 21 },
      { x: 455, y: 16, range: 25, delay: 2.2, interval: 4.2, speed: 21 },
    ],
    pads: [{ x: 38, y: -2, w: 8 }, { x: 82, y: 5, w: 8 }, { x: 128, y: 13, w: 8 }],
    finishX: 504.5,
    finishY: 16,
    coinTimes: { gold: 85, silver: 115 },
  },
  {
    name: 'Loot Lagoon',         // level 37: four rich caches above a trampoline lagoon
    tip: 'The lagoon is full of loot! Steer through the chests while the trampolines keep you safe.',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 500, y: 10, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13 }, { x: 41, y: 15 },
      { x: 105, y: 17 }, { x: 118, y: 20 }, { x: 131, y: 17 }, { x: 190, y: 14 },
      { x: 203, y: 11 }, { x: 216, y: 14 }, { x: 278, y: 18 }, { x: 291, y: 21 },
      { x: 304, y: 18 }, { x: 365, y: 14 }, { x: 378, y: 17 }, { x: 391, y: 20 },
      { x: 404, y: 17 }, { x: 417, y: 14 }, { x: 435, y: 13 }, { x: 461, y: 13 },
    ],
    coinCaches: [
      { x: 75, y: 3, value: 35 }, { x: 165, y: 7, value: 35 }, { x: 250, y: 4, value: 35 }, { x: 405, y: 6, value: 35 },
    ],
    slowZones: [{ x: 335, y: 9, w: 40, h: 28, scale: 0.4 }],
    archers: [
      { x: 125, y: 3, range: 27, interval: 3.8, speed: 21 }, { x: 205, y: 0, range: 28, interval: 3.7, speed: 22 },
      { x: 320, y: 4, range: 28, interval: 3.6, speed: 22 }, { x: 450, y: 2, range: 29, interval: 3.5, speed: 23 },
    ],
    pads: [
      { x: 50, y: -1, w: 9 }, { x: 60, y: -1, w: 9 }, { x: 70, y: -1, w: 9 }, { x: 80, y: -1, w: 9 }, { x: 90, y: -1, w: 9 },
      { x: 140, y: 3, w: 9 }, { x: 150, y: 3, w: 9 }, { x: 160, y: 3, w: 9 }, { x: 170, y: 3, w: 9 }, { x: 180, y: 3, w: 9 },
      { x: 225, y: 0, w: 9 }, { x: 235, y: 0, w: 9 }, { x: 245, y: 0, w: 9 }, { x: 255, y: 0, w: 9 }, { x: 265, y: 0, w: 9 },
      { x: 315, y: 2, w: 9 }, { x: 325, y: 2, w: 9 }, { x: 335, y: 2, w: 9 }, { x: 345, y: 2, w: 9 }, { x: 355, y: 2, w: 9 },
      { x: 390, y: 1, w: 9 }, { x: 400, y: 1, w: 9 }, { x: 410, y: 1, w: 9 }, { x: 420, y: 1, w: 9 },
    ],
    finishX: 481.5,
    finishY: 10,
    coinTimes: { gold: 105, silver: 140 },
  },
  {
    name: 'Treasure Tempest',     // level 38: a full-speed boost course with no caches
    tip: 'The tempest has blown the treasure away. This one is all about speed!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 580, y: 24, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11, move: { dx: 2, dy: 0, seconds: 2.5 } }, { x: 29, y: 14 },
      { x: 88, y: 19 }, { x: 102, y: 23, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 116, y: 27 },
      { x: 175, y: 24 }, { x: 189, y: 20, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 203, y: 16 },
      { x: 262, y: 19 }, { x: 276, y: 23 }, { x: 290, y: 27, move: { dx: 0, dy: 2, seconds: 2.5 } },
      { x: 352, y: 31, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 366, y: 27 }, { x: 380, y: 23 },
      { x: 438, y: 20 }, { x: 452, y: 24, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 466, y: 28 },
      { x: 526, y: 32 }, { x: 540, y: 28, move: { dx: 3, dy: 0, seconds: 2.4 } }, { x: 561, y: 27 },
    ],
    boosts: [
      { x: 44, y: 14, vx: 31, vy: 21 }, { x: 131, y: 25, vx: 32, vy: 19 }, { x: 218, y: 16, vx: 33, vy: 22 },
      { x: 305, y: 27, vx: 33, vy: 22 }, { x: 481, y: 28, vx: 33, vy: 23 }, { x: 552, y: 26, vx: 28, vy: 18 },
    ],
    archers: [
      { x: 75, y: 2, range: 30, direction: 1, delay: 1.8, interval: 3.6, speed: 23 }, { x: 155, y: 8, range: 30, interval: 3, speed: 24 },
      { x: 245, y: 4, range: 30, interval: 2.9, speed: 24 }, { x: 335, y: 12, range: 31, interval: 2.9, speed: 24 },
      { x: 425, y: 5, range: 31, direction: 1, delay: 1.5, interval: 3.3, speed: 25 }, { x: 530, y: 13, range: 31, interval: 2.8, speed: 25 },
    ],
    pads: [{ x: 59, y: 0, w: 9 }, { x: 145, y: 5, w: 9 }, { x: 233, y: 2, w: 9 }, { x: 321, y: 9, w: 9 }, { x: 392, y: 3, w: 9 }, { x: 402, y: 3, w: 9 }, { x: 412, y: 3, w: 9 }, { x: 496, y: 10, w: 9 }, { x: 555, y: 7, w: 9 }],
    finishX: 561.5,
    finishY: 24,
    coinTimes: { gold: 115, silver: 155 },
  },
  {
    name: 'Royal Mint',           // level 39: five valuable caches protected by six guards
    tip: 'The Royal Mint is packed with coins. Three time bubbles help you empty every chest!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 620, y: 30, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14, move: { dx: 2, dy: 0, seconds: 2.6 } },
      { x: 88, y: 20 }, { x: 102, y: 24, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 116, y: 28 },
      { x: 175, y: 25 }, { x: 189, y: 21, move: { dx: 2.5, dy: 0, seconds: 2.5 } }, { x: 203, y: 17 },
      { x: 262, y: 20 }, { x: 276, y: 24 }, { x: 290, y: 28, move: { dx: 0, dy: 2, seconds: 2.5 } },
      { x: 352, y: 34 }, { x: 366, y: 30, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 380, y: 26 },
      { x: 438, y: 23 }, { x: 452, y: 27, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 466, y: 31 },
      { x: 526, y: 35 }, { x: 540, y: 31, move: { dx: 3, dy: 0, seconds: 2.4 } }, { x: 554, y: 27 },
      { x: 582, y: 30 }, { x: 601, y: 34 },
    ],
    boosts: [{ x: 44, y: 14, vx: 31, vy: 22 }, { x: 131, y: 26, vx: 32, vy: 19 }, { x: 218, y: 17, vx: 33, vy: 22 }, { x: 395, y: 25, vx: 33, vy: 21 }, { x: 481, y: 31, vx: 33, vy: 20 }],
    coinCaches: [
      { x: 80, y: 12, value: 40 }, { x: 190, y: 13, value: 40 }, { x: 350, y: 24, value: 40 },
      { x: 490, y: 23, value: 40 }, { x: 580, y: 22, value: 40 },
    ],
    slowZones: [{ x: 85, y: 15, w: 25, h: 30, scale: 0.45 }, { x: 350, y: 27, w: 26, h: 34, scale: 0.4 }, { x: 535, y: 29, w: 27, h: 34, scale: 0.45 }],
    archers: [
      { x: 145, y: 7, range: 29, interval: 3.5, speed: 23 }, { x: 205, y: 5, range: 29, direction: 1, delay: 1.8, interval: 3.8, speed: 23 },
      { x: 315, y: 11, range: 30, interval: 3.4, speed: 23 }, { x: 415, y: 8, range: 30, interval: 3.3, speed: 24 },
      { x: 500, y: 14, range: 30, direction: 1, delay: 1.8, interval: 3.7, speed: 24 }, { x: 590, y: 12, range: 30, interval: 3.2, speed: 24 },
    ],
    pads: [{ x: 59, y: 0, w: 9 }, { x: 145, y: 5, w: 9 }, { x: 233, y: 2, w: 9 }, { x: 305, y: 12, w: 9 }, { x: 315, y: 12, w: 9 }, { x: 325, y: 12, w: 9 }, { x: 335, y: 12, w: 9 }, { x: 408, y: 4, w: 9 }, { x: 418, y: 4, w: 9 }, { x: 428, y: 4, w: 9 }, { x: 500, y: 12, w: 9 }, { x: 575, y: 8, w: 9 }],
    finishX: 601.5,
    finishY: 30,
    coinTimes: { gold: 125, silver: 165 },
  },
  {
    name: 'Fortune Finale',       // level 40: six big caches and every major game mechanic
    tip: 'The Fortune Finale has 300 coins in chests. Use every skill and claim your fortune!',
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 700, y: 36, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14, move: { dx: 2, dy: 0, seconds: 2.5 } },
      { x: 88, y: 20 }, { x: 102, y: 24, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 116, y: 28 },
      { x: 175, y: 25 }, { x: 189, y: 21, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 203, y: 17 },
      { x: 262, y: 20 }, { x: 276, y: 24 }, { x: 290, y: 28, move: { dx: 0, dy: 2, seconds: 2.5 } },
      { x: 352, y: 34 }, { x: 366, y: 30, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 380, y: 26 },
      { x: 438, y: 23 }, { x: 452, y: 27, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 466, y: 31 },
      { x: 526, y: 37 }, { x: 540, y: 33, move: { dx: 3, dy: 0, seconds: 2.4 } }, { x: 554, y: 29 },
      { x: 612, y: 31 }, { x: 626, y: 35, move: { dx: 0, dy: 2, seconds: 2.4 } }, { x: 640, y: 39 },
      { x: 654, y: 36, move: { dx: 2.5, dy: 0, seconds: 2.3 } }, { x: 680, y: 40 },
    ],
    boosts: [{ x: 44, y: 14, vx: 31, vy: 22 }, { x: 131, y: 26, vx: 32, vy: 19 }, { x: 218, y: 17, vx: 33, vy: 22 }, { x: 395, y: 25, vx: 33, vy: 21 }, { x: 481, y: 31, vx: 33, vy: 24 }, { x: 569, y: 29, vx: 32, vy: 20 }],
    coinCaches: [
      { x: 80, y: 12, value: 50 }, { x: 190, y: 13, value: 50 }, { x: 350, y: 25, value: 50 },
      { x: 450, y: 20, value: 50 }, { x: 590, y: 21, value: 50 }, { x: 670, y: 29, value: 50 },
    ],
    slowZones: [{ x: 80, y: 14, w: 22, h: 29, scale: 0.45 }, { x: 250, y: 18, w: 24, h: 31, scale: 0.4 }, { x: 525, y: 30, w: 25, h: 35, scale: 0.4 }, { x: 640, y: 31, w: 26, h: 35, scale: 0.45 }],
    archers: [
      { x: 145, y: 7, range: 30, interval: 3.2, speed: 24 }, { x: 205, y: 5, range: 30, direction: 1, delay: 1.5, interval: 3.4, speed: 24 },
      { x: 315, y: 11, range: 31, interval: 3.1, speed: 24 }, { x: 415, y: 8, range: 31, interval: 3, speed: 25 },
      { x: 490, y: 14, range: 31, direction: 1, delay: 1.5, interval: 3.3, speed: 25 }, { x: 585, y: 12, range: 31, interval: 3, speed: 25 },
      { x: 655, y: 18, range: 31, interval: 3, speed: 25 }, { x: 684, y: 36, range: 27, delay: 1.4, interval: 3.1, speed: 23 },
    ],
    pads: [{ x: 59, y: 0, w: 9 }, { x: 145, y: 5, w: 9 }, { x: 233, y: 2, w: 9 }, { x: 305, y: 12, w: 9 }, { x: 315, y: 12, w: 9 }, { x: 325, y: 12, w: 9 }, { x: 335, y: 12, w: 9 }, { x: 408, y: 4, w: 9 }, { x: 418, y: 4, w: 9 }, { x: 428, y: 4, w: 9 }, { x: 500, y: 12, w: 9 }, { x: 595, y: 8, w: 9 }, { x: 666, y: 20, w: 8 }],
    finishX: 681.5,
    finishY: 36,
    coinTimes: { gold: 140, silver: 185 },
  },
  {
    name: 'Neon Night Flight',
    tip: 'Neon rings, electric treasure and midnight time bubbles. Light up the night!',
    theme: { skyTop: 0x100b35, skyMid: 0x442177, horizon: 0xb264c7, sea: 0x332b68, cloud: 0xb9a7ff, mountainA: 0x28204f, mountainB: 0x4c2a70, snow: 0x36ffe1 },
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 480, y: 22, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14 }, { x: 88, y: 19 }, { x: 102, y: 23, move: { dx: 0, dy: 2, seconds: 2.8 } },
      { x: 116, y: 20 }, { x: 175, y: 17 }, { x: 189, y: 21, move: { dx: 2, dy: 0, seconds: 2.6 } }, { x: 203, y: 25 },
      { x: 262, y: 29 }, { x: 276, y: 25 }, { x: 290, y: 21 }, { x: 352, y: 24 }, { x: 366, y: 28, move: { dx: 0, dy: 2, seconds: 2.7 } },
      { x: 380, y: 24 }, { x: 438, y: 22 }, { x: 461, y: 25 },
    ],
    boosts: [{ x: 44, y: 14, vx: 31, vy: 21 }, { x: 131, y: 19, vx: 32, vy: 19 }, { x: 218, y: 24, vx: 33, vy: 22 }, { x: 395, y: 23, vx: 32, vy: 19 }],
    coinCaches: [{ x: 80, y: 12, value: 35 }, { x: 260, y: 21, value: 35 }, { x: 420, y: 15, value: 35 }],
    slowZones: [{ x: 85, y: 14, w: 25, h: 29, scale: 0.45 }, { x: 350, y: 23, w: 28, h: 32, scale: 0.4 }],
    archers: [
      { x: 145, y: 4, range: 27, interval: 4, speed: 21 }, { x: 205, y: 5, range: 28, interval: 3.8, speed: 21 },
      { x: 325, y: 8, range: 28, interval: 3.7, speed: 22 }, { x: 445, y: 10, range: 28, interval: 3.6, speed: 22 },
    ],
    pads: [{ x: 60, y: 0, w: 9 }, { x: 150, y: 3, w: 9 }, { x: 240, y: 7, w: 9 }, { x: 410, y: 6, w: 9 }],
    finishX: 461.5,
    finishY: 22,
    coinTimes: { gold: 100, silver: 135 },
  },
  {
    name: "Dragon's Hoard",
    tip: 'Four dragon chests sit off the main line. Risk the detours for 180 coins!',
    theme: { skyTop: 0x6f1d2b, skyMid: 0xe85d35, horizon: 0xffd08a, sea: 0x9c4d4a, cloud: 0xffd6ae, mountainA: 0x71323a, mountainB: 0xa94335, snow: 0xffd21f },
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 540, y: 32, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14 }, { x: 41, y: 17 }, { x: 53, y: 20 }, { x: 65, y: 23 },
      { x: 77, y: 26 }, { x: 89, y: 29 }, { x: 101, y: 32 }, { x: 116, y: 29, move: { dx: 2, dy: 0, seconds: 2.8 } },
      { x: 131, y: 26 }, { x: 146, y: 29 }, { x: 161, y: 33 }, { x: 176, y: 36 }, { x: 191, y: 33 },
      { x: 206, y: 29 }, { x: 221, y: 26 }, { x: 236, y: 29 }, { x: 251, y: 33 }, { x: 266, y: 37 },
      { x: 281, y: 40, move: { dx: 0, dy: 2, seconds: 2.8 } }, { x: 296, y: 36 }, { x: 311, y: 32 }, { x: 326, y: 29 },
      { x: 341, y: 32 }, { x: 356, y: 36 }, { x: 371, y: 39 }, { x: 386, y: 36, move: { dx: 2.5, dy: 0, seconds: 2.6 } },
      { x: 401, y: 32 }, { x: 416, y: 29 }, { x: 431, y: 32 }, { x: 446, y: 35 }, { x: 461, y: 33 }, { x: 476, y: 30 }, { x: 501, y: 34 }, { x: 521, y: 36 },
    ],
    coinCaches: [{ x: 110, y: 23, value: 45 }, { x: 275, y: 29, value: 45 }, { x: 380, y: 27, value: 45 }, { x: 490, y: 24, value: 45 }],
    archers: [
      { x: 60, y: 5, range: 28, interval: 3.8, speed: 22 }, { x: 155, y: 14, range: 29, interval: 3.7, speed: 22 },
      { x: 240, y: 15, range: 29, interval: 3.6, speed: 23 }, { x: 345, y: 20, range: 30, interval: 3.5, speed: 23 },
      { x: 480, y: 20, range: 30, interval: 3.4, speed: 24 },
    ],
    pads: [{ x: 80, y: 5, w: 9 }, { x: 182, y: 12, w: 9 }, { x: 306, y: 16, w: 9 }, { x: 446, y: 20, w: 9 }],
    finishX: 521.5,
    finishY: 32,
    coinTimes: { gold: 115, silver: 150 },
  },
  {
    name: 'Crystal Cloud Garden',
    tip: 'Bounce through crystal treasure and three sparkling garden time bubbles!',
    theme: { skyTop: 0x3476c8, skyMid: 0x75dfff, horizon: 0xe3dcff, sea: 0xb9eafa, cloud: 0xf3efff, mountainA: 0x8f7bff, mountainB: 0x75c9c8, snow: 0xffffff },
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 500, y: 12, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13 }, { x: 41, y: 15 }, { x: 110, y: 17 }, { x: 123, y: 20 },
      { x: 136, y: 17 }, { x: 195, y: 14 }, { x: 208, y: 11 }, { x: 221, y: 14 }, { x: 285, y: 18 },
      { x: 298, y: 21 }, { x: 311, y: 18 }, { x: 370, y: 14, move: { dx: 2, dy: 0, seconds: 2.8 } },
      { x: 383, y: 17 }, { x: 445, y: 16 }, { x: 481, y: 15 },
    ],
    coinCaches: [{ x: 75, y: 3, value: 35 }, { x: 170, y: 7, value: 35 }, { x: 280, y: 4, value: 35 }, { x: 410, y: 5, value: 35 }],
    slowZones: [{ x: 75, y: 8, w: 34, h: 27, scale: 0.45 }, { x: 255, y: 9, w: 38, h: 28, scale: 0.4 }, { x: 420, y: 9, w: 36, h: 28, scale: 0.45 }],
    archers: [
      { x: 125, y: 3, range: 26, interval: 4.2, speed: 20 }, { x: 200, y: 0, range: 27, interval: 4, speed: 21 },
      { x: 325, y: 4, range: 27, interval: 3.9, speed: 21 }, { x: 450, y: 2, range: 28, interval: 3.8, speed: 22 },
    ],
    pads: [
      { x: 50, y: -1, w: 9 }, { x: 60, y: -1, w: 9 }, { x: 70, y: -1, w: 9 }, { x: 80, y: -1, w: 9 }, { x: 90, y: -1, w: 9 }, { x: 100, y: -1, w: 9 },
      { x: 140, y: 3, w: 9 }, { x: 150, y: 3, w: 9 }, { x: 160, y: 3, w: 9 }, { x: 170, y: 3, w: 9 }, { x: 180, y: 3, w: 9 },
      { x: 230, y: 0, w: 9 }, { x: 240, y: 0, w: 9 }, { x: 250, y: 0, w: 9 }, { x: 260, y: 0, w: 9 }, { x: 270, y: 0, w: 9 },
      { x: 320, y: 3, w: 9 }, { x: 330, y: 3, w: 9 }, { x: 340, y: 3, w: 9 }, { x: 350, y: 3, w: 9 }, { x: 360, y: 3, w: 9 },
      { x: 395, y: 1, w: 9 }, { x: 405, y: 1, w: 9 }, { x: 415, y: 1, w: 9 }, { x: 425, y: 1, w: 9 },
    ],
    finishX: 481.5,
    finishY: 12,
    coinTimes: { gold: 105, silver: 140 },
  },
  {
    name: 'Thunderbolt Railway',
    tip: 'Ride the storm railway! Moving anchors lead to a lightning-fast cable crossing.',
    theme: { skyTop: 0x101c3d, skyMid: 0x35527a, horizon: 0xa9c3d9, sea: 0x607c9c, cloud: 0xb9c7dc, mountainA: 0x263b5b, mountainB: 0x3f5773, snow: 0xffe45c },
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 150, y: 24, w: 28 }, { x: 460, y: 18, w: 70 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13, move: { dx: 2, dy: 0, seconds: 2.5 } }, { x: 41, y: 15 },
      { x: 53, y: 17, move: { dx: 0, dy: 1.5, seconds: 2.6 } }, { x: 65, y: 19 }, { x: 77, y: 21 },
      { x: 89, y: 23, move: { dx: 2, dy: 0, seconds: 2.5 } }, { x: 101, y: 25 }, { x: 113, y: 27 },
      { x: 125, y: 29, move: { dx: 0, dy: 1.5, seconds: 2.6 } }, { x: 137, y: 31 }, { x: 149, y: 33 },
    ],
    ziplines: [{ start: { x: 160, y: 36 }, end: { x: 420, y: 22 }, startBaseY: 24, endBaseY: 18, radius: 6 }],
    slowZones: [{ x: 285, y: 27, w: 34, h: 25, scale: 0.45 }],
    archers: [
      { x: 50, y: 1, range: 26, delay: 2, interval: 4.2, speed: 21 }, { x: 110, y: 10, range: 26, delay: 2, interval: 4.2, speed: 21 },
      { x: 230, y: 4, range: 23, delay: 2.4, interval: 4.4, speed: 21 }, { x: 360, y: 8, range: 24, delay: 2.6, interval: 4.4, speed: 21 },
    ],
    pads: [{ x: 38, y: -2, w: 8 }, { x: 82, y: 5, w: 8 }, { x: 128, y: 13, w: 8 }],
    finishX: 424.5,
    finishY: 18,
    coinTimes: { gold: 75, silver: 105 },
  },
  {
    name: 'Candy Cloud Carnival',
    tip: 'Pink skies, bouncy clouds, sweet treasure and four carnival boost rings!',
    theme: { skyTop: 0xb64ab8, skyMid: 0xff8ac2, horizon: 0xffe4f2, sea: 0xf1c6ec, cloud: 0xfff2fb, mountainA: 0xff8ad8, mountainB: 0x8f7bff, snow: 0xffe14d },
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 540, y: 18, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14 }, { x: 91, y: 19 }, { x: 105, y: 23 }, { x: 119, y: 20 },
      { x: 181, y: 16 }, { x: 195, y: 20, move: { dx: 2, dy: 0, seconds: 2.7 } }, { x: 209, y: 24 },
      { x: 271, y: 28 }, { x: 285, y: 32 }, { x: 299, y: 28 }, { x: 361, y: 23 }, { x: 375, y: 19 },
      { x: 389, y: 23 }, { x: 451, y: 27 }, { x: 465, y: 31 }, { x: 479, y: 27 }, { x: 521, y: 22 },
    ],
    boosts: [{ x: 44, y: 14, vx: 31, vy: 21, radius: 2.5 }, { x: 134, y: 19, vx: 32, vy: 19, radius: 2.5 }, { x: 224, y: 23, vx: 33, vy: 22, radius: 2.5 }, { x: 404, y: 22, vx: 33, vy: 21, radius: 2.5 }],
    coinCaches: [{ x: 80, y: 12, value: 40 }, { x: 250, y: 18, value: 40 }, { x: 420, y: 16, value: 40 }, { x: 500, y: 15, value: 40 }],
    slowZones: [{ x: 90, y: 15, w: 26, h: 29, scale: 0.45 }, { x: 450, y: 24, w: 28, h: 32, scale: 0.4 }],
    archers: [
      { x: 145, y: 4, range: 26, interval: 4.2, speed: 20 }, { x: 205, y: 5, range: 27, interval: 4, speed: 21 },
      { x: 335, y: 10, range: 27, interval: 3.9, speed: 21 }, { x: 500, y: 10, range: 28, interval: 3.8, speed: 22 },
    ],
    pads: [{ x: 65, y: 0, w: 10 }, { x: 155, y: 3, w: 10 }, { x: 245, y: 7, w: 10 }, { x: 335, y: 7, w: 10 }, { x: 425, y: 6, w: 10 }, { x: 505, y: 10, w: 10 }],
    finishX: 521.5,
    finishY: 18,
    coinTimes: { gold: 105, silver: 140 },
  },
  {
    name: 'Meteor Mile',
    tip: 'A red-hot sprint! Chain six meteor rings and outrun the crossfire.',
    theme: { skyTop: 0x3b1025, skyMid: 0xa52b36, horizon: 0xffa45e, sea: 0x713344, cloud: 0xe9a08e, mountainA: 0x541d31, mountainB: 0x7f2934, snow: 0xffb21f },
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 600, y: 26, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11, move: { dx: 2, dy: 0, seconds: 2.5 } }, { x: 29, y: 14 }, { x: 88, y: 19 },
      { x: 102, y: 23, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 116, y: 27 }, { x: 175, y: 24 },
      { x: 189, y: 20, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 203, y: 16 }, { x: 262, y: 19 },
      { x: 276, y: 23 }, { x: 290, y: 27, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 352, y: 31 },
      { x: 366, y: 27, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 380, y: 23 }, { x: 438, y: 20 },
      { x: 452, y: 24, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 466, y: 28 }, { x: 526, y: 32 }, { x: 540, y: 28 }, { x: 581, y: 29 },
    ],
    boosts: [{ x: 44, y: 14, vx: 31, vy: 21 }, { x: 131, y: 25, vx: 32, vy: 19 }, { x: 218, y: 16, vx: 33, vy: 22 }, { x: 305, y: 27, vx: 33, vy: 22 }, { x: 481, y: 28, vx: 33, vy: 23 }, { x: 552, y: 27, vx: 30, vy: 20 }],
    archers: [
      { x: 75, y: 2, range: 30, direction: 1, delay: 1.8, interval: 3.6, speed: 23 }, { x: 155, y: 8, range: 30, interval: 3, speed: 24 },
      { x: 245, y: 4, range: 30, interval: 2.9, speed: 24 }, { x: 335, y: 12, range: 31, interval: 2.9, speed: 24 },
      { x: 425, y: 5, range: 31, direction: 1, delay: 1.5, interval: 3.3, speed: 25 }, { x: 550, y: 13, range: 31, interval: 2.8, speed: 25 },
    ],
    pads: [{ x: 59, y: 0, w: 10 }, { x: 145, y: 5, w: 10 }, { x: 233, y: 2, w: 10 }, { x: 321, y: 9, w: 10 }, { x: 392, y: 3, w: 10 }, { x: 402, y: 3, w: 10 }, { x: 412, y: 3, w: 10 }, { x: 496, y: 10, w: 10 }, { x: 565, y: 8, w: 10 }],
    finishX: 581.5,
    finishY: 26,
    coinTimes: { gold: 115, silver: 155 },
  },
  {
    name: 'Clockwork Citadel',
    tip: 'Five mint chests, four clock bubbles and a castle full of moving machinery!',
    theme: { skyTop: 0x39639b, skyMid: 0xe0a34c, horizon: 0xffedba, sea: 0xc4b183, cloud: 0xffe9bd, mountainA: 0x80684d, mountainB: 0xa9884e, snow: 0xffd21f },
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 620, y: 30, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14, move: { dx: 2, dy: 0, seconds: 2.6 } }, { x: 88, y: 20 },
      { x: 102, y: 24, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 116, y: 28 }, { x: 175, y: 25 },
      { x: 189, y: 21, move: { dx: 2.5, dy: 0, seconds: 2.5 } }, { x: 203, y: 17 }, { x: 262, y: 20 },
      { x: 276, y: 24 }, { x: 290, y: 28, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 352, y: 34 },
      { x: 366, y: 30, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 380, y: 26 }, { x: 438, y: 23 },
      { x: 452, y: 27, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 466, y: 31 }, { x: 526, y: 35 },
      { x: 540, y: 31, move: { dx: 3, dy: 0, seconds: 2.4 } }, { x: 554, y: 27 }, { x: 582, y: 30 }, { x: 601, y: 34 },
    ],
    boosts: [{ x: 44, y: 14, vx: 31, vy: 22 }, { x: 131, y: 26, vx: 32, vy: 19 }, { x: 218, y: 17, vx: 33, vy: 22 }, { x: 395, y: 25, vx: 33, vy: 21 }, { x: 481, y: 31, vx: 33, vy: 20 }],
    coinCaches: [{ x: 80, y: 12, value: 40 }, { x: 190, y: 13, value: 40 }, { x: 350, y: 24, value: 40 }, { x: 490, y: 23, value: 40 }, { x: 580, y: 22, value: 40 }],
    slowZones: [{ x: 85, y: 15, w: 25, h: 30, scale: 0.45 }, { x: 260, y: 19, w: 25, h: 31, scale: 0.4 }, { x: 350, y: 27, w: 26, h: 34, scale: 0.4 }, { x: 535, y: 29, w: 27, h: 34, scale: 0.45 }],
    archers: [
      { x: 145, y: 7, range: 29, interval: 3.5, speed: 23 }, { x: 205, y: 5, range: 29, direction: 1, delay: 1.8, interval: 3.8, speed: 23 },
      { x: 315, y: 11, range: 30, interval: 3.4, speed: 23 }, { x: 415, y: 8, range: 30, interval: 3.3, speed: 24 },
      { x: 500, y: 14, range: 30, direction: 1, delay: 1.8, interval: 3.7, speed: 24 }, { x: 590, y: 12, range: 30, interval: 3.2, speed: 24 },
    ],
    pads: [{ x: 59, y: 0, w: 9 }, { x: 145, y: 5, w: 9 }, { x: 233, y: 2, w: 9 }, { x: 305, y: 12, w: 9 }, { x: 315, y: 12, w: 9 }, { x: 325, y: 12, w: 9 }, { x: 335, y: 12, w: 9 }, { x: 408, y: 4, w: 9 }, { x: 418, y: 4, w: 9 }, { x: 428, y: 4, w: 9 }, { x: 500, y: 12, w: 9 }, { x: 575, y: 8, w: 9 }],
    finishX: 601.5,
    finishY: 30,
    coinTimes: { gold: 125, silver: 165 },
  },
  {
    name: 'Sky Pirate Plunder',
    tip: 'Six pirate chests and 270 coins! Swing aboard, ride the cable and plunder the sky!',
    theme: { skyTop: 0x087e9b, skyMid: 0x36b8b0, horizon: 0xc9f4df, sea: 0x69c9bd, cloud: 0xe4fff1, mountainA: 0x237b72, mountainB: 0x3c9b75, snow: 0xffd21f },
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 160, y: 26, w: 28 }, { x: 540, y: 16, w: 70 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 13, move: { dx: 2, dy: 0, seconds: 2.8 } }, { x: 41, y: 15 },
      { x: 53, y: 17 }, { x: 65, y: 19 }, { x: 77, y: 21 }, { x: 89, y: 23 }, { x: 101, y: 25, move: { dx: 0, dy: 1.5, seconds: 2.8 } },
      { x: 113, y: 27 }, { x: 125, y: 29 }, { x: 137, y: 31 }, { x: 149, y: 33 }, { x: 160, y: 35 },
    ],
    ziplines: [{ start: { x: 172, y: 38 }, end: { x: 480, y: 22 }, startBaseY: 26, endBaseY: 16, radius: 6 }],
    coinCaches: [
      { x: 80, y: 15, value: 45 }, { x: 150, y: 29, value: 45 }, { x: 250, y: 31, value: 45 },
      { x: 360, y: 26, value: 45 }, { x: 470, y: 20, value: 45 }, { x: 500, y: 18, value: 45 },
    ],
    slowZones: [{ x: 95, y: 18, w: 25, h: 30, scale: 0.45 }, { x: 305, y: 27, w: 36, h: 25, scale: 0.4 }],
    archers: [
      { x: 52, y: 1, range: 26, delay: 2, interval: 4.2, speed: 21 }, { x: 135, y: 12, range: 26, delay: 2, interval: 4.2, speed: 21 },
      { x: 225, y: 5, range: 24, delay: 2.4, interval: 4.4, speed: 21 }, { x: 355, y: 7, range: 24, delay: 2.6, interval: 4.4, speed: 21 },
      { x: 495, y: 16, range: 23, delay: 2.2, interval: 4.2, speed: 21 },
    ],
    pads: [{ x: 38, y: -2, w: 8 }, { x: 82, y: 5, w: 8 }, { x: 128, y: 13, w: 8 }],
    finishX: 504.5,
    finishY: 16,
    coinTimes: { gold: 90, silver: 120 },
  },
  {
    name: 'Voidwalker Gauntlet',
    tip: 'The void bends time and space. Survive its eight guardians and escape!',
    theme: { skyTop: 0x070513, skyMid: 0x241344, horizon: 0x78539b, sea: 0x211b3c, cloud: 0x806f9e, mountainA: 0x171329, mountainB: 0x35245f, snow: 0xc368ff },
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 680, y: 34, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14, move: { dx: 2, dy: 0, seconds: 2.4 } }, { x: 88, y: 20 },
      { x: 102, y: 24, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 116, y: 28 }, { x: 175, y: 25 },
      { x: 189, y: 21, move: { dx: 2.5, dy: 0, seconds: 2.4 } }, { x: 203, y: 17 }, { x: 262, y: 20 },
      { x: 276, y: 24 }, { x: 290, y: 28, move: { dx: 0, dy: 2, seconds: 2.4 } }, { x: 352, y: 34 },
      { x: 366, y: 30, move: { dx: 2.5, dy: 0, seconds: 2.3 } }, { x: 380, y: 26 }, { x: 438, y: 23 },
      { x: 452, y: 27, move: { dx: 0, dy: 2, seconds: 2.4 } }, { x: 466, y: 31 }, { x: 526, y: 37 },
      { x: 540, y: 33, move: { dx: 3, dy: 0, seconds: 2.3 } }, { x: 554, y: 29 }, { x: 612, y: 31 }, { x: 626, y: 35 }, { x: 661, y: 38 },
    ],
    boosts: [{ x: 44, y: 14, vx: 31, vy: 22 }, { x: 131, y: 26, vx: 32, vy: 19 }, { x: 218, y: 17, vx: 33, vy: 22 }, { x: 395, y: 25, vx: 33, vy: 21 }, { x: 481, y: 31, vx: 33, vy: 24 }, { x: 569, y: 29, vx: 32, vy: 20 }],
    slowZones: [{ x: 80, y: 14, w: 22, h: 29, scale: 0.45 }, { x: 350, y: 27, w: 24, h: 34, scale: 0.4 }, { x: 630, y: 30, w: 27, h: 35, scale: 0.4 }],
    archers: [
      { x: 145, y: 7, range: 30, interval: 3.2, speed: 24 }, { x: 205, y: 5, range: 30, direction: 1, delay: 1.5, interval: 3.4, speed: 24 },
      { x: 315, y: 11, range: 31, interval: 3.1, speed: 24 }, { x: 415, y: 8, range: 31, interval: 3, speed: 25 },
      { x: 490, y: 14, range: 31, direction: 1, delay: 1.5, interval: 3.3, speed: 25 }, { x: 585, y: 12, range: 31, interval: 3, speed: 25 },
      { x: 640, y: 18, range: 31, interval: 3, speed: 25 }, { x: 665, y: 34, range: 27, delay: 1.4, interval: 3.1, speed: 23 },
    ],
    pads: [{ x: 59, y: 0, w: 9 }, { x: 145, y: 5, w: 9 }, { x: 233, y: 2, w: 9 }, { x: 305, y: 12, w: 9 }, { x: 315, y: 12, w: 9 }, { x: 325, y: 12, w: 9 }, { x: 335, y: 12, w: 9 }, { x: 408, y: 4, w: 9 }, { x: 418, y: 4, w: 9 }, { x: 428, y: 4, w: 9 }, { x: 500, y: 12, w: 9 }, { x: 595, y: 8, w: 9 }, { x: 650, y: 18, w: 9 }],
    finishX: 661.5,
    finishY: 34,
    coinTimes: { gold: 135, silver: 180 },
  },
  {
    name: 'Celebration Universe',
    tip: 'The ultimate celebration: 600 coins in chests and every trick in the universe!',
    theme: { skyTop: 0x2464d8, skyMid: 0x36c5e8, horizon: 0xfff0b8, sea: 0xb9eafa, cloud: 0xffffff, mountainA: 0xff8ad8, mountainB: 0x63d878, snow: 0xffe14d },
    camMinY: 8,
    start: { x: -2, y: 0 },
    platforms: [{ x: -3, y: 0, w: 12 }, { x: 760, y: 40, w: 36 }],
    anchors: [
      { x: 5, y: 9 }, { x: 17, y: 11 }, { x: 29, y: 14, move: { dx: 2, dy: 0, seconds: 2.6 } }, { x: 88, y: 20 },
      { x: 102, y: 24, move: { dx: 0, dy: 2, seconds: 2.7 } }, { x: 116, y: 28 }, { x: 175, y: 25 },
      { x: 189, y: 21, move: { dx: 2.5, dy: 0, seconds: 2.5 } }, { x: 203, y: 17 }, { x: 262, y: 20 },
      { x: 276, y: 24 }, { x: 290, y: 28, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 352, y: 34 },
      { x: 366, y: 30, move: { dx: 2.5, dy: 0, seconds: 2.5 } }, { x: 380, y: 26 }, { x: 438, y: 23 },
      { x: 452, y: 27, move: { dx: 0, dy: 2, seconds: 2.6 } }, { x: 466, y: 31 }, { x: 526, y: 37 },
      { x: 540, y: 33, move: { dx: 3, dy: 0, seconds: 2.5 } }, { x: 554, y: 29 }, { x: 612, y: 31 },
      { x: 626, y: 35, move: { dx: 0, dy: 2, seconds: 2.5 } }, { x: 640, y: 39 }, { x: 700, y: 42 }, { x: 740, y: 44 },
    ],
    boosts: [{ x: 44, y: 14, vx: 31, vy: 22 }, { x: 131, y: 26, vx: 32, vy: 19 }, { x: 218, y: 17, vx: 33, vy: 22 }, { x: 395, y: 25, vx: 33, vy: 21 }, { x: 481, y: 31, vx: 33, vy: 24 }, { x: 655, y: 38, vx: 33, vy: 22 }],
    coinCaches: [
      { x: 80, y: 12, value: 75 }, { x: 190, y: 13, value: 75 }, { x: 350, y: 25, value: 75 }, { x: 450, y: 20, value: 75 },
      { x: 590, y: 21, value: 75 }, { x: 635, y: 30, value: 75 }, { x: 690, y: 32, value: 75 }, { x: 735, y: 36, value: 75 },
    ],
    slowZones: [{ x: 80, y: 14, w: 24, h: 29, scale: 0.45 }, { x: 250, y: 18, w: 25, h: 31, scale: 0.4 }, { x: 350, y: 27, w: 25, h: 34, scale: 0.45 }, { x: 525, y: 30, w: 26, h: 35, scale: 0.4 }, { x: 650, y: 32, w: 28, h: 36, scale: 0.45 }],
    archers: [
      { x: 145, y: 7, range: 27, interval: 4, speed: 21, aimLead: 0.65 }, { x: 205, y: 5, range: 27, direction: 1, delay: 2, interval: 4.2, speed: 21, aimLead: 0.65 },
      { x: 315, y: 11, range: 28, interval: 3.9, speed: 22, aimLead: 0.65 }, { x: 415, y: 8, range: 28, interval: 3.8, speed: 22, aimLead: 0.65 },
      { x: 490, y: 14, range: 28, direction: 1, delay: 2, interval: 4.1, speed: 22, aimLead: 0.65 }, { x: 585, y: 12, range: 28, interval: 3.8, speed: 22, aimLead: 0.65 },
      { x: 655, y: 18, range: 28, interval: 3.7, speed: 23, aimLead: 0.65 }, { x: 730, y: 30, range: 25, delay: 2, interval: 4, speed: 21, aimLead: 0.65 },
    ],
    pads: [{ x: 59, y: 0, w: 10 }, { x: 145, y: 5, w: 10 }, { x: 233, y: 2, w: 10 }, { x: 305, y: 12, w: 10 }, { x: 315, y: 12, w: 10 }, { x: 325, y: 12, w: 10 }, { x: 335, y: 12, w: 10 }, { x: 408, y: 4, w: 10 }, { x: 418, y: 4, w: 10 }, { x: 428, y: 4, w: 10 }, { x: 500, y: 12, w: 10 }, { x: 595, y: 8, w: 10 }, { x: 680, y: 18, w: 10 }, { x: 725, y: 24, w: 10 }],
    finishX: 741.5,
    finishY: 40,
    coinTimes: { gold: 155, silver: 200 },
  },
];

// Levels 51–100 are a complete snowy expedition. Each course is generated
// from its own fixed seed, so it stays identical every time you play. The
// anchor route is always swingable; wind, boosts and trampolines add shortcuts
// and rescue options instead of being required blind jumps.
const SNOW_LEVEL_NAMES = [
  'First Flurry', 'Frostbite Foothills', 'Icicle Alley', 'Powder Peak', 'Snowball Sprint',
  'Glacier Glide', 'Frozen Falls', 'Aurora Ascent', 'Blizzard Bridge', 'Crystal Crevasse',
  'Pinecone Pass', 'Winter Windway', 'Slipstream Summit', 'Snowdrift Slalom', 'Icecap Crossing',
  'Polar Plunge', 'Hailstone Heights', 'Frozen Zephyr', 'Snowglobe Speedway', 'Whiteout Watch',
  'Chilly Chimneys', 'Tundra Turbo', 'Sleet Street', 'Frostfire Flight', 'North Star Narrows',
  'Glacial Gardens', 'Icewind Islands', 'Snowflake Switchback', 'Arctic Arrow Alley', 'Shivering Spires',
  'Cold Snap Crossing', 'Avalanche Run', 'Wintergreen Way', 'Frozen Fortune', 'Borealis Bounce',
  'Icicle Express', 'Permafrost Peaks', 'Flurry Flyway', 'Snowstorm Sanctuary', 'Glacier Gauntlet',
  'Midwinter Mile', 'Crystal Crown', 'Polar Vortex', 'Frostbound Fortress', 'Aurora Treasure',
  'Blizzard Battalion', 'Everfrost Expedition', 'Celestial Snowfields', 'Summit of Storms', 'Eternal Winter',
];

const SNOW_THEMES = [
  { skyTop: 0x3476c8, skyMid: 0x83d9ff, horizon: 0xe8f8ff, sea: 0xc9edfa, cloud: 0xffffff, mountainA: 0x6e91b8, mountainB: 0x91b8d4, snow: 0xffffff },
  { skyTop: 0x172d67, skyMid: 0x527db5, horizon: 0xc6e7f4, sea: 0x9fc9df, cloud: 0xe8f6ff, mountainA: 0x355579, mountainB: 0x557da0, snow: 0xe8fbff },
  { skyTop: 0x344b91, skyMid: 0x8f9fe8, horizon: 0xf1eaff, sea: 0xd4d9f4, cloud: 0xffffff, mountainA: 0x747fb0, mountainB: 0x9aa9cf, snow: 0xffffff },
  { skyTop: 0x075a78, skyMid: 0x43b8c5, horizon: 0xd9fff7, sea: 0xb0e4e5, cloud: 0xf2ffff, mountainA: 0x398b9b, mountainB: 0x65aeb5, snow: 0xf4ffff },
  { skyTop: 0x28345f, skyMid: 0xa266a8, horizon: 0xffd9e8, sea: 0xd9bfd9, cloud: 0xfff4fa, mountainA: 0x755e89, mountainB: 0x9b82ac, snow: 0xfff7ff },
];
// Every snow theme gets a snowy flag, so the islands, trees, pads and falling
// snow all know these are the really-snowy levels (see makeIsland/buildScenery).
for (const theme of SNOW_THEMES) theme.snowy = true;

function makeSnowLevels() {
  return SNOW_LEVEL_NAMES.map((name, index) => {
    let seed = 9103 + index * 7919;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const difficulty = index / (SNOW_LEVEL_NAMES.length - 1);
    const count = 19 + Math.floor(index * 0.3);
    const finishX = 5 + count * 12;
    const finishY = 12 + Math.round(Math.sin(index * 0.8) * 5 + difficulty * 5);
    const anchors = [];
    const pattern = index % 5;
    for (let i = 0; i < count; i++) {
      const progress = i / (count - 1);
      const wave = pattern === 0 ? Math.sin(i * 0.7) * 3
        : pattern === 1 ? Math.sin(i * 0.48) * 5
          : pattern === 2 ? (i % 6) * 1.25
            : pattern === 3 ? Math.sin(i * 1.05) * 4
              : Math.sin(i * 0.36) * 6;
      const climb = pattern === 4 ? progress * 8 : Math.sin(progress * Math.PI) * difficulty * 7;
      const finalBlend = Math.max(0, (progress - 0.82) / 0.18);
      const normalY = 10 + wave + climb + (rnd() - 0.5) * 1.4;
      const y = normalY * (1 - finalBlend) + (finishY + 8) * finalBlend;
      const anchor = { x: 5 + i * 12, y: Math.max(8, Math.round(y * 2) / 2) };
      if (index >= 3 && i > 2 && i < count - 2 && i % Math.max(3, 6 - Math.floor(difficulty * 3)) === 0) {
        anchor.move = index % 2
          ? { dx: 1.5 + difficulty, dy: 0, seconds: 3.6 - difficulty, start: i * 0.4 }
          : { dx: 0, dy: 1.2 + difficulty * 0.8, seconds: 3.8 - difficulty * 0.7, start: i * 0.35 };
      }
      anchors.push(anchor);
    }

    const windZones = [];
    for (let x = 39, n = 0; x < finishX - 22; x += 58, n++) {
      const near = anchors[Math.min(anchors.length - 1, Math.round((x - 5) / 12))];
      windZones.push({
        x, y: Math.max(12, near.y - 1), w: n % 2 ? 17 : 20, h: 30,
        forceX: 7 + difficulty * 5, forceY: 50 + (n % 3) * 3,
      });
    }

    const pads = [];
    for (let i = 3; i < anchors.length - 2; i += 4) {
      pads.push({ x: anchors[i].x + 5, y: Math.max(-2, anchors[i].y - 15), w: 9 });
    }
    const boosts = [];
    if (index >= 4) {
      for (let i = 5; i < anchors.length - 3; i += 8) {
        boosts.push({ x: anchors[i].x + 6, y: (anchors[i].y + anchors[i + 1].y) / 2 - 3, vx: 27 + difficulty * 5, vy: 13 + difficulty * 3, radius: 2.4 });
      }
    }
    const archers = [];
    if (index >= 8) {
      const archerCount = Math.min(5, 1 + Math.floor((index - 8) / 11));
      for (let i = 0; i < archerCount; i++) {
        archers.push({
          x: 85 + i * (finishX - 145) / Math.max(1, archerCount - 1),
          y: Math.max(-1, finishY - 15),
          range: 26 + difficulty * 3,
          delay: 2.2 - difficulty * 0.5,
          interval: 4.6 - difficulty * 1.1,
          speed: 20 + difficulty * 3,
          aimLead: 0.55 + difficulty * 0.15,
          direction: i % 3 === 2 ? 1 : -1,
        });
      }
    }
    const coinCaches = [];
    if (index % 3 !== 1) {
      const cacheCount = 2 + Math.floor(index / 18);
      for (let i = 0; i < cacheCount; i++) {
        const a = anchors[Math.floor((i + 1) * (anchors.length - 2) / (cacheCount + 1))];
        coinCaches.push({ x: a.x + 3, y: a.y - 7, value: 25 + Math.floor(index / 10) * 5 });
      }
    }
    const slowZones = [];
    if (index >= 12 && index % 3 === 0) {
      for (let i = 0; i < windZones.length; i += 3) {
        const w = windZones[i];
        slowZones.push({ x: w.x, y: w.y, w: 25, h: 32, scale: 0.55 });
      }
    }
    const gold = Math.round(38 + finishX / 5.3);
    return {
      name,
      tip: index === 0 ? 'NEW: Fly through glowing WIND CURRENTS! They lift you up and push you forward automatically.'
        : index === 49 ? 'The final summit! Chain every wind current and conquer the Eternal Winter!'
          : index % 10 === 0 ? 'Snow Expedition: use wind currents for height, then release at the top for a long flight!' : undefined,
      snowy: true,
      snowDensity: 0.5 + difficulty * 0.5,   // later snow levels snow harder
      theme: SNOW_THEMES[index % SNOW_THEMES.length],
      camMinY: 8,
      start: { x: -2, y: 0 },
      platforms: [{ x: -3, y: 0, w: 12 }, { x: finishX + 18, y: finishY, w: 36 }],
      anchors, windZones, pads, boosts, archers, coinCaches, slowZones,
      finishX: finishX - 0.5,
      finishY,
      coinTimes: { gold, silver: Math.round(gold * 1.35) },
    };
  });
}
LEVELS.push(...makeSnowLevels());

// Levels 101–150 are a castle siege: much harder than the snowy expedition
// (longer courses, wider gaps, faster moving anchors, more and quicker
// archers, fewer rescue trampolines) plus a brand-new mechanic — paired
// MAGIC PORTALS. Fly into one glowing ring and you pop out of its twin ring
// further ahead, skipping a stretch of course. The anchor route always
// stays swingable, so portals are a shortcut (and a way back if you fall),
// never a blind leap of faith.
const CASTLE_LEVEL_NAMES = [
  'Gatehouse Gauntlet', 'Torchlit Towers', 'Portcullis Pass', 'Castle Crash', 'Moat Mayhem',
  'Battlement Bounce', 'Dungeon Dash', 'Wizard Wing', 'Throne Room Rush', 'Drawbridge Drop',
  'Rampart Run', 'Stonewall Sprint', 'Crown Jewel Chase', "Dragon's Keep", 'Haunted Halls',
  'Turret Turbo', 'Knights Patrol', 'Royal Rumble', 'Wizard Window', 'Portal Passage',
  'Castle Crash II', 'Iron Gate Gauntlet', 'Torchbearer Trail', 'Dungeon Depths', 'Battlements Rush',
  'Crown Tower Climb', 'Haunted Keep', 'Dragon Scale Ascent', 'Turret Towers', 'Moat Crossing',
  'Portcullis Peril', 'Wizard Tower Trial', 'Throne of Thorns', 'Drawbridge Dash', 'Rampart Revenge',
  'Stonekeep Sprint', 'Crownless Chaos', 'Ember Keep', 'Obsidian Ascent', 'Gilded Gatehouse',
  'Spectral Stronghold', 'Dragon Hoard Dive', 'Knightfall Crossing', 'Haunted Battlements', 'Wizard Portal Plunge',
  'Royal Vault Rush', 'Castle Kingsfall', 'Eternal Fortress', 'Portal Crown', 'Kingsfall Citadel',
];

const CASTLE_THEMES = [
  { skyTop: 0x2b2440, skyMid: 0x6b5b95, horizon: 0xffb36b, sea: 0x4a3f66, cloud: 0xd8cfe8, mountainA: 0x3a3348, mountainB: 0x55486e, snow: 0xe8e0ff },
  { skyTop: 0x3d1220, skyMid: 0xa52b36, horizon: 0xffa45e, sea: 0x713344, cloud: 0xe9a08e, mountainA: 0x541d31, mountainB: 0x7f2934, snow: 0xffd9b0 },
  { skyTop: 0x0d2f33, skyMid: 0x2e7d74, horizon: 0xc9f4df, sea: 0x2c5f5a, cloud: 0xd8f4e8, mountainA: 0x1e4d47, mountainB: 0x35685e, snow: 0xe4fff1 },
  { skyTop: 0x101c3d, skyMid: 0x35527a, horizon: 0xa9c3d9, sea: 0x3d4f6e, cloud: 0xb9c7dc, mountainA: 0x263b5b, mountainB: 0x3f5773, snow: 0xdceaff },
  { skyTop: 0x070513, skyMid: 0x241344, horizon: 0xff8a36, sea: 0x211b3c, cloud: 0x9a86bd, mountainA: 0x171329, mountainB: 0x35245f, snow: 0xffc98a },
];
for (const theme of CASTLE_THEMES) theme.castle = true;   // stone islands, towers and torches (see makeIsland)

function makeCastleLevels() {
  return CASTLE_LEVEL_NAMES.map((name, index) => {
    let seed = 27183 + index * 104729;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const difficulty = index / (CASTLE_LEVEL_NAMES.length - 1);   // 0 = first castle, 1 = finale
    const count = 36 + Math.floor(index * 0.45);                  // 36–58 anchors (snowy topped out at 33)
    const spacing = 13.2 + difficulty * 2.3;                      // gaps start wider than snow and grow wider still
    const finishY = 10 + Math.round(Math.sin(index * 0.9) * 4 + difficulty * 6);
    const anchors = [];
    const pattern = index % 5;
    let ax = 5;
    for (let i = 0; i < count; i++) {
      if (i > 0) ax += spacing + (rnd() - 0.5) * 3.2;
      const progress = i / (count - 1);
      const amp = 1.25 + difficulty * 0.7;                        // waves start big and get bigger deeper in the castle
      const wave = pattern === 0 ? Math.sin(i * 0.7) * 3 * amp
        : pattern === 1 ? Math.sin(i * 0.48) * 5 * amp
          : pattern === 2 ? ((i % 6) - 2.5) * 1.35 * amp
            : pattern === 3 ? Math.sin(i * 1.05) * 4 * amp
              : Math.sin(i * 0.36) * 6 * amp;
      const climb = pattern === 4 ? progress * 11 : Math.sin(progress * Math.PI) * difficulty * 9;
      const finalBlend = Math.max(0, (progress - 0.82) / 0.18);
      const normalY = 10 + wave + climb + (rnd() - 0.5) * 2;
      const y = normalY * (1 - finalBlend) + (finishY + 8) * finalBlend;
      const anchor = { x: Math.round(ax * 10) / 10, y: Math.max(8, Math.round(y * 2) / 2) };
      // Moving anchors from the 2nd castle level on: every 3rd anchor early,
      // every 2nd anchor later, sliding further and faster than snowy sliders.
      const moveEvery = index < 10 ? 3 : 2;
      if (index >= 1 && i > 3 && i < count - 2 && i % moveEvery === 0) {
        anchor.move = index % 2
          ? { dx: 2.1 + difficulty * 1.7, dy: 0, seconds: Math.max(1.9, 3.3 - difficulty * 1.4), start: i * 0.4 }
          : { dx: 0, dy: 1.8 + difficulty * 1.4, seconds: Math.max(2.1, 3.5 - difficulty * 1.4), start: i * 0.35 };
      }
      anchors.push(anchor);
    }
    const finishLine = anchors[anchors.length - 1].x + 11.5;   // same last-anchor-to-finish distance as snowy

    // MAGIC PORTALS: pairs of rings straddling the route. The entrance sits at
    // the bottom of a swing between two anchors; the exit twin sits a few
    // anchors ahead, also at swing-bottom height, so flying in pops you out
    // in front of the next stretch — with your speed kept.
    const portals = [];
    const pairCount = 2 + Math.floor(difficulty * 2);             // 2 early, up to 4 in the finale
    const spanBase = 3 + Math.floor(difficulty * 2);              // shortcuts skip 3 anchors early, 5 late
    const swingBottom = (a, b) => ({
      x: Math.round(((a.x + b.x) / 2) * 10) / 10,
      y: Math.max(4, Math.round(((a.y + b.y) / 2 - 6) * 10) / 10),
    });
    for (let k = 0; k < pairCount; k++) {
      const enterIdx = Math.floor(3 + k * (count - 10) / pairCount);
      const span = Math.min(spanBase + (k % 2), count - 3 - enterIdx);
      if (span < 2 || enterIdx + span + 1 >= count) continue;
      portals.push({
        a: swingBottom(anchors[enterIdx], anchors[enterIdx + 1]),
        b: swingBottom(anchors[enterIdx + span], anchors[enterIdx + span + 1]),
        radius: 2.8,
      });
    }

    // ZIPLINES on some castle levels: a high cable stretched between two
    // anchors along the route. Swing through the bottom of the start anchor's
    // arc while holding to grab the golden handle, ride downhill over the
    // course, and launch off near the far anchor. The cable is threaded to
    // stay well clear of every portal ring, so a ride never teleports halfway.
    const ziplines = [];
    if (index >= 3 && (index % 2 === 0 || index === CASTLE_LEVEL_NAMES.length - 1)) {
      const distToSeg = (px, py, x1, y1, x2, y2) => {
        const dx = x2 - x1, dy = y2 - y1;
        const t = Math.min(1, Math.max(0, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
      };
      const spanBase = 12 + Math.floor(difficulty * 8);           // cable spans 12 anchors early, 20 late
      const preferred = 2 + ((index * 7) % 8);
      let cable = null;
      for (let attempt = 0; attempt < 40 && !cable; attempt++) {
        const startIdx = 2 + ((preferred + attempt * 2) % Math.max(1, count - 16));
        for (const span of [spanBase, spanBase + 2, spanBase - 2, spanBase + 4]) {
          const endIdx = startIdx + span;
          if (endIdx >= count - 2) continue;
          const a = anchors[startIdx], b = anchors[endIdx];
          const start = { x: a.x, y: Math.round((a.y - 0.5) * 10) / 10 };
          const end = { x: b.x, y: Math.round((b.y - 0.5) * 10) / 10 };
          if (end.y >= start.y - 2) continue;                     // cables run downhill
          // Your middle rides 1 unit below the cable (handle drop minus centre offset).
          let clear = true;
          for (const p of portals) {
            for (const pt of [p.a, p.b]) {
              if (distToSeg(pt.x, pt.y, start.x, start.y - 1, end.x, end.y - 1) < 4.2) { clear = false; break; }
            }
            if (!clear) break;
          }
          if (!clear) continue;
          cable = {
            start, end,
            startBaseY: Math.max(-2, Math.round((start.y - 14) * 10) / 10),
            endBaseY: Math.max(-2, Math.round((end.y - 12) * 10) / 10),
            radius: Math.round((5.6 - difficulty * 0.8) * 10) / 10,
          };
          break;
        }
      }
      if (cable) ziplines.push(cable);
    }

    const windZones = [];
    if (index >= 25) {                                            // chilly drafts through broken windows, deep castle only
      for (let x = 48, n = 0; x < finishLine - 30; x += 92, n++) {
        const near = anchors[Math.min(anchors.length - 1, Math.round((x - anchors[0].x) / spacing))];
        windZones.push({ x, y: Math.max(12, near.y - 1), w: n % 2 ? 17 : 20, h: 30, forceX: 6 + difficulty * 6, forceY: 42 + (n % 3) * 3 });
      }
    }
    const pads = [];
    for (let i = 7; i < anchors.length - 2; i += 8 + Math.floor(difficulty * 4)) {   // rescue net is tiny
      pads.push({ x: anchors[i].x + 5, y: Math.max(-2, anchors[i].y - 15), w: 7 });
    }
    const boosts = [];
    if (index >= 6) {
      for (let i = 8; i < anchors.length - 3; i += 10) {
        boosts.push({ x: anchors[i].x + 6, y: (anchors[i].y + anchors[i + 1].y) / 2 - 3, vx: 27 + difficulty * 5, vy: 13 + difficulty * 3, radius: 2.2 });
      }
    }
    const archers = [];
    if (index >= 2) {
      const archerCount = Math.min(11, 2 + Math.floor((index - 2) / 4));   // up to 11 castle archers
      for (let i = 0; i < archerCount; i++) {
        archers.push({
          x: Math.round((84 + i * (finishLine - 150) / Math.max(1, archerCount - 1)) * 10) / 10,
          y: Math.max(-1, finishY - 15),
          range: 30 + difficulty * 5,
          delay: 1.6 - difficulty * 0.4,
          interval: 3.6 - difficulty * 1.1,
          speed: 24 + difficulty * 5,
          aimLead: 0.7 + difficulty * 0.2,
          direction: i % 3 === 2 ? 1 : -1,
        });
      }
    }
    const slowZones = [];
    if (index >= 18 && index % 3 === 0) {
      for (let i = 0; i < archers.length; i += 4) {
        const a = archers[i];
        slowZones.push({ x: a.x, y: Math.max(12, finishY + 6), w: 24, h: 30, scale: 0.5 });
      }
    }
    const coinCaches = [];
    const cacheCount = 3 + Math.floor(index / 12);
    for (let i = 0; i < cacheCount; i++) {
      const a = anchors[Math.floor((i + 1) * (anchors.length - 2) / (cacheCount + 1))];
      coinCaches.push({ x: a.x + 3, y: a.y - 7, value: 25 + Math.floor(index / 10) * 5 });
    }
    const gold = Math.round(28 + finishLine / 6.8);   // tighter gold times than snowy
    return {
      name,
      tip: index === 0 ? 'NEW: Fly into a glowing MAGIC PORTAL ring and you will pop out of its twin ring further ahead — a shortcut that keeps your speed!'
        : index === CASTLE_LEVEL_NAMES.length - 1 ? 'KINGSFALL CITADEL! Every portal, zipline, archer and slider at once. Take the crown!'
          : ziplines.length && index % 10 === 4 ? 'Hold SPACE and swing through the golden ZIPLINE handle to grab on. Release or press ↓ to jump off early!'
            : index % 10 === 0 ? 'Castle rule: portals come in pairs, and they work both ways. Mind which ring you fly into!'
              : index % 10 === 5 ? 'Way harder than the snow levels now: watch for archers hiding in the slow zones.' : undefined,
      castle: true,
      theme: CASTLE_THEMES[index % CASTLE_THEMES.length],
      camMinY: 8,
      start: { x: -2, y: 0 },
      platforms: [{ x: -3, y: 0, w: 12 }, { x: finishLine + 18, y: finishY, w: 36 }],
      anchors, portals, ziplines, windZones, pads, boosts, archers, coinCaches, slowZones,
      finishX: finishLine - 0.5,
      finishY,
      coinTimes: { gold, silver: Math.round(gold * 1.35) },
    };
  });
}
LEVELS.push(...makeCastleLevels());

// Two built-in courses break the left-to-right rule: one climbs UP
// into the sky, the other starts on a high cloud and drops DOWN.
function makeVerticalLevels() {
  const climbAnchors = [];
  // Gentle first anchors (like level 1's warm-up), then the steady climb.
  for (let i = 0; i < 16; i++) climbAnchors.push({ x: i < 5 ? 5 + i * 10.5 : 47 + (i - 4) * 12, y: i < 4 ? 9 + i * 1.2 : 13.2 + (i - 3) * 2.8 });
  const dropAnchors = [];
  for (let i = 0; i < 16; i++) dropAnchors.push({ x: 5 + i * 12, y: 47 - i * 2.6 });
  return [
    {
      name: 'Skyward Staircase',
      tip: 'This course climbs UP! Swing from anchor to anchor, higher and higher, to the finish island in the sky!',
      camMinY: 8,
      start: { x: -2, y: 0 },
      platforms: [{ x: -3, y: 0, w: 12 }, { x: 210, y: 44, w: 36 }],
      anchors: climbAnchors,
      pads: [{ x: 47, y: 6, w: 9 }, { x: 83, y: 17, w: 9 }, { x: 119, y: 28, w: 9 }, { x: 155, y: 38, w: 9 }],
      finishX: 191.5, finishY: 44,
      finishPoint: { x: 201, y: 45.5 },
      coinTimes: { gold: 55, silver: 75 },
    },
    {
      name: 'Cloudfall Drop',
      tip: 'This course drops DOWN! You start on a cloud up high — swing, dive and swoop to the finish far below!',
      camMinY: 8,
      start: { x: -2, y: 38 },
      platforms: [{ x: -3, y: 38, w: 12 }, { x: 210, y: 4, w: 36 }],
      anchors: dropAnchors,
      pads: [{ x: 59, y: 24, w: 9 }, { x: 119, y: 10, w: 9 }, { x: 179, y: -2, w: 9 }],
      finishX: 191.5, finishY: 4,
      finishPoint: { x: 201, y: 5.5 },
      coinTimes: { gold: 50, silver: 70 },
    },
  ];
}
LEVELS.push(...makeVerticalLevels());

// Levels 153–200 are a space expedition with a brand-new mechanic — 🌙 MOON
// GRAVITY zones. Inside a glowing purple zone gravity drops to about a third
// of normal: swings float wide and slow, jumps hang in the air, and letting
// go at the right moment sends you drifting a long way. The anchor route is
// always swingable in normal gravity too, so moon zones reward smooth
// swinging instead of demanding pixel-perfect timing. Wormhole portals,
// solar-wind currents and time-dilation slow zones join in deeper levels.
const SPACE_LEVEL_NAMES = [
  'Lunar Launch', 'Orbit Break', 'Moon Dust Drift', 'Crater Cruise', 'Rocket Ride',
  'Starlight Sprint', 'Asteroid Alley', 'Zero-G Zone', 'Gravity Well', 'Nebula Nights',
  'Comet Chase', 'Moonbase Mayhem', 'Solar Storm', 'Eclipse Escape', 'Meteor Maze',
  'Tranquility Trail', 'Lunar Landing', 'Space Station Run', 'Wormhole Rush', 'Gravity Slingshot',
  'Star Forge', 'Cosmic Cliffs', 'Void Voyage', 'Rocket Fuel Run', 'Moonlight Mile',
  'Satellite Swing', 'Deep Space Dash', 'Galactic Gauntlet', 'Nova Nights', 'Orbital Odyssey',
  'Lunar Eclipse Run', 'Starfield Sprint', 'Meteor Shower Mile', 'Zero Gravity Gauntlet', 'Nebula Drift',
  'Comet Crown Chase', 'Moonbase Marathon', 'Solar Flare Sprint', 'Eclipse Expedition', 'Asteroid Armageddon',
  'Gravity Gridlock', 'Wormhole Passage', 'Cosmic Crown', 'Void Runner', 'Rocket Rampage',
  'Starlight Summit', 'Galactic Finale', 'Moonfall Marathon',
];

const SPACE_THEMES = [
  { skyTop: 0x050510, skyMid: 0x1b1440, horizon: 0x4a2b7a, sea: 0x241a4d, cloud: 0x6b5b9e, mountainA: 0x2c2050, mountainB: 0x3d2c6e, snow: 0xd9e8ff },
  { skyTop: 0x020814, skyMid: 0x0d2b52, horizon: 0x1f6f8a, sea: 0x0e2f4d, cloud: 0x5f8fc4, mountainA: 0x173a5e, mountainB: 0x24507d, snow: 0xe8f4ff },
  { skyTop: 0x12041f, skyMid: 0x3d0f52, horizon: 0x8a2b6e, sea: 0x38104a, cloud: 0xa06bb0, mountainA: 0x4a1459, mountainB: 0x631d75, snow: 0xffd9f4 },
  { skyTop: 0x04120e, skyMid: 0x0d3d2b, horizon: 0x2b7a5c, sea: 0x0f3d2e, cloud: 0x5fb08c, mountainA: 0x1d5240, mountainB: 0x2a6e55, snow: 0xd9ffe8 },
  { skyTop: 0x140505, skyMid: 0x401016, horizon: 0x8a3b1f, sea: 0x3d1108, cloud: 0xb06a4a, mountainA: 0x571f12, mountainB: 0x76301c, snow: 0xffe0b8 },
];
for (const theme of SPACE_THEMES) theme.space = true;   // moon-rock islands, planets and stars (see makeIsland/buildScenery)

function makeSpaceLevels() {
  return SPACE_LEVEL_NAMES.map((name, index) => {
    let seed = 55501 + index * 31337;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const difficulty = index / (SPACE_LEVEL_NAMES.length - 1);   // 0 = first orbit, 1 = Moonfall finale
    const count = 34 + Math.floor(index * 0.5);                  // 34–57 anchors
    // The last 12 space levels (189–200) go WAY harder and break left-to-right:
    // even ones climb steeply to a finish island in the sky, odd ones soar up
    // over a high peak then plunge back down to a low finish.
    const vertical = index >= 36;
    const climbsUp = vertical && index % 2 === 0;
    const spacing = (13.4 + difficulty * 1.8) * (vertical ? 1.08 : 1);   // verticals get wider gaps too
    const finishY = climbsUp ? 50 + Math.round(difficulty * 10)
      : vertical ? 8
        : 10 + Math.round(Math.sin(index * 0.9) * 4 + difficulty * 6);
    const anchors = [];
    const pattern = index % 5;
    let ax = 5;
    for (let i = 0; i < count; i++) {
      if (i > 0) ax += spacing + (rnd() - 0.5) * 3;
      const progress = i / (count - 1);
      const amp = (1.2 + difficulty * 0.6) * (vertical ? 1.3 : 1);
      const wave = pattern === 0 ? Math.sin(i * 0.7) * 3 * amp
        : pattern === 1 ? Math.sin(i * 0.48) * 5 * amp
          : pattern === 2 ? ((i % 6) - 2.5) * 1.35 * amp
            : pattern === 3 ? Math.sin(i * 1.05) * 4 * amp
              : Math.sin(i * 0.36) * 6 * amp;
      const climb = pattern === 4 ? progress * 10 : Math.sin(progress * Math.PI) * difficulty * 8;
      const finalBlend = Math.max(0, (progress - 0.82) / 0.18);
      let normalY;
      if (climbsUp) normalY = 10 + progress * 44 + wave * 0.55 + (rnd() - 0.5) * 2;
      else if (vertical) normalY = 10 + Math.sin(Math.min(1, progress * 1.35) * Math.PI) * 40 + wave * 0.55 + (rnd() - 0.5) * 2;
      else normalY = 10 + wave + climb + (rnd() - 0.5) * 2;
      const y = normalY * (1 - finalBlend) + (finishY + 8) * finalBlend;
      const anchor = { x: Math.round(ax * 10) / 10, y: Math.max(8, Math.round(y * 2) / 2) };
      const moveEvery = vertical ? 2 : index < 12 ? 3 : 2;
      if (index >= 1 && i > 3 && i < count - 2 && i % moveEvery === 0) {
        anchor.move = index % 2
          ? { dx: 1.9 + difficulty * 1.6, dy: 0, seconds: Math.max(2, 3.4 - difficulty * 1.3), start: i * 0.4 }
          : { dx: 0, dy: 1.6 + difficulty * 1.3, seconds: Math.max(2.2, 3.6 - difficulty * 1.3), start: i * 0.35 };
      }
      anchors.push(anchor);
    }
    const finishLine = anchors[anchors.length - 1].x + 11.5;

    // 🌙 MOON GRAVITY zones: glowing bubbles straddling stretches of the
    // route. Deeper in, the gravity gets even weaker (floatier).
    const moonZones = [];
    const zoneEvery = index < 8 ? 14 : 11;
    for (let startIdx = 3; startIdx < count - 4; startIdx += zoneEvery) {
      const a = anchors[startIdx], b = anchors[Math.min(count - 1, startIdx + 3)];
      moonZones.push({
        x: Math.round(((a.x + b.x) / 2) * 10) / 10,
        y: Math.round(((a.y + b.y) / 2 - 3) * 10) / 10,
        w: Math.round((38 + difficulty * 8) * 10) / 10, h: 27,
        scale: vertical ? 0.22 : index < 16 ? 0.34 : 0.27,
      });
    }

    // WORMHOLES (portal pairs) from level 9 on, placed at swing bottoms.
    const portals = [];
    if (index >= 8) {
      const pairCount = 1 + Math.floor(difficulty * 2);
      const spanBase = 3 + Math.floor(difficulty * 2);
      const swingBottom = (a, b) => ({
        x: Math.round(((a.x + b.x) / 2) * 10) / 10,
        y: Math.max(4, Math.round(((a.y + b.y) / 2 - 6) * 10) / 10),
      });
      for (let k = 0; k < pairCount; k++) {
        const enterIdx = Math.floor(3 + k * (count - 10) / pairCount);
        const span = Math.min(spanBase + (k % 2), count - 3 - enterIdx);
        if (span < 2 || enterIdx + span + 1 >= count) continue;
        portals.push({
          a: swingBottom(anchors[enterIdx], anchors[enterIdx + 1]),
          b: swingBottom(anchors[enterIdx + span], anchors[enterIdx + span + 1]),
          radius: 2.8,
        });
      }
    }

    // SKYHOOK ziplines on some levels, threaded clear of every wormhole.
    const ziplines = [];
    if (index >= 14 && index % 2 === 0) {
      const distToSeg = (px, py, x1, y1, x2, y2) => {
        const dx = x2 - x1, dy = y2 - y1;
        const t = Math.min(1, Math.max(0, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
      };
      const span = 12 + Math.floor(difficulty * 8);
      for (let attempt = 0; attempt < 40 && !ziplines.length; attempt++) {
        const startIdx = 2 + ((index * 5 + attempt * 3) % Math.max(1, count - 16));
        const a = anchors[startIdx], b = anchors[startIdx + span];
        if (!b) continue;
        const start = { x: a.x, y: Math.round((a.y - 0.5) * 10) / 10 };
        const end = { x: b.x, y: Math.round((b.y - 0.5) * 10) / 10 };
        if (end.y >= start.y - 2) continue;
        let clear = true;
        for (const p of portals) for (const pt of [p.a, p.b]) {
          if (distToSeg(pt.x, pt.y, start.x, start.y - 1, end.x, end.y - 1) < 4.2) clear = false;
        }
        if (!clear) continue;
        ziplines.push({
          start, end,
          startBaseY: Math.max(-2, Math.round((start.y - 14) * 10) / 10),
          endBaseY: Math.max(-2, Math.round((end.y - 12) * 10) / 10),
          radius: Math.round((5.6 - difficulty * 0.8) * 10) / 10,
        });
      }
    }

    const windZones = [];   // solar wind, deep in the expedition
    if (index >= 20) {
      for (let x = 48, n = 0; x < finishLine - 30; x += 96, n++) {
        const near = anchors[Math.min(anchors.length - 1, Math.round((x - anchors[0].x) / spacing))];
        windZones.push({ x, y: Math.max(12, near.y - 1), w: n % 2 ? 17 : 20, h: 30, forceX: 6 + difficulty * 6, forceY: 42 + (n % 3) * 3 });
      }
    }
    const slowZones = [];   // time-dilation pockets near some moon zones
    if (index >= 28 && index % 3 === 0) {
      for (let i = 0; i < moonZones.length; i += 2) {
        moonZones[i] && slowZones.push({ x: moonZones[i].x, y: moonZones[i].y, w: 26, h: 31, scale: 0.5 });
      }
    }
    const pads = [];
    for (let i = 7; i < anchors.length - 2; i += 8 + Math.floor(difficulty * 3) + (vertical ? 3 : 0)) {
      pads.push({ x: anchors[i].x + 5, y: Math.max(-2, anchors[i].y - 15), w: 8 });
    }
    const boosts = [];
    if (index >= 4) {
      for (let i = 6; i < anchors.length - 3; i += 9) {
        boosts.push({ x: anchors[i].x + 6, y: (anchors[i].y + anchors[i + 1].y) / 2 - 3, vx: 28 + difficulty * 5, vy: 13 + difficulty * 3, radius: 2.3 });
      }
    }
    const coinCaches = [];
    const cacheCount = 3 + Math.floor(index / 12);
    for (let i = 0; i < cacheCount; i++) {
      const a = anchors[Math.floor((i + 1) * (anchors.length - 2) / (cacheCount + 1))];
      coinCaches.push({ x: a.x + 3, y: a.y - 7, value: 30 + Math.floor(index / 8) * 5 });
    }
    const gold = Math.round(26 + finishLine / 6.2);
    return {
      name,
      tip: index === 0 ? 'NEW: 🌙 MOON GRAVITY! Inside the glowing purple zones gravity is weak — you float and drift. Swing gently, let go at the top, and fly far!'
        : index === SPACE_LEVEL_NAMES.length - 1 ? 'MOONFALL MARATHON! Every moon zone, wormhole, skyhook and solar wind at once. Bring extra courage!'
          : climbsUp ? 'BLAST-OFF LEVELS! This one climbs UP into the dark — wide gaps, weak gravity, and the finish island waits high above!'
            : vertical ? 'UP-AND-DOWN LEVELS! Soar over the high peak, then plunge-anchor to anchor back to the low finish. Floaty moon gravity makes the drop glorious!'
          : index % 10 === 5 ? 'Wormholes come in pairs: fly into a ring, pop out of its twin. Inside a moon zone you drift slowly — aim carefully!'
            : index % 10 === 0 ? 'Floaty tip: in moon gravity, release higher and let momentum carry you — you barely fall.' : undefined,
      space: true,
      theme: SPACE_THEMES[index % SPACE_THEMES.length],
      camMinY: 8,
      start: { x: -2, y: 0 },
      platforms: [{ x: -3, y: 0, w: 12 }, { x: finishLine + 18, y: finishY, w: 36 }],
      anchors, moonZones, portals, ziplines, windZones, slowZones, pads, boosts, coinCaches,
      finishX: finishLine - 0.5,
      finishY,
      ...(vertical ? { finishPoint: { x: finishLine + 9, y: finishY + 1.5 }, finishRadius: 5, vertical: true } : {}),
      coinTimes: { gold, silver: Math.round(gold * 1.35) },
    };
  });
}
LEVELS.push(...makeSpaceLevels());

// Levels 201-251 are the GAME WORLD (inside a video game): part of the main
// adventure now — same unlock chain as every other level, and you can BOTH
// run/jump AND swing here (gold anchors float over the whole course — see
// the anchors built at the end of makeMushroomLevels). You run with A/D,
// jump with ↓, SPACE, the mouse button or a tap, and HOLD to grapple a gold
// anchor and swing. The toys are pure platformer classics, game-style:
// swing. Like the other swinging levels there are no walkers, coin blocks
// or loose coins here — just grounds, pixel block rows, glowing data tubes
// you jump onto, trampolines, and (in the hardest levels) archers.
// Every gap is sized — and checked — for ONE running jump, and the anchor
// trail gives you a second, swinging way through everything.
// Their old Mushroom names are kept in GAME_WORLD_SAVE_KEYS further below
// so saved best times and Hardcore wins still match after the rename.
// (The internal names `mushroom`, `makeMushroomLevels`, `questionBlocks`
// and platform kinds 'pipe'/'brick' are kept on purpose: old maker levels
// and saves already use them, and players never see them.)
const GAME_LEVEL_NAMES = [
  'Press Start Plains', 'Pixel Meadows', 'Code Block Boulevard', 'Star Circuit Ridge',
  'Pixel Canyon Run', 'Circuit Causeway', 'Boost Ring Plunge', 'Bounce Blockworks',
  'Turbo Circuit Speedway', 'Grand Game Finale',
  'Pixel Dash Sprint',        // 11
  'Portal Panic Alley',      // 12
  'Pixel Wall Rush',            // 13
  'Leap-and-Swing Canyon',       // 14
  'Moon Pixel Ridge',           // 15
  'Pixel Gauntlet',         // 16
  'Circuit Chaos',          // 17
  'Trampoline Terror',          // 18
  'Dataworks Nightmare',        // 19
  'Skyhighway Run',          // 20
  'Windy Trouble',        // 21
  'Archer Pixel Ambush',          // 22
  'Swing Speedway X',           // 23
  'Circuit Blitz',          // 24
  'Pixel Maze Mayhem',          // 25
  'Pixel Graveyard Shift',  // 26
  'Moon-Bounce Madness',        // 27
  'Summit Swing Sprint',        // 28
  'Pixel Skyway Horror',        // 29
  'Dataworks Pressure Cooker',  // 30
  'Turbo-Trampoline Trail',     // 31
  'Archer Alley Ambush',        // 32
  'Moonlight Panic',       // 33
  'Swing Chain Challenge',      // 34
  'Circuit Bonanza Blitz',  // 35
  'Pixel Rush Hour',        // 36
  'Pixel Staircase of Doom',    // 37
  'Moon Pixel Marathon',        // 38
  'Dataworks Pandemonium',      // 39
  'Codework Breakdown',         // 40
  'Swing-Or-Fall Speedway',     // 41
  'Archer Crossfire Canyon',    // 42
  'Circuit Rush Hour',      // 43
  'Moon-Gravity Grind',         // 44
  'Trampoline Terror Tower',    // 45
  'Pixel Gauntlet X',       // 46
  'Dataworks Final Exam',       // 47
  'Sky Battlefield',      // 48
  'The Last Swing Sprint',      // 49
  'Pixel Fortress Gates',   // 50
  // -- THE final level (index 50): absolutely everything, hardest ever --
  'The Everything Fortress',
];
// Old names, ONLY used as save keys (bestKey) so nobody loses their times.
const GAME_WORLD_SAVE_KEYS = [
  'Toadstool Meadows', 'Pipe Dream Plains', 'Brick Boulevard', 'Question Block Ridge',
  'Grumblyshroom Gully', 'Coin-Cloud Causeway', 'Pipeworks Plunge', 'Bounce Brickworks',
  'Shroom-Stomp Speedway', 'Grand Mushroom Finale',
  // —— 40 NEW extremely-hard Mushroom levels (indices 10–49) ——
  'Shroom Spike Sprint',        // 11
  'Pipe Panic Alley',           // 12
  'Brickwall Rush',             // 13
  'Stomp-or-Dump Canyon',       // 14
  'Moonshroom Ridge',           // 15
  'Grumbly Gauntlet',           // 16
  'Question Block Chaos',       // 17
  'Trampoline Terror',          // 18
  'Pipeworks Nightmare',        // 19
  'Brick-Top Highway',          // 20
  'Double-Pipe Trouble',        // 21
  'Archer Shroom Ambush',       // 22
  'Stomp Speedway X',           // 23
  '? Block Blitz',              // 24
  'Pipe Maze Mayhem',           // 25
  'Grumbly Graveyard Shift',    // 26
  'Moon-Bounce Madness',        // 27
  'Summit Stomp Sprint',        // 28
  'Brick Skyway Horror',        // 29
  'Pipeworks Pressure Cooker',  // 30
  'Turbo-Trampoline Trail',     // 31
  'Archer Alley Ambush',        // 32
  'Moonlight Pipe Panic',       // 33
  'Stomp Chain Challenge',      // 34
  '? Block Bonanza Blitz',      // 35
  'Grumbly Rush Hour',          // 36
  'Brick Staircase of Doom',    // 37
  'Moonshroom Marathon',        // 38
  'Pipeworks Pandemonium',      // 39
  'Brickwork Breakdown',        // 40
  'Stomp-Or-Else Speedway',     // 41
  'Archer Crossfire Canyon',    // 42
  'Question Block Rush Hour',   // 43
  'Moon-Gravity Grind',         // 44
  'Trampoline Terror Tower',    // 45
  'Grumbly Gauntlet X',         // 46
  'Pipeworks Final Exam',       // 47
  'Brick-Top Battlefield',      // 48
  'The Last Stomp Sprint',      // 49
  'Grumbly Fortress Gates',     // 50
  // —— THE final level (index 50): absolutely everything, hardest ever ——
  'The Everything Fortress',
];
// Inside-the-game skies: start-screen blue, arcade sunset, circuit mint,
// candy arcade pink, and deep midnight-game purple.
const MUSHROOM_THEMES = [
  { skyTop: 0x2438d8, skyMid: 0x36a8ff, horizon: 0x9fe8ff, sea: 0x36ffe1, cloud: 0xffffff, mountainA: 0x5a3df0, mountainB: 0x36a8e0, snow: 0xd8ffd0 },
  { skyTop: 0x3a1c8a, skyMid: 0xff5a8a, horizon: 0xffc21a, sea: 0xff9d5c, cloud: 0xffe8f4, mountainA: 0x8a2a6b, mountainB: 0x5a3df0, snow: 0xfff0d0 },
  { skyTop: 0x0f7a6e, skyMid: 0x2ee8a8, horizon: 0xc8ffe8, sea: 0x7dffc8, cloud: 0xffffff, mountainA: 0x1a8a5a, mountainB: 0x0f9d8a, snow: 0xe8fff8 },
  { skyTop: 0xd82a8a, skyMid: 0xff8ad8, horizon: 0xffe0f4, sea: 0xffb8e8, cloud: 0xffffff, mountainA: 0x9d2a7a, mountainB: 0xff5aa8, snow: 0xfff0f8 },
  { skyTop: 0x12082e, skyMid: 0x2a1464, horizon: 0x5a3a9d, sea: 0x1e0f45, cloud: 0x9d8aff, mountainA: 0x3d2c7a, mountainB: 0x2a1c5a, snow: 0xd9c8ff },
];
for (const theme of MUSHROOM_THEMES) theme.mushroom = true;

function makeMushroomLevels() {
  // Inside-the-game levels now play like the other swinging levels: way less
  // land (start island, a few small mid islands, finish island), big swings
  // between anchors, up-and-down courses, and the usual gadgets — boost
  // rings, portals, ziplines, wind currents, moon gravity, slow zones,
  // archers, trampolines and coin caches. No walkers, Bonus Blocks or loose
  // coins. (The function keeps its old name on purpose: see the header.)
  return GAME_LEVEL_NAMES.map((name, index) => {
    let seed = 90210 + index * 6151;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const round1 = (v) => Math.round(v * 10) / 10;
    const isFinalLevel = index === GAME_LEVEL_NAMES.length - 1;
    const isExtremeSet = index >= 10;
    const extreme = isExtremeSet ? (index - 10) / (GAME_LEVEL_NAMES.length - 11) : 0;   // 0 → 1
    const difficulty = index < 10 ? 0.25 + (index / 9) * 0.5 : 0.75 + 0.25 * extreme;   // 0.25 -> 1: even the gentle set starts meaningful (way harder than before)          // 0 → 1 overall

    // Course shape: anchor count and spacing like the castle/space sets.
    const count = isFinalLevel ? 62
      : isExtremeSet ? 42 + Math.round(extreme * 16)
        : 30 + index * 2;                                                              // gentle set: 26–44 anchors
    const spacing = 13.2 + difficulty * 3.0;
    const pattern = index % 5;   // 0 rolling waves, 1 climbs UP, 2 drops DOWN, 3 big waves, 4 peak then plunge
    const climbsUp = pattern === 1;
    const dropsDown = pattern === 2;
    const vertical = climbsUp || dropsDown || pattern === 4;
    // Vertical courses really go vertical (the badges must be honest):
    // climbs finish high in the sky, drops START high and finish near the
    // ground, peak-then-plunge courses finish low again.
    const startY = dropsDown ? 38 + Math.round(difficulty * 12) : 0;
    const finishY = climbsUp ? 42 + Math.round(difficulty * 20)
      : dropsDown ? Math.max(2, 6 - Math.round(difficulty * 4))
        : pattern === 4 ? 4 + Math.round(difficulty * 6)
          : Math.round(8 + Math.sin(index * 0.9) * 3 + difficulty * 6);

    const anchors = [];
    let ax = 5;
    for (let i = 0; i < count; i++) {
      if (i > 0) ax += spacing + (rnd() - 0.5) * 3;
      const progress = i / (count - 1);
      const amp = 1.5 + difficulty * 1.0;
      let normalY;
      if (pattern === 0) normalY = 10 + Math.sin(i * 0.7) * 4 * amp + Math.sin(progress * Math.PI) * difficulty * 6;
      else if (pattern === 1) normalY = 10 + progress * (finishY - 8) + Math.sin(i * 0.6) * 1.5 * amp;
      else if (pattern === 2) normalY = (startY + 6) - progress * ((startY + 6) - (finishY + 8)) + Math.sin(i * 0.6) * 1.8 * amp;
      else if (pattern === 3) normalY = 11 + Math.sin(i * 0.45) * 6 * amp + Math.sin(progress * Math.PI) * difficulty * 5;
      else normalY = 11 + Math.sin(progress * Math.PI) * (22 + difficulty * 18) + Math.sin(i * 0.8) * 2.5 * amp;
      normalY += (rnd() - 0.5) * 3;
      const finalBlend = Math.max(0, (progress - 0.82) / 0.18);
      const y = normalY * (1 - finalBlend) + (finishY + 8) * finalBlend;
      const anchor = { x: round1(ax), y: Math.max(7.5, Math.round(y * 2) / 2) };
      // Moving anchors join in from the 3rd level of the set, like the other sets.
      const moveEvery = index < 6 ? 3 : 2;
      if (index >= 1 && i > 3 && i < count - 2 && i % moveEvery === 0) {
        anchor.move = index % 2
          ? { dx: 2.4 + difficulty * 2.2, dy: 0, seconds: Math.max(1.7, 3.2 - difficulty * 1.5), start: i * 0.4 }
          : { dx: 0, dy: 2.0 + difficulty * 1.8, seconds: Math.max(1.9, 3.4 - difficulty * 1.5), start: i * 0.35 };
      }
      anchors.push(anchor);
    }
    const finishLine = anchors[anchors.length - 1].x + 11.5;
    const gateX = round1(finishLine + 20);   // the FINISH sign sits near the far end of the finish island

    // WAY LESS LAND: the start island, a few small mid islands to land on,
    // the odd floating pixel-block stepping stone, and the finish island
    // LAST (buildLevel puts the gate on the last platform).
    const platforms = [{ x: -3, y: startY, w: 12, kind: 'ground' }];   // drop courses start on a high island
    for (let i = 6; i < count - 4; i += 12 + Math.floor(difficulty * 4)) {
      const a = anchors[i];
      platforms.push({ x: round1(a.x + 4), y: Math.max(-2, round1(a.y - 13)), w: 9 + Math.floor(rnd() * 4), kind: 'ground' });
    }
    for (let i = 4; i < count - 5; i += 18) {
      const a = anchors[i];
      platforms.push({ x: round1(a.x + 6), y: Math.max(0, round1(a.y - 9)), w: 6, kind: 'brick' });
    }
    platforms.push({ x: round1(finishLine + 13), y: finishY, w: 26, kind: 'ground' });

    // Trampolines float under the route as a sparse safety net, like other levels.
    const pads = [];
    for (let i = 6; i < anchors.length - 2; i += 9 + Math.floor(difficulty * 5)) {
      pads.push({ x: anchors[i].x + 5, y: Math.max(-2, anchors[i].y - 17), w: 8 });
    }

    // Boost rings from the 4th level on.
    const boosts = [];
    if (index >= 3) {
      for (let i = 6; i < anchors.length - 3; i += 9) {
        boosts.push({ x: anchors[i].x + 6, y: round1((anchors[i].y + anchors[i + 1].y) / 2 - 3), vx: 27 + difficulty * 5, vy: 13 + difficulty * 3, radius: 2.3 });
      }
    }

    // Magic portals from the 5th level on, at swing bottoms ahead of the route.
    const portals = [];
    if (index >= 4) {
      const pairCount = isFinalLevel ? 3 : 1 + Math.floor(difficulty * 1);   // fewer shortcuts = harder
      const spanBase = 3 + Math.floor(difficulty * 2);
      const swingBottom = (a, b) => ({
        x: round1((a.x + b.x) / 2),
        y: Math.max(4, round1((a.y + b.y) / 2 - 6)),
      });
      for (let k = 0; k < pairCount; k++) {
        const enterIdx = Math.floor(3 + k * (count - 10) / pairCount);
        const span = Math.min(spanBase + (k % 2), count - 3 - enterIdx);
        if (span < 2 || enterIdx + span + 1 >= count) continue;
        portals.push({
          a: swingBottom(anchors[enterIdx], anchors[enterIdx + 1]),
          b: swingBottom(anchors[enterIdx + span], anchors[enterIdx + span + 1]),
          radius: 2.8,
        });
      }
    }

    // Golden ziplines: a high cable between two anchors, threaded clear of
    // every portal ring so a ride never teleports halfway.
    const ziplines = [];
    if (index >= 6) {   // every later level tries for a cable; placement retries keep portals clear
      const distToSeg = (px, py, x1, y1, x2, y2) => {
        const dx = x2 - x1, dy = y2 - y1;
        const t = Math.min(1, Math.max(0, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
      };
      const spanBase = 12 + Math.floor(difficulty * 8);
      const preferred = 2 + ((index * 7) % 8);
      let cable = null;
      for (let attempt = 0; attempt < 40 && !cable; attempt++) {
        const startIdx = 2 + ((preferred + attempt * 2) % Math.max(1, count - 16));
        for (const span of [spanBase, spanBase + 2, spanBase - 2, spanBase + 4]) {
          const endIdx = startIdx + span;
          if (endIdx >= count - 2) continue;
          const a = anchors[startIdx], b = anchors[endIdx];
          const start = { x: a.x, y: round1(a.y - 0.5) };
          const end = { x: b.x, y: round1(b.y - 0.5) };
          if (end.y >= start.y - 2) continue;   // cables run downhill
          let clear = true;
          for (const p of portals) {
            for (const pt of [p.a, p.b]) {
              if (distToSeg(pt.x, pt.y, start.x, start.y - 1, end.x, end.y - 1) < 4.2) { clear = false; break; }
            }
            if (!clear) break;
          }
          if (!clear) continue;
          cable = {
            start, end,
            startBaseY: Math.max(-2, round1(start.y - 14)),
            endBaseY: Math.max(-2, round1(end.y - 12)),
            radius: round1(5.6 - difficulty * 0.8),
          };
          break;
        }
      }
      if (cable) ziplines.push(cable);
    }

    // Wind currents lift and push you through stretches of the course.
    const windZones = [];
    if (index >= 8) {
      for (let x = 48, n = 0; x < finishLine - 40; x += 122, n++) {
        const near = anchors[Math.min(anchors.length - 1, Math.max(0, Math.round((x - anchors[0].x) / spacing)))];
        windZones.push({ x, y: Math.max(12, near.y - 1), w: n % 2 ? 17 : 20, h: 30, forceX: 8 + difficulty * 8, forceY: 44 + (n % 3) * 4 });
      }
    }

    // Moon gravity bubbles: floaty stretches where swings hang in the air.
    const moonZones = [];
    if (index >= 7) {
      for (let startIdx = 3; startIdx < count - 4; startIdx += 12) {
        const a = anchors[startIdx], b = anchors[Math.min(count - 1, startIdx + 3)];
        moonZones.push({
          x: round1((a.x + b.x) / 2),
          y: round1((a.y + b.y) / 2 - 3),
          w: round1(38 + difficulty * 8), h: 27,
          scale: difficulty > 0.9 ? 0.21 : index < 16 ? 0.3 : 0.24,
        });
      }
    }

    // Slow-motion zones near the middle stretches of the course.
    const slowZones = [];
    if (index >= 9) {
      const slowCount = isFinalLevel ? 3 : 1 + Math.floor(difficulty * 1);
      for (let k = 0; k < slowCount; k++) {
        const a = anchors[Math.floor((k + 1) * (count - 4) / (slowCount + 1)) + 1];
        if (a) slowZones.push({ x: a.x, y: round1(a.y - 2), w: 26, h: 31, scale: 0.5 });
      }
    }

    // Archers on little towers under the route, from the 5th level on.
    const archers = [];
    if (index >= 2) {
      const archerCount = isFinalLevel ? 10 : 3 + Math.floor(difficulty * 6);
      for (let i = 0; i < archerCount; i++) {
        const a = anchors[2 + Math.floor((i + 1) * (count - 4) / (archerCount + 1))];
        archers.push({
          x: round1(a.x - 2), y: Math.max(-1, round1(a.y - 13)),
          range: round1(29 + difficulty * 7), delay: round1(1.55 - difficulty * 0.55),
          interval: round1(3.4 - difficulty * 1.4), speed: round1(25 + difficulty * 6),
          aimLead: 0.7, direction: i % 4 === 3 ? 1 : -1,
        });
      }
    }

    // Treasure chests float along the swinging route, like other levels.
    const coinCaches = [];
    const cacheCount = isFinalLevel ? 8 : 3 + Math.floor(difficulty * 4);
    for (let i = 0; i < cacheCount; i++) {
      const a = anchors[Math.floor((i + 1) * (anchors.length - 2) / (cacheCount + 1))];
      coinCaches.push({ x: round1(a.x + 3), y: round1(a.y - 7), value: 25 + Math.floor(difficulty * 6) * 5 });
    }

    // Black holes from level 206 on: gravity wells straddling the swing
    // route. Fly past for an orbit, or dive at the core for a slingshot.
    const blackHoles = [];
    if (index >= 5) {
      const holeCount = isFinalLevel ? 3 : index >= 20 && index % 3 === 0 ? 2 : 1;
      for (let k = 0; k < holeCount; k++) {
        let placed = null;
        for (let attempt = 0; attempt < 8 && !placed; attempt++) {
          const frac = (k + 1) / (holeCount + 1);
          const ai = 3 + ((Math.floor(frac * (count - 9)) + attempt * 2) % Math.max(4, count - 8));
          const a2 = anchors[Math.min(count - 5, ai)];
          const cand = { x: round1(a2.x + 2), y: round1(a2.y - 5) };
          let clear = true;
          for (const pp of portals) for (const pt of [pp.a, pp.b]) if (Math.hypot(cand.x - pt.x, cand.y - pt.y) < 11) clear = false;
          if (clear) placed = cand;
        }
        if (!placed) continue;
        blackHoles.push({ x: placed.x, y: placed.y, radius: round1(18 + difficulty * 4), core: 2.1, strength: round1(105 + difficulty * 35) });
      }
    }

    const gold = Math.round(26 + finishLine / 6.2);
    return {
      name,
      bestKey: GAME_WORLD_SAVE_KEYS[index],   // old name, so saved times survive the rename
      tip: isFinalLevel
        ? '👑 THE EVERYTHING FORTRESS! Ziplines, portals, boosts, wind, moon gravity, slow zones, black holes, archers and trampolines — EVERYTHING at once! Beat it and win the KING OF EVERYTHING skin, Crown of Everything hat, Regalia shirt, Pants of Everything, special dance AND the Everything Conquered achievement!'
        : index === 0
          ? '🎮 INSIDE THE GAME! Swing from gold anchor to gold anchor — there is hardly any land now! HOLD to hook, let go to fly, bounce on trampolines, and land on the few islands. Press ↓ to jump! (On touch screens use the JUMP button; on a gamepad use B/X/Y.)'
          : climbsUp
            ? '⬆ CLIMBS UP! This one rises into the sky — swing higher and higher to the finish island at the top!'
            : dropsDown
              ? '⬇ DROPS DOWN! This one starts high and plunges — ride the swings down, and grab a boost ring or portal to skip ahead!'
              : index === 3
                ? 'Tip: fly through a glowing BOOST RING to get a big forward launch across the gaps!'
                : index === 4
                  ? 'NEW: fly into a MAGIC PORTAL ring and pop out of its twin further ahead — it keeps your speed and works both ways! Mind the archers below!'
                  : index === 5
                    ? '🕳️ BLACK HOLE! Its gravity pulls you in — swing past the edge to orbit it, or dive at the core to get slingshot out the other side!'
                    : index === 6
                    ? 'Hold SPACE and swing through the golden ZIPLINE handle to grab on and ride. Let go or press ↓ to jump off early!'
                    : index === 7
                      ? '🌙 MOON GRAVITY zones: gravity is weak inside the purple bubbles, so you float and drift. Swing gently and fly far!'
                      : index === 8
                        ? 'Glowing WIND CURRENTS push you forward and lift you up. Ride a strong gust, then fly out at the top!'
                        : index === 9
                          ? 'Blue SLOW ZONES slow time down — great for aiming past the archers below!'
                          : pattern === 4
                            ? '⬆⬇ UP AND DOWN! Over the big peak, then a glorious plunge back down. Let go at the top of your swing to fly!'
                            : isExtremeSet && difficulty > 0.85
                              ? 'EXTREME MODE! Fast sliders, archers, portals and ziplines everywhere. Keep moving and never stop to think!'
                              : index % 10 === 0
                                ? 'Tip: trampolines bounce you back up if you fall — but the islands are few, so keep swinging!'
                                : undefined,
      mushroom: true,                                    // ← Game World rules in stepPhysics: fast running, sticky landings, solid pipes — PLUS normal jumping and full swinging!
      theme: MUSHROOM_THEMES[index % MUSHROOM_THEMES.length],
      camMinY: 8,
      start: { x: -2, y: startY },
      platforms,
      anchors, pads, boosts, portals, ziplines, windZones, moonZones, slowZones, archers, coinCaches, blackHoles,
      finishGateX: gateX,                                // FINISH sign near the far end of the finish island
      ...(vertical ? { finishPoint: { x: gateX, y: finishY + 1.5 }, finishRadius: 5, vertical: true } : {}),
      ...(isFinalLevel ? { finalMushroom: true } : {}),   // 👑 beating THIS level grants the ultimate rewards
      finishX: gateX,
      finishY,
      coinTimes: { gold, silver: Math.round(gold * 1.35) },
    };
  });
}

LEVELS.push(...makeMushroomLevels());

// ============================================================
// 3. PHYSICS
// ============================================================
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// The stickman's raised hands sit this far below a zipline cable.
const ZIPLINE_DROP = 1.65;

// MAGIC PORTALS (castle levels): two rings linked together. Touch one ring
// and you appear at its twin with your speed kept. The cooldown stops a
// there-and-back teleport loop in the same breath.
const PORTAL_RULES = { radius: 3.1, cooldown: 1.0 };

// A "sim" is the stickman's physical state: where it is, how fast it moves,
// and what it is hanging from.
function createSim(level) {
  return {
    x: level.start.x, y: level.start.y,
    vx: 0, vy: 0,
    hook: -1,          // index of the anchor we hang from (-1 = not hooked)
    rope: 0,           // current rope length
    ropeGoal: 0,       // the length the rope is reeling in to
    taut: false,       // is the rope pulled tight?
    grounded: true,    // standing on the ground? (the stickman starts on the start island)
    portalCooldown: 0,  // seconds until a magic portal ring can teleport us again
    airJumpReady: true, // is the one bonus mid-air jump (↓) available? Landing or grabbing a hook/zipline refills it
    wrap: null,          // wrapping rope: bend point {x, y, pi} where the rope rests on a block, or null
    blackHole: -1, blackHoleCooldowns: (level.blackHoles || []).map(() => 0),
    target: -1,        // the anchor we would grab if we pressed the button now
    lastHook: -1,      // the anchor we let go of most recently
    sinceRelease: 99,  // seconds since we last let go
    t: 0,              // seconds since the level started (moving anchors use it)
    boostCooldowns: (level.boosts || []).map(() => 0), // seconds until each boost ring can fire again
    archerCooldowns: (level.archers || []).map((a) => a.delay ?? ARCHER_RULES.delay),
    arrows: [],        // arrows currently flying: x/y, velocity and remaining life
    arrowHit: false,   // the game loop turns this into the retry screen
    cacheCollected: (level.coinCaches || []).map(() => false),
    coinCollected: (level.coins || []).map(() => false),
    questionHit: (level.questionBlocks || []).map(() => false),
    walkerState: (level.walkers || []).map((w) => ({ x: w.x, dir: w.direction || -1, dead: false, squashedAt: 0 })),
    walkerHit: false,    // bumped a mushroom walker's side: the game loop turns this into a retry
    finished: false,   // stops chests being collected after a win or death
    flightTime: 0,     // seconds of potion flight remaining (0 = normal grappling)
    slowZone: -1,      // which slow-motion zone contains the player (-1 = normal speed)
    timeScale: 1,      // 1 = normal physics speed, lower = slow motion
    windZone: -1,      // which wind current contains the player (-1 = calm air)
    windGust: 1,       // how strong the current is right now (it breathes in and out)
    moonZone: -1,      // which moon-gravity zone contains the player (-1 = normal gravity)
    gravityScale: 1,   // normal gravity × this (set by moon zones in stepPhysics)
    zip: -1,           // index of the zipline being ridden (-1 = not riding)
    zipDistance: 0,    // distance travelled along the cable
    zipSpeed: 0,       // current speed along the cable
    zipCooldown: 0,    // prevents instantly grabbing the handle again after letting go
    events: [],        // things that just happened: 'hook:3', 'boost:1', 'arrow:0', 'cache:2'
  };
}

// Where an anchor is right now, and how fast it is moving. Most anchors stay
// put. One with a "move" slides back and forth around its spot: dx/dy say how
// far, seconds says how long one full there-and-back trip takes.
// The answer is written into "out" so no new objects are created while playing.
function anchorAt(anchor, time, out) {
  const m = anchor.move;
  if (!m) {
    out.x = anchor.x; out.y = anchor.y; out.vx = 0; out.vy = 0;
    return out;
  }
  const turn = (Math.PI * 2) / m.seconds;                  // how fast it goes round its loop
  const angle = time * turn + (m.start || 0);
  out.x = anchor.x + m.dx * Math.sin(angle);
  out.y = anchor.y + m.dy * Math.sin(angle);
  out.vx = m.dx * turn * Math.cos(angle);
  out.vy = m.dy * turn * Math.cos(angle);
  return out;
}
const probe = { x: 0, y: 0, vx: 0, vy: 0 };               // scratch space for findAnchor
const anchorNow = { x: 0, y: 0, vx: 0, vy: 0 };            // scratch space for the anchor we hang from

// Which anchor should the hook go to? The closest one, with a penalty for
// anchors that are behind us or below us.
function findAnchor(sim, level) {
  let best = -1, bestScore = Infinity;
  for (let i = 0; i < level.anchors.length; i++) {
    const a = anchorAt(level.anchors[i], sim.t, probe);
    const dx = a.x - sim.x, dy = a.y - sim.y;
    const d = Math.hypot(dx, dy);
    if (d > SETTINGS.hookRange || d < 1.5) continue;
    if (i === sim.lastHook && sim.sinceRelease < SETTINGS.rehookDelay) continue; // just let go of this one
    let score = d;
    if (dx < -1) score += 8;
    if (dy < -1) score += 4;
    if (score < bestScore) { bestScore = score; best = i; }
  }
  return best;
}

// Move along a zipline without gravity. Releasing the button jumps off early;
// reaching the bottom automatically launches the stickman towards the finish.
function stepZipline(sim, zipline, input, dt) {
  const dx = zipline.end.x - zipline.start.x, dy = zipline.end.y - zipline.start.y;
  const length = Math.hypot(dx, dy);
  if (!input.hold) {
    sim.zip = -1;
    sim.zipCooldown = 0.55;
    sim.sinceRelease = 0;
    sim.vx *= SETTINGS.releaseBoost;
    sim.vy *= SETTINGS.releaseBoost;
    sim.events.push('release');
    return false;                                            // normal flying physics takes over this step
  }
  sim.zipSpeed = Math.min(SETTINGS.maxSpeed, sim.zipSpeed + 16 * dt);
  sim.zipDistance = Math.min(length, sim.zipDistance + sim.zipSpeed * dt);
  const t = sim.zipDistance / length;
  sim.x = zipline.start.x + dx * t;
  sim.y = zipline.start.y + dy * t - ZIPLINE_DROP;
  sim.vx = dx / length * sim.zipSpeed;
  sim.vy = dy / length * sim.zipSpeed;
  sim.grounded = false;
  sim.target = -1;
  if (sim.zipDistance >= length) {
    sim.zip = -1;
    sim.zipCooldown = 0.8;
    sim.vy += 7;                                             // a little upward kick makes the final launch exciting
    sim.events.push('zipline-end');
  }
  return true;
}

// Touching a treasure chest opens it once per attempt. The game loop turns the
// event into real shop coins; restarting resets every chest on the course.
function stepCoinCaches(sim, level) {
  if (sim.finished) return;
  const caches = level.coinCaches || [];
  for (let i = 0; i < caches.length; i++) {
    if (sim.cacheCollected[i]) continue;
    const cache = caches[i];
    const radius = cache.radius || COIN_CACHE_RULES.radius;
    if (Math.hypot(sim.x - cache.x, sim.y + 0.65 - (cache.y + 0.8)) > radius) continue;
    sim.cacheCollected[i] = true;
    sim.events.push('cache:' + i);
  }
}

// Mushroom walkers ("grumblyshrooms") patrol back and forth on their platform.
// Stomp one on the cap to squash it and bounce; touching its side is a fail.
function stepWalkerPatrol(sim, level, dt) {
  const walkers = level.walkers || [];
  for (let i = 0; i < walkers.length; i++) {
    const w = walkers[i], st = sim.walkerState[i];
    if (!st || st.dead) continue;
    const speed = w.speed || 3.2, range = w.range || 6;
    st.x += st.dir * speed * dt;
    if (st.x > w.x + range) { st.x = w.x + range; st.dir = -1; }
    if (st.x < w.x - range) { st.x = w.x - range; st.dir = 1; }
  }
}
function stepWalkers(sim, level, input, prevY, dt) {
  if (sim.walkerHit || sim.finished) return;
  const walkers = level.walkers || [];
  for (let i = 0; i < walkers.length; i++) {
    const w = walkers[i], st = sim.walkerState[i];
    if (!st || st.dead) continue;
    if (Math.abs(sim.x - st.x) > 1.3) continue;
    const top = (w.y || 0) + 1.25;                 // top of the mushroom cap
    if (sim.y >= top || sim.y + 1.8 <= (w.y || 0)) continue;   // feet above the cap, or fully below its feet
    const fallingOnto = sim.vy < 1 && prevY >= top - 0.75 && sim.y >= top - 0.75;
    if (fallingOnto) {
      st.dead = true;
      st.squashedAt = sim.t;
      sim.vy = input.hold ? 18 : 14;               // bounce — holding the hook button bounces higher
      sim.grounded = false;
      if (sim.hook >= 0) { sim.lastHook = sim.hook; sim.sinceRelease = 0; sim.hook = -1; sim.taut = false; }
      if (sim.zip >= 0) { sim.zip = -1; sim.zipCooldown = 0.55; }
      sim.events.push('stomp:' + i);
    } else {
      sim.walkerHit = true;
      sim.events.push('walker-hit');
      return;
    }
  }
}

// Loose coins twinkle along the route; flying through one collects it.
function stepCoins(sim, level) {
  if (sim.finished) return;
  const coins = level.coins || [];
  for (let i = 0; i < coins.length; i++) {
    if (sim.coinCollected[i]) continue;
    const c = coins[i];
    if (Math.hypot(sim.x - c.x, sim.y + 0.65 - c.y) > (c.radius || 1.7)) continue;
    sim.coinCollected[i] = true;
    sim.events.push('coin:' + i);
  }
}

// Headbutt a ? block from below: your head (feet + 1.8) crosses its underside
// while you are rising. It bonks you back down and pays out coins.
function stepQuestionBlocks(sim, level, prevY) {
  if (sim.finished) return;
  const blocks = level.questionBlocks || [];
  const headPrev = prevY + 1.8, headNow = sim.y + 1.8;
  for (let i = 0; i < blocks.length; i++) {
    if (sim.questionHit[i]) continue;
    const b = blocks[i];
    const halfW = (b.w || 2.3) / 2 + 0.35, bottom = b.y - (b.h || 2.3) / 2;
    if (sim.vy <= 0 || Math.abs(sim.x - b.x) > halfW) continue;
    if (headPrev > bottom + 0.5 || headNow < bottom) continue;
    sim.questionHit[i] = true;
    sim.vy = -3.5;
    sim.events.push('question:' + i);
  }
}

// Archers only count down while their target is in front of them and in range.
// That gives the player a short, visible draw animation whenever they enter range.
function stepArchers(sim, level, dt) {
  if (sim.arrowHit) return;
  const archers = level.archers || [];
  for (let i = 0; i < archers.length; i++) {
    const a = archers[i];
    const direction = a.direction ?? -1;                  // -1 shoots left, +1 shoots right
    const dx = sim.x - a.x;
    const dy = sim.y + 0.65 - (a.y + ARCHER_RULES.muzzleHeight);
    const range = a.range || ARCHER_RULES.range;
    const inFront = direction === 0 || dx * direction >= 2;
    if (!inFront || Math.hypot(dx, dy) > range) continue;

    sim.archerCooldowns[i] -= dt;
    if (sim.archerCooldowns[i] > 0) continue;
    const startX = a.x + (direction || -1) * 0.7;
    const startY = a.y + ARCHER_RULES.muzzleHeight;
    const speed = a.speed || ARCHER_RULES.arrowSpeed;
    const aimLead = a.aimLead ?? ARCHER_RULES.aimLead;
    // Lead the target instead of always aiming at where it used to be. Two small
    // passes improve the flight-time estimate without making the shot perfect:
    // swinging, steering, or dropping can still make the archer miss.
    let flightTime = Math.hypot(sim.x - startX, sim.y + 0.65 - startY) / speed;
    let targetX = sim.x, targetY = sim.y + 0.65;
    for (let pass = 0; pass < 2; pass++) {
      targetX = sim.x + sim.vx * flightTime * aimLead;
      targetY = sim.y + 0.65 + sim.vy * flightTime * aimLead
        + 0.5 * ARCHER_RULES.arrowGravity * flightTime * flightTime;
      flightTime = Math.hypot(targetX - startX, targetY - startY) / speed;
    }
    const angle = Math.atan2(targetY - startY, targetX - startX);
    sim.arrows.push({
      x: startX, y: startY,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: a.arrowLife || ARCHER_RULES.arrowLife,
    });
    sim.archerCooldowns[i] = (a.interval || ARCHER_RULES.interval) * ARCHER_RULES.reloadMultiplier;
    sim.events.push('arrow:' + i);
  }

  // Test the whole small segment travelled this step, not just the endpoint.
  // This stops a quick arrow from jumping through the player between steps.
  const targetX = sim.x, targetY = sim.y + 0.65;
  const hitRadiusSquared = ARCHER_RULES.hitRadius * ARCHER_RULES.hitRadius;
  for (let i = sim.arrows.length - 1; i >= 0; i--) {
    const arrow = sim.arrows[i];
    const oldX = arrow.x, oldY = arrow.y;
    arrow.life -= dt;
    arrow.vy -= ARCHER_RULES.arrowGravity * dt;
    arrow.x += arrow.vx * dt;
    arrow.y += arrow.vy * dt;
    if (arrow.life <= 0) { sim.arrows.splice(i, 1); continue; }

    const sx = arrow.x - oldX, sy = arrow.y - oldY;
    const lengthSquared = sx * sx + sy * sy;
    const along = lengthSquared > 0
      ? clamp(((targetX - oldX) * sx + (targetY - oldY) * sy) / lengthSquared, 0, 1)
      : 0;
    const closestX = oldX + sx * along, closestY = oldY + sy * along;
    const hitX = targetX - closestX, hitY = targetY - closestY;
    if (hitX * hitX + hitY * hitY > hitRadiusSquared) continue;
    sim.arrows.splice(i, 1);
    sim.arrowHit = true;
    sim.events.push('arrow-hit');
    return;
  }
}

// --- Wrapping rope helpers ---
// Platforms are one-way floors for the player, but for the ROPE they are
// solid blocks: if the straight line from anchor to player cuts through a
// block while the rope is taut, the rope catches the block's nearest
// corner and bends there. You then swing around the corner (the rope
// unwraps itself when your straight line clears the block again).
function ropeRect(p) {
  if (p.kind === 'pipe') return { x1: p.x - 2.2, x2: p.x + 2.2, y1: p.baseY ?? p.y - 4, y2: p.y };
  if (p.kind === 'brick') return { x1: p.x - p.w / 2, x2: p.x + p.w / 2, y1: p.y - 1.5, y2: p.y };
  if (p.kind === 'block') return { x1: p.x - p.w / 2, x2: p.x + p.w / 2, y1: p.y - 1.15, y2: p.y };
  return { x1: p.x - p.w / 2, x2: p.x + p.w / 2, y1: p.y - 1.7, y2: p.y };   // island: grass + dirt block
}

// Does the segment pass through the rect's interior (shrunk a touch so that
// running exactly along an edge or into a corner does not count)?
function segCrossesRect(x1, y1, x2, y2, r) {
  const rx1 = r.x1 + 0.03, rx2 = r.x2 - 0.03, ry1 = r.y1 + 0.03, ry2 = r.y2 - 0.03;
  if (rx2 <= rx1 || ry2 <= ry1) return false;
  let tmin = 0, tmax = 1;
  const dx = x2 - x1, dy = y2 - y1;
  if (Math.abs(dx) < 1e-9) { if (x1 < rx1 || x1 > rx2) return false; }
  else {
    let ta = (rx1 - x1) / dx, tb = (rx2 - x1) / dx;
    if (ta > tb) { const t = ta; ta = tb; tb = t; }
    tmin = Math.max(tmin, ta); tmax = Math.min(tmax, tb);
    if (tmin >= tmax) return false;
  }
  if (Math.abs(dy) < 1e-9) { if (y1 < ry1 || y1 > ry2) return false; }
  else {
    let ta = (ry1 - y1) / dy, tb = (ry2 - y1) / dy;
    if (ta > tb) { const t = ta; ta = tb; tb = t; }
    tmin = Math.max(tmin, ta); tmax = Math.min(tmax, tb);
    if (tmin >= tmax) return false;
  }
  return true;
}

// The rope's bend point (or null when the rope runs straight).
// Persistent: once the rope catches a corner it stays there until the
// straight anchor->player line clears that block again (the rope unwraps
// itself as you swing back around the corner). A corner is only caught
// when the rope is already taut in a straight line, so the bend engages
// with barely any snap: by then you are right at the corner. sim.wrap
// keeps {pi, x, y} of the corner being used this step.
function ropeWrapPivot(sim, level, a) {
  const rects = level.platforms.map(ropeRect);
  const segClear = (x1, y1, x2, y2) => {
    for (const r of rects) if (segCrossesRect(x1, y1, x2, y2, r)) return false;
    return true;
  };
  if (sim.wrap) {
    const wr = rects[sim.wrap.pi];
    const stillCrosses = wr && segCrossesRect(a.x, a.y, sim.x, sim.y, wr);
    const bendStillClear = wr && segClear(a.x, a.y, sim.wrap.x, sim.wrap.y);
    if (!wr || !stillCrosses || !bendStillClear) sim.wrap = null;
  }
  if (!sim.wrap) {
    const straight = Math.hypot(sim.x - a.x, sim.y - a.y);
    if (straight >= sim.rope - 0.05) {   // only behind a taut rope: no sudden yanks
      let best = null, bestLen = Infinity;
      for (let pi = 0; pi < rects.length; pi++) {
        const r = rects[pi];
        if (!segCrossesRect(a.x, a.y, sim.x, sim.y, r)) continue;
        for (const [cx, cy] of [[r.x1, r.y2], [r.x2, r.y2], [r.x1, r.y1], [r.x2, r.y1]]) {
          const path = Math.hypot(cx - a.x, cy - a.y) + Math.hypot(sim.x - cx, sim.y - cy);
          if (path >= bestLen || path > sim.rope + 4) continue;
          if (!segClear(a.x, a.y, cx, cy)) continue;
          if (!segClear(cx, cy, sim.x, sim.y)) continue;
          best = { pi, x: cx, y: cy };
          bestLen = path;
        }
      }
      if (best) sim.wrap = best;
    }
  }
  return sim.wrap;
}

// --- Black holes: gravity wells ---
// Inside the influence radius, pull towards the centre (stronger nearer it).
// Returns the nearest hole index the player is inside, or -1. dt may be 0
// to only measure/affect nothing (still reports the nearest hole).
function blackHolePull(sim, level, dt) {
  const holes = level.blackHoles || [];
  let nearest = -1, best = Infinity;
  const cx = sim.x, cy = sim.y + 0.65;   // pull the player's middle, like portals
  for (let i = 0; i < holes.length; i++) {
    const h = holes[i];
    const dx = h.x - cx, dy = h.y - cy;
    const d = Math.hypot(dx, dy);
    if (d < (h.radius || 18) && d < best) { best = d; nearest = i; }
    if (dt > 0 && d < (h.radius || 18) && d > 0.05) {
      const fall = Math.pow(Math.max(0, 1 - d / (h.radius || 18)), 1.5);
      const pull = (h.strength || 110) * fall;
      sim.vx += (dx / d) * pull * dt;
      sim.vy += (dy / d) * pull * dt;
    }
  }
  return nearest;
}

// Touch a portal ring and pop out of its twin. Returns true if it teleported.
// Any hook or zipline is let go (a rope to a far-away anchor would yank you
// straight back), but your velocity is kept exactly as it was.
function stepPortals(sim, level) {
  if (sim.portalCooldown > 0) return false;
  const pairs = level.portals || [];
  for (let i = 0; i < pairs.length; i++) {
    const ends = [[pairs[i].a, pairs[i].b], [pairs[i].b, pairs[i].a]];   // portals work both ways
    for (const [from, to] of ends) {
      const radius = from.radius || pairs[i].radius || PORTAL_RULES.radius;
      if (Math.hypot(sim.x - from.x, sim.y + 0.65 - from.y) > radius) continue;
      sim.x = to.x;
      sim.y = to.y - 0.65;                     // our middle (y + 0.65) lands on the twin ring's middle
      if (sim.hook >= 0) {
        sim.lastHook = sim.hook;
        sim.sinceRelease = 0;
        sim.hook = -1;
        sim.taut = false;
      }
      if (sim.zip >= 0) {
        sim.zip = -1;
        sim.zipCooldown = 0.55;
      }
      sim.grounded = false;
      sim.portalCooldown = PORTAL_RULES.cooldown;
      sim.events.push('portal:' + i);
      return true;
    }
  }
  return false;
}

// Move the stickman forward in time by dt seconds.
// input.hold = is the hook button held down?   input.move = -1 (left), 0, or +1 (right)
// input.jumpPressed = did the jump key (↓) just go down since the last step? (optional)
function stepPhysics(sim, level, input, dt) {
  const S = SETTINGS;
  sim.t += dt;
  sim.sinceRelease += dt;
  sim.zipCooldown = Math.max(0, sim.zipCooldown - dt);
  sim.portalCooldown = Math.max(0, (sim.portalCooldown || 0) - dt);
  // A jump press is used up by the first physics step that sees it, so one
  // tap of ↓ cannot jump twice when several steps run in one picture.
  const jumpPressed = Boolean(input.jumpPressed);
  if (input.jumpPressed) input.jumpPressed = false;

  // 🍄 MUSHROOM WORLD levels are part of the main adventure now: they keep
  // their fast running, sticky landings and solid pipes (`mushroomRules`),
  // and jumping is back to normal — a ground jump plus the one bonus
  // mid-air jump, like everywhere else. They ALSO have grappling hooks —
  // run, jump and swing all in the same breath. Old jumpOnly levels (maker templates)
  // still get the no-hook rules. Jump controls are identical everywhere:
  // ↓ / on-screen JUMP / gamepad jump button jumps; SPACE / mouse / touch
  // hold grabs hooks (and, in jumpOnly templates only, a fresh hold jumps).
  const jumpOnly = Boolean(level.jumpOnly);
  const mushroomRules = jumpOnly || Boolean(level.mushroom);
  if (jumpOnly) sim.flightTime = 0;
  // Jump is the SAME in every level now: ↓ (or the on-screen/gamepad jump
  // button) jumps, and SPACE/mouse/touch hold grabs hooks. The only place a
  // fresh hold counts as a jump is the old jumpOnly maker templates, which
  // have no hooks at all.
  const holdJump = jumpOnly && input.hold && !sim._holdWasDown;
  sim._holdWasDown = Boolean(input.hold);
  const jumpWasPressed = jumpPressed || holdJump;

  // --- Wind currents (snow levels): rectangles that push and lift the player.
  // The strength breathes in and out like a gust, so timing matters: ride a
  // strong gust up, then fly out at the top. Ziplines ignore the wind (you hold on!).
  const windIndex = windZoneAt(level, sim.x, sim.y);
  if (windIndex !== sim.windZone) {
    sim.windZone = windIndex;
    sim.events.push(windIndex >= 0 ? 'wind-enter' : 'wind-exit');
  }
  // 🌙 Moon gravity: inside a moon zone gravity is only a fraction of normal,
  // so swings float wide and slow and jumps hang in the air.
  const moonIndex = moonZoneAt(level, sim.x, sim.y);
  if (moonIndex !== sim.moonZone) {
    sim.moonZone = moonIndex;
    sim.events.push(moonIndex >= 0 ? 'moon-enter' : 'moon-exit');
  }
  sim.gravityScale = moonIndex >= 0 ? (level.moonZones[moonIndex].scale ?? S.moonGravity) : 1;
  const windZone = windIndex >= 0 ? (level.windZones || [])[windIndex] : null;
  sim.windGust = windZone ? 0.75 + 0.35 * Math.sin(sim.t * 1.7 + windZone.x) : 1;

  // --- Flight potion: automatic forward flight, or backward flight with A / Left ---
  if (sim.flightTime > 0 && !jumpOnly) {
    sim.hook = -1;
    sim.zip = -1;
    sim.taut = false;
    sim.target = -1;
    sim.grounded = false;
    const targetVx = input.move < 0 ? -16 : 16 + input.move * 10;
    const targetVy = input.hold ? 14 : -4;
    sim.vx += (targetVx - sim.vx) * (1 - Math.exp(-4 * dt));
    sim.vy += (targetVy - sim.vy) * (1 - Math.exp(-5 * dt));
    if (windZone) {                                  // even potion flight gets swept along
      sim.vx += windZone.forceX * sim.windGust * dt;
      sim.vy += windZone.forceY * sim.windGust * dt;
    }
    sim.blackHole = blackHolePull(sim, level, dt);   // gravity wells tug even potion flight
    sim.x += sim.vx * dt;
    sim.y += sim.vy * dt;
    sim.flightTime = Math.max(0, sim.flightTime - dt);
    stepPortals(sim, level);
    stepWalkerPatrol(sim, level, dt);
    stepCoins(sim, level);
    stepCoinCaches(sim, level);
    stepArchers(sim, level, dt);
    if (sim.flightTime === 0) sim.events.push('flight-end');
    return;
  }

  // --- Ziplines: grab a nearby golden handle, ride, or jump off ---
  let jumped = false;
  if (sim.zip >= 0 && jumpPressed) {
    // ↓ jumps off the cable: let go, keep your speed along it, and fly up.
    sim.zip = -1;
    sim.zipCooldown = 0.55;
    sim.sinceRelease = 0;
    sim.vx *= S.releaseBoost;
    sim.vy = Math.max(sim.vy * S.releaseBoost, S.jumpSpeed);
    sim.events.push('jump');
    jumped = true;
  } else if (sim.zip >= 0) {
    if (stepZipline(sim, level.ziplines[sim.zip], input, dt)) {
      stepPortals(sim, level);
      stepWalkerPatrol(sim, level, dt);
      stepCoins(sim, level);
      stepCoinCaches(sim, level);                          // treasure can be collected from the cable
      stepArchers(sim, level, dt);                         // arrows keep flying during a cable ride
      return;
    }
  } else if (!jumpOnly && input.hold && sim.zipCooldown <= 0) {
    const ziplines = level.ziplines || [];
    for (let i = 0; i < ziplines.length; i++) {
      const z = ziplines[i];
      if (Math.hypot(sim.x - z.start.x, sim.y - (z.start.y - ZIPLINE_DROP)) > (z.radius || 4.5)) continue;
      const dx = z.end.x - z.start.x, dy = z.end.y - z.start.y;
      const length = Math.hypot(dx, dy);
      sim.zip = i;
      sim.zipDistance = 0;
      sim.zipSpeed = clamp((sim.vx * dx + sim.vy * dy) / length, 22, S.maxSpeed);
      sim.hook = -1;
      sim.taut = false;
      sim.lastHook = -1;
      sim.airJumpReady = true;   // grabbing the cable refills the mid-air jump
      sim.events.push('zipline:' + i);
      stepZipline(sim, z, input, dt);
      stepPortals(sim, level);
      stepWalkerPatrol(sim, level, dt);
      stepCoins(sim, level);
      stepCoinCaches(sim, level);
      stepArchers(sim, level, dt);
      return;
    }
  }
  sim.target = !jumpOnly && sim.hook < 0 ? findAnchor(sim, level) : -1;   // no hook target in Game World

  // --- Hook on, let go, or jump off with ↓ ---
  if (!jumpOnly && jumpPressed && !jumped && sim.hook >= 0) {
    // ↓ while swinging: let go and jump. Your swing speed stays, plus an upward kick.
    sim.lastHook = sim.hook;
    sim.sinceRelease = 0;
    sim.hook = -1;
    sim.taut = false;
    sim.vx *= S.releaseBoost;
    sim.vy = Math.max(sim.vy * S.releaseBoost, S.jumpSpeed);
    sim.events.push('jump');
    jumped = true;
  } else if (!jumpOnly && sim.hook >= 0 && !input.hold) {
    sim.lastHook = sim.hook;
    sim.sinceRelease = 0;
    sim.hook = -1;
    sim.taut = false;
    sim.vx *= S.releaseBoost;
    sim.vy *= S.releaseBoost;
    sim.events.push('release');
  } else if (!jumpOnly && sim.hook < 0 && !jumped && input.hold && sim.target >= 0) {
    const a = anchorAt(level.anchors[sim.target], sim.t, anchorNow);
    const d = Math.hypot(a.x - sim.x, a.y - sim.y);
    sim.hook = sim.target;
    sim.wrap = null;
    sim.rope = d;
    sim.ropeGoal = clamp(d * S.reelFraction, S.ropeMin, S.ropeMax);
    // Standing on the ground? Then reel in far enough to lift the stickman off it.
    if (sim.grounded) sim.ropeGoal = Math.min(sim.ropeGoal, Math.max(S.ropeMin, a.y - sim.y - 0.5));
    sim.taut = false;
    sim.airJumpReady = true;   // grabbing a hook refills the mid-air jump
    sim.events.push('hook:' + sim.hook);
  }

  // --- Jump (↓): on the ground, or the one bonus jump in mid-air ---
  // Jumping off a hook or zipline above already used this press. The mid-air
  // jump comes back on landing or on a new grab, so tapping ↓ forever
  // cannot make the stickman fly.
  if (jumpWasPressed && !jumped) {
    if (sim.grounded) {
      sim.vy = S.jumpSpeed;
      sim.grounded = false;
      sim.events.push('jump');
    } else if (!jumpOnly && sim.airJumpReady !== false) {   // normal jump everywhere now: ground jump + one bonus mid-air jump (refills on landing or a new grab)
      sim.airJumpReady = false;
      sim.vy = S.airJumpSpeed;
      sim.events.push('jump');
    }
  }

  // --- Forces ---
  const wasGrounded = sim.grounded;
  if (!sim.grounded) sim.vy -= S.gravity * (sim.gravityScale || 1) * dt;   // moon zones scale this down
  if (windZone && !sim.grounded) {                   // the current lifts and pushes airborne players
    sim.vx += windZone.forceX * sim.windGust * dt;
    sim.vy += windZone.forceY * sim.windGust * dt;
  }
  sim.blackHole = sim.grounded ? -1 : blackHolePull(sim, level, dt);   // black holes pull airborne players

  if (sim.grounded) {
    const targetVx = input.move * (mushroomRules ? S.gameRunSpeed : S.runSpeed);
    if (mushroomRules) {
      // Game World levels are swinging courses now: landing on an island
      // with swing/boost speed must not snap it away instantly. Bleed the
      // extra speed off smoothly (fast when speeding up or turning,
      // gentle when running faster than the run cap or rolling to a stop).
      let rate = 14;
      if (targetVx === 0) rate = 5;
      else if (Math.sign(sim.vx) === Math.sign(targetVx) && Math.abs(sim.vx) > Math.abs(targetVx)) rate = 3.5;
      else if (Math.sign(sim.vx) !== Math.sign(targetVx)) rate = 10;
      sim.vx += (targetVx - sim.vx) * (1 - Math.exp(-rate * dt));
    } else {
      sim.vx = targetVx;
    }
  } else if (sim.hook >= 0 && sim.taut) {
    // Swinging: push along the arc (around the bend point when the rope wraps a block).
    const a = anchorAt(level.anchors[sim.hook], sim.t, anchorNow);
    const px = sim.wrap ? sim.wrap.x : a.x, py = sim.wrap ? sim.wrap.y : a.y;
    const dx = sim.x - px, dy = sim.y - py, d = Math.hypot(dx, dy) || 1;
    const tx = -dy / d, ty = dx / d;                      // direction along the arc
    const push = input.move * S.pumpAccel * tx;           // a sideways push only works where the arc runs sideways
    sim.vx += tx * push * dt;
    sim.vy += ty * push * dt;
  } else {
    const airPush = mushroomRules ? S.gameAirAccel : S.airAccel;
    sim.vx += input.move * airPush * dt; // flying/jumping: a little steering
    // Only the old jumpOnly maker templates cap air speed (they have no
    // hooks). Game World levels used to cap horizontal speed 2 seconds
    // after a swing release — players felt that as randomly losing all
    // their momentum mid-flight (it also fired during slack-rope moments
    // of a swing, since grabbing does not reset sinceRelease). Removed:
    // momentum now lasts until you land, slow-mo/portal/etc. ends, or the
    // global speed limit applies — same as every other level.
    if (jumpOnly) sim.vx = clamp(sim.vx, -S.gameRunSpeed, S.gameRunSpeed);
  }

  // --- Move ---
  const prevX = sim.x;
  const prevY = sim.y;
  sim.x += sim.vx * dt;
  sim.y += sim.vy * dt;

  // --- Rope: it can pull but never push, and it never stretches ---
  // Wrapping: if the straight line to the anchor cuts through a block, the
  // rope bends where it first touches the block and the swing pivot moves
  // to that contact point (length anchor->bend is spent rope, so the swing
  // radius is what is left). The bend slides along edges and corners and
  // unwraps itself when the line clears the block again.
  if (sim.hook >= 0) {
    const a = anchorAt(level.anchors[sim.hook], sim.t, anchorNow);
    if (sim.rope > sim.ropeGoal) sim.rope = Math.max(sim.ropeGoal, sim.rope - S.reelSpeed * dt);
    sim.wrap = ropeWrapPivot(sim, level, a);
    let px = a.x, py = a.y, pvx = a.vx, pvy = a.vy, radius = sim.rope;
    if (sim.wrap) {
      px = sim.wrap.x; py = sim.wrap.y; pvx = 0; pvy = 0;
      radius = Math.max(0.5, sim.rope - Math.hypot(px - a.x, py - a.y));
    }
    const dx = sim.x - px, dy = sim.y - py, d = Math.hypot(dx, dy);
    if (d > radius) {
      const nx = dx / d, ny = dy / d;                     // unit vector from the pivot to the stickman
      sim.x = px + nx * radius;                        // pull the stickman back onto the circle
      sim.y = py + ny * radius;
      // Speed directly away from the pivot, compared with the pivot's own movement.
      const rvx = sim.vx - pvx, rvy = sim.vy - pvy;
      const outward = rvx * nx + rvy * ny;
      if (outward > 0) {
        const before = Math.hypot(rvx, rvy);
        sim.vx -= outward * nx;
        sim.vy -= outward * ny;
        if (!sim.taut) {
          // The rope just snapped tight: turn most of the speed into swing speed.
          const after = Math.hypot(sim.vx - pvx, sim.vy - pvy);
          if (after > 0.25 * before) {
            const k = before * S.catchKeep / after;
            sim.vx = pvx + (sim.vx - pvx) * k;
            sim.vy = pvy + (sim.vy - pvy) * k;
          }
          sim.events.push('catch');
        }
      }
      sim.taut = true;
    } else {
      sim.taut = false;
    }
  }

  // --- Platforms: you can stand on top, but you can also fly up through them from below ---
  sim.grounded = false;
  if (sim.vy <= 0) {
    for (const p of level.platforms) {
      const over = sim.x > p.x - p.w / 2 && sim.x < p.x + p.w / 2;
      if (over && prevY >= p.y - 0.001 && sim.y <= p.y) {
        sim.y = p.y;
        if (sim.vy < -10 && !mushroomRules) {            // hit hard: bounce a little (Mushroom landings stick — no surprise hop)
          sim.vy = -sim.vy * S.landBounce;
          sim.vx *= 0.85;
        } else {
          sim.vy = 0;
        }
        sim.grounded = sim.vy === 0;
        if (sim.grounded) sim.airJumpReady = true;   // landing refills the mid-air jump
        if (!wasGrounded) sim.events.push('land');
        break;
      }
    }
  }

  // --- Pipes are solid from the side in Mushroom World: run into one and you
  // stop (jump on top instead). Only pushed out if we were below the top
  // last step too, so landing on top from a jump still works normally.
  if (mushroomRules) {
    for (const p of level.platforms) {
      if (p.kind !== 'pipe' || prevY >= p.y || sim.y >= p.y - 0.01) continue;
      if (Math.abs(sim.x - p.x) >= 2.3) continue;
      sim.x = prevX <= p.x ? p.x - 2.3 : p.x + 2.3;   // stop at the pipe's side (speed kept, so a jump still carries you up and over)
    }
  }

  // --- Magic portals: touch a ring, pop out of its twin (speed kept) ---
  stepPortals(sim, level);

  // --- Trampolines ---
  if (sim.vy < 0) {
    for (let i = 0; i < level.pads.length; i++) {
      const pad = level.pads[i];
      if (Math.abs(sim.x - pad.x) < pad.w / 2 && prevY >= pad.y && sim.y <= pad.y) {
        sim.vy = S.padBounce;
        sim.events.push('bounce:' + i);
      }
    }
  }

  // --- Boost rings ---
  // Touching a cyan ring gives an immediate launch. A short cooldown stops a
  // ring from firing over and over while the player is still inside it.
  const boosts = level.boosts || [];
  for (let i = 0; i < boosts.length; i++) {
    sim.boostCooldowns[i] = Math.max(0, sim.boostCooldowns[i] - dt);
    const b = boosts[i];
    if (sim.boostCooldowns[i] > 0 || Math.hypot(sim.x - b.x, sim.y - b.y) > (b.radius || 2.1)) continue;
    sim.vx = Math.max(sim.vx, b.vx || 30);
    sim.vy = Math.max(sim.vy, b.vy || 10);
    sim.boostCooldowns[i] = 0.8;
    sim.events.push('boost:' + i);
  }

  // --- Black hole cores: hit the singularity and get slingshot out ---
  const holes = level.blackHoles || [];
  for (let i = 0; i < holes.length; i++) {
    sim.blackHoleCooldowns[i] = Math.max(0, (sim.blackHoleCooldowns[i] || 0) - dt);
    const h = holes[i];
    const dx = sim.x - h.x, dy = (sim.y + 0.65) - h.y;
    const d = Math.hypot(dx, dy);
    if (sim.blackHoleCooldowns[i] > 0 || d >= (h.core || 2.1)) continue;
    let nx = 1, ny = 0;
    if (d > 0.05) { nx = dx / d; ny = dy / d; }
    const outward = sim.vx * nx + sim.vy * ny;   // already flying back out: don't bounce twice
    if (outward >= 0 && d > 0.05) continue;
    // Reflect across the tangent at the contact point, boosted to slingshot speed.
    sim.vx -= 2 * outward * nx;
    sim.vy -= 2 * outward * ny;
    const sp = Math.hypot(sim.vx, sim.vy);
    const want = Math.max(sp, 34);
    if (sp > 0.01) { sim.vx = sim.vx / sp * want; sim.vy = sim.vy / sp * want; }
    else { sim.vx = nx * want; sim.vy = ny * want; }
    if (sim.hook >= 0) { sim.lastHook = sim.hook; sim.sinceRelease = 0; sim.hook = -1; sim.taut = false; sim.wrap = null; }
    if (sim.zip >= 0) { sim.zip = -1; sim.zipCooldown = 0.55; }
    sim.grounded = false;
    sim.airJumpReady = true;
    sim.blackHoleCooldowns[i] = 0.5;
    sim.events.push('blackhole:' + i);
  }

  // --- Mushroom walkers, loose coins, ? blocks, coin caches, archers ---
  stepWalkerPatrol(sim, level, dt);
  stepCoins(sim, level);
  stepQuestionBlocks(sim, level, prevY);
  stepWalkers(sim, level, input, prevY, dt);
  stepCoinCaches(sim, level);
  stepArchers(sim, level, dt);

  // --- Speed limit ---
  const speed = Math.hypot(sim.vx, sim.vy);
  if (speed > S.maxSpeed) {
    const k = S.maxSpeed / speed;
    sim.vx *= k;
    sim.vy *= k;
  }
}

// A slow zone is a rectangle: x/y is its middle and w/h is its size.
function slowZoneAt(level, x, y) {
  const zones = level.slowZones || [];
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (Math.abs(x - z.x) <= z.w / 2 && Math.abs(y - z.y) <= z.h / 2) return i;
  }
  return -1;
}

// A wind current is a rectangle too: x/y is its middle, w/h its size, and
// forceX/forceY say how hard it pushes rightwards and upwards.
function moonZoneAt(level, x, y) {
  const zones = level.moonZones || [];
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (Math.abs(x - z.x) <= z.w / 2 && Math.abs(y - z.y) <= z.h / 2) return i;
  }
  return -1;
}

function windZoneAt(level, x, y) {
  const zones = level.windZones || [];
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (Math.abs(x - z.x) <= z.w / 2 && Math.abs(y - z.y) <= z.h / 2) return i;
  }
  return -1;
}

// Only the level simulation slows down. The game loop still adds real time to
// the speed-run clock, so waiting in a slow zone cannot improve a best time.
function stepPhysicsWithZones(sim, level, input, dt) {
  const previous = sim.slowZone;
  sim.slowZone = slowZoneAt(level, sim.x, sim.y);
  const zone = level.slowZones?.[sim.slowZone];
  sim.timeScale = zone ? clamp(zone.scale || SLOW_ZONE_RULES.scale, 0.1, 1) : 1;
  if (sim.slowZone !== previous) {
    sim.events.push(sim.slowZone >= 0 ? 'slow-enter' : 'slow-exit');
  }
  stepPhysics(sim, level, input, dt * sim.timeScale);
}

// The camera rig is just an x/y point that chases the stickman.
function createCameraRig(level) {
  return { x: level.start.x + 7, y: level.camMinY };
}

function updateCameraRig(cam, sim, level, dt) {
  // Look ahead, scaled to how much width the screen can show: on narrow
  // (portrait) screens a fixed +7 lookahead would push the stickman off
  // the left edge, because less course fits on screen.
  const halfW = viewHalfHeight * camera.aspect;
  const lookAhead = Math.min(clamp(halfW * 0.38, 3, 10) + clamp(sim.vx * 0.18, -3, 6), Math.max(1.5, halfW * 0.75));
  const targetX = sim.x + lookAhead;   // look ahead in the direction of travel
  const targetY = Math.max(level.camMinY, sim.y + 4);           // keep some sky above the stickman
  const rateY = targetY > cam.y ? 5 : 3.5;                      // follow quickly upwards, slower downwards
  cam.x += (targetX - cam.x) * (1 - Math.exp(-6 * dt));
  cam.y += (targetY - cam.y) * (1 - Math.exp(-rateY * dt));
  if (cam.y < level.camMinY) cam.y = level.camMinY;
}
/*</PHYSICS>*/

// ============================================================
// 4. SCENE (camera, lights, sky)
// ============================================================
const RETRO_HEIGHT = 480;      // The 3D picture is drawn only this many pixels tall, then stretched to fill the window.
const FOV = 45;                // camera field of view
const CAMERA_DISTANCE = 34;    // how far the camera sits from the action
const HORIZON_COLOR = 0xcdeeff;

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(1);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(HORIZON_COLOR, 70, 320);            // far-away things fade into the horizon colour

const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1500);

// Soft light from the whole sky, plus a warm sun from the upper left.
scene.add(new THREE.HemisphereLight(0xffffff, 0xa8d8ff, 2.0));
const sun = new THREE.DirectionalLight(0xfff1cf, 2.2);
sun.position.set(-0.5, 1, 0.8);
scene.add(sun);

// --- Small helpers ---
const plainMaterials = {};
function mat(color) {                                         // one shared flat-shaded material per colour
  if (!plainMaterials[color]) plainMaterials[color] = new THREE.MeshLambertMaterial({ color, flatShading: true });
  return plainMaterials[color];
}

function texturedMat(texture) {
  return new THREE.MeshLambertMaterial({ map: texture, flatShading: true });
}

// Draw a picture on a hidden <canvas> and use it as a texture.
function makeTexture(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  draw(c.getContext('2d'), width, height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;                          // keep the pixels chunky, like an old console
  return t;
}

function checkerTexture(colorA, colorB, cellsX, cellsY, repeatX = 1, repeatY = 1) {
  const t = makeTexture(cellsX * 16, cellsY * 16, (g) => {
    for (let y = 0; y < cellsY; y++) {
      for (let x = 0; x < cellsX; x++) {
        g.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
        g.fillRect(x * 16, y * 16, 16, 16);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  return t;
}

// A repeatable random number generator, so the scenery looks the same every time.
function makeRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const range = (rnd, lo, hi) => lo + rnd() * (hi - lo);

// Turn angle a towards angle b by the fraction t, always the short way round.
function angleTowards(a, b, t) {
  const twoPi = Math.PI * 2;
  let d = (b - a) % twoPi;
  if (d > Math.PI) d -= twoPi;
  if (d < -Math.PI) d += twoPi;
  return a + d * t;
}

// --- Sky and far-away scenery ---
function buildSky(theme = {}) {
  const top = theme.skyTop ?? 0x1668d8;
  const middle = theme.skyMid ?? 0x4f9ff0;
  const horizon = theme.horizon ?? HORIZON_COLOR;
  scene.fog.color.set(horizon);
  scene.background = makeTexture(4, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, colorCss(top));
    grad.addColorStop(0.32, colorCss(middle));
    grad.addColorStop(0.5, colorCss(horizon));                  // the horizon sits in the middle of the picture
    grad.addColorStop(1.0, colorCss(horizon));
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
}

function makeCloud(cloudColor = 0xffffff) {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const blobs = [[0, 0, 0, 1.7], [1.6, -0.15, 0.3, 1.25], [-1.6, -0.2, -0.2, 1.2], [0.7, 0.6, -0.3, 1.0], [-0.6, 0.5, 0.2, 0.9]];
  for (const [x, y, z, s] of blobs) {
    const m = new THREE.Mesh(geo, mat(0xffffff));
    m.position.set(x, y, z);
    m.material = mat(cloudColor);
    m.scale.set(s, s * 0.72, s * 0.9);
    g.add(m);
  }
  return g;
}

const driftingClouds = [];
let sceneryGroup = null;        // everything that is only decoration

function buildScenery(xFrom, xTo, seaY, theme = {}) {
  if (sceneryGroup) scene.remove(sceneryGroup);             // throw away the old decoration
  sceneryGroup = new THREE.Group();
  scene.add(sceneryGroup);
  driftingClouds.length = 0;
  const rnd = makeRandom(7);

  // A flat "ocean" of cloud far below, with lumpy cloud tops poking out of it.
  const seaColor = theme.sea ?? 0xb9defa;
  const cloudColor = theme.cloud ?? 0xffffff;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 1400), new THREE.MeshLambertMaterial({ color: seaColor }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set((xFrom + xTo) / 2, seaY, -400);
  sceneryGroup.add(sea);

  const puffCount = 170;
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat(cloudColor), puffCount);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < puffCount; i++) {
    p.set(range(rnd, xFrom - 150, xTo + 150), seaY - 0.6, range(rnd, -280, 12));
    s.set(range(rnd, 5, 13), range(rnd, 1.2, 3.0), range(rnd, 4, 9));
    puffs.setMatrixAt(i, m4.compose(p, q, s));
  }
  sceneryGroup.add(puffs);

  // Mountains rising out of the clouds in the distance.
  for (let i = 0; i < 11; i++) {
    const h = range(rnd, 50, 120), r = range(rnd, 28, 60);
    const mountainColor = i % 2 ? (theme.mountainA ?? 0x58b97a) : (theme.mountainB ?? 0x6cc98a);
    const mountain = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat(mountainColor));
    const x = range(rnd, xFrom - 200, xTo + 200);
    mountain.position.set(x, seaY + h / 2 - 8, range(rnd, -300, -170));
    mountain.rotation.y = range(rnd, 0, 3);
    sceneryGroup.add(mountain);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.3, h * 0.3, 6), mat(theme.snow ?? 0xffffff)); // snowy top
    cap.position.set(x, seaY + h - 8 - h * 0.15 + 0.3, mountain.position.z);
    cap.rotation.y = mountain.rotation.y;
    sceneryGroup.add(cap);
  }

  // Giant background video-game props for the Game World levels: floating
  // pixel cubes, joysticks and game cartridges drifting behind the course.
  if (theme.mushroom) {
    const propColors = [0xff4fd8, 0x36ffe1, 0x8f7bff, 0xffc21a];
    for (let i = 0; i < 9; i++) {
      const giant = new THREE.Group();
      const kind = i % 3;
      if (kind === 0) {          // a chunky pixel cube
        const cube = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 3.6), mat(propColors[i % propColors.length]));
        cube.position.y = 3;
        cube.rotation.set(0.4, 0.6, 0.2);
        giant.add(cube);
      } else if (kind === 1) {   // a giant joystick
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 4.4, 6), mat(0x2a2d45));
        stem.position.y = 2.2;
        const ball = new THREE.Mesh(new THREE.SphereGeometry(1.25, 8, 6), mat(propColors[i % propColors.length]));
        ball.position.y = 4.9;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.2, 0.7, 8), mat(0x23233a));
        base.position.y = 0.35;
        giant.add(stem, ball, base);
      } else {                   // a game cartridge
        const cart = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.6, 0.9), mat(0x35355c));
        cart.position.y = 3;
        const label = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 0.2), mat(propColors[i % propColors.length]));
        label.position.set(0, 2.4, 0.55);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 0.2), mat(0xffffff));
        stripe.position.set(0, 4.4, 0.55);
        giant.add(cart, label, stripe);
      }
      giant.position.set(range(rnd, xFrom - 60, xTo + 60), seaY + 1, range(rnd, -150, -70));
      giant.scale.setScalar(range(rnd, 0.8, 1.6));
      sceneryGroup.add(giant);
    }
  }

  // Floating islands in the background (they slide past slowly because they are far away).
  for (let i = 0; i < 9; i++) {
    const w = range(rnd, 7, 16);
    const island = makeIsland(w, 6, 100 + i, theme.snowy, theme.castle, theme.space);
    island.position.set(range(rnd, xFrom - 40, xTo + 40), range(rnd, seaY + 6, 46), range(rnd, -120, -40));
    island.scale.setScalar(range(rnd, 0.7, 1.3));
    sceneryGroup.add(island);
  }

  // Clouds floating in the sky.
  for (let i = 0; i < 16; i++) {
    const cloud = makeCloud(cloudColor);
    cloud.position.set(range(rnd, xFrom - 80, xTo + 80), range(rnd, 22, 80), range(rnd, -170, -30));
    cloud.scale.setScalar(range(rnd, 2.2, 5));
    sceneryGroup.add(cloud);
    driftingClouds.push({ cloud, speed: range(rnd, 0.3, 0.9), xFrom: xFrom - 100, xTo: xTo + 100 });
  }

  // Space scenery: a starfield and low-poly planets hanging in the dark.
  if (theme.space) {
    const starCount = 150;
    const stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.35, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), starCount);
    const sm4 = new THREE.Matrix4(), sq = new THREE.Quaternion(), ss = new THREE.Vector3(), sp = new THREE.Vector3();
    for (let i = 0; i < starCount; i++) {
      sp.set(range(rnd, xFrom - 120, xTo + 120), seaY + range(rnd, 25, 130), range(rnd, -320, -90));
      ss.setScalar(range(rnd, 0.6, 1.8));
      stars.setMatrixAt(i, sm4.compose(sp, sq, ss));
    }
    sceneryGroup.add(stars);
    const planetColors = [0xb08ce8, 0x5cc8d8, 0xe89ab0];
    for (let i = 0; i < 3; i++) {
      const planet = new THREE.Group();
      const r = range(rnd, 7, 14);
      planet.add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(planetColors[i % planetColors.length])));
      if (i === 0) {   // one ringed planet, Saturn-style
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.7, r * 0.16, 5, 18), mat(0xd9c8ff));
        ring.rotation.x = Math.PI / 2.4;
        planet.add(ring);
      }
      planet.position.set(range(rnd, xFrom, xTo), seaY + range(rnd, 45, 95), range(rnd, -280, -200));
      planet.rotation.y = range(rnd, 0, 3);
      sceneryGroup.add(planet);
    }
  }
}

// --- Falling snow (snow levels only) ---
// One InstancedMesh of little white chunks that follows the camera and
// recycles itself, so it snows everywhere without creating new objects.
// Later snow levels set snowDensity higher and get more flakes.
let snowMesh = null;
const snowFlakes = [];
const snowM4 = new THREE.Matrix4(), snowQ = new THREE.Quaternion(), snowE = new THREE.Euler();
const snowV = new THREE.Vector3(), snowS = new THREE.Vector3();
function ensureSnowfall() {
  if (snowMesh) return snowMesh;
  const count = 240;
  snowMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), count);
  snowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  snowMesh.frustumCulled = false;
  for (let i = 0; i < count; i++) {
    snowFlakes.push({
      x: (Math.random() - 0.5) * 80, y: (Math.random() - 0.5) * 48, z: Math.random() * 3 - 1,
      speed: 2 + Math.random() * 3.5, drift: Math.random() * 6.28, size: 0.6 + Math.random() * 1.1,
    });
  }
  scene.add(snowMesh);
  return snowMesh;
}
function updateSnowfall(dt) {
  const mesh = ensureSnowfall();
  mesh.visible = Boolean(level.snowy) && state !== 'menu' && state !== 'shop' && state !== 'credits';
  if (!mesh.visible) return;
  mesh.count = Math.min(240, Math.round(90 + 150 * (level.snowDensity ?? 0.5)));
  mesh.position.set(cam.x, cam.y, 1.2);
  const halfW = viewHalfHeight * camera.aspect + 4;
  const halfH = viewHalfHeight + 3;
  for (let i = 0; i < mesh.count; i++) {
    const f = snowFlakes[i];
    f.y -= f.speed * dt;
    f.x += (Math.sin(clock * 1.5 + f.drift) * 1.5 + 1.6) * dt;   // wobble, plus a gentle push like the wind
    if (f.y < -halfH) { f.y = halfH; f.x = (Math.random() - 0.5) * 2 * halfW; }
    if (f.x > halfW) f.x = -halfW;
    if (f.x < -halfW) f.x = halfW;
    snowE.set(clock + f.drift, clock * 0.7 + f.drift, 0);
    snowQ.setFromEuler(snowE);
    snowV.set(f.x, f.y, f.z);
    snowS.setScalar(f.size);
    snowM4.compose(snowV, snowQ, snowS);
    mesh.setMatrixAt(i, snowM4);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

// ============================================================
// 5. MODELS
// ============================================================
function makeTree(kind, snowy = false) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.6, 5), mat(0x8a5a2b));
  trunk.position.y = 0.8;
  g.add(trunk);
  if (kind === 'pine') {
    const layers = [[1.5, 1.9, 1.9, 0x1e9a52], [1.15, 1.6, 3.0, 0x25ab5e], [0.75, 1.3, 4.0, 0x2fbd6b]];
    for (const [r, h, y, color] of layers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat(color));
      cone.position.y = y;
      g.add(cone);
      if (snowy) {                                     // a white snow cap on every layer
        const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.62, h * 0.45, 6), mat(0xffffff));
        cap.position.y = y + h * 0.3;
        g.add(cap);
      }
    }
  } else {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 0), mat(0x35b83c));
    crown.position.y = 2.7;
    crown.scale.y = 0.9;
    g.add(crown);
    const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), mat(0x58d548));
    crown2.position.set(0.7, 3.5, 0.2);
    g.add(crown2);
  }
  return g;
}

// A floating island: grass on top, dirt, then rock tapering to a point.
// Snowy islands (levels 51-100) swap the green for white snow and ice-blue rock.
// Castle islands (levels 101-150) are grey stone with battlements, torches and
// corner towers instead of trees and flowers.
function makeIsland(width, depth = 8, seed = 1, snowy = false, castle = false, space = false, ground = false) {
  const rnd = makeRandom(seed);
  const g = new THREE.Group();

  const side = mat(space ? 0x8f8fb5 : castle ? 0x8b93a8 : snowy ? 0xa8dcf2 : ground ? 0x5a3df0 : 0x4cc733);
  const top = texturedMat(space
    ? checkerTexture('#d5d5ec', '#a5a5c9', 2, 2, Math.max(1, Math.round(width / 2.4)), Math.max(1, Math.round(depth / 2.4)))
    : castle
    ? checkerTexture('#a39cb5', '#7d7690', 2, 2, Math.max(1, Math.round(width / 2.4)), Math.max(1, Math.round(depth / 2.4)))
    : snowy
      ? checkerTexture('#ffffff', '#d9f2ff', 2, 2, Math.max(1, Math.round(width / 2.4)), Math.max(1, Math.round(depth / 2.4)))
      : ground
        ? checkerTexture('#39d0d8', '#277fb8', 2, 2, Math.max(1, Math.round(width / 2.4)), Math.max(1, Math.round(depth / 2.4)))   // pixel-circuit ground
        : checkerTexture('#62dc46', '#4fcb35', 2, 2, Math.max(1, Math.round(width / 2.4)), Math.max(1, Math.round(depth / 2.4))));
  const grass = new THREE.Mesh(new THREE.BoxGeometry(width, 0.7, depth), [side, side, top, side, side, side]);
  grass.position.y = -0.35;                                   // the top surface sits exactly at y = 0
  g.add(grass);

  const dirt = new THREE.Mesh(new THREE.BoxGeometry(width * 0.97, 1.0, depth * 0.97), mat(space ? 0x55517a : castle ? 0x6e6878 : snowy ? 0x9db8c8 : ground ? 0x3a2a8a : 0xc98b4a));
  dirt.position.y = -1.2;
  g.add(dirt);

  const rockHeight = Math.min(width, 16) * 0.5;
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.1, 1, 7, 1), mat(space ? 0x6b6794 : castle ? 0x5c5666 : snowy ? 0x8fa8bc : ground ? 0x2a1c6e : 0x9b5d34));
  rock.scale.set(width * 0.9, rockHeight, depth * 0.9);
  rock.position.y = -1.7 - rockHeight / 2;
  rock.rotation.y = Math.PI / 7;
  g.add(rock);

  // Scenery: trees at the back, flowers at the front (the stickman runs down the middle).
  if (!castle && !space && !ground) for (let i = 0; i < Math.max(1, Math.round(width / 5)); i++) {
    const tree = makeTree(snowy ? 'pine' : (rnd() < 0.4 ? 'pine' : 'round'), snowy);   // snowy islands grow snow-capped pines
    tree.position.set(range(rnd, -width / 2 + 1.2, width / 2 - 1.2), 0, range(rnd, -depth / 2 + 0.8, -depth / 2 + 2.2));
    tree.scale.setScalar(range(rnd, 0.85, 1.25));
    g.add(tree);
  }
  if (castle) {
    // Stone castle dressing at the back (the stickman runs down the middle):
    // battlements along the back edge, unlit torches, and a tower with a cone
    // roof and flag in each back corner of wide islands (start/finish).
    const stoneDark = mat(0x554e66);
    const roofMat = mat(0x7542b8);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb21f, fog: false });
    for (let x = -width / 2 + 0.9; x < width / 2 - 0.4; x += 1.9) {
      const crenel = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.7), stoneDark);
      crenel.position.set(x, 0.45, -depth / 2 + 0.45);
      g.add(crenel);
    }
    if (width >= 12) {
      for (const x of [-width / 3, 0, width / 3]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.7, 5), mat(0x3a2c1c));
        pole.position.set(x, 0.85, -depth / 2 + 1.15);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.85, 5), flameMat);
        flame.position.set(x, 2.05, -depth / 2 + 1.15);
        g.add(pole, flame);
      }
      for (const corner of [-1, 1]) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.4, 4.2, 7), stoneDark);
        tower.position.set(corner * (width / 2 - 1.7), 2.1, -depth / 2 + 1.5);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.1, 7), roofMat);
        roof.position.set(tower.position.x, 5.25, tower.position.z);
        const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 4), mat(0x2a2d45));
        flagPole.position.set(tower.position.x, 6.5, tower.position.z);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 0.08), mat(0xff3b30));
        flag.position.set(tower.position.x - corner * 0.6, 6.95, tower.position.z);
        g.add(tower, roof, flagPole, flag);
      }
    }
  } else if (snowy) {
    // Snowballs instead of flowers, plus icicles hanging under the front edge.
    const ballCount = Math.round(width * 0.6);
    for (let i = 0; i < ballCount; i++) {
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(range(rnd, 0.22, 0.4), 0), mat(i % 2 ? 0xffffff : 0xd9f2ff));
      ball.position.set(range(rnd, -width / 2 + 0.6, width / 2 - 0.6), 0.16, range(rnd, 1.3, depth / 2 - 0.6));
      ball.scale.y = 0.65;
      g.add(ball);
    }
    for (let i = 0; i < 3; i++) {
      const height = range(rnd, 0.9, 1.8);
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.17, height, 5), mat(0xe8fbff));
      icicle.position.set(-width / 3 + i * (width / 3) + range(rnd, -0.7, 0.7), -1.8 - height / 2, depth / 2 - 0.5);
      icicle.rotation.z = Math.PI;                     // point downwards
      g.add(icicle);
    }
  } else if (space) {
    // Moon-rock dressing: little craters on top and glowing crystals at the back.
    const craterCount = Math.max(1, Math.round(width / 4));
    for (let i = 0; i < craterCount; i++) {
      const crater = new THREE.Mesh(new THREE.CylinderGeometry(range(rnd, 0.5, 1.1), 0.35, 0.18, 7), mat(0x7d78a8));
      crater.position.set(range(rnd, -width / 2 + 1.2, width / 2 - 1.2), 0.09, range(rnd, -depth / 2 + 1.2, depth / 2 - 1.2));
      crater.scale.z = 0.7;
      g.add(crater);
    }
    const crystalColors = [0x36ffe1, 0xff8ad8, 0x9ffff3];
    for (let i = 0; i < Math.max(1, Math.round(width / 9)); i++) {
      const crystal = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, range(rnd, 0.9, 1.6), 5),
        new THREE.MeshBasicMaterial({ color: crystalColors[i % crystalColors.length], fog: false }),
      );
      crystal.position.set(range(rnd, -width / 2 + 1.2, width / 2 - 1.2), 0.7, -depth / 2 + 1.1);
      crystal.rotation.z = range(rnd, -0.35, 0.35);
      g.add(crystal);
    }
  } else if (ground) {
    // Plain Game World ground blocks: no trees or flowers.
  } else {
    const flowerColors = [0xff5a5a, 0xffe14d, 0xffffff, 0xff8ad8, 0xffa53a];
    const flowerCount = Math.round(width * 0.8);
    for (let i = 0; i < flowerCount; i++) {
      const flower = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), mat(flowerColors[i % flowerColors.length]));
      flower.position.set(range(rnd, -width / 2 + 0.6, width / 2 - 0.6), 0.18, range(rnd, 1.3, depth / 2 - 0.6));
      g.add(flower);
    }
  }
  return g;
}

const anchorMaterial = new THREE.MeshLambertMaterial({ color: 0xffc21a, emissive: 0x8a5200, flatShading: true });
const hookedMaterial = new THREE.MeshLambertMaterial({ color: 0x63ff8f, emissive: 0x127a30, flatShading: true });
const haloMaterial = new THREE.MeshBasicMaterial({ color: 0x3dff8f, fog: false });
const boostMaterial = new THREE.MeshLambertMaterial({ color: 0x36ffe1, emissive: 0x087a80, flatShading: true });
const boostGlowMaterial = new THREE.MeshBasicMaterial({ color: 0xb9ffff, fog: false });
const boostCooldownMaterial = new THREE.MeshLambertMaterial({ color: 0x347985, emissive: 0x102a38, flatShading: true });

function makeAnchor() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), anchorMaterial);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.1, 5, 10), mat(0x2a2d45));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 4, 20), haloMaterial);   // shown when this anchor is the target
  halo.visible = false;
  g.add(core, ring, halo);
  return { group: g, core, ring, halo, pop: 0 };
}

// A boost ring is a bright cyan hoop with two arrows pointing forwards.
function makeBoostRing(boost) {
  const group = new THREE.Group();
  group.position.set(boost.x, boost.y, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.18, 6, 16), boostMaterial);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.055, 4, 16), boostGlowMaterial);
  const arrows = new THREE.Group();
  for (const x of [-0.42, 0.35]) {
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.68, 3), boostGlowMaterial);
    arrow.position.x = x;
    arrow.rotation.z = -Math.PI / 2;
    arrows.add(arrow);
  }
  group.add(ring, inner, arrows);
  return { group, ring, inner, arrows, flash: 0 };
}

// One end of a magic portal: a glowing ring with a shimmering disc in the
// middle. Two rings share a colour pair, so matching twins are easy to spot.
const PORTAL_COLORS = [
  [0xc368ff, 0x36ffe1], [0xff9d6c, 0xffe14d], [0x63ff8f, 0x36c5ff], [0xff4fd8, 0x8f7bff], [0xff5a5a, 0xffb21f],
];
function makePortalRing(pos, colors) {
  const group = new THREE.Group();
  group.position.set(pos.x, pos.y, 0);
  const outer = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.22, 6, 24),
    new THREE.MeshLambertMaterial({ color: colors[0], emissive: colors[0], emissiveIntensity: 0.55, flatShading: true }),
  );
  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.08, 5, 24),
    new THREE.MeshBasicMaterial({ color: colors[1], fog: false }),
  );
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(2.15, 24),
    new THREE.MeshBasicMaterial({ color: colors[0], transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
  );
  disc.position.z = -0.15;
  group.add(outer, inner, disc);
  return { group, outer, inner, disc };
}
function makePortal(pair, pairIndex) {
  const colors = PORTAL_COLORS[pairIndex % PORTAL_COLORS.length];
  return { a: makePortalRing(pair.a, colors), b: makePortalRing(pair.b, colors), flash: 0 };
}

function makePad(pad, snowy = false) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(pad.w + 0.3, 0.35, 3.3), mat(snowy ? 0x6fb6d6 : 0x2f4fb0));
  frame.position.y = -0.42;
  g.add(frame);
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(pad.w, 0.3, 3.0),
    texturedMat(snowy
      ? checkerTexture('#cffcff', '#ffffff', 2, 2, Math.max(1, Math.round(pad.w / 1.6)), 2)
      : checkerTexture('#ff4b4b', '#ffe14d', 2, 2, Math.max(1, Math.round(pad.w / 1.6)), 2)),
  );
  cloth.position.y = -0.15;                                  // the bouncy top sits exactly at y = 0
  g.add(cloth);
  for (const x of [-pad.w / 3, pad.w / 3]) {
    const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.8, 6), mat(0xffd21f));
    spring.position.set(x, -1.0, 0);
    g.add(spring);
  }
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.12, 1, 6, 1), mat(snowy ? 0x8fa8bc : 0x9b5d34));
  rock.scale.set(pad.w * 0.85, 2.4, 2.6);
  rock.position.y = -2.6;
  g.add(rock);
  g.position.set(pad.x, pad.y, 0);
  return { group: g, squash: 0 };
}

function makeStar() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 1 : 0.45;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.2, bevelSegments: 1, curveSegments: 1 });
  geo.center();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xffd21f, emissive: 0x8a6200, flatShading: true }));
}

// The finish: two striped poles, a banner, and a spinning star.
function makeFinishGate(x, y) {
  const g = new THREE.Group();
  const stripe = texturedMat(checkerTexture('#ff4b4b', '#ffffff', 1, 6));
  for (const dx of [-5.5, 5.5]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 9, 6), stripe);
    pole.position.set(x + dx, y + 4.5, -2);
    g.add(pole);
  }
  const bannerTexture = makeTexture(512, 128, (c, w, h) => {
    for (let yy = 0; yy < 4; yy++) {
      for (let xx = 0; xx < 16; xx++) {
        c.fillStyle = (xx + yy) % 2 ? '#151515' : '#ffffff';
        c.fillRect(xx * 32, yy * 32, 32, 32);
      }
    }
    c.fillStyle = '#ffd21f';
    c.fillRect(92, 16, 328, 96);
    c.font = '900 78px "Trebuchet MS", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 10;
    c.strokeStyle = '#1b2a6b';
    c.strokeText('FINISH', w / 2, h / 2 + 5);
    c.fillText('FINISH', w / 2, h / 2 + 5);
  });
  const plain = mat(0xffd21f);
  const banner = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.6, 0.3), [plain, plain, plain, plain, texturedMat(bannerTexture), plain]);
  banner.position.set(x, y + 8, -2);
  g.add(banner);
  const star = makeStar();
  star.position.set(x, y + 12, 0);
  star.scale.setScalar(1.5);
  g.add(star);
  return { group: g, star };
}

// A long cable with two towers and a golden handle. The handle follows the
// player during a ride; the arrows make the downhill direction easy to read.
function makeZipline(zipline) {
  const group = new THREE.Group();
  const { start, end } = zipline;
  const dx = end.x - start.x, dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, length, 6), mat(0x34425f));
  cable.position.set((start.x + end.x) / 2, (start.y + end.y) / 2, -0.35);
  cable.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
  group.add(cable);

  for (const [point, baseY] of [[start, zipline.startBaseY], [end, zipline.endBaseY]]) {
    const height = point.y + 1 - baseY;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.65, height, 0.65), mat(0x286cb5));
    tower.position.set(point.x, baseY + height / 2, -0.8);
    group.add(tower);
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 0.65), mat(0xffd21f));
    crossbar.position.set(point.x, point.y + 0.65, -0.8);
    group.add(crossbar);
  }
  const signTexture = makeTexture(256, 96, (c, w, h) => {
    c.fillStyle = '#ffe45c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1b2a6b';
    c.font = '900 48px "Trebuchet MS", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('ZIPLINE', w / 2, h / 2 + 3);
  });
  const signSide = mat(0xffd21f);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2, 0.25), [signSide, signSide, signSide, signSide, texturedMat(signTexture), signSide]);
  sign.position.set(start.x, start.y + 3, -0.8);
  group.add(sign);

  for (let distance = 35; distance < length - 15; distance += 35) {
    const t = distance / length;
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.75, 5), mat(0xffd21f));
    arrow.position.set(start.x + dx * t, start.y + dy * t, -0.15);
    arrow.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    group.add(arrow);
  }

  const handle = new THREE.Group();
  const pulley = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.1, 6, 12), mat(0xffd21f));
  handle.add(pulley);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.5, 6), mat(0xe8590c));
  grip.position.y = -0.43;
  handle.add(grip);
  const handhold = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.18), mat(0xe8590c));
  handhold.position.y = -0.68;
  handle.add(handhold);
  handle.position.set(start.x, start.y, 0.2);
  group.add(handle);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.07, 5, 16), new THREE.MeshBasicMaterial({ color: 0xffe45c, transparent: true, opacity: 0.8 }));
  halo.position.set(start.x, start.y, 0.1);
  group.add(halo);
  return { group, handle, halo };
}

// A treasure chest with real gold pieces, a hinged lid and a collection halo.
function makeCoinCache() {
  const group = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.45, 0.8, 6), mat(0x75819b));
  rock.position.y = -0.4;
  group.add(rock);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 1.35), mat(0x8a4f26));
  body.position.y = 0.48;
  group.add(body);
  for (const x of [-0.72, 0.72]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 1.42), mat(0xffd21f));
    band.position.set(x, 0.5, 0);
    group.add(band);
  }
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.13), mat(0xffe45c));
  lock.position.set(0, 0.67, 0.73);
  group.add(lock);
  const lid = new THREE.Group();
  lid.position.set(0, 0.93, -0.58);
  const lidWood = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.38, 1.4), mat(0xa96028));
  lidWood.position.set(0, 0.12, 0.58);
  lid.add(lidWood);
  const lidBand = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.12, 1.43), mat(0xffd21f));
  lidBand.position.set(0, 0.31, 0.58);
  lid.add(lidBand);
  group.add(lid);

  const coins = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.09, 10), mat(i % 2 ? 0xffd21f : 0xffe45c));
    coin.rotation.x = Math.PI / 2;
    coin.position.set((i % 3 - 1) * 0.36, 1.02 + Math.floor(i / 3) * 0.17, (i % 2) * 0.25);
    coins.add(coin);
  }
  group.add(coins);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.07, 5, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe45c, transparent: true, opacity: 0.8, fog: false }),
  );
  halo.position.y = 0.75;
  group.add(halo);
  return { group, lid, coins, halo, open: 0 };
}

// A translucent time bubble marks the exact rectangle that slows the physics.
// Its clocks spin gently, and the whole bubble brightens while it is active.
function makeSlowZone(zone) {
  const group = new THREE.Group();
  group.position.set(zone.x, zone.y, -0.3);
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(zone.w, zone.h, 1.8),
    new THREE.MeshBasicMaterial({ color: 0x8f7bff, transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide }),
  );
  group.add(panel);
  const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x9ffff3, transparent: true, opacity: 0.75 });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(zone.w, zone.h, 1.8)), edgeMaterial);
  group.add(edges);

  const clocks = [];
  const clockCount = Math.max(2, Math.min(4, Math.floor(zone.h / 7)));
  for (let i = 0; i < clockCount; i++) {
    const clock = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.07, 5, 12), mat(0x9ffff3));
    clock.add(ring);
    const minute = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.07), mat(0xffffff));
    minute.position.y = 0.16;
    clock.add(minute);
    const hour = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.08), mat(0xffffff));
    hour.position.x = 0.12;
    clock.add(hour);
    clock.position.set(0, (i - (clockCount - 1) / 2) * Math.min(6, zone.h / clockCount), 1.05);
    group.add(clock);
    clocks.push(clock);
  }
  return { group, panel, edges, clocks };
}

// A moon-gravity zone is a glowing purple bubble over the course. Little
// crescent moons drift inside it and tiny stars twinkle. It brightens
// while you float inside — and gravity there is only a fraction of normal.
function makeBlackHole(hole) {
  const group = new THREE.Group();
  group.position.set(hole.x, hole.y, -0.3);
  const radius = hole.radius || 18;
  const coreR = hole.core || 2.1;
  // Faint disc showing the pull zone (brightens when the player is inside).
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 28),
    new THREE.MeshBasicMaterial({ color: 0x5a2aff, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }),
  );
  group.add(disc);
  // Dashed-feeling edge: two arc rings at the influence boundary.
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xb79aff, transparent: true, opacity: 0.4, fog: false });
  for (const rot of [0.4, 2.8]) {
    const edge = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.12, 4, 24, 2.4), edgeMat);
    edge.position.z = 0.9;
    edge.rotation.z = rot;
    group.add(edge);
  }
  // The singularity itself: a black core with a glowing rim.
  const core = new THREE.Mesh(new THREE.SphereGeometry(coreR * 0.72, 10, 8), new THREE.MeshBasicMaterial({ color: 0x050510, fog: false }));
  core.position.z = 0.6;
  group.add(core);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(coreR * 0.95, 0.2, 5, 16), new THREE.MeshBasicMaterial({ color: 0xc368ff, fog: false }));
  rim.position.z = 0.7;
  group.add(rim);
  // Partial accretion arcs that visibly spin.
  const rings = [];
  for (const [rr, tube, color, arc, tilt] of [[coreR * 1.9, 0.3, 0x8f7bff, 4.4, 1.15], [coreR * 2.9, 0.22, 0xff9d5c, 3.6, 1.35]]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(rr, tube, 5, 20, arc),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, fog: false }),
    );
    ring.position.z = 0.5;
    ring.rotation.x = tilt;
    group.add(ring);
    rings.push(ring);
  }
  // Debris bits orbiting in the pull zone (spun in updateWorld).
  const bits = [];
  const bitColors = [0xc368ff, 0xff9d5c, 0xffffff, 0x8f7bff];
  for (let i = 0; i < 16; i++) {
    const bit = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 + Math.random() * 0.2, 0), mat(bitColors[i % bitColors.length]));
    const angle = Math.random() * Math.PI * 2;
    const orbitR = coreR * 1.6 + Math.random() * (radius * 0.8 - coreR * 1.6);
    bit.position.set(Math.cos(angle) * orbitR, Math.sin(angle) * orbitR, 0.8);
    group.add(bit);
    bits.push({ mesh: bit, angle, radius: orbitR, speed: (14 / orbitR) * (0.7 + Math.random() * 0.6) });
  }
  return { group, disc, rings, bits, core };
}

function makeMoonZone(zone) {
  const group = new THREE.Group();
  group.position.set(zone.x, zone.y, -0.3);
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(zone.w, zone.h, 1.8),
    new THREE.MeshBasicMaterial({ color: 0xb79aff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }),
  );
  group.add(panel);
  const edgeMaterial = new THREE.LineBasicMaterial({ color: 0xd9c8ff, transparent: true, opacity: 0.6 });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(zone.w, zone.h, 1.8)), edgeMaterial);
  group.add(edges);

  let moonSeed = Math.round(Math.abs(zone.x * 31 + zone.y * 17)) + 7;
  const moonRnd = () => { moonSeed = (Math.imul(moonSeed, 1664525) + 1013904223) >>> 0; return moonSeed / 4294967296; };
  const moons = [];
  const moonCount = Math.max(2, Math.min(4, Math.floor(zone.w / 14)));
  for (let i = 0; i < moonCount; i++) {
    const moon = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.17, 5, 10, Math.PI * 1.35),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false }),
    );
    moon.position.set((moonRnd() - 0.5) * (zone.w - 6), (moonRnd() - 0.5) * (zone.h - 6), 1.05);
    moon.rotation.z = moonRnd() * Math.PI * 2;
    group.add(moon);
    moons.push(moon);
  }
  const stars = [];
  const starCount = Math.max(6, Math.min(14, Math.round(zone.w * zone.h / 45)));
  const starMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  for (let i = 0; i < starCount; i++) {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), starMaterial);
    star.position.set((moonRnd() - 0.5) * zone.w, (moonRnd() - 0.5) * zone.h, 1.05);
    group.add(star);
    stars.push(star);
  }
  return { group, panel, edges, moons, stars };
}

// A wind current is a glowing rectangle of rushing air. White streaks stream
// along the push direction (up and forwards) so you can SEE where it will
// carry you, and arrowheads point the way. It brightens while you ride it.
function makeWindZone(zone) {
  const group = new THREE.Group();
  group.position.set(zone.x, zone.y, -0.3);
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(zone.w, zone.h, 1.8),
    new THREE.MeshBasicMaterial({ color: 0xa8f4ff, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide }),
  );
  group.add(panel);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(zone.w, zone.h, 1.8)),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }),
  );
  group.add(edges);

  const forceX = zone.forceX || 0, forceY = zone.forceY || 0;
  const length = Math.hypot(forceX, forceY) || 1;
  const ux = forceX / length, uy = forceY / length;     // unit direction of the push
  const angle = Math.atan2(forceY, forceX);
  const streakMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, fog: false });
  const streaks = [];
  const streakCount = Math.max(6, Math.min(14, Math.round(zone.w * zone.h / 60)));
  for (let i = 0; i < streakCount; i++) {
    const streak = new THREE.Mesh(new THREE.BoxGeometry(1.3 + Math.random() * 1.1, 0.09, 0.09), streakMaterial);
    streak.rotation.z = angle;
    streak.position.set((Math.random() - 0.5) * zone.w, (Math.random() - 0.5) * zone.h, 1.05);
    group.add(streak);
    streaks.push({ mesh: streak, speed: 8 + Math.random() * 9 });
  }
  const arrows = [];
  for (const offset of [-6, 0, 6]) {                    // three arrowheads along the push direction
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.95, 4), new THREE.MeshBasicMaterial({ color: 0xa8f4ff, fog: false }));
    arrow.rotation.z = angle - Math.PI / 2;             // cone points +y by default; turn it along the push
    arrow.position.set(ux * offset, uy * offset, 1.05);
    group.add(arrow);
    arrows.push({ mesh: arrow, offset });
  }
  return { group, panel, edges, streaks, arrows, ux, uy };
}

// --- Game World props: Bonus Blocks, coins, glitchbug walkers, data tubes ---
function makeQuestionTexture() {   // a golden Bonus Block with a big star on it
  return makeTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#ffb400'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8a5200'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#ffe9b0';
    for (const [x, y] of [[11, 11], [53, 11], [11, 53], [53, 53]]) { g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill(); }
    g.font = '900 40px "Trebuchet MS", Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#8a5200'; g.fillText('\u2605', 32, 37);
    g.fillStyle = '#fff6e0'; g.fillText('\u2605', 30, 34);
  });
}
let usedBlockMaterialCache = null;
function usedBlockMaterial() {
  if (!usedBlockMaterialCache) usedBlockMaterialCache = mat(0x6e6e8f);
  return usedBlockMaterialCache;
}
function makeQuestionBlock(block) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(block.w || 2.3, block.h || 2.3, 4.6), texturedMat(makeQuestionTexture()));
  group.add(mesh);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry),
    new THREE.LineBasicMaterial({ color: 0x8a5200, transparent: true, opacity: 0.8 }),
  );
  group.add(edges);
  let used = false;
  return {
    group, mesh, bump: 0,
    setUsed() { if (!used) { used = true; mesh.material = usedBlockMaterial(); edges.material.color.set(0x5f4630); } },
  };
}
function makeCoin() {
  const group = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.13, 10), new THREE.MeshBasicMaterial({ color: 0xffc21a, fog: false }));
  outer.rotation.x = Math.PI / 2;
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.17, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false }));
  inner.rotation.x = Math.PI / 2;
  group.add(outer, inner);
  return group;
}
function makeWalker(walker, i) {
  // A glitchbug: a blocky angry computer bug. Squash its back to stomp it;
  // its top sits at about y=1.25, exactly where the stomp rules expect it.
  const group = new THREE.Group();
  const shellColors = [0xff4fd8, 0xff8a36, 0x8f7bff];
  const shellColor = walker.color ?? shellColors[i % shellColors.length];
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 1.35), mat(shellColor));
  body.position.y = 0.75;
  group.add(body);
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.18, 1.0), mat(0x2a2d45));
  backPlate.position.y = 1.22;             // the flat back you stomp on
  group.add(backPlate);
  for (const [x, z, c] of [[-0.5, 0.3, 0xffffff], [0.1, -0.25, 0xffe14d], [0.55, 0.2, 0xffffff]]) {
    const pixel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.22), mat(c));
    pixel.position.set(x, 1.34, z);        // little glitch pixels on its back
    group.add(pixel);
  }
  for (const side of [-1, 1]) {            // big white eyes with angry brows, facing the camera
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.08), mat(0xffffff));
    eye.position.set(side * 0.42, 0.82, 0.7);
    group.add(eye);
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.06), mat(0x2a2d45));
    pupil.position.set(side * 0.42, 0.8, 0.76);
    group.add(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.08), mat(0x2a2d45));
    brow.position.set(side * 0.42, 1.08, 0.72);
    brow.rotation.z = -side * 0.45;        // angled-in angry brows
    group.add(brow);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 4), mat(0x2a2d45));
    antenna.position.set(side * 0.6, 1.45, 0);
    antenna.rotation.z = -side * 0.35;
    group.add(antenna);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), mat(0xffe14d));
    tip.position.set(side * 0.72, 1.72, 0);
    group.add(tip);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.08), mat(0x2a2d45));
  mouth.position.set(0, 0.42, 0.7);
  group.add(mouth);
  const feetL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.42), mat(0x2a2d45));
  feetL.position.set(-0.38, 0.09, 0.22);
  const feetR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.42), mat(0x2a2d45));
  feetR.position.set(0.38, 0.09, 0.22);
  group.add(feetL, feetR);
  return { group, feetL, feetR };
}
function makePipe(p) {
  // A data tube: a chunky glowing pillar from inside the game. Stand on top
  // of it, or jump right over it. Same solid shape as the old pipe.
  const group = new THREE.Group();
  const height = Math.max(2, p.y - (p.baseY ?? p.y - 5));
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, height, 10), mat(0x18b8c9));
  body.position.y = -height / 2;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.1, 10), mat(0xff4fd8));
  cap.position.y = -0.55;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.14, 5, 14), mat(0xffe14d));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -1.12;
  group.add(body, cap, rim);
  for (const angle of [0.5, 2.2]) {        // glowing data stripes running down the tube
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, Math.max(0.5, height - 1.4), 0.18), new THREE.MeshBasicMaterial({ color: 0x9ffff3, fog: false }));
    stripe.position.set(Math.cos(angle) * 1.92, -height / 2 - 0.2, Math.sin(angle) * 1.92);
    group.add(stripe);
  }
  return group;
}
function makeBrickPlatform(p) {
  const group = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(p.w, 1.5, 6),
    texturedMat(checkerTexture('#7a5cff', '#5533cc', 3, 1, Math.max(1, Math.round(p.w / 2.4)), 1)),
  );
  top.position.y = -0.75;
  group.add(top);
  const rockHeight = Math.min(p.w, 16) * 0.5;
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.1, 1, 7, 1), mat(0x9b5d34));
  rock.scale.set(p.w * 0.9, rockHeight, 5.4);
  rock.position.y = -1.5 - rockHeight / 2;
  rock.rotation.y = Math.PI / 7;
  group.add(rock);
  return group;
}
function makeBlockPlatform(p) {
  const group = new THREE.Group();
  const n = Math.max(1, Math.round(p.w / 2.3));
  const blockW = p.w / n;
  const blockMat = texturedMat(checkerTexture('#ff8ad8', '#d84fa8', 2, 1, 1, 1));
  for (let i = 0; i < n; i++) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(blockW - 0.08, 1.15, 5), blockMat);
    block.position.set(-p.w / 2 + blockW * (i + 0.5), -0.58, 0);
    group.add(block);
  }
  const rockHeight = Math.min(p.w, 16) * 0.5;
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.1, 1, 7, 1), mat(0x9b5d34));
  rock.scale.set(p.w * 0.9, rockHeight, 4.5);
  rock.position.y = -1.15 - rockHeight / 2;
  rock.rotation.y = Math.PI / 7;
  group.add(rock);
  return group;
}

// An archer stands on a little floating watchtower. The bow and loaded arrow
// are separate pieces so the game can turn towards the player and show the draw.
const archerWarningMaterial = new THREE.MeshBasicMaterial({ color: 0xff4b3e, fog: false });

function makeArrow() {
  const group = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.35, 5), mat(0x7b4a27));
  shaft.rotation.z = Math.PI / 2;
  group.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.4, 5), mat(0xd9e5ed));
  tip.position.x = -0.86;
  tip.rotation.z = Math.PI / 2;
  group.add(tip);
  for (const z of [-0.09, 0.09]) {
    const feather = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.16, 0.055), mat(0xff4b4b));
    feather.position.set(0.53, 0.08, z);
    feather.rotation.z = -0.25;
    group.add(feather);
  }
  return group;
}

function makeArcher(archer) {
  const group = new THREE.Group();
  group.position.set(archer.x, archer.y, -0.15);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.35, 2.5, 6), mat(0x75819b));
  tower.position.y = -1.5;
  group.add(tower);
  const platform = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.45, 3), mat(0x9aa8be));
  platform.position.y = -0.23;
  group.add(platform);
  for (const x of [-1.25, 0, 1.25]) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.55, 0.5), mat(0x9aa8be));
    merlon.position.set(x, 0.15, -1.2);
    group.add(merlon);
  }
  const banner = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.1, 0.08), mat(0xe84353));
  banner.position.set(0, -1.1, 1.02);
  group.add(banner);

  const actor = new THREE.Group();
  actor.scale.x = archer.direction === 1 ? -1 : 1;
  group.add(actor);
  for (const x of [-0.18, 0.18]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.65, 5), mat(0x3c2d35));
    leg.position.set(x, 0.35, 0);
    actor.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.8, 6), mat(0x8e44ad));
  torso.position.y = 0.95;
  actor.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.13, 6), mat(0xffd21f));
  belt.position.y = 0.62;
  actor.add(belt);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.29, 1), mat(0xf2b27d));
  head.position.y = 1.62;
  actor.add(head);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.58, 6), mat(0x63307d));
  hood.position.y = 1.98;
  actor.add(hood);
  const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.8, 6), mat(0x714225));
  quiver.position.set(0.32, 1.03, -0.25);
  quiver.rotation.z = -0.22;
  actor.add(quiver);
  for (const x of [0.25, 0.38]) {
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 4), mat(0xd7b27a));
    spare.position.set(x, 1.52, -0.25);
    spare.rotation.z = -0.22;
    actor.add(spare);
  }

  const bow = new THREE.Group();
  bow.position.set(-0.48, ARCHER_RULES.muzzleHeight, 0.3);
  actor.add(bow);
  const bowCurve = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 5, 12, Math.PI), mat(0xffb21f));
  bowCurve.rotation.z = Math.PI / 2;
  bow.add(bowCurve);
  const stringGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.62, 0), new THREE.Vector3(0.12, 0, 0), new THREE.Vector3(0, -0.62, 0),
  ]);
  bow.add(new THREE.Line(stringGeometry, new THREE.LineBasicMaterial({ color: 0xffffff })));
  const loaded = makeArrow();
  loaded.scale.setScalar(0.8);
  bow.add(loaded);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.65, 5), mat(0xf2b27d));
  arm.position.set(-0.27, 1.24, 0.15);
  arm.rotation.z = -1.05;
  actor.add(arm);
  const drawArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.65, 5), mat(0xf2b27d));
  drawArm.position.set(0.05, 1.25, 0.05);
  drawArm.rotation.z = 1.05;
  actor.add(drawArm);

  const warning = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.075, 5, 16), archerWarningMaterial);
  warning.position.set(0, 2.35, 0.2);
  warning.visible = false;
  group.add(warning);
  return { group, actor, bow, loaded, drawArm, warning, flash: 0 };
}

// Everything that belongs to one level lives in one group, so a new level
// can simply replace it.
let levelGroup = null;
let anchorViews = [];
let boostViews = [];
let ziplineViews = [];
let padViews = [];
let archerViews = [];
let arrowViews = [];
let slowZoneViews = [];
let windZoneViews = [];
let moonZoneViews = [];
let blackHoleViews = [];
let portalViews = [];
let cacheViews = [];
let walkerViews = [];
let coinViews = [];
let questionViews = [];
let starView = null;
let starBaseY = 0;

function buildLevel(level) {
  if (levelGroup) scene.remove(levelGroup);
  levelGroup = new THREE.Group();
  scene.add(levelGroup);
  anchorViews = [];
  boostViews = [];
  ziplineViews = [];
  padViews = [];
  archerViews = [];
  arrowViews = [];
  slowZoneViews = [];
  windZoneViews = [];
  moonZoneViews = [];
  blackHoleViews = [];
  portalViews = [];
  cacheViews = [];
  walkerViews = [];
  coinViews = [];
  questionViews = [];

  for (const p of level.platforms) {
    let island;
    if (p.kind === 'pipe') island = makePipe(p);
    else if (p.kind === 'brick') island = makeBrickPlatform(p);
    else if (p.kind === 'block') island = makeBlockPlatform(p);
    else island = makeIsland(p.w, 8, Math.round(p.x) + 50, level.snowy, level.castle, level.space, p.kind === 'ground');
    island.position.set(p.x, p.y, 0);
    levelGroup.add(island);
  }
  for (const a of level.anchors) {
    const view = makeAnchor();
    view.group.position.set(a.x, a.y, 0);
    if (a.move) {                                           // a rail shows where a moving anchor slides
      const rail = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(a.move.dx, a.move.dy) * 2 + 1, 0.16, 0.16), mat(0x2a2d45));
      rail.position.set(a.x, a.y, -0.7);
      rail.rotation.z = Math.atan2(a.move.dy, a.move.dx);
      levelGroup.add(rail);
    }
    levelGroup.add(view.group);
    anchorViews.push(view);
  }
  for (const boost of level.boosts || []) {
    const view = makeBoostRing(boost);
    levelGroup.add(view.group);
    boostViews.push(view);
  }
  for (const zipline of level.ziplines || []) {
    const view = makeZipline(zipline);
    levelGroup.add(view.group);
    ziplineViews.push(view);
  }
  for (const pad of level.pads) {
    const view = makePad(pad, level.snowy);
    levelGroup.add(view.group);
    padViews.push(view);
  }
  for (const cache of level.coinCaches || []) {
    const view = makeCoinCache();
    view.group.position.set(cache.x, cache.y, 0.4);
    levelGroup.add(view.group);
    cacheViews.push(view);
  }
  for (const zone of level.slowZones || []) {
    const view = makeSlowZone(zone);
    levelGroup.add(view.group);
    slowZoneViews.push(view);
  }
  for (const zone of level.windZones || []) {
    const view = makeWindZone(zone);
    levelGroup.add(view.group);
    windZoneViews.push(view);
  }
  for (const zone of level.moonZones || []) {
    const view = makeMoonZone(zone);
    levelGroup.add(view.group);
    moonZoneViews.push(view);
  }
  for (const hole of level.blackHoles || []) {
    const view = makeBlackHole(hole);
    levelGroup.add(view.group);
    blackHoleViews.push(view);
  }
  (level.walkers || []).forEach((walker, i) => {
    const view = makeWalker(walker, i);
    view.group.position.set(walker.x, walker.y, 0.2);
    levelGroup.add(view.group);
    walkerViews.push(view);
  });
  for (const coin of level.coins || []) {
    const view = makeCoin();
    view.position.set(coin.x, coin.y, 0.3);
    levelGroup.add(view);
    coinViews.push(view);
  }
  for (const block of level.questionBlocks || []) {
    const view = makeQuestionBlock(block);
    view.group.position.set(block.x, block.y, 0);
    levelGroup.add(view.group);
    questionViews.push(view);
  }
  (level.portals || []).forEach((pair, i) => {
    const view = makePortal(pair, i);
    levelGroup.add(view.a.group, view.b.group);
    portalViews.push(view);
  });
  for (const archer of level.archers || []) {
    const view = makeArcher(archer);
    levelGroup.add(view.group);
    archerViews.push(view);
  }
  // Reuse a fixed set of arrow models; old arrows only need to be hidden.
  for (let i = 0; i < (level.archers || []).length * 4; i++) {
    const view = makeArrow();
    view.visible = false;
    levelGroup.add(view);
    arrowViews.push(view);
  }
  const last = level.platforms[level.platforms.length - 1];
  const gate = makeFinishGate(level.finishGateX ?? last.x - last.w / 2 + 9, last.y);   // levels may put the sign at the end of their finish island
  levelGroup.add(gate.group);
  starView = gate.star;
  starBaseY = starView.position.y;
}

// --- The stickman ---
const STICKMAN_SCALE = 1.4;
const SHOULDER_HEIGHT = 0.56 * STICKMAN_SCALE;   // hips to shoulders
const ARM_LENGTH = 0.6 * STICKMAN_SCALE;         // shoulders to hands
const FEET_DROP = 0.78 * STICKMAN_SCALE;        // hips down to the feet

function buildStickman() {
  const root = new THREE.Group();             // follows the physics position
  const body = new THREE.Group();             // leans and tumbles
  body.scale.setScalar(STICKMAN_SCALE);
  root.add(body);
  const COLOR = 0x2a2d45;

  const skinParts = [];
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.62, 6), mat(COLOR));
  torso.position.y = 0.31;
  body.add(torso);
  skinParts.push(torso);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), mat(COLOR));
  head.position.y = 0.94;
  body.add(head);
  skinParts.push(head);

  // Premium skins can switch on one of these low-poly accessories. They all
  // live inside "body", so they lean, tumble and dance along with the stickman.
  const accessories = {};
  function makeAccessory(name) {
    const group = new THREE.Group();
    group.visible = false;
    body.add(group);
    accessories[name] = group;
    return group;
  }
  const visor = makeAccessory('visor');
  const visorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.5), mat(0x36ffe1));
  visorMesh.position.set(0.27, 0.98, 0);   // fronts face +X (right, the way you travel), not the camera
  visor.add(visorMesh);
  const horns = makeAccessory('horns');
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.4, 5), mat(0xffb21f));
    horn.position.set(side * 0.23, 1.24, 0);
    horn.rotation.z = side * 0.45;
    horns.add(horn);
  }
  const crown = makeAccessory('crown');
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.13, 6), mat(0xffd21f));
  crownBase.position.y = 1.25;
  crown.add(crownBase);
  for (const x of [-0.2, 0, 0.2]) {
    const point = new THREE.Mesh(new THREE.ConeGeometry(0.1, x === 0 ? 0.38 : 0.3, 5), mat(0xffd21f));
    point.position.set(x, x === 0 ? 1.47 : 1.43, 0);
    crown.add(point);
  }
  const halo = makeAccessory('halo');
  const haloMesh = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 5, 12), mat(0x8f7bff));
  haloMesh.position.y = 1.48;
  haloMesh.rotation.x = 0.35;
  halo.add(haloMesh);
  const gem = makeAccessory('gem');
  const gemMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mat(0xb9f6ff));
  gemMesh.position.y = 1.5;
  gem.add(gemMesh);
  const crystal = makeAccessory('crystal');
  for (const [x, height] of [[-0.22, 0.38], [0, 0.55], [0.22, 0.38]]) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.11, height, 5), mat(0xb9f6ff));
    shard.position.set(x, 1.25 + height / 2, 0);
    shard.rotation.z = -x * 1.2;
    crystal.add(shard);
  }
  const crystalBand = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.05, 5, 10), mat(0x75dfff));
  crystalBand.position.y = 1.24;
  crystalBand.rotation.x = Math.PI / 2;
  crystal.add(crystalBand);
  // The Video Game Person: a boxy pixel cap, a dark screen face with glowing
  // eyes on the camera side, and a little game controller panel on the chest.
  function makeGamePersonAccessory() {
    const group = makeAccessory('game-person');
    const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, 0.64), mat(0x8f3fe8));
    capTop.position.y = 1.26;
    group.add(capTop);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.44), mat(0xff4fd8));
    brim.position.set(0.42, 1.18, 0);            // brim points the way you travel (+X)
    group.add(brim);
    for (const [x, y, z] of [[0.18, 1.32, 0.33], [-0.14, 1.32, 0.33], [0.02, 1.2, 0.33]]) {
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.04), mat(0x36ffe1));
      dot.position.set(x, y, z);                 // glowing pixels on the front of the cap
      group.add(dot);
    }
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.1), mat(0x1b1b3a));
    screen.position.set(0.03, 0.93, 0.24);       // the screen face, towards the camera
    group.add(screen);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.04), mat(0x36ffe1));
      eye.position.set(side * 0.13, 0.98, 0.3);
      group.add(eye);
    }
    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.04), mat(0xffe14d));
    smile.position.set(0.03, 0.82, 0.3);
    group.add(smile);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.07), mat(0x23233a));
    panel.position.set(0, 0.34, 0.2);            // mini controller on the chest
    group.add(panel);
    const dpadV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.04), mat(0xffffff));
    dpadV.position.set(-0.09, 0.34, 0.25);
    const dpadH = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.04), mat(0xffffff));
    dpadH.position.set(-0.09, 0.34, 0.25);
    group.add(dpadV, dpadH);
    for (const [x, c] of [[0.08, 0xff4fd8], [0.16, 0xffe14d]]) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 8), mat(c));
      btn.rotation.x = Math.PI / 2;
      btn.position.set(x, c === 0xff4fd8 ? 0.4 : 0.28, 0.25);
      group.add(btn);
    }
    return group;
  }
  makeGamePersonAccessory();
  // Milestone skins wear big flapping wings. Each wing is its own pivot at the
  // shoulder, so updateStickman can flap them; the feather boxes fan out and
  // step down like a low-poly bird wing (N64 style, no smooth curves).
  const wings = makeAccessory('wings');
  const wingMeshes = [];
  const wingPivots = {};
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.14, 0.52, -0.2);      // just behind the shoulders
    wings.add(pivot);
    wingPivots[side < 0 ? 'wingL' : 'wingR'] = pivot;
    for (let i = 0; i < 4; i++) {                        // four feathers, longest on top
      const feather = new THREE.Mesh(new THREE.BoxGeometry(0.8 - i * 0.1, 0.15, 0.06), mat(0xffd21f));
      feather.position.set(side * (0.38 + i * 0.05), 0.2 - i * 0.17, -i * 0.015);
      feather.rotation.z = side * (0.55 - i * 0.13);    // fan upwards, then droop down
      pivot.add(feather);
      wingMeshes.push(feather);
    }
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), mat(0xffffff));
    tip.position.set(side * 0.64, 0.44, 0);
    tip.scale.set(1, 1.5, 0.6);
    pivot.add(tip);
    wingMeshes.push(tip);
  }

  // Shop clothes are real low-poly meshes, not just a different color. Every
  // hat and shirt has its own group, so equipping one is as easy as showing it.
  function part(group, geometry, color, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, mat(color));
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  const hatGroups = {};
  for (const hat of HATS) {
    const group = new THREE.Group();
    group.visible = false;
    body.add(group);
    hatGroups[hat.id] = group;
  }
  const cap = hatGroups.cap;
  part(cap, new THREE.SphereGeometry(0.32, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0xef4756, 0, 1.15);
  part(cap, new THREE.BoxGeometry(0.3, 0.06, 0.42), 0xc62d3c, 0.25, 1.16, 0);   // brim faces right
  part(cap, new THREE.SphereGeometry(0.055, 6, 4), 0xffd21f, 0, 1.47);

  const beanie = hatGroups.beanie;
  part(beanie, new THREE.CylinderGeometry(0.28, 0.34, 0.34, 8), 0x36a86b, 0, 1.3);
  const beanieBrim = part(beanie, new THREE.TorusGeometry(0.32, 0.055, 5, 12), 0x237a4b, 0, 1.15);
  beanieBrim.rotation.x = Math.PI / 2;
  part(beanie, new THREE.IcosahedronGeometry(0.11, 0), 0xffe14d, 0, 1.54);

  const party = hatGroups.party;
  part(party, new THREE.ConeGeometry(0.31, 0.68, 6), 0x9b59d0, 0, 1.55);
  const partyBand = part(party, new THREE.TorusGeometry(0.29, 0.045, 5, 12), 0x36ffe1, 0, 1.22);
  partyBand.rotation.x = Math.PI / 2;
  part(party, new THREE.IcosahedronGeometry(0.09, 0), 0xffe14d, 0, 1.91);

  const cowboy = hatGroups.cowboy;
  const cowboyBrim = part(cowboy, new THREE.CylinderGeometry(0.52, 0.52, 0.07, 10), 0xa96028, 0, 1.23);
  cowboyBrim.scale.z = 0.72;
  part(cowboy, new THREE.CylinderGeometry(0.25, 0.31, 0.36, 8), 0xc77b35, 0, 1.42);
  part(cowboy, new THREE.CylinderGeometry(0.315, 0.315, 0.1, 8), 0x633b2a, 0, 1.31);

  const top = hatGroups.top;
  part(top, new THREE.CylinderGeometry(0.43, 0.43, 0.07, 10), 0x20243a, 0, 1.23);
  part(top, new THREE.CylinderGeometry(0.26, 0.3, 0.55, 8), 0x20243a, 0, 1.51);
  part(top, new THREE.CylinderGeometry(0.305, 0.305, 0.12, 8), 0xe84393, 0, 1.34);

  const propeller = hatGroups.propeller;
  part(propeller, new THREE.SphereGeometry(0.32, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0x36a8e0, 0, 1.15);
  part(propeller, new THREE.BoxGeometry(0.26, 0.06, 0.4), 0xffe14d, 0.23, 1.16, 0);
  part(propeller, new THREE.BoxGeometry(0.05, 0.22, 0.05), 0x666666, 0, 1.55);
  const propellerBlades = new THREE.Group();
  propellerBlades.position.y = 1.67;
  propeller.add(propellerBlades);
  part(propellerBlades, new THREE.BoxGeometry(0.72, 0.055, 0.13), 0xef4756);
  part(propellerBlades, new THREE.BoxGeometry(0.13, 0.055, 0.55), 0xffe14d);

  const wizard = hatGroups.wizard;
  part(wizard, new THREE.ConeGeometry(0.37, 0.9, 7), 0x59358e, 0, 1.67);
  const wizardBrim = part(wizard, new THREE.TorusGeometry(0.4, 0.065, 5, 12), 0x8f7bff);
  wizardBrim.position.y = 1.22;
  wizardBrim.rotation.x = Math.PI / 2;
  for (const [z, y, size] of [[-0.12, 1.48, 0.08], [0.13, 1.7, 0.07], [-0.03, 1.94, 0.06]]) {
    part(wizard, new THREE.OctahedronGeometry(size, 0), 0xffe14d, 0.24, y, z);
  }

  const viking = hatGroups.viking;
  part(viking, new THREE.SphereGeometry(0.35, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0x8b9bb3, 0, 1.16);
  part(viking, new THREE.CylinderGeometry(0.36, 0.36, 0.13, 8), 0x52647d, 0, 1.17);
  part(viking, new THREE.BoxGeometry(0.08, 0.36, 0.09), 0xffd21f, 0.31, 1.04, 0);
  for (const side of [-1, 1]) {
    const horn = part(viking, new THREE.ConeGeometry(0.13, 0.55, 6), 0xffe3a1, side * 0.4, 1.43);
    horn.rotation.z = -side * 0.9;
  }

  const spacehat = hatGroups.spacehat;
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.41, 10, 6),
    new THREE.MeshLambertMaterial({ color: 0x9ffff3, transparent: true, opacity: 0.3, depthWrite: false, flatShading: true }),
  );
  glass.position.y = 1.02;
  spacehat.add(glass);
  const helmetRim = part(spacehat, new THREE.TorusGeometry(0.34, 0.07, 6, 12), 0xf4f7ff);
  helmetRim.position.y = 0.78;
  helmetRim.rotation.x = Math.PI / 2;
  part(spacehat, new THREE.BoxGeometry(0.08, 0.09, 0.13), 0x36ffe1, 0.15, 1.35, 0.25);

  const flowercrown = hatGroups.flowercrown;
  const flowerRing = part(flowercrown, new THREE.TorusGeometry(0.33, 0.06, 5, 14), 0x36a832, 0, 1.24);
  flowerRing.rotation.x = Math.PI / 2;
  const flowerColors = [0xff5a8a, 0xffe14d, 0xffffff, 0xff8a5c];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    part(flowercrown, new THREE.IcosahedronGeometry(0.085, 0), flowerColors[i % flowerColors.length], Math.cos(a) * 0.33, 1.27, Math.sin(a) * 0.33);
  }

  const sharkfin = hatGroups.sharkfin;
  part(sharkfin, new THREE.CylinderGeometry(0.3, 0.34, 0.12, 8), 0x8fb8d8, 0, 1.18);
  const fin = part(sharkfin, new THREE.ConeGeometry(0.24, 0.55, 4), 0x4a7fb0, -0.05, 1.5, 0);
  fin.scale.z = 0.35;                 // squashed flat, like a real fin
  fin.rotation.z = 0.35;              // swept back

  const angelhalo = hatGroups.angelhalo;
  const haloRing = part(angelhalo, new THREE.TorusGeometry(0.3, 0.055, 5, 14), 0xffe14d, 0, 1.55);
  haloRing.rotation.x = Math.PI / 2;
  part(angelhalo, new THREE.OctahedronGeometry(0.09, 0), 0xffffff, 0, 1.72);

  const knighthelm = hatGroups.knighthelm;
  part(knighthelm, new THREE.SphereGeometry(0.36, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x9aa8be, 0, 1.14);
  part(knighthelm, new THREE.CylinderGeometry(0.37, 0.37, 0.1, 8), 0x75819b, 0, 1.14);
  part(knighthelm, new THREE.BoxGeometry(0.06, 0.09, 0.36), 0x20243a, 0.31, 1.06, 0);   // visor slit, facing +X
  const plume = part(knighthelm, new THREE.BoxGeometry(0.55, 0.18, 0.09), 0xe84353, -0.12, 1.54, 0);
  plume.rotation.z = 0.45;

  // 👑 The Crown of Everything (final-level reward hat): a BIG golden crown
  // with a gem of every colour and a star-topped orb.
  const omniCrown = hatGroups['omni-crown'];
  part(omniCrown, new THREE.CylinderGeometry(0.38, 0.34, 0.3, 8), 0xffd21f, 0, 1.3);
  const omniBand = part(omniCrown, new THREE.TorusGeometry(0.36, 0.06, 5, 12), 0xb8860b, 0, 1.16);
  omniBand.rotation.x = Math.PI / 2;
  for (const z of [-0.24, -0.12, 0, 0.12, 0.24]) {
    const spike = part(omniCrown, new THREE.ConeGeometry(0.09, z === 0 ? 0.42 : 0.32, 5), 0xffd21f, 0.3, 1.58, z);
    spike.rotation.x = 0;             // points stand along the front rim
  }
  const omniGems = [0xff4b4b, 0x36ffe1, 0x8f7bff, 0x7dff4d, 0xff9d2e];
  omniGems.forEach((c, i) => {
    const a = (i / omniGems.length) * Math.PI * 2;
    const gem = part(omniCrown, new THREE.OctahedronGeometry(0.085, 0), c, Math.cos(a) * 0.36, 1.3, Math.sin(a) * 0.36);
    gem.scale.set(0.6, 1, 0.6);
  });
  part(omniCrown, new THREE.SphereGeometry(0.07, 6, 5), 0xffe98a, 0.3, 1.84, 0);
  const omniStar = makeStar();
  omniStar.scale.setScalar(0.14);
  omniStar.position.set(0, 1.95, 0);
  omniCrown.add(omniStar);

  // Arms and legs hang down from a "pivot", so they can swing from the shoulder or hip.
  function limb(length, radius, y, z) {
    const pivot = new THREE.Group();
    pivot.position.set(0, y, z);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 5), mat(COLOR));
    m.position.y = -length / 2;
    pivot.add(m);
    skinParts.push(m);
    body.add(pivot);
    return pivot;
  }
  const armL = limb(0.6, 0.07, 0.56, 0.17), armR = limb(0.6, 0.07, 0.56, -0.17);
  const legL = limb(0.78, 0.085, 0, 0.09), legR = limb(0.78, 0.085, 0, -0.09);

  const shirtGroups = {};
  const shirtSleeves = {};
  for (const shirt of SHIRTS) {
    const group = new THREE.Group();
    group.visible = false;
    body.add(group);
    shirtGroups[shirt.id] = group;
    shirtSleeves[shirt.id] = [];
  }
  function makeShirt(id, color) {
    const group = shirtGroups[id];
    part(group, new THREE.CylinderGeometry(0.19, 0.16, 0.58, 6), color, 0, 0.31);
    // These short sleeves are children of the arm pivots, so they follow the
    // arms when the stickman hooks, tumbles, runs, or celebrates.
    for (const arm of [armL, armR]) {
      const sleeve = part(arm, new THREE.CylinderGeometry(0.095, 0.09, 0.24, 6), color, 0, -0.12);
      shirtSleeves[id].push(sleeve);
    }
    return group;
  }
  makeShirt('tee', 0xef4756);

  const hoodie = makeShirt('hoodie', 0x3284e6);
  const hood = part(hoodie, new THREE.TorusGeometry(0.32, 0.075, 5, 12), 0x2464b8, -0.16, 0.92, 0);
  hood.rotation.y = Math.PI / 2;       // the hood rests on the BACK (-X), facing the way you came from
  part(hoodie, new THREE.BoxGeometry(0.055, 0.12, 0.23), 0x75b7ff, 0.18, 0.18, 0);   // pocket on the chest side (+X)
  part(hoodie, new THREE.BoxGeometry(0.025, 0.19, 0.025), 0xffffff, 0.19, 0.51, -0.07);
  part(hoodie, new THREE.BoxGeometry(0.025, 0.19, 0.025), 0xffffff, 0.19, 0.51, 0.07);

  const stripes = makeShirt('stripes', 0x2674d9);
  for (const y of [0.18, 0.37, 0.53]) {
    part(stripes, new THREE.CylinderGeometry(0.195, 0.185, 0.09, 6), 0xffffff, 0, y);
  }

  const star = makeShirt('star', 0x7542b8);
  const shirtStar = makeStar();
  shirtStar.scale.setScalar(0.12);
  shirtStar.position.set(0.21, 0.36, 0);
  shirtStar.rotation.y = Math.PI / 2;    // star faces right, like the chest it sits on
  star.add(shirtStar);

  const tux = makeShirt('tux', 0x20243a);
  part(tux, new THREE.BoxGeometry(0.055, 0.43, 0.17), 0xffffff, 0.18, 0.34, 0);
  for (const side of [-1, 1]) {
    const bow = part(tux, new THREE.OctahedronGeometry(0.09, 0), 0xef4756, 0.23, 0.54, side * 0.07);
    bow.scale.set(0.4, 0.65, 1);
  }
  part(tux, new THREE.SphereGeometry(0.025, 5, 4), 0x20243a, 0.22, 0.35, 0);
  part(tux, new THREE.SphereGeometry(0.025, 5, 4), 0x20243a, 0.22, 0.25, 0);

  const hero = makeShirt('hero', 0x168de2);
  const heroBadge = part(hero, new THREE.OctahedronGeometry(0.15, 0), 0xffd21f, 0.21, 0.4, 0);
  heroBadge.scale.set(0.35, 0.85, 1);
  part(hero, new THREE.CylinderGeometry(0.17, 0.17, 0.1, 6), 0xef4756, 0, 0.07);

  const cape = makeShirt('cape', 0x7542b8);
  // The cape hangs from a shoulder pivot BEHIND the stickman (-X, opposite to
  // the way he travels right), so swinging it on rotation.z streams it
  // backwards in the air instead of flapping towards the camera.
  const capeCloth = new THREE.Group();
  capeCloth.position.set(-0.17, 0.62, 0);
  cape.add(capeCloth);
  part(capeCloth, new THREE.BoxGeometry(0.075, 0.92, 0.68), 0xc62d5c, -0.07, -0.46, 0);
  part(cape, new THREE.BoxGeometry(0.08, 0.08, 0.48), 0xffd21f, 0.17, 0.59, 0);   // golden clasp band across the chest (+X)
  part(cape, new THREE.OctahedronGeometry(0.1, 0), 0xffe14d, 0.23, 0.56, 0);

  const armor = makeShirt('armor', 0x35687d);
  part(armor, new THREE.BoxGeometry(0.09, 0.4, 0.3), 0x8b9bb3, 0.18, 0.34, 0);
  const dragonBadge = part(armor, new THREE.OctahedronGeometry(0.13, 0), 0xff8a36, 0.25, 0.38, 0);
  dragonBadge.scale.set(0.4, 1.25, 0.75);
  for (const arm of [armL, armR]) {
    const shoulder = part(arm, new THREE.IcosahedronGeometry(0.17, 0), 0x8b9bb3, 0, -0.02);
    const spike = part(arm, new THREE.ConeGeometry(0.075, 0.3, 5), 0xffd21f, 0, 0.18);
    shirtSleeves.armor.push(shoulder, spike);
  }

  const space = makeShirt('space', 0xf4f7ff);
  part(space, new THREE.BoxGeometry(0.08, 0.22, 0.28), 0x286cb5, 0.2, 0.37, 0);
  for (const z of [-0.08, 0, 0.08]) part(space, new THREE.BoxGeometry(0.03, 0.04, 0.04), z === 0 ? 0xff5a5a : 0x36ffe1, 0.25, 0.39, z);
  part(space, new THREE.BoxGeometry(0.2, 0.5, 0.4), 0x9aa8be, -0.23, 0.32, 0);   // backpack on the back (-X)
  part(space, new THREE.CylinderGeometry(0.18, 0.18, 0.09, 6), 0xff8a36, 0, 0.07);

  const rainbowtee = makeShirt('rainbowtee', 0xffffff);
  [0xef4756, 0xff8a36, 0xffe14d, 0x63c74d, 0x36a8e0, 0x8f7bff].forEach((c, i) => {
    part(rainbowtee, new THREE.CylinderGeometry(0.197 - i * 0.004, 0.197 - i * 0.004, 0.085, 6), c, 0, 0.13 + i * 0.095);
  });

  const shroomtee = makeShirt('shroomtee', 0xfff3d8);   // the Pixel Tee (id kept so old saves still work)
  const pixelHeart = makeStar();
  pixelHeart.scale.setScalar(0.16);
  pixelHeart.position.set(0.2, 0.38, 0);
  pixelHeart.rotation.y = Math.PI / 2;    // a golden pixel star on the chest (+X side)
  shroomtee.add(pixelHeart);
  for (const [y, z] of [[0.44, -0.05], [0.42, 0.06], [0.38, 0]]) part(shroomtee, new THREE.IcosahedronGeometry(0.025, 0), 0xff8ad8, 0.24, y, z);

  const bolttee = makeShirt('bolttee', 0x23233a);
  const boltSegs = [[0.5, 0.05, 0.5], [0.36, -0.03, -0.5], [0.22, 0.04, 0.5]];
  for (const [y, z, tilt] of boltSegs) {
    const seg = part(bolttee, new THREE.BoxGeometry(0.035, 0.17, 0.08), 0xffe14d, 0.2, y, z);
    seg.rotation.z = tilt;
  }

  const cosmiccape = makeShirt('cosmiccape', 0x35245f);
  const cosmicCloth = new THREE.Group();
  cosmicCloth.position.set(-0.17, 0.62, 0);
  cosmiccape.add(cosmicCloth);
  part(cosmicCloth, new THREE.BoxGeometry(0.075, 0.95, 0.7), 0x241547, -0.07, -0.47, 0);
  for (const [y, z, s] of [[-0.2, -0.18, 0.06], [-0.45, 0.1, 0.075], [-0.7, -0.05, 0.055], [-0.35, 0.24, 0.05]]) {
    part(cosmicCloth, new THREE.OctahedronGeometry(s, 0), 0xb9f6ff, -0.12, y, z);
  }
  part(cosmiccape, new THREE.OctahedronGeometry(0.09, 0), 0xffe14d, 0.2, 0.42, 0);

  // 👑 Regalia of Everything (final-level reward shirt): rainbow bands,
  // gold trim, a royal cape and the golden Star of Everything.
  const omniRegalia = makeShirt('omni-regalia', 0xffffff);
  [0xef4756, 0xff8a36, 0xffe14d, 0x63c74d, 0x36a8e0, 0x8f7bff].forEach((c, i) => {
    part(omniRegalia, new THREE.CylinderGeometry(0.2 - i * 0.003, 0.2 - i * 0.003, 0.08, 6), c, 0, 0.14 + i * 0.09);
  });
  part(omniRegalia, new THREE.CylinderGeometry(0.205, 0.205, 0.07, 6), 0xffd21f, 0, 0.64);   // gold collar
  part(omniRegalia, new THREE.CylinderGeometry(0.165, 0.165, 0.07, 6), 0xffd21f, 0, 0.06);    // gold hem
  const omniShirtStar = makeStar();
  omniShirtStar.scale.setScalar(0.17);
  omniShirtStar.position.set(0.22, 0.4, 0);
  omniShirtStar.rotation.y = Math.PI / 2;
  omniRegalia.add(omniShirtStar);
  const omniCloth = new THREE.Group();
  omniCloth.position.set(-0.17, 0.62, 0);
  omniRegalia.add(omniCloth);
  part(omniCloth, new THREE.BoxGeometry(0.075, 0.98, 0.72), 0x8a1e6b, -0.07, -0.49, 0);
  part(omniCloth, new THREE.BoxGeometry(0.08, 0.12, 0.72), 0xffd21f, -0.07, -0.92, 0);   // gold cape hem
  for (const [y, z, c] of [[-0.25, -0.15, 0x36ffe1], [-0.5, 0.12, 0xffe14d], [-0.72, -0.02, 0xff4fd8]]) {
    part(omniCloth, new THREE.OctahedronGeometry(0.065, 0), c, -0.12, y, z);
  }

  // Pants: real trousers around the hips and legs. The hip part lives in the
  // body group; the leg parts are children of the leg pivots, so they
  // follow the legs when the stickman runs, swings or dances.
  const pantsGroups = {};
  const pantsLegs = {};
  for (const pants of PANTS) {
    const group = new THREE.Group();
    group.visible = false;
    body.add(group);
    pantsGroups[pants.id] = group;
    pantsLegs[pants.id] = [];
  }
  function makePants(id, color, legLength = 0.62, beltColor = 0x2a2d45) {
    const group = pantsGroups[id];
    part(group, new THREE.CylinderGeometry(0.19, 0.17, 0.26, 6), color, 0, 0.05);        // hips
    part(group, new THREE.CylinderGeometry(0.195, 0.195, 0.08, 6), beltColor, 0, 0.19);   // waistband
    for (const leg of [legL, legR]) {
      const cuff = part(leg, new THREE.CylinderGeometry(0.108, 0.102, legLength, 6), color, 0, -legLength / 2 - 0.02);
      pantsLegs[id].push(cuff);
    }
    return group;
  }
  const jeans = makePants('jeans', 0x2861cf);
  part(jeans, new THREE.BoxGeometry(0.05, 0.06, 0.05), 0xffd21f, 0.19, 0.19, 0);   // buckle
  const redshorts = makePants('redshorts', 0xef4756, 0.3);
  for (const leg of [legL, legR]) {
    const trim = part(leg, new THREE.CylinderGeometry(0.112, 0.112, 0.06, 6), 0xffffff, 0, -0.3);
    pantsLegs.redshorts.push(trim);
  }
  const camo = makePants('camo', 0x4a7a3a);
  for (const leg of [legL, legR]) for (const y of [-0.2, -0.45]) {
    const patch = part(leg, new THREE.BoxGeometry(0.05, 0.16, 0.12), 0x2e5a26, 0.1, y, 0.02);
    pantsLegs.camo.push(patch);
  }
  const sporty = makePants('sporty', 0x23233a, 0.3, 0x36ffe1);
  for (const leg of [legL, legR]) {
    const stripe = part(leg, new THREE.BoxGeometry(0.05, 0.3, 0.06), 0xff4fd8, 0.1, -0.17, 0);
    pantsLegs.sporty.push(stripe);
  }
  const rainbowPants = makePants('rainbowpants', 0x8f7bff, 0.62, 0xffd21f);
  [0xef4756, 0xff8a36, 0xffe14d, 0x63c74d, 0x36a8e0].forEach((c, i) => {
    for (const leg of [legL, legR]) {
      const band = part(leg, new THREE.CylinderGeometry(0.115, 0.115, 0.09, 6), c, 0, -0.14 - i * 0.11);
      pantsLegs.rainbowpants.push(band);
    }
  });
  const knightlegs = makePants('knightlegs', 0x9aa8be, 0.66, 0x75819b);
  for (const leg of [legL, legR]) {
    const knee = part(leg, new THREE.ConeGeometry(0.09, 0.24, 5), 0xffd21f, 0.14, -0.36, 0);
    knee.rotation.z = -Math.PI / 2;       // knee spike points forwards (+X)
    pantsLegs.knightlegs.push(knee);
  }
  const starrys = makePants('starrys', 0x35245f, 0.62, 0xb9f6ff);
  for (const leg of [legL, legR]) for (const y of [-0.22, -0.48]) {
    const starBit = part(leg, new THREE.OctahedronGeometry(0.07, 0), 0xffe14d, 0.11, y, 0.03);
    starBit.scale.set(0.5, 1, 1);
    pantsLegs.starrys.push(starBit);
  }
  const astropants = makePants('astropants', 0xf4f7ff, 0.62, 0xff8a36);
  for (const leg of [legL, legR]) {
    const stripe = part(leg, new THREE.BoxGeometry(0.05, 0.55, 0.07), 0xff8a36, 0.1, -0.32, 0);
    pantsLegs.astropants.push(stripe);
  }
  const goldpants = makePants('goldpants', 0xffc21a, 0.62, 0x8a5200);
  part(goldpants, new THREE.OctahedronGeometry(0.09, 0), 0xffe98a, 0.19, 0.1, 0);
  const omniPants = makePants('omni-pants', 0xffffff, 0.62, 0xffd21f);
  [0xef4756, 0x63c74d, 0x36a8e0, 0xff4fd8].forEach((c, i) => {
    for (const leg of [legL, legR]) {
      const band = part(leg, new THREE.CylinderGeometry(0.115, 0.115, 0.1, 6), c, 0, -0.16 - i * 0.13);
      pantsLegs['omni-pants'].push(band);
    }
  });
  part(omniPants, new THREE.CylinderGeometry(0.2, 0.2, 0.06, 6), 0xffd21f, 0, -0.06);   // gold hem at the hips

  // Scarf: a chain of little boxes trailing from the neck.
  const scarf = new THREE.Group();
  scarf.position.set(0, 0.66, 0);
  body.add(scarf);
  const scarfParts = [];
  const scarfMeshes = [];
  let parent = scarf;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Group();
    if (i > 0) seg.position.x = 0.27;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.1, 0.3 - i * 0.04), mat(0xff3b30));
    m.position.x = 0.135;
    seg.add(m);
    scarfMeshes.push(m);
    parent.add(seg);
    parent = seg;
    scarfParts.push(seg);
  }

  scene.add(root);
  return { root, body, armL, armR, legL, legR, scarf, scarfParts, skinParts, scarfMeshes, accessories, visorMesh, haloMesh, gemMesh, wingL: wingPivots.wingL, wingR: wingPivots.wingR, wingMeshes, hatGroups, shirtGroups, shirtSleeves, pantsGroups, pantsLegs, propellerBlades, capeCloth };
}
const stickman = buildStickman();

// The potion adds a bright magical aura and little low-poly wings while active.
function buildFlightAura() {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.075, 5, 20),
    new THREE.MeshBasicMaterial({ color: 0x36ffe1, transparent: true, opacity: 0.8, fog: false }),
  );
  group.add(ring);
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(
      new THREE.ConeGeometry(0.5, 1.5, 3),
      new THREE.MeshBasicMaterial({ color: side < 0 ? 0xc368ff : 0x36ffe1, transparent: true, opacity: 0.75, fog: false }),
    );
    wing.position.set(side * 0.9, 0.25, -0.2);
    wing.rotation.z = side * 1.05;
    group.add(wing);
    wings.push(wing);
  }
  group.visible = false;
  scene.add(group);
  return { group, ring, wings };
}
const flightAura = buildFlightAura();
let flightTrailTimer = 0;

// Hardcore mode's lava is a bright wall filling everything to the left of its
// animated, bumpy edge. It follows the camera vertically, but its x position
// is part of the game rules and only moves forwards.
function buildLavaWall() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 220),
    new THREE.MeshBasicMaterial({ color: 0xd93212, fog: false }),
  );
  body.position.set(-200, 0, -0.4);
  group.add(body);
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 220, 0.5),
    new THREE.MeshBasicMaterial({ color: 0xff6a00, fog: false }),
  );
  edge.position.x = -0.4;
  group.add(edge);
  const flames = [];
  const flameGeometry = new THREE.IcosahedronGeometry(1.15, 0);
  const flameMaterials = [
    new THREE.MeshBasicMaterial({ color: 0xffb21f, fog: false }),
    new THREE.MeshBasicMaterial({ color: 0xff6a00, fog: false }),
  ];
  for (let i = 0; i < 44; i++) {
    const flame = new THREE.Mesh(flameGeometry, flameMaterials[i % 2]);
    flame.position.set(0, (i - 21.5) * 3, 0);
    flame.scale.set(0.75, 1.25, 0.6);
    group.add(flame);
    flames.push(flame);
  }
  group.visible = false;
  scene.add(group);
  return { group, edge, flames };
}
const lavaView = buildLavaWall();

// The rope and its little hook.
const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 5), new THREE.MeshBasicMaterial({ color: 0xe5352b }));
const hookHead = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 5), mat(0x2a2d45));
const ropeBendSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 5), new THREE.MeshBasicMaterial({ color: 0xe5352b }));
rope.visible = hookHead.visible = ropeBendSeg.visible = false;
scene.add(rope, hookHead, ropeBendSeg);

// ============================================================
// 6. EFFECTS (particles and sounds)
// ============================================================
const particles = [];
const particleGeometry = new THREE.BoxGeometry(0.24, 0.24, 0.24);
const particleMaterials = {};
for (let i = 0; i < 90; i++) {
  const mesh = new THREE.Mesh(particleGeometry, new THREE.MeshBasicMaterial({ color: 0xffffff }));
  mesh.visible = false;
  scene.add(mesh);
  particles.push({ mesh, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0 });
}
let particleCursor = 0;

function burst(x, y, color, count, speed, life = 0.5) {
  if (!particleMaterials[color]) particleMaterials[color] = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < count; i++) {
    const p = particles[particleCursor++ % particles.length];
    const angle = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6);
    p.vx = Math.cos(angle) * v;
    p.vy = Math.sin(angle) * v;
    p.vz = (Math.random() - 0.5) * speed * 0.6;
    p.life = p.maxLife = life * (0.7 + Math.random() * 0.6);
    p.mesh.material = particleMaterials[color];
    p.mesh.position.set(x, y, 0.3);
    p.mesh.visible = true;
  }
}

// Expensive skins leave little cubes behind while swinging. This reuses the
// normal particle pool, so the effect does not keep creating new objects.
function updateSkinTrail(dt) {
  const skin = SKINS.find((item) => item.id === profile.selectedSkin) || SKINS[0];
  if (!skin.trail || (state !== 'playing' && state !== 'won')) return;
  const speed = Math.hypot(sim.vx, sim.vy);
  if (speed < 4 && state !== 'won') return;
  cosmeticTrailTimer -= dt;
  if (cosmeticTrailTimer > 0) return;
  cosmeticTrailTimer = 0.055;
  const color = skin.trail[Math.floor(Math.random() * skin.trail.length)];
  burst(sim.x - sim.vx * 0.015, sim.y + 1 - sim.vy * 0.015, color, 1, 1.2, 0.5);
}

function updateParticles(dt) {
  for (const p of particles) {
    if (p.life <= 0) continue;
    p.life -= dt;
    if (p.life <= 0) { p.mesh.visible = false; continue; }
    p.vy -= 14 * dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.mesh.rotation.x += dt * 6;
    p.mesh.rotation.y += dt * 5;
    p.mesh.scale.setScalar(p.life / p.maxLife);
  }
}

// --- Sound ---
// Every sound is made from scratch with the Web Audio API, so there are no sound files.
let audio = null;            // the audio "engine" (browsers only allow it to start once the player presses a button)
let masterGain = null;       // all sound passes through here (used for Mute)
let musicGain = null;        // the music passes through here (used for Music on/off)
let noiseBuffer = null;      // one second of hiss, reused for every drum hit
let muted = false;
let musicOn = true;

function initAudio() {
  if (audio) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;                                           // this browser cannot play sound
  audio = new Ctx();
  masterGain = audio.createGain();
  masterGain.connect(audio.destination);
  musicGain = audio.createGain();
  musicGain.gain.value = musicOn ? MUSIC.volume : 0;
  musicGain.connect(masterGain);
  noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
}

// A short sound effect: a tone that slides from one pitch to another.
function beep(freqFrom, freqTo, seconds, shape = 'square', volume = 0.07, delay = 0) {
  if (!audio || muted) return;
  const t0 = audio.currentTime + delay;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = shape;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(freqTo, t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

const sounds = {
  hook: () => beep(380, 980, 0.11, 'triangle', 0.1),
  release: () => beep(720, 300, 0.1, 'sine', 0.09),
  catch: () => beep(170, 120, 0.06, 'square', 0.04),
  bounce: () => beep(190, 640, 0.22, 'sine', 0.12),
  jump: () => beep(320, 760, 0.12, 'triangle', 0.09),
  portal: () => { beep(280, 1150, 0.22, 'sine', 0.1); beep(1150, 420, 0.18, 'triangle', 0.07, 0.08); },
  boost: () => beep(240, 1200, 0.24, 'sawtooth', 0.09),
  arrow: () => beep(980, 180, 0.13, 'triangle', 0.075),
  slow: () => beep(520, 130, 0.35, 'sine', 0.075),
  wind: () => beep(300, 900, 0.3, 'sine', 0.06),
  normal: () => beep(180, 620, 0.2, 'sine', 0.06),
  cache: () => { [660, 880, 1100, 1320].forEach((f, i) => beep(f, f * 1.08, 0.13, 'square', 0.065, i * 0.06)); },
  coin: () => { beep(990, 990, 0.07, 'square', 0.06); beep(1320, 1320, 0.22, 'square', 0.06, 0.07); },
  stomp: () => beep(340, 90, 0.16, 'square', 0.11),
  bump: () => beep(170, 150, 0.1, 'square', 0.09),
  potion: () => { [330, 495, 660, 990].forEach((f, i) => beep(f, f * 1.5, 0.22, 'sine', 0.075, i * 0.08)); },
  land: () => beep(130, 70, 0.08, 'triangle', 0.09),
  fail: () => beep(420, 70, 0.55, 'sawtooth', 0.07),
  win: () => { [523, 659, 784, 1047].forEach((f, i) => beep(f, f, 0.16, 'square', 0.07, i * 0.11)); },
  buy: () => { [523, 784, 1047].forEach((f, i) => beep(f, f, 0.12, 'square', 0.07, i * 0.08)); },
  no: () => beep(180, 120, 0.16, 'square', 0.06),
};

// --- Music ---
// An old-school chiptune loop, written here as text. One bar is 8 steps
// (eighth notes). A note like 'C5' plays that pitch; '-' is silence.
const MUSIC = {
  bpm: 138,                 // speed
  volume: 0.8,              // overall loudness of the music
  lead: [                   // the melody: 16 bars, one string per bar
    'C5 - E5 - G5 - E5 -', 'A5 - G5 E5 - C5 - -', 'F5 - A5 - C6 - A5 -', 'B5 - A5 G5 - D5 - -',
    'E5 - G5 - C6 - B5 A5', 'G5 - E5 - A5 - C6 -', 'A5 G5 F5 - G5 - B5 D6', 'C6 - - G5 C6 - - -',
    'A5 - C6 - F6 - E6 D6', 'C6 - G5 - E5 - G5 -', 'B5 - D6 - G6 - F6 D6', 'B5 - - - G5 - B5 -',
    'A5 - C6 - F6 - E6 D6', 'E6 - C6 - G5 - C6 -', 'D6 - B5 - G5 - A5 B5', 'C6 - - - - - - -',
  ],
  chords: [                 // the bass note for each bar ('F/G' = F for half a bar, then G)
    'C', 'Am', 'F', 'G', 'C', 'Am', 'F/G', 'C',
    'F', 'C', 'G', 'G', 'F', 'C', 'G', 'C',
  ],
};

const STEP_SECONDS = 60 / MUSIC.bpm / 2;                      // how long one step lasts
const BASS_ROOTS = { C: 48, Am: 45, F: 41, G: 43 };           // the low note of each chord
const NOTE_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function noteFrequency(name) {
  const semitone = NOTE_SEMITONES[name[0]] + (name[1] === '#' ? 1 : 0);
  const midi = 12 * (Number(name.slice(-1)) + 1) + semitone;  // a numbering where A4 = 69
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Turn the written music into a list of 128 steps, so playing it is just a loop.
const musicSteps = MUSIC.lead.flatMap((bar, barIndex) => {
  const notes = bar.split(' ');
  const chord = MUSIC.chords[barIndex].split('/');
  return notes.map((note, i) => ({
    lead: note === '-' ? null : noteFrequency(note),
    length: 1,                                             // filled in below
    bass: BASS_ROOTS[chord[Math.min(chord.length - 1, Math.floor(i / 4))]],
    bar: barIndex,
    step: i,
  }));
});
for (let i = 0; i < musicSteps.length; i++) {                  // a note lasts until the next one starts (up to 4 steps)
  if (musicSteps[i].lead === null) continue;
  while (musicSteps[i].length < 4 && musicSteps[(i + musicSteps[i].length) % musicSteps.length].lead === null) {
    musicSteps[i].length++;
  }
}

const music = { playing: false, step: 0, nextTime: 0 };

function playNote(freq, start, seconds, shape, volume) {
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = shape;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.01);            // quick attack
  gain.gain.exponentialRampToValueAtTime(volume * 0.5, start + seconds);   // fade while held
  gain.gain.linearRampToValueAtTime(0.0001, start + seconds + 0.04);   // short release
  osc.connect(gain);
  gain.connect(musicGain);
  osc.start(start);
  osc.stop(start + seconds + 0.06);
}

function playDrum(kind, start) {
  const gain = audio.createGain();
  gain.connect(musicGain);
  if (kind === 'kick') {                                    // a low thump: a tone that drops quickly
    const osc = audio.createOscillator();
    osc.frequency.setValueAtTime(150, start);
    osc.frequency.exponentialRampToValueAtTime(45, start + 0.12);
    gain.gain.setValueAtTime(0.3, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    osc.connect(gain);
    osc.start(start);
    osc.stop(start + 0.16);
    return;
  }
  // Snare and hi-hat are bursts of hiss.
  const source = audio.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = kind === 'snare' ? 1500 : 7000;
  const seconds = kind === 'snare' ? 0.13 : 0.04;
  gain.gain.setValueAtTime(kind === 'snare' ? 0.1 : 0.035, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  source.connect(filter);
  filter.connect(gain);
  source.start(start);
  source.stop(start + seconds + 0.02);
}

function playMusicStep(index, time) {
  const s = musicSteps[index];
  if (s.lead !== null) playNote(s.lead, time, s.length * STEP_SECONDS * 0.9, 'square', 0.045);
  // The bass plays the chord's root, hopping up an octave on every other step.
  const semitones = s.bass + (s.step % 2 === 1 ? 12 : 0) + (s.step === 6 ? 7 : 0);
  playNote(440 * Math.pow(2, (semitones - 69) / 12), time, STEP_SECONDS * 0.8, 'triangle', 0.12);
  if (s.step === 0 || s.step === 4) playDrum('kick', time);
  if (s.step === 2 || s.step === 6) playDrum('snare', time);
  const fill = s.bar % 8 === 7 && s.step >= 6;               // a little drum roll into the next section
  if (!fill) playDrum('hat', time);
}

function startMusic() {
  if (!audio || music.playing) return;
  music.playing = true;
  music.step = 0;
  music.nextTime = audio.currentTime + 0.1;
}

// Called every frame. It always books the next few notes a little ahead of
// the clock, which keeps the rhythm steady.
function updateMusic() {
  if (!music.playing || !audio) return;
  // If the tab was in the background, skip ahead instead of playing a burst of late notes.
  if (music.nextTime < audio.currentTime) music.nextTime = audio.currentTime + 0.05;
  while (music.nextTime < audio.currentTime + 0.3) {
    playMusicStep(music.step, music.nextTime);
    music.step = (music.step + 1) % musicSteps.length;
    music.nextTime += STEP_SECONDS;
  }
}

// ============================================================
// 7. INPUT
// ============================================================
const input = { hold: false, move: 0, jumpPressed: false };
const NO_INPUT = { hold: false, move: 0, jumpPressed: false };
const keys = { hook: new Set(), left: new Set(), right: new Set(), jump: new Set() };
let pointerHeld = false;
let inputBlocked = false;        // true right after a restart, until the button is let go
const touch = { left: false, right: false, hook: false, stick: 0 };   // on-screen controls
const padState = { hook: false, left: false, right: false };          // physical gamepad (Anbernic etc.)
const pad = { prev: [], dirHeld: null, dirNextAt: 0 };
let padFocusEl = null;
let touchUiOn = false;
let touchUiManual = false;
let touchUiShown = false;
const touchControlsEl = document.getElementById('touch-controls');
const touchToggleEl = document.getElementById('touch-toggle');

// Gamepad buttons use the standard mapping (works on Anbernic/Linux/Android
// handhelds and desktop pads): A(0)/RB(5)/RT(7) hold = hook, B(1)/X(2)/Y(3)
// or D-pad Down(13) = jump (the ↓ jump), D-pad Left/Right (14/15) or the
// left stick = steer, Start(9) = menu/confirm, Select(8) = shop.
// In menus, the D-pad / left stick moves a gold highlight and A picks.
function pollGamepad() {
  padState.hook = padState.left = padState.right = false;
  let gp = null;
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) if (p && p.connected) { gp = p; break; }
  } catch { /* no gamepad API: keyboard/touch still work */ }
  if (!gp) { pad.prev = []; pad.dirHeld = null; return; }
  const btn = (i) => Boolean(gp.buttons[i] && gp.buttons[i].pressed);
  const pressed = [];
  for (let i = 0; i < gp.buttons.length; i++) pressed[i] = btn(i);
  const edge = (i) => Boolean(pressed[i] && !pad.prev[i]);
  const axisX = gp.axes[0] || 0;
  const axisY = gp.axes[1] || 0;
  padState.left = btn(14) || axisX < -0.3;
  padState.right = btn(15) || axisX > 0.3;
  padState.hook = btn(0) || btn(5) || btn(7);   // A / RB / RT held = hook & swing

  if (edge(0) || edge(5) || edge(7)) {
    wakeAudio();
    if (state === 'playing' || state === 'dead' || state === 'won') pressHookButton();
  }
  if (edge(1) || edge(2) || edge(3) || btn(13)) {
    // B / X / Y = jump (edge). D-pad Down is also the ↓ jump while playing.
    if (state === 'playing' && (edge(1) || edge(2) || edge(3) || edge(13))) { wakeAudio(); input.jumpPressed = true; }
  }
  if (edge(9)) {   // Start
    wakeAudio();
    if (state === 'won') nextLevel();
    else if (state === 'playing') showLevelSelect();
    else if (state === 'shop') closeShop();
    else if (state !== 'maker') activatePadFocus();
  }
  if (edge(8)) {   // Select = shop toggle, like S
    wakeAudio();
    if (state === 'shop') closeShop();
    else if (state === 'menu' || state === 'playing') showShop();
  }

  if (state === 'playing') {
    if (padFocusEl) setPadFocus(null);
  } else if (state !== 'maker') {
    // Menu navigation: D-pad or left stick moves the gold highlight, A picks, B goes back.
    let dx = 0, dy = 0;
    if (btn(14) || axisX < -0.5) dx = -1;
    if (btn(15) || axisX > 0.5) dx = 1;
    if (btn(12) || axisY < -0.5) dy = -1;
    if (btn(13) || axisY > 0.5) dy = 1;
    const dirKey = (dx || dy) ? dx + ',' + dy : null;
    const now = performance.now();
    if (dirKey) {
      if (pad.dirHeld !== dirKey) { movePadFocus(dx, dy); pad.dirHeld = dirKey; pad.dirNextAt = now + 380; }
      else if (now >= pad.dirNextAt) { movePadFocus(dx, dy); pad.dirNextAt = now + 140; }
    } else pad.dirHeld = null;
    if (edge(0)) activatePadFocus();
    if (edge(1)) {   // B = back, like Esc
      if (state === 'shop') closeShop();
      else if (state !== 'menu') showLevelSelect();
    }
  }
  pad.prev = pressed;
}

function padFocusables() {
  const all = document.querySelectorAll('#level-select button, #level-list .level-card, #shop button:not([disabled]), #shop input:not([disabled]), #shop select, #published button:not([disabled]), #overlay button:not(.hidden), #level-maker button:not([disabled])');
  return [...all].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  });
}

function setPadFocus(el) {
  if (padFocusEl) padFocusEl.classList.remove('gamepad-focus');
  padFocusEl = el && document.contains(el) ? el : null;
  if (padFocusEl) {
    padFocusEl.classList.add('gamepad-focus');
    padFocusEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

function movePadFocus(dx, dy) {
  const items = padFocusables();
  if (!items.length) return;
  const current = padFocusEl && document.contains(padFocusEl) && items.includes(padFocusEl) ? padFocusEl : null;
  if (!current) {
    setPadFocus(dy < 0 ? items[items.length - 1] : items[0]);
    return;
  }
  const from = current.getBoundingClientRect();
  const cx = from.left + from.width / 2, cy = from.top + from.height / 2;
  let best = null, bestScore = Infinity;
  for (const el of items) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const ex = r.left + r.width / 2 - cx, ey = r.top + r.height / 2 - cy;
    const primary = dx !== 0 ? ex * dx : ey * dy;
    if (primary <= 8) continue;   // must be in the direction pressed
    const score = primary + Math.abs(dx !== 0 ? ey : ex) * 2.5;
    if (score < bestScore) { bestScore = score; best = el; }
  }
  if (best) setPadFocus(best);
}

function activatePadFocus() {
  wakeAudio();
  const items = padFocusables();
  const el = padFocusEl && document.contains(padFocusEl) && items.includes(padFocusEl) ? padFocusEl : items[0];
  if (!el) return;
  if (!padFocusEl || padFocusEl !== el) { setPadFocus(el); return; }   // first press highlights, second picks
  if (el.tagName === 'INPUT' || el.tagName === 'SELECT') el.focus();
  else el.click();
}

window.addEventListener('gamepadconnected', (e) => {
  wakeAudio();
  showNotice('🎮 Gamepad connected: hold A to hook, B/X/Y to jump, D-pad/stick to steer, Start for menus!', 4);
});

function readInput() {
  pollGamepad();
  const held = keys.hook.size > 0 || pointerHeld || touch.hook || padState.hook;
  if (!held) inputBlocked = false;
  input.hold = held && !inputBlocked;
  const goLeft = keys.left.size > 0 || touch.left || touch.stick < -0.35 || padState.left;
  const goRight = keys.right.size > 0 || touch.right || touch.stick > 0.35 || padState.right;
  input.move = (goRight ? 1 : 0) - (goLeft ? 1 : 0);
  if (state !== 'playing') input.jumpPressed = false;  // a ↓ tap on a menu/retry screen must not jump after the (re)start
}


function wakeAudio() {           // browsers only allow sound after the player does something
  initAudio();
  if (audio && audio.state === 'suspended') audio.resume();
  startMusic();
}

function pressHookButton() {     // called the moment the hook button goes down
  wakeAudio();
  if (state === 'dead' || state === 'won') {
    restart();
    inputBlocked = true;
  }
}

const KEY_GROUPS = {
  Space: 'hook', ArrowUp: 'hook', KeyW: 'hook',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowDown: 'jump',   // the bottom arrow key jumps
};

window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;  // typing a secret code (or a level name) must not trigger game shortcuts like S or Space
  if (state === 'maker') {                             // the level maker handles its own keys (Esc, Delete...)
    if (KEY_GROUPS[e.code]) e.preventDefault();
    return;
  }
  const group = KEY_GROUPS[e.code];
  if (group) {
    e.preventDefault();                                       // stop the page from scrolling
    if (!e.repeat && group === 'hook') pressHookButton();
    if (!e.repeat && group === 'jump') { wakeAudio(); input.jumpPressed = true; }  // physics uses this up on its next step
    keys[group].add(e.code);
  } else if (e.code === 'KeyR') {
    restart();
  } else if (e.code === 'Enter') {
    if (state === 'won') nextLevel();
  } else if (e.code === 'KeyL' || e.code === 'Escape') {
    if (state === 'shop') closeShop();
    else if (state !== 'menu') showLevelSelect();
  } else if (e.code === 'KeyS') {
    wakeAudio();
    if (state === 'shop') closeShop();
    else showShop();
  } else if (e.code.startsWith('Digit')) {                    // the number keys pick a level
    const n = Number(e.code.slice(5)) - 1;
    if (n >= 0 && n < LEVELS.length) chooseLevel(n);
  } else if (e.code === 'KeyF') {
    activateFlightPotion();
  } else if (e.code === 'KeyM') {
    muted = !muted;
    if (masterGain) masterGain.gain.value = muted ? 0 : 1;
    showNotice(muted ? 'Sound off' : 'Sound on');
  } else if (e.code === 'KeyH' && state === 'menu') {
    toggleHardcore();
  } else if (e.code === 'KeyN') {
    musicOn = !musicOn;
    if (musicGain) musicGain.gain.value = musicOn ? MUSIC.volume : 0;
    showNotice(musicOn ? 'Music on' : 'Music off');
  }
});

window.addEventListener('keyup', (e) => {
  const group = KEY_GROUPS[e.code];
  if (group) keys[group].delete(e.code);
});

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  pointerHeld = true;
  pressHookButton();
});
window.addEventListener('pointerup', () => { pointerHeld = false; });
window.addEventListener('pointercancel', () => { pointerHeld = false; });
window.addEventListener('blur', () => {                               // never leave a button "stuck" down
  keys.hook.clear();
  keys.left.clear();
  keys.right.clear();
  keys.jump.clear();
  input.jumpPressed = false;
  pointerHeld = false;
  touch.left = touch.right = touch.hook = false;
  touch.stick = 0;
});
window.addEventListener('contextmenu', (e) => e.preventDefault());

// --- On-screen touch controls: D-pad + joystick (left), JUMP + HOOK (right) ---
function setTouchUi(on) {
  touchUiOn = Boolean(on);
  document.body.classList.toggle('touch-on', touchUiOn);
  if (touchToggleEl) {
    touchToggleEl.textContent = touchUiOn ? '🎮 Touch: ON' : '🎮 Touch: OFF';
    touchToggleEl.classList.toggle('off', !touchUiOn);
  }
  if (!touchUiOn) {
    touch.left = touch.right = touch.hook = false;
    touch.stick = 0;
    const knob = document.getElementById('touch-stick-knob');
    if (knob) knob.style.transform = '';
  }
}
if (touchToggleEl) {
  touchToggleEl.addEventListener('click', () => { wakeAudio(); touchUiManual = true; setTouchUi(!touchUiOn); });
  // Touch devices get the controls straight away; desktops start with them off.
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  setTouchUi(Boolean(coarse || 'ontouchstart' in window));
}
window.addEventListener('touchstart', () => { if (!touchUiManual && !touchUiOn) setTouchUi(true); }, { passive: true });

function bindHoldButton(el, setHeld, onDown) {
  if (!el) return;
  const down = (e) => {
    e.preventDefault();
    wakeAudio();
    el.classList.add('active');
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointer: fine */ }
    setHeld(true);
    if (onDown) onDown();
  };
  const up = () => { el.classList.remove('active'); setHeld(false); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('lostpointercapture', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
bindHoldButton(document.getElementById('touch-left'), (v) => { touch.left = v; });
bindHoldButton(document.getElementById('touch-right'), (v) => { touch.right = v; });
bindHoldButton(document.getElementById('touch-hook'), (v) => { touch.hook = v; }, () => pressHookButton());
bindHoldButton(document.getElementById('touch-jump'), () => {}, () => { if (state === 'playing') input.jumpPressed = true; });

// The joystick: drag the knob left/right to steer (same as the D-pad).
const stickEl = document.getElementById('touch-stick');
const stickKnobEl = document.getElementById('touch-stick-knob');
if (stickEl && stickKnobEl) {
  let stickPointerId = null;
  const stickMove = (e) => {
    const r = stickEl.getBoundingClientRect();
    const max = Math.max(10, r.width / 2 - 8);
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    stickKnobEl.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
    touch.stick = dx / max;
  };
  const stickEnd = () => { stickPointerId = null; touch.stick = 0; stickKnobEl.style.transform = ''; };
  stickEl.addEventListener('pointerdown', (e) => { e.preventDefault(); wakeAudio(); stickPointerId = e.pointerId; try { stickEl.setPointerCapture(e.pointerId); } catch {} stickMove(e); });
  stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === stickPointerId) stickMove(e); });
  stickEl.addEventListener('pointerup', stickEnd);
  stickEl.addEventListener('pointercancel', stickEnd);
  stickEl.addEventListener('lostpointercapture', stickEnd);
  stickEl.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ============================================================
// 8. GAME LOOP
// ============================================================
const hud = {
  timer: document.getElementById('timer'),
  levelProgress: document.getElementById('level-progress'),
  levelProgressFill: document.getElementById('level-progress-fill'),
  levelProgressMarker: document.getElementById('level-progress-marker'),
  best: document.getElementById('best'),
  levelName: document.getElementById('level-name'),
  hint: document.getElementById('hint'),
  overlay: document.getElementById('overlay'),
  overlayTitle: document.getElementById('overlay-title'),
  overlayText: document.getElementById('overlay-text'),
  overlaySub: document.getElementById('overlay-sub'),
  overlayCoins: document.getElementById('overlay-coins'),
  creditsBack: document.getElementById('credits-back'),
  coinsNumber: document.getElementById('coins-number'),
  menuCoinsNumber: document.getElementById('menu-coins-number'),
  shopCoinsNumber: document.getElementById('shop-coins-number'),
  shop: document.getElementById('shop'),
  shopSkins: document.getElementById('shop-skins'),
  shopHats: document.getElementById('shop-hats'),
  shopShirts: document.getElementById('shop-shirts'),
  shopPants: document.getElementById('shop-pants'),
  shopDances: document.getElementById('shop-dances'),
  shopMessage: document.getElementById('shop-message'),
  shopSearch: document.getElementById('shop-search'),
  shopSort: document.getElementById('shop-sort'),
  shopCollection: document.getElementById('shop-collection'),
  shopCollectionFill: document.getElementById('shop-collection-fill'),
  secretCodeInput: document.getElementById('secret-code-input'),
  secretCodeButton: document.getElementById('secret-code-button'),
  secretCodeStatus: document.getElementById('secret-code-status'),
  hardcoreToggle: document.getElementById('hardcore-toggle'),
  hardcoreHelp: document.getElementById('hardcore-help'),
  milestoneHelp: document.getElementById('milestone-help'),
  hardcoreStatus: document.getElementById('hardcore-status'),
  slowmoStatus: document.getElementById('slowmo-status'),
  windStatus: document.getElementById('wind-status'),
  moonStatus: document.getElementById('moon-status'),
  blackHoleStatus: document.getElementById('blackhole-status'),
  potionStatus: document.getElementById('potion-status'),
  levelSelect: document.getElementById('level-select'),
  levelList: document.getElementById('level-list'),
  levelSelectMessage: document.getElementById('level-select-message'),
  published: document.getElementById('published'),
  publishedList: document.getElementById('published-list'),
  publishedSearch: document.getElementById('published-search'),
  publishedMessage: document.getElementById('published-message'),
};
const KEY = (label) => `<span class="key">${label}</span>`;

// --- Speedometer ---
const SPEEDOMETER = {
  scale: 5,                // one unit of game speed is shown as this many...
  unit: 'km/h',            // ...in this unit (it is only for show; the game has no real kilometres)
};
const speedoNeedle = document.getElementById('speedo-needle');
const speedoNumber = document.getElementById('speedo-number');
document.getElementById('speedo-unit').textContent = SPEEDOMETER.unit;
let speedoShown = 0;       // how full the dial is, from 0 to 1 (eased, so the needle does not jitter)
let speedoText = '';
let progressPercent = -1;  // last value drawn in the level progress bar

let levelIndex = 0;
let level = LEVELS[levelIndex];
let sim = createSim(level);
let cam = createCameraRig(level);
let state = 'menu';              // 'menu' (level select, game paused) | 'playing' | 'dead' | 'won'
let hardcoreMode = false;
try { hardcoreMode = localStorage.getItem('stickman-swing-hardcore') === '1'; } catch { /* session-only mode */ }
let lavaX = level.start.x - HARDCORE.startBehind;
let lavaParticleTimer = 0;
let runTime = 0;                 // seconds on the clock
let timerOn = false;
let hooksThisSession = 0;
let clock = 0;                   // seconds since the page loaded (drives idle animations)
let ropeShown = 0;
let viewDistance = CAMERA_DISTANCE;
let viewHalfHeight = 14;
let lastHint = '';
let notice = '';                  // a short message shown at the bottom (for example "Music off")
let noticeUntil = 0;
let winTime = 0;
let celebrationLift = 0;
let celebrationSlide = 0;
let cosmeticTrailTimer = 0;
let danceParticleTimer = 0;
let windParticleTimer = 0;

const pose = { angle: 0, spin: 0, spinAngle: 0, armL: 0, armR: 0, legL: 0, legR: 0, lift: 0, scarfAngle: -Math.PI / 2 };
const hand = { x: 0, y: 0 };   // where the rope starts: the stickman's hooking hand

// --- Progress: best times and which levels are unlocked (kept in the browser's localStorage) ---
// Built-in levels are saved by name; maker levels get their own bestKey, so
// renaming your level (or having two with the same name) never mixes times up.
function levelSaveKey(lv = level) {
  return (lv && (lv.bestKey || lv.name)) || '';
}

function bestTime(lv = level) {
  try { return Number(localStorage.getItem('stickman-swing-best-' + levelSaveKey(lv))) || 0; } catch { return 0; }
}

function saveBestTime(t, lv = level) {
  try { localStorage.setItem('stickman-swing-best-' + levelSaveKey(lv), String(t)); return true; } catch { return false; }
}

// How many levels are open. Level 1 always is; finishing a level opens the next one.
// ALL built-in levels share this one chain now — swinging levels AND the
// Mushroom World levels (201–251) in a single adventure, in order.
// (Players who beat Mushroom levels under the old separate chain keep their
// progress: best times are saved by level name, and the scan below turns
// them straight back into unlocked levels.)
function builtInLevelCount() {
  const i = LEVELS.findIndex((lv) => lv.custom);   // maker/published levels are appended after the built-ins
  return i > 0 ? i : LEVELS.length;
}
function unlockedCount() {
  let n = 1;
  try { n = Number(localStorage.getItem('stickman-swing-unlocked')) || 1; } catch { /* storage unavailable: fine */ }
  // A best time proves that a level was finished. This also lets players who
  // beat the old final level go straight into newly added levels.
  for (let i = 0; i < LEVELS.length; i++) {
    if (LEVELS[i].custom) continue;   // maker levels never unlock story levels
    if (bestTime(LEVELS[i])) n = Math.max(n, i + 2);
  }
  return clamp(n, 1, builtInLevelCount());
}
// Is level i open? Maker/published levels always are; every built-in level
// (swinging + Mushroom World) follows the same one-at-a-time chain.
function isLevelOpen(i) {
  const lv = LEVELS[i];
  if (!lv) return false;
  if (lv.custom) return true;
  return i < unlockedCount();
}

function saveUnlockedCount(n) {
  try { localStorage.setItem('stickman-swing-unlocked', String(n)); return true; } catch { return false; }
}

// Remember Hardcore wins separately from normal best times.
const HARDCORE_BEATEN_KEY = 'stickman-swing-hardcore-beaten';
function loadHardcoreBeaten() {
  try {
    const saved = JSON.parse(localStorage.getItem(HARDCORE_BEATEN_KEY));
    return new Set(Array.isArray(saved) ? saved.filter((key) => LEVELS.some((lv) => levelSaveKey(lv) === key)) : []);
  } catch { return new Set(); }
}
const hardcoreBeaten = loadHardcoreBeaten();

function hasBeatenHardcore(lv = level) { return hardcoreBeaten.has(levelSaveKey(lv)); }

function saveHardcoreBeaten() {
  try { localStorage.setItem(HARDCORE_BEATEN_KEY, JSON.stringify([...hardcoreBeaten])); return true; } catch { return false; }
}

// --- Coins, purchases and equipped items ---
// Everything is kept in one browser save. If storage is blocked, the shop still
// works for this visit; it simply cannot remember the purchases next time.
const PROFILE_KEY = 'stickman-swing-shop-v1';

function loadProfile() {
  const profile = {
    coins: 0,
    flightPotion: 0,
    ownedSkins: ['classic'], ownedHats: ['none'], ownedShirts: ['none'], ownedPants: ['none'], ownedDances: ['cheer'],
    selectedSkin: 'classic', selectedHat: 'none', selectedShirt: 'none', selectedPants: 'none', selectedDance: 'cheer',
    achievements: [],                                     // trophy ids you have earned (never bought!)
    secretCodeRedeemed: false, secretCodeReward: null,   // the secret code works once, ever
  };
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
    if (!saved || typeof saved !== 'object') return profile;
    const coins = Number(saved.coins);
    profile.coins = Number.isFinite(coins) ? clamp(Math.floor(coins), 0, 999999) : 0;
    profile.flightPotion = saved.flightPotion === 1 ? 1 : 0; // inventory is always capped at one
    profile.secretCodeRedeemed = saved.secretCodeRedeemed === true;
    profile.achievements = Array.isArray(saved.achievements)
      ? ACHIEVEMENTS.filter((a) => saved.achievements.includes(a.id)).map((a) => a.id) : [];
    profile.secretCodeReward = SKINS.some((skin) => skin.mythic && skin.id === saved.secretCodeReward) ? saved.secretCodeReward : null;
    // New clothing slots get their free default items when an old save opens.
    for (const type of Object.values(SHOP_TYPES)) {
      for (const item of type.items) {
        if (Array.isArray(saved[type.owned]) && saved[type.owned].includes(item.id) && !profile[type.owned].includes(item.id)) {
          profile[type.owned].push(item.id);
        }
      }
      if (profile[type.owned].includes(saved[type.selected])) profile[type.selected] = saved[type.selected];
    }
  } catch { /* missing or damaged save: use a fresh profile */ }
  return profile;
}

const profile = loadProfile();

function saveProfile() {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); return true; } catch { return false; }
}

// --- Milestone skins: a free, unbuyable skin for every 50 levels finished ---
// "Finished" means the level has a best time saved. Replaying a level you
// already beat does not count twice, so 50 finished levels = 50 different levels.
function completedLevelCount() {
  return LEVELS.filter((lv) => !lv.custom && bestTime(lv)).length;   // maker levels don't count toward milestone skins
}

// Give the player every milestone skin they have earned but do not own yet.
// Returns the skins that were JUST earned, so callers can celebrate them.
// This runs when a level is won, when the shop opens, and once at startup —
// so players who finished levels before milestone skins existed get theirs too.
function grantMilestoneSkins() {
  const finished = completedLevelCount();
  const newlyEarned = [];
  for (const skin of SKINS) {
    if (skin.requiredLevels && finished >= skin.requiredLevels && !profile.ownedSkins.includes(skin.id)) {
      profile.ownedSkins.push(skin.id);
      newlyEarned.push(skin);
    }
  }
  if (newlyEarned.length) saveProfile();
  return newlyEarned;
}

// The next milestone skin still to earn (for progress hints), or null when all are earned.
function nextMilestoneSkin() {
  const finished = completedLevelCount();
  return SKINS.find((skin) => skin.requiredLevels && finished < skin.requiredLevels) || null;
}

// 👑 THE FINAL REWARDS: beat The Everything Fortress (the level flagged
// `finalMushroom`) and you forever earn the coolest skin, hat, shirt and
// dance ever made — plus the EVERYTHING CONQUERED achievement. They can
// never be bought. This runs when that level is won, when the shop opens,
// and at startup (so an old save that already beat it gets rewarded too).
// Returns the items that were JUST earned, so callers can celebrate them.
function finalMushroomLevel() {
  return LEVELS.find((lv) => lv[FINAL_LEVEL_FLAG] && !lv.custom) || null;
}
function hasBeatenFinalLevel() {
  const lv = finalMushroomLevel();
  return Boolean(lv && bestTime(lv));
}
function grantFinalRewards() {
  const granted = [];
  if (!hasBeatenFinalLevel()) return { items: granted, achievement: null };
  for (const type of Object.values(SHOP_TYPES)) {
    for (const item of type.items) {
      if (item.finalReward && !profile[type.owned].includes(item.id)) {
        profile[type.owned].push(item.id);
        profile[type.selected] = item.id;   // wear the crown right away, champion!
        granted.push(item);
      }
    }
  }
  let achievement = null;
  for (const trophy of ACHIEVEMENTS) {
    if (!profile.achievements.includes(trophy.id)) {
      profile.achievements.push(trophy.id);
      achievement = trophy;
    }
  }
  if (granted.length || achievement) {
    if (granted.some((item) => SKINS.includes(item) || HATS.includes(item) || SHIRTS.includes(item) || PANTS.includes(item))) applySkin();
    saveProfile();
  }
  return { items: granted, achievement };
}

// The Save button writes every kind of progress. Wins and purchases also save automatically.
function saveGame() {
  let saved = saveProfile();
  if (!saveHardcoreBeaten()) saved = false;
  if (!saveUnlockedCount(unlockedCount())) saved = false;
  for (const lv of LEVELS) {
    const best = bestTime(lv);
    if (best && !saveBestTime(best, lv)) saved = false;
  }
  try { localStorage.setItem('stickman-swing-hardcore', hardcoreMode ? '1' : '0'); } catch { saved = false; }
  return saved;
}

function updateCoinLabels() {
  hud.coinsNumber.textContent = profile.coins;
  hud.menuCoinsNumber.textContent = profile.coins;
  hud.shopCoinsNumber.textContent = profile.coins;
}

function renderPotionShop() {
  const owned = profile.flightPotion === 1;
  const button = document.getElementById('buy-flight-potion');
  document.getElementById('flight-potion-owned').textContent = `Holding ${owned ? 1 : 0} / 1${owned ? ' · Ready for your next level!' : ' · 12% cache chance'}`;
  document.getElementById('flight-potion-card').classList.toggle('equipped', owned);
  button.textContent = owned ? 'Potion Ready · 1 / 1' : `Buy Potion · ${FLIGHT_POTION.price}`;
  button.disabled = owned;
  button.className = owned ? '' : 'buy';
  button.setAttribute('aria-pressed', String(owned));
}

function buyFlightPotion() {
  if (profile.flightPotion >= 1) {
    hud.shopMessage.textContent = 'You already hold a Flight Potion. You can only carry one!';
    sounds.no();
    return;
  }
  if (profile.coins < FLIGHT_POTION.price) {
    const needed = FLIGHT_POTION.price - profile.coins;
    hud.shopMessage.textContent = `You need ${needed} more coins for a Flight Potion. Try the treasure levels!`;
    sounds.no();
    return;
  }
  profile.coins -= FLIGHT_POTION.price;
  profile.flightPotion = 1;
  saveProfile();
  hud.shopMessage.textContent = 'Flight Potion ready! Press F or its HUD button during a level to fly.';
  sounds.buy();
  renderShop();
}

function activateFlightPotion() {
  if (state !== 'playing') return;
  if (level.jumpOnly) { showNotice('No flying in this level — just running, jumping and swinging! 🎮', 2); sounds.no(); return; }
  wakeAudio();
  if (sim.flightTime > 0) { showNotice('Flight Potion is already active!', 1); return; }
  if (profile.flightPotion < 1) { showNotice('No Flight Potion. Buy one or find one rarely in caches!', 2); sounds.no(); return; }
  profile.flightPotion = 0;
  saveProfile();
  updateCoinLabels();
  sim.hook = -1;
  sim.zip = -1;
  sim.taut = false;
  sim.flightTime = FLIGHT_POTION.duration;
  sim.events.push('flight-start');
}

function applySkin() {
  const skin = SKINS.find((item) => item.id === profile.selectedSkin) || SKINS[0];
  const bodyMaterial = skin.glow
    ? new THREE.MeshLambertMaterial({ color: skin.color, emissive: skin.glow, emissiveIntensity: 0.65, flatShading: true })
    : mat(skin.color);
  const scarfMaterial = skin.glow
    ? new THREE.MeshLambertMaterial({ color: skin.scarf, emissive: skin.glow, emissiveIntensity: 0.4, flatShading: true })
    : mat(skin.scarf);
  for (const part of stickman.skinParts) part.material = bodyMaterial;
  for (const part of stickman.scarfMeshes) part.material = scarfMaterial;
  for (const [name, group] of Object.entries(stickman.accessories)) {
    // A shop hat replaces bulky skin headgear; a visor can still be worn with it.
    // A shop hat replaces bulky skin HEADGEAR (crown, halo, horns...), but a
    // visor sits on the face and Legend wings sit on the BACK — so those two
    // stay on with any hat or helmet, including the Space Helmet.
    group.visible = skin.accessory === name && (profile.selectedHat === 'none' || name === 'visor' || name === 'wings');
  }
  for (const [id, group] of Object.entries(stickman.hatGroups)) group.visible = profile.selectedHat === id;
  for (const [id, group] of Object.entries(stickman.shirtGroups)) group.visible = profile.selectedShirt === id;
  for (const [id, sleeves] of Object.entries(stickman.shirtSleeves)) {
    for (const sleeve of sleeves) sleeve.visible = profile.selectedShirt === id;
  }
  for (const [id, group] of Object.entries(stickman.pantsGroups)) group.visible = profile.selectedPants === id;
  for (const [id, parts] of Object.entries(stickman.pantsLegs)) {
    for (const part of parts) part.visible = profile.selectedPants === id;
  }
  stickman.visorMesh.material = mat(skin.scarf);
  // Milestone wings have their own colour (gold, fiery orange, cyan...) and
  // glow softly, so each milestone skin has its own wing colour.
  const wingMaterial = skin.glow
    ? new THREE.MeshLambertMaterial({ color: skin.wingColor || skin.scarf, emissive: skin.glow, emissiveIntensity: 0.7, flatShading: true })
    : mat(skin.wingColor || skin.scarf);
  for (const mesh of stickman.wingMeshes) mesh.material = wingMaterial;
}

function hardcoreCoins(baseAmount) {
  return hardcoreMode ? Math.round(baseAmount * HARDCORE.coinMultiplier) : baseAmount;
}

function rewardForTime(time, lv = level) {
  let baseCoins, label;
  if (time <= lv.coinTimes.gold) { baseCoins = COIN_REWARDS.gold; label = 'Gold speed reward!'; }
  else if (time <= lv.coinTimes.silver) { baseCoins = COIN_REWARDS.silver; label = 'Silver speed reward!'; }
  else { baseCoins = COIN_REWARDS.finish; label = 'Finish reward'; }
  return {
    coins: hardcoreCoins(baseCoins),
    label: label + (hardcoreMode ? ' Hardcore +50%!' : ''),
  };
}

const CREDITS_HTML = `<span class="credits"><span class="credits-title">CREDITS</span>`
  + `<span class="credit-name">Thurston Beers</span><span class="credit-name">Jacob Beers</span>`
  + `<span class="made-with">Made with AI</span><span class="made-with">Inspired by Stickman Hook</span></span>`;

function showOverlay(title, text, sub, coinText = '') {
  hud.overlayTitle.textContent = title;
  hud.overlayText.innerHTML = text;
  hud.overlaySub.innerHTML = sub;
  hud.overlayCoins.innerHTML = coinText;
  hud.creditsBack.classList.add('hidden');
  hud.overlay.classList.remove('hidden');
}

function hideOverlay() {
  hud.overlay.classList.add('hidden');
  hud.creditsBack.classList.add('hidden');
}

function showCredits() {
  state = 'credits';
  hideLevelSelect();
  hideShop();
  showOverlay('STICKMAN SWING', '', `${CREDITS_HTML}<br>Press ${KEY('L')} or ${KEY('ESC')} to go back`);
  hud.creditsBack.classList.remove('hidden');
}

function showNotice(text, seconds = 1.6) {
  notice = text;
  noticeUntil = clock + seconds;
}

// --- Level select screen ---
const LOCK_ICON = '<span class="lock"></span>';

function updateHardcoreUI() {
  hud.hardcoreToggle.textContent = `Hardcore: ${hardcoreMode ? 'ON' : 'OFF'}`;
  hud.hardcoreToggle.setAttribute('aria-pressed', String(hardcoreMode));
  hud.hardcoreToggle.classList.toggle('active', hardcoreMode);
  hud.hardcoreHelp.classList.toggle('active', hardcoreMode);
  hud.hardcoreHelp.textContent = hardcoreMode
    ? 'Hardcore is ON: outrun the faster lava for 50% more coins. One touch means game over!'
    : 'Want a bigger challenge? Outrun the lava for 50% more coins. Press H to toggle.';
}

function toggleHardcore() {
  if (state !== 'menu') return;
  hardcoreMode = !hardcoreMode;
  try { localStorage.setItem('stickman-swing-hardcore', hardcoreMode ? '1' : '0'); } catch { /* session-only mode */ }
  updateHardcoreUI();
  renderLevelCards();                                      // show the normal or boosted coin prizes
  hud.levelSelectMessage.textContent = hardcoreMode ? 'Hardcore activated: faster lava, 50% more coins!' : 'Hardcore mode off. Normal rules and rewards restored.';
}

function escHtml(text) {   // names published by other players are plain text, never markup
  return String(text == null ? '' : text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function renderLevelCards() {
  hud.levelList.innerHTML = '';
  const firstCustom = LEVELS.findIndex((lv) => lv.custom);
  LEVELS.forEach((lv, i) => {
    // One adventure now: swinging levels flow straight into Mushroom World
    // (levels 201–251) in the same list and unlock chain — no separate section.
    if (i === firstCustom) {
      const heading = document.createElement('div');
      heading.className = 'level-world-heading';
      heading.textContent = '★ My Levels & Published Levels';
      hud.levelList.appendChild(heading);
    }
    const open = isLevelOpen(i);            // the one main chain, or always-open maker levels
    const best = bestTime(lv);
    const beatenHardcore = hasBeatenHardcore(lv);
    const card = document.createElement('button');
    card.className = 'level-card' + (open ? '' : ' locked') + (beatenHardcore ? ' hardcore-beaten' : '');
    card.dataset.levelIndex = i;            // so a locked-card wiggle finds me even with headings in between
    card.innerHTML = `<span class="num">${i + 1}</span><span class="name">${escHtml(lv.name)}</span>`
      + `<span class="best">${open ? (best ? 'Best ' + best.toFixed(2) + ' s' : 'Not finished yet') : LOCK_ICON + 'Finish level ' + i + ' to unlock'}</span>`
      + (beatenHardcore ? '<span class="hardcore-complete">★ HARDCORE BEATEN</span>' : '')
      + (lv.publishedId ? `<span class="mechanic">🌍 PUBLISHED · by ${escHtml(lv.author || 'Anonymous')}</span>` : '')
      + (lv.custom && !lv.publishedId ? '<span class="mechanic">★ MY LEVEL</span>' : '')
      + (lv.snowy ? '<span class="mechanic">SNOWY</span>' : '')
      + (lv.castle ? '<span class="mechanic">CASTLE</span>' : '')
      + (lv.vertical ? `<span class="mechanic">${lv.finishY > lv.start.y + 10 ? '⬆ CLIMBS UP' : lv.finishY < lv.start.y - 10 ? '⬇ DROPS DOWN' : '⬆⬇ UP & DOWN'}</span>` : (lv.finishPoint && lv.finishY > lv.start.y + 10 ? '<span class="mechanic">⬆ CLIMBS UP</span>' : ''))
      + (!lv.vertical && lv.finishPoint && lv.finishY < lv.start.y - 10 ? '<span class="mechanic">⬇ DROPS DOWN</span>' : '')
      + (lv.portals?.length ? '<span class="mechanic">MAGIC PORTALS</span>' : '')
      + (lv.boosts?.length ? '<span class="mechanic">BOOST RINGS</span>' : '')
      + (lv.ziplines?.length ? '<span class="mechanic">MASSIVE ZIPLINE</span>' : '')
      + (lv.archers?.length ? `<span class="mechanic">${lv.archers.length} ARCHER${lv.archers.length === 1 ? '' : 'S'}</span>` : '')
      + (lv.moonZones?.length ? `<span class="mechanic">🌙 MOON GRAVITY</span>` : '')
      + (lv.blackHoles?.length ? `<span class="mechanic">🕳️ BLACK HOLES (${lv.blackHoles.length})</span>` : '')
      + (lv[FINAL_LEVEL_FLAG] ? '<span class="mechanic">👑 FINAL LEVEL · EVERYTHING · BEAT IT FOR THE ULTIMATE OUTFIT + ACHIEVEMENT</span>' : '')
      + (lv.jumpOnly ? '<span class="mechanic">🎮 JUMPING ONLY</span>' : lv.mushroom ? '<span class="mechanic">🎮 INSIDE THE GAME · RUN + JUMP + SWING</span>' : '')
      + (lv.walkers?.length ? `<span class="mechanic">${lv.walkers.length} GLITCHBUG${lv.walkers.length === 1 ? '' : 'S'}</span>` : '')
      + (lv.slowZones?.length ? `<span class="mechanic">${lv.slowZones.length} SLOW ZONE${lv.slowZones.length === 1 ? '' : 'S'}</span>` : '')
      + (lv.windZones?.length ? `<span class="mechanic">WIND CURRENTS</span>` : '')
      + (lv.coinCaches?.length ? `<span class="mechanic">${lv.coinCaches.length} COIN CACHE${lv.coinCaches.length === 1 ? '' : 'S'}</span>` : '')
      + (lv.publishedId
        ? '<span class="best">Published level · just for fun, no shop coins</span>'
        : lv.custom
          ? '<span class="best">Maker level · no shop coins</span>'
        : `<span class="best">≤${lv.coinTimes.gold}s: ${hardcoreCoins(COIN_REWARDS.gold)} coins · ≤${lv.coinTimes.silver}s: ${hardcoreCoins(COIN_REWARDS.silver)}</span>`);
    card.addEventListener('click', () => chooseLevel(i));
    hud.levelList.appendChild(card);
  });
  hud.levelSelectMessage.textContent = '';
  // Show how close the player is to their next milestone skin.
  if (hud.milestoneHelp) {
    const finished = completedLevelCount();
    const next = nextMilestoneSkin();
    hud.milestoneHelp.textContent = next
      ? `★ Milestone skin: finish ${next.requiredLevels} levels to earn the ${next.name}! You have finished ${finished}/${next.requiredLevels}.`
      : `★ You finished ${finished} levels — every milestone skin is yours. Legendary swinging!`;
  }
}

function showLevelSelect() {
  state = 'menu';                                               // the game waits here until a level is picked
  hideOverlay();
  hideShop();
  hideMakerOverlay();
  hidePublishedOverlay();
  updateCoinLabels();
  updateHardcoreUI();
  renderLevelCards();
  lavaView.group.visible = false;
  hud.hardcoreStatus.classList.add('hidden');
  hud.slowmoStatus.classList.add('hidden');
  hud.windStatus.classList.add('hidden');
  hud.levelProgress.classList.add('hidden');
  hud.levelSelect.classList.remove('hidden');
}

function hideLevelSelect() { hud.levelSelect.classList.add('hidden'); }

function chooseLevel(i) {
  if (!isLevelOpen(i)) {     // still locked: wiggle the card and say why (maker levels skip the lock)
    const card = hud.levelList.querySelector(`[data-level-index="${i}"]`);   // headings between cards break child indexes
    if (card) {
      card.classList.remove('shake');
      void card.offsetWidth;                                      // makes the animation restart
      card.classList.add('shake');
    }
    hud.levelSelectMessage.textContent = `Level ${i + 1} is locked. Finish level ${i} first!`;
    return;
  }
  wakeAudio();
  startLevel(i);
}

function updateBestLabel() {
  const best = bestTime();
  hud.best.textContent = best ? 'BEST ' + best.toFixed(2) : 'BEST --';
}

function startLevel(index) {
  levelIndex = index;
  level = LEVELS[levelIndex];
  if (level.publishedId) recordPublishedPlay(level.publishedId);   // tell the server someone is playing it
  buildSky(level.theme);
  buildLevel(level);
  const last = level.platforms[level.platforms.length - 1];
  buildScenery(level.platforms[0].x - 60, last.x + last.w / 2 + 20, level.camMinY - 15.5, level.theme);
  hud.levelName.textContent = 'Level ' + (levelIndex + 1) + ' · ' + level.name;
  updateBestLabel();
  restart();
}

// Enter moves on to the next level (and back to the first one after the last).
function nextLevel() {
  startLevel((levelIndex + 1) % LEVELS.length);
}

function restart() {
  sim = createSim(level);
  cam = createCameraRig(level);
  runTime = 0;
  timerOn = false;
  ropeShown = 0;
  winTime = 0;
  celebrationLift = 0;
  lavaX = level.start.x - HARDCORE.startBehind;
  lavaParticleTimer = 0;
  lavaView.group.visible = hardcoreMode;
  hud.hardcoreStatus.classList.toggle('hidden', !hardcoreMode);
  hud.hardcoreStatus.classList.remove('danger');
  hud.slowmoStatus.classList.add('hidden');
  hud.windStatus.classList.add('hidden');
  hud.levelProgress.classList.remove('hidden');
  progressPercent = -1;
  pose.angle = 0; pose.spin = 0; pose.spinAngle = 0; pose.lift = FEET_DROP;
  state = 'playing';
  hideOverlay();
  hideLevelSelect();
  hideShop();
  hidePublishedOverlay();
  hud.timer.textContent = '0.00';
  if (level.tip) showNotice(level.tip, 4.5);
}

function win() {
  state = 'won';
  sim.finished = true;
  sim.flightTime = 0;
  winTime = 0;
  danceParticleTimer = 0;
  sim.vx *= 0.4;                                               // "stick the landing"
  const previous = bestTime();
  const isBest = !previous || runTime < previous;
  if (isBest) saveBestTime(runTime);
  // Crossing a 50-level milestone with this finish unlocks a brand-new skin.
  const newlyEarnedSkins = grantMilestoneSkins();
  // 👑 Beating THE FINAL level grants the ultimate outfit + achievement.
  const finalRewards = level[FINAL_LEVEL_FLAG] ? grantFinalRewards() : { items: [], achievement: null };
  if (hardcoreMode) {
    hardcoreBeaten.add(levelSaveKey());
    saveHardcoreBeaten();
  }
  updateBestLabel();
  const reward = rewardForTime(runTime);
  const earnedCoins = level.custom ? 0 : reward.coins;   // maker levels are just for fun: finishing one pays no shop coins
  profile.coins = clamp(profile.coins + earnedCoins, 0, 999999);
  saveProfile();
  updateCoinLabels();
  sounds.win();
  const colors = [0xff5a5a, 0xffe14d, 0x63ff8f, 0x5ab8ff, 0xff8ad8];
  for (const c of colors) burst(sim.x, sim.y + 1, c, 14, 13, 1.3);
  if (newlyEarnedSkins.length) {                        // extra fireworks for a new milestone skin
    for (const skin of newlyEarnedSkins) {
      for (const c of (skin.trail || colors)) burst(sim.x, sim.y + 1.5, c, 18, 16, 1.6);
    }
  }
  if (finalRewards.items.length) {                      // 👑 the biggest fireworks in the game!
    for (const c of [0xffd21f, 0xffffff, 0xff4fd8, 0x36ffe1, 0xff5a36, 0x7dff4d]) burst(sim.x, sim.y + 2, c, 22, 18, 1.8);
  }
  const next = (levelIndex + 1) % LEVELS.length;
  // Finishing a level opens the next one — one single chain for ALL built-in
  // levels (swinging, snow, castle, space AND Mushroom World 201–251).
  const builtInCount = builtInLevelCount();
  let openedNew = false;
  if (!level.custom && levelIndex + 1 < builtInCount && unlockedCount() <= levelIndex + 1) {
    saveUnlockedCount(levelIndex + 2);
    openedNew = true;
  }
  // GAME COMPLETE is for finishing EVERY built-in level, shown on the finale.
  const allBuiltInBeaten = completedLevelCount() >= builtInCount;
  const chainFinale = levelIndex === builtInCount - 1;
  const finalLevel = allBuiltInBeaten && chainFinale;
  const timeText = `Time: ${runTime.toFixed(2)} s` + (isBest ? ' &nbsp;—&nbsp; new best!' : ` &nbsp;(best ${previous.toFixed(2)})`);
  const skinText = newlyEarnedSkins.length
    ? `<br><span class="skin-unlock">★ NEW SKIN UNLOCKED: ${newlyEarnedSkins.map((skin) => skin.name).join(', ')}! Press ${KEY('S')} to open the shop and equip it!</span>`
    : '';
  const finalText = finalRewards.items.length
    ? `<br><span class="skin-unlock">👑 YOU BEAT THE EVERYTHING FORTRESS! 👑<br>NEW ULTIMATE OUTFIT EQUIPPED: ${finalRewards.items.map((item) => item.name).join(' · ')}!${finalRewards.achievement ? `<br>🏆 ACHIEVEMENT EARNED: ${finalRewards.achievement.name}! 🏆` : ''}</span>`
    : (level[FINAL_LEVEL_FLAG] && hasBeatenFinalLevel() ? `<br><span class="skin-unlock">🏆 Achievement: EVERYTHING CONQUERED — you are the King of Everything!</span>` : '');
  const normalSub = (openedNew ? `Level ${levelIndex + 2} unlocked! &nbsp;·&nbsp; ` : '')
    + `Press ${KEY('SPACE')} or click to play again`
    + (LEVELS.length > 1 ? ` &nbsp;·&nbsp; ${KEY('ENTER')} for level ${next + 1}` : '')
    + ` &nbsp;·&nbsp; ${KEY('L')} levels &nbsp;·&nbsp; ${KEY('S')} shop` + skinText + finalText;
  const credits = `${CREDITS_HTML}<br>`
    + `Press ${KEY('SPACE')} or click to replay the finale &nbsp;·&nbsp; ${KEY('L')} levels &nbsp;·&nbsp; ${KEY('S')} shop` + skinText + finalText;
  showOverlay(
    finalLevel ? 'GAME COMPLETE!' : 'FINISH!',
    finalLevel ? `All ${LEVELS.length} levels complete!<br>${timeText}` : timeText,
    finalLevel ? credits : normalSub,
    level.custom ? 'Maker level · no shop coins' : `<span class="coin"></span> +${reward.coins} coins &nbsp;·&nbsp; ${reward.label}`,
  );
}

function die(reason = 'fall') {
  state = 'dead';
  sim.finished = true;
  sim.flightTime = 0;
  sounds.fail();
  const lavaDeath = reason === 'lava';
  const arrowDeath = reason === 'arrow';
  const walkerDeath = reason === 'walker';
  burst(sim.x, sim.y + 0.8, lavaDeath ? 0xff6a00 : arrowDeath ? 0xff4b4b : walkerDeath ? 0xd94f3d : 0xffffff, 12, 7, 0.6);
  if (lavaDeath || arrowDeath || walkerDeath) burst(sim.x, sim.y + 0.8, 0xffe14d, 10, 9, 0.7);
  showOverlay(
    lavaDeath ? 'LAVA!' : arrowDeath ? 'ARROW HIT!' : walkerDeath ? 'GLITCHBUG!' : 'WHOOPS!',
    lavaDeath
      ? 'The lava caught you. Keep moving to stay ahead!'
      : arrowDeath
        ? 'An archer caught you. Keep moving or change height to dodge!'
        : walkerDeath
          ? 'You bumped a glitchbug’s side! Stomp it on the back from above instead.'
          : 'You fell into the clouds.',
    `Press ${KEY('SPACE')} or click to try again &nbsp;·&nbsp; ${KEY('L')} levels`,
  );
}

// Falling below the bottom of the screen (or into the cloud sea) means you fail.
function killLine() {
  return Math.max(cam.y - viewHalfHeight - 1.5, level.camMinY - 16);
}

function handleEvents() {
  for (const e of sim.events) {
    if (e.startsWith('hook:')) {
      const i = Number(e.slice(5));
      hooksThisSession++;
      ropeShown = 0;
      const a = anchorAt(level.anchors[i], sim.t, probe);
      anchorViews[i].pop = 1;
      burst(a.x, a.y, 0xffffff, 6, 6, 0.35);
      sounds.hook();
    } else if (e === 'release') {
      const speed = Math.hypot(sim.vx, sim.vy);
      pose.spin = -Math.sign(sim.vx || 1) * clamp(speed * 0.5, 6, 14);   // tumble after letting go
      pose.spinAngle = pose.angle;
      burst(sim.x, sim.y, 0xfff3b0, 5, 4, 0.3);
      sounds.release();
    } else if (e === 'catch') {
      sounds.catch();
    } else if (e === 'land') {
      burst(sim.x, sim.y + 0.2, 0xffffff, 5, 4, 0.35);
      sounds.land();
    } else if (e === 'jump') {
      burst(sim.x, sim.y + 0.2, 0xffffff, 7, 5, 0.35);
      sounds.jump();
    } else if (e.startsWith('boost:')) {
      const i = Number(e.slice(6));
      boostViews[i].flash = 1;
      burst(sim.x, sim.y + 0.8, 0x36ffe1, 12, 10, 0.55);
      burst(sim.x, sim.y + 0.8, 0xffffff, 6, 7, 0.4);
      showNotice('BOOST!', 0.8);
      sounds.boost();
    } else if (e.startsWith('cache:')) {
      const i = Number(e.slice(6));
      const cache = level.coinCaches[i];
      const value = cache.value || COIN_CACHE_RULES.value;
      // Maker levels pay out nothing: no shop coins and no lucky potion from their caches.
      const foundPotion = !level.custom && profile.flightPotion === 0 && Math.random() < FLIGHT_POTION.cacheChance;
      if (!level.custom) profile.coins = clamp(profile.coins + value, 0, 999999);
      if (foundPotion) profile.flightPotion = 1;
      saveProfile();
      updateCoinLabels();
      burst(cache.x, cache.y + 1, 0xffd21f, 18, 11, 0.8);
      burst(cache.x, cache.y + 1, foundPotion ? 0x36ffe1 : 0xffffff, 8, 8, 0.55);
      showNotice(level.custom
        ? 'COIN CACHE! (Maker levels give no shop coins)'
        : `COIN CACHE! +${value} coins${foundPotion ? ' · RARE FLIGHT POTION!' : ' for the shop!'}`, 2.5);
      sounds.cache();
      if (foundPotion) sounds.potion();
    } else if (e.startsWith('coin:')) {
      const i = Number(e.slice(5));
      const c = (level.coins || [])[i];
      if (c && !level.custom) { profile.coins = clamp(profile.coins + (c.value || 1), 0, 999999); saveProfile(); updateCoinLabels(); }
      if (c) burst(c.x, c.y, 0xffd21f, 5, 4, 0.35);
      sounds.coin();
    } else if (e.startsWith('question:')) {
      const i = Number(e.slice(9));
      const b = (level.questionBlocks || [])[i];
      if (questionViews[i]) { questionViews[i].bump = 1; questionViews[i].setUsed(); }
      if (b && !level.custom) { profile.coins = clamp(profile.coins + (b.value || 5), 0, 999999); saveProfile(); updateCoinLabels(); }
      if (b) burst(b.x, b.y + 1.4, 0xffd21f, 10, 7, 0.5);
      showNotice(b && !level.custom ? `BONUS BLOCK! +${b.value || 5} coins` : 'BONUS BLOCK!', 1.6);
      sounds.bump();
      sounds.coin();
    } else if (e.startsWith('stomp:')) {
      const i = Number(e.slice(6));
      const w = (level.walkers || [])[i];
      const st = sim.walkerState[i];
      const value = (w && w.value) || 5;
      if (!level.custom) { profile.coins = clamp(profile.coins + value, 0, 999999); saveProfile(); updateCoinLabels(); }
      if (st && w) burst(st.x, w.y + 1, 0xffffff, 10, 6, 0.45);
      if (st && w) burst(st.x, w.y + 1.2, 0xd94f3d, 6, 5, 0.4);
      showNotice(level.custom ? 'STOMP!' : `STOMP! +${value} coins`, 1.4);
      sounds.stomp();
    } else if (e === 'flight-start') {
      burst(sim.x, sim.y + 0.8, 0x36ffe1, 22, 12, 0.9);
      showNotice('FLIGHT! Hold SPACE / touch to rise · A/D to fly left/right', 3);
      sounds.potion();
    } else if (e === 'flight-end') {
      showNotice('Flight ended—back to the grappling hook!', 1.5);
      sounds.normal();
    } else if (e === 'slow-enter') {
      showNotice('SLOW MOTION! Exit the glowing zone to return to normal speed.', 1.8);
      sounds.slow();
    } else if (e === 'moon-enter') {
      burst(sim.x, sim.y + 0.8, 0xd9c8ff, 12, 8, 0.6);
      showNotice('🌙 MOON GRAVITY! Gravity is weak in here — you float! Swing gently and fly far.', 2.2);
      sounds.jump();
    } else if (e === 'wind-enter') {
      burst(sim.x, sim.y + 0.8, 0xffffff, 14, 9, 0.7);
      burst(sim.x, sim.y + 0.8, 0xa8f4ff, 10, 8, 0.6);
      showNotice('WIND CURRENT! Ride the gust up and forwards — let go at the top!', 1.8);
      sounds.wind();
    } else if (e === 'slow-exit') {
      showNotice('NORMAL SPEED', 0.8);
      sounds.normal();
    } else if (e.startsWith('arrow:')) {
      const i = Number(e.slice(6));
      const a = level.archers[i];
      const direction = a.direction ?? -1;
      archerViews[i].flash = 1;
      burst(a.x + (direction || -1) * 0.7, a.y + ARCHER_RULES.muzzleHeight, 0xffe14d, 5, 4, 0.3);
      sounds.arrow();
    } else if (e.startsWith('zipline:')) {
      burst(sim.x, sim.y + ZIPLINE_DROP, 0xffe14d, 12, 8, 0.5);
      showNotice('ZIPLINE! Release SPACE to jump off.', 2);
      sounds.boost();
    } else if (e === 'zipline-end') {
      burst(sim.x, sim.y + ZIPLINE_DROP, 0xffe14d, 18, 11, 0.65);
      burst(sim.x, sim.y + ZIPLINE_DROP, 0xffffff, 8, 8, 0.5);
      showNotice('BIG AIR!', 1);
      sounds.release();
    } else if (e.startsWith('portal:')) {
      const i = Number(e.slice(7));
      if (portalViews[i]) portalViews[i].flash = 1;
      burst(sim.x, sim.y + 0.65, 0xc368ff, 14, 8, 0.55);
      burst(sim.x, sim.y + 0.65, 0x36ffe1, 10, 7, 0.45);
      showNotice('PORTAL!', 0.8);
      sounds.portal();
    } else if (e.startsWith('blackhole:')) {
      burst(sim.x, sim.y + 0.65, 0xc368ff, 18, 12, 0.7);
      burst(sim.x, sim.y + 0.65, 0xffffff, 8, 8, 0.5);
      showNotice('🕳️ BLACK HOLE SLINGSHOT!', 1.2);
      sounds.boost();
    } else if (e.startsWith('bounce:')) {
      const i = Number(e.slice(7));
      padViews[i].squash = 1;
      burst(sim.x, sim.y + 0.3, 0xffe14d, 10, 8, 0.45);
      sounds.bounce();
    }
  }
  sim.events.length = 0;
}

// Normal courses are won by crossing the finish line. Courses that climb UP
// or drop DOWN (and maker/published levels) also win by reaching the finish
// gate itself, wherever in the sky or depths it hangs.
function reachedFinish() {
  if (level.finishPoint && Math.hypot(sim.x - level.finishPoint.x, sim.y - level.finishPoint.y) <= (level.finishRadius || 4)) return true;
  return sim.x >= level.finishX && sim.y >= level.finishY - 0.5;
}

// One small step of game time.
function stepGame(dt) {
  if (state === 'playing') {
    stepPhysicsWithZones(sim, level, input, dt);
    updateCameraRig(cam, sim, level, dt);
    handleEvents();
    // The clock starts on the first hook/ride/flight — or, in Mushroom World,
    // on the first step away from the start spot.
    if (!timerOn && (sim.hook >= 0 || sim.zip >= 0 || sim.flightTime > 0
      || ((level.jumpOnly || level.mushroom) && (sim.x !== level.start.x || sim.y !== level.start.y)))) timerOn = true;
    if (timerOn) {
      runTime += dt;
      // Hardcore lava shares the zone's time scale, so it cannot gain an unfair
      // advantage while the player is in slow motion. The run timer stays real-time.
      if (hardcoreMode) lavaX += ((level.jumpOnly || level.mushroom) ? HARDCORE.lavaSpeedGame : HARDCORE.lavaSpeed) * dt * sim.timeScale;
    }
    if (reachedFinish()) win();
    else if (hardcoreMode && sim.x - HARDCORE.touchRadius <= lavaX) die('lava');
    else if (sim.arrowHit) die('arrow');
    else if (sim.walkerHit) die('walker');
    else if (sim.y < killLine()) die();
  } else if (state === 'won' || state === 'dead') {
    // After winning or falling the stickman keeps moving, but the player has no control.
    stepPhysicsWithZones(sim, level, NO_INPUT, dt);
    if (state === 'won') updateCameraRig(cam, sim, level, dt);
    handleEvents();
  }
  // In the level select ('menu') the game is paused.
}

function updateStickman(dt) {
  const speed = Math.hypot(sim.vx, sim.vy);
  const skin = SKINS.find((item) => item.id === profile.selectedSkin) || SKINS[0];
  if (skin.id === 'prism' || skin.animated) {     // rainbow-shifting skins (Prism + animated milestone skins)
    const hue = (clock * 0.12) % 1;
    const bodyMaterial = stickman.skinParts[0].material;
    bodyMaterial.color.setHSL(hue, 0.85, 0.58);
    bodyMaterial.emissive.setHSL((hue + 0.08) % 1, 0.8, 0.2);
    stickman.scarfMeshes[0].material.color.setHSL((hue + 0.5) % 1, 0.85, 0.72);
  }
  let armL = 0, armR = 0, legL = 0, legR = 0;
  celebrationLift = 0;
  celebrationSlide = 0;

  if (state === 'won') {
    // The equipped celebration works both on the finish island and in mid-air.
    winTime += dt;
    const t = winTime;
    pose.spin = 0;
    if (profile.selectedDance === 'robot') {
      const step = Math.floor(t * 4) % 2;
      armL = step ? Math.PI / 2 : Math.PI;
      armR = step ? Math.PI : -Math.PI / 2;
      legL = step ? 0.35 : -0.2;
      legR = step ? -0.2 : 0.35;
      pose.angle = step ? 0.09 : -0.09;
    } else if (profile.selectedDance === 'disco') {
      const groove = Math.sin(t * 7);
      armL = 2.5 + groove * 0.8;
      armR = 0.8 + groove * 0.8;
      legL = groove * 0.45;
      legR = -groove * 0.45;
      pose.angle = groove * 0.18;
      celebrationLift = Math.max(0, Math.sin(t * 7)) * 0.2;
    } else if (profile.selectedDance === 'backflip') {
      armL = 1.0; armR = -1.0;
      legL = 0.85; legR = -0.65;
      pose.angle = -t * Math.PI * 2;
      celebrationLift = Math.abs(Math.sin(t * Math.PI)) * 1.4;
    } else if (profile.selectedDance === 'worm') {
      const wiggle = Math.sin(t * 8);
      armL = 1.5 + wiggle * 0.3; armR = -1.5 + wiggle * 0.3;
      legL = 0.35 - wiggle * 0.25; legR = -0.35 + wiggle * 0.25;
      pose.angle = 1.05 + wiggle * 0.28;
      celebrationLift = 0.35 + Math.max(0, wiggle) * 0.45;
    } else if (profile.selectedDance === 'moonwalk') {
      const glide = Math.sin(t * 3.2);
      armL = 0.65 + glide * 0.35; armR = -0.45 + glide * 0.35;
      legL = glide * 0.7; legR = -glide * 0.7;
      pose.angle = -0.12 + glide * 0.08;
      celebrationLift = Math.max(0, Math.sin(t * 6.4)) * 0.12;
      celebrationSlide = Math.sin(t * 1.6) * 0.8;
    } else if (profile.selectedDance === 'heropose') {
      armL = Math.PI; armR = -0.65;
      legL = 0.38; legR = -0.38;
      pose.angle = -0.12;
      celebrationLift = 0.35 + Math.sin(t * 3) * 0.08;
    } else if (profile.selectedDance === 'tornado') {
      armL = Math.PI / 2; armR = -Math.PI / 2;
      legL = 0.2; legR = -0.2;
      pose.angle = 0;
      celebrationLift = 0.5 + Math.abs(Math.sin(t * 5)) * 0.6;
    } else if (profile.selectedDance === 'shuffle') {
      const slide = Math.sin(t * 6);
      armL = 0.9 + slide * 0.5; armR = -0.9 - slide * 0.5;
      legL = 0.45 + slide * 0.3; legR = -0.45 + slide * 0.3;
      pose.angle = slide * 0.16;
      celebrationLift = 0.18 + Math.abs(Math.sin(t * 12)) * 0.12;
      celebrationSlide = slide * 0.85;
    } else if (profile.selectedDance === 'starjump') {
      armL = Math.PI / 2; armR = -Math.PI / 2;
      legL = 0.55; legR = -0.55;
      pose.angle = Math.sin(t * 8) * 0.08;
      celebrationLift = Math.abs(Math.sin(t * 4)) * 1.25;
    } else if (profile.selectedDance === 'dab') {
      const step = Math.floor(t * 2) % 2;
      armL = step ? 2.75 : 2.5; armR = -1.25 - step * 0.2;   // one arm high, one across the face — dab!
      legL = 0.42; legR = -0.42;
      pose.angle = 0.34 + Math.sin(t * 4) * 0.05;
      celebrationLift = Math.abs(Math.sin(t * 4)) * 0.3;
    } else if (profile.selectedDance === 'breakdance') {
      armL = 0.7 + Math.sin(t * 10) * 0.4; armR = -0.7 - Math.sin(t * 10) * 0.4;
      legL = 0.8 + Math.cos(t * 14) * 0.55; legR = -0.8 + Math.cos(t * 14 + Math.PI) * 0.55;
      pose.angle = Math.sin(t * 7) * 0.22 - 0.35;
      celebrationLift = 0.3 + Math.abs(Math.sin(t * 7)) * 0.25;
    } else if (profile.selectedDance === 'omni-celebration') {
      // 👑 KING OF EVERYTHING: spin (see rotation.y below), star-jump arms
      // waving, legs kicking and a rainbow firework show all at once.
      const groove = Math.sin(t * 9);
      armL = Math.PI - 0.4 + groove * 0.55; armR = -Math.PI / 2 + groove * 0.55;
      legL = 0.55 + Math.sin(t * 12) * 0.45; legR = -0.55 + Math.sin(t * 12 + Math.PI) * 0.45;
      pose.angle = groove * 0.2;
      celebrationLift = 0.45 + Math.abs(Math.sin(t * 5)) * 0.85;
      danceParticleTimer -= dt;
      if (danceParticleTimer <= 0) {
        danceParticleTimer = 0.09;
        const colors = [0xffd21f, 0xffffff, 0xff4fd8, 0x36ffe1, 0xff5a36, 0x7dff4d];
        burst(sim.x, sim.y + 1 + celebrationLift, colors[Math.floor(t * 10) % colors.length], 5, 8, 0.8);
      }
    } else if (profile.selectedDance === 'prismparty') {
      const groove = Math.sin(t * 8);
      armL = Math.PI + groove * 0.8; armR = Math.PI - groove * 0.8;
      legL = groove * 0.5; legR = -groove * 0.5;
      pose.angle = Math.sin(t * 4) * 0.16;
      celebrationLift = Math.abs(Math.sin(t * 6)) * 0.8;
      danceParticleTimer -= dt;
      if (danceParticleTimer <= 0) {
        danceParticleTimer = 0.12;
        const colors = [0xff4fd8, 0xffe14d, 0x36ffe1, 0x8f7bff];
        burst(sim.x, sim.y + 1 + celebrationLift, colors[Math.floor(t * 8) % colors.length], 4, 7, 0.7);
      }
    } else {
      const wave = Math.sin(t * 10);
      armL = Math.PI - 0.85 + wave * 0.25;
      armR = Math.PI + 0.85 + wave * 0.25;
      legL = 0.25 + wave * 0.15;
      legR = -0.25 - wave * 0.15;
      pose.angle = angleTowards(pose.angle, 0, 1 - Math.exp(-14 * dt));
      celebrationLift = Math.max(0, Math.sin(t * 6)) * 0.35;
    }
    pose.spinAngle = pose.angle;
  } else if (sim.flightTime > 0) {
    // Potion flight: arms out, legs together and a gentle superhero lean.
    armL = Math.PI / 2 + Math.sin(clock * 8) * 0.15;
    armR = -Math.PI / 2 - Math.sin(clock * 8) * 0.15;
    legL = 0.12; legR = -0.12;
    pose.angle = angleTowards(pose.angle, -0.22, 1 - Math.exp(-8 * dt));
    pose.spin = 0;
  } else if (sim.zip >= 0) {
    // Both hands hold the handle while the legs trail behind the fast ride.
    armL = Math.PI - 0.18;
    armR = Math.PI + 0.18;
    legL = 0.38 + Math.sin(clock * 8) * 0.08;
    legR = 0.25 - Math.sin(clock * 8) * 0.08;
    pose.angle = angleTowards(pose.angle, -0.12, 1 - Math.exp(-12 * dt));
    pose.spinAngle = pose.angle;
    pose.spin = 0;
  } else if (sim.grounded) {
    // Standing or running.
    const stride = Math.abs(sim.vx) > 0.5 ? Math.sin(clock * 15) * 0.9 : 0;
    armL = 0.22 - stride * 0.8; armR = -0.22 + stride * 0.8; legL = stride; legR = -stride;
    pose.angle = angleTowards(pose.angle, 0, 1 - Math.exp(-14 * dt));
    pose.spinAngle = pose.angle;
    pose.spin = 0;
  } else if (level.jumpOnly && !sim.grounded && sim.hook < 0) {
    // jumpOnly maker-template jump only: stay upright, arms up, legs split.
    // Game World levels use the original flying animation below (tumble
    // into a head-first dive), exactly like every other level.
    armL = 2.6; armR = -0.7;
    legL = 0.65; legR = -0.35;
    pose.angle = angleTowards(pose.angle, 0, 1 - Math.exp(-14 * dt));
    pose.spinAngle = pose.angle;
    pose.spin = 0;
  } else if (sim.hook >= 0) {
    // Swinging: the body hangs from the rope and leans back against the swing.
    const a = anchorAt(level.anchors[sim.hook], sim.t, probe);
    const pivotX = sim.wrap ? sim.wrap.x : a.x, pivotY = sim.wrap ? sim.wrap.y : a.y;
    const dx = pivotX - sim.x, dy = pivotY - sim.y, d = Math.hypot(dx, dy) || 1;
    const ropeAngle = Math.atan2(-dx, dy);                     // direction from the stickman up to the anchor
    const turn = (dy * sim.vx - dx * sim.vy) / (d * d);        // how fast the rope is rotating
    const lean = clamp(-turn * 0.2, -0.55, 0.55);
    pose.angle = angleTowards(pose.angle, ropeAngle + lean, 1 - Math.exp(-20 * dt));
    pose.spinAngle = pose.angle;
    const trail = clamp(-turn * 0.12, -0.9, 0.9);              // the legs trail behind
    armR = angleTowards(pose.armR, Math.PI + ropeAngle - pose.angle, 1);   // the hooking arm points straight up the rope
    armL = Math.PI - 0.9 + Math.sin(clock * 9) * 0.15;
    legL = trail; legR = trail * 0.7;
  } else {
    // Flying: tumble right after letting go, then settle into a head-first dive.
    pose.spinAngle += pose.spin * dt;
    pose.spin *= Math.exp(-2.2 * dt);
    const t = clamp(sim.sinceRelease / 0.6, 0, 1);
    const settle = t * t * (3 - 2 * t);
    pose.angle = angleTowards(pose.spinAngle, Math.atan2(-sim.vx, sim.vy), settle);
    const flutter = Math.sin(clock * 11) * 0.12;
    legL = 1.2 * (1 - settle) + flutter;
    legR = 0.85 * (1 - settle) - flutter;
    armL = 0.9 + (Math.PI - 0.45 - 0.9) * settle;              // tucked while tumbling, reaching forward in a dive
    armR = 1.3 + (0.45 - 1.3) * settle;
  }

  const ease = 1 - Math.exp(-16 * dt);                          // limbs move smoothly towards their targets
  pose.armL += (armL - pose.armL) * ease;
  pose.armR += (armR - pose.armR) * ease;
  pose.legL += (legL - pose.legL) * ease;
  pose.legR += (legR - pose.legR) * ease;
  pose.lift += ((sim.grounded ? FEET_DROP : 0) - pose.lift) * (1 - Math.exp(-18 * dt));

  stickman.root.position.set(sim.x + celebrationSlide, sim.y + pose.lift + celebrationLift, 0);
  stickman.body.rotation.z = pose.angle;
  stickman.body.rotation.y = state === 'won' && profile.selectedDance === 'tornado'
    ? winTime * 9
    : state === 'won' && profile.selectedDance === 'omni-celebration'
      ? winTime * 7
      : state === 'won' && profile.selectedDance === 'breakdance'
        ? winTime * 5
        : state === 'won' && profile.selectedDance === 'prismparty' ? winTime * 6 : 0;
  stickman.capeCloth.rotation.z = -0.12 - clamp(speed / SETTINGS.maxSpeed, 0, 1) * 0.55 + Math.sin(clock * 8) * 0.03;  // streams backwards (-X) as you speed up
  stickman.capeCloth.rotation.x = Math.sin(clock * 8 + 1) * 0.06;
  stickman.haloMesh.rotation.z += dt * 1.8;
  stickman.gemMesh.rotation.y += dt * 3;
  stickman.propellerBlades.rotation.y += dt * 10;
  // Milestone wings flap gently all the time (they are hidden unless worn).
  const flap = Math.sin(clock * 7) * 0.25;
  if (stickman.wingR) stickman.wingR.rotation.z = flap;
  if (stickman.wingL) stickman.wingL.rotation.z = -flap;
  stickman.armL.rotation.z = pose.armL;
  stickman.armR.rotation.z = pose.armR;
  stickman.legL.rotation.z = pose.legL;
  stickman.legR.rotation.z = pose.legR;

  // Work out where the hooking hand is, so the rope can start there.
  const shoulderX = sim.x - Math.sin(pose.angle) * SHOULDER_HEIGHT;
  const shoulderY = sim.y + pose.lift + Math.cos(pose.angle) * SHOULDER_HEIGHT;
  const armAngle = pose.angle + pose.armR;
  hand.x = shoulderX + Math.sin(armAngle) * ARM_LENGTH;
  hand.y = shoulderY - Math.cos(armAngle) * ARM_LENGTH;

  // The scarf trails behind the motion, or hangs down when standing still.
  const droop = -Math.PI / 2;
  const target = speed > 1 ? angleTowards(droop, Math.atan2(-sim.vy, -sim.vx), clamp(speed / 9, 0, 1)) : droop;
  pose.scarfAngle = angleTowards(pose.scarfAngle, target, 1 - Math.exp(-10 * dt));
  stickman.scarf.rotation.z = pose.scarfAngle - pose.angle;
  const wave = 0.1 + 0.25 * clamp(speed / 20, 0, 1);
  for (let i = 0; i < stickman.scarfParts.length; i++) {
    stickman.scarfParts[i].rotation.z = Math.sin(clock * 17 - i * 1.3) * wave * (i === 0 ? 0.3 : 1);
  }
}

function updateFlightAura(dt) {
  flightAura.group.visible = sim.flightTime > 0 && state !== 'menu' && state !== 'shop';
  if (!flightAura.group.visible) return;
  flightAura.group.position.set(sim.x, sim.y + pose.lift + 0.75, 0.35);
  flightAura.group.rotation.z = pose.angle * 0.35;
  flightAura.ring.rotation.z += dt * 2.5;
  const pulse = 1 + Math.sin(clock * 10) * 0.08;
  flightAura.group.scale.setScalar(pulse);
  flightAura.wings[0].scale.y = 0.85 + Math.sin(clock * 12) * 0.18;
  flightAura.wings[1].scale.y = 0.85 - Math.sin(clock * 12) * 0.18;
  flightTrailTimer -= dt;
  if (state === 'playing' && flightTrailTimer <= 0) {
    flightTrailTimer = 0.08;
    burst(sim.x - sim.vx * 0.03, sim.y + 0.5, Math.random() < 0.5 ? 0x36ffe1 : 0xc368ff, 1, 2, 0.5);
  }
}

function updateRope(dt) {
  if (sim.hook < 0) { rope.visible = hookHead.visible = ropeBendSeg.visible = false; return; }
  const a = anchorAt(level.anchors[sim.hook], sim.t, probe);
  const hx = hand.x, hy = hand.y;
  const drawSeg = (mesh, x1, y1, x2, y2) => {
    const dx = x2 - x1, dy = y2 - y1;
    mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0);
    mesh.scale.set(1, Math.max(Math.hypot(dx, dy), 0.001), 1);
    mesh.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
  };
  if (sim.wrap) {
    // Rope bent around a block: hand -> bend -> anchor, two straight pieces.
    ropeShown = 999;
    drawSeg(rope, hx, hy, sim.wrap.x, sim.wrap.y);
    drawSeg(ropeBendSeg, sim.wrap.x, sim.wrap.y, a.x, a.y);
    rope.visible = ropeBendSeg.visible = hookHead.visible = true;
    hookHead.position.set(a.x, a.y, 0);
    hookHead.rotation.z = Math.atan2(sim.wrap.y - a.y, sim.wrap.x - a.x) - Math.PI / 2;
    return;
  }
  ropeBendSeg.visible = false;
  const dx = a.x - hx, dy = a.y - hy, d = Math.hypot(dx, dy);
  ropeShown = Math.min(d, ropeShown + 160 * dt);                // the rope shoots out quickly when thrown
  const t = d > 0.001 ? ropeShown / d : 1;
  const ex = hx + dx * t, ey = hy + dy * t;
  const turn = Math.atan2(dy, dx) - Math.PI / 2;
  rope.visible = hookHead.visible = true;
  rope.position.set((hx + ex) / 2, (hy + ey) / 2, 0);
  rope.scale.set(1, Math.max(ropeShown, 0.001), 1);
  rope.rotation.z = turn;
  hookHead.position.set(ex, ey, 0);
  hookHead.rotation.z = turn;
}

function updateWorld(dt) {
  for (let i = 0; i < anchorViews.length; i++) {
    const v = anchorViews[i];
    const hooked = sim.hook === i, targeted = sim.target === i;
    const at = anchorAt(level.anchors[i], sim.t, probe);
    v.group.position.set(at.x, at.y, 0);
    v.core.material = hooked ? hookedMaterial : anchorMaterial;
    v.core.rotation.y += dt * 2.2;
    v.core.rotation.x = Math.sin(clock * 1.7 + i) * 0.3;
    v.ring.rotation.z += dt * (hooked ? 6 : 1);
    v.halo.visible = hooked || targeted;                        // a pulsing green ring marks the anchor you would grab
    v.halo.scale.setScalar(hooked ? 1 : 1 + Math.sin(clock * 10) * 0.12);
    v.pop = Math.max(0, v.pop - dt * 4);
    v.group.scale.setScalar(1 + v.pop * 0.5);
  }
  for (let i = 0; i < boostViews.length; i++) {
    const v = boostViews[i];
    const ready = sim.boostCooldowns[i] <= 0;
    v.ring.material = ready ? boostMaterial : boostCooldownMaterial;
    v.inner.visible = ready;
    v.ring.rotation.z += dt * (ready ? 1.8 : 0.5);
    v.arrows.position.x = Math.sin(clock * 5 + i) * 0.16;
    v.flash = Math.max(0, v.flash - dt * 3);
    v.group.scale.setScalar(1 + Math.sin(clock * 4 + i) * 0.035 + v.flash * 0.35);
  }
  for (let i = 0; i < ziplineViews.length; i++) {
    const v = ziplineViews[i], z = level.ziplines[i];
    const riding = sim.zip === i;
    v.handle.position.set(riding ? sim.x : z.start.x, riding ? sim.y + ZIPLINE_DROP : z.start.y, 0.2);
    v.handle.scale.setScalar(riding ? 1 : 1 + Math.sin(clock * 6) * 0.08);
    v.halo.visible = sim.zip < 0;
    v.halo.scale.setScalar(1 + Math.sin(clock * 7) * 0.15);
    v.halo.rotation.z += dt * 1.5;
  }
  for (let i = 0; i < slowZoneViews.length; i++) {
    const v = slowZoneViews[i];
    const active = sim.slowZone === i;
    const targetOpacity = active ? 0.27 : 0.11;
    v.panel.material.opacity += (targetOpacity - v.panel.material.opacity) * (1 - Math.exp(-8 * dt));
    v.edges.material.opacity = active ? 1 : 0.75;
    for (let j = 0; j < v.clocks.length; j++) {
      const clockView = v.clocks[j];
      clockView.rotation.z += dt * (active ? 0.45 : 1.4) * (j % 2 ? -1 : 1);
      clockView.scale.setScalar(1 + Math.sin(clock * 3 + j) * 0.06);
    }
  }
  for (let i = 0; i < moonZoneViews.length; i++) {
    const v = moonZoneViews[i];
    const active = sim.moonZone === i;
    const targetOpacity = active ? 0.24 : 0.1;
    v.panel.material.opacity += (targetOpacity - v.panel.material.opacity) * (1 - Math.exp(-8 * dt));
    v.edges.material.opacity = active ? 1 : 0.6;
    for (let j = 0; j < v.moons.length; j++) {
      v.moons[j].rotation.z += dt * (active ? 0.7 : 0.25) * (j % 2 ? -1 : 1);
      v.moons[j].scale.setScalar(1 + Math.sin(clock * 2.4 + j * 1.7) * 0.08);
    }
    for (let j = 0; j < v.stars.length; j++) v.stars[j].scale.setScalar(0.8 + Math.sin(clock * 3 + j * 2.1) * 0.35);
  }
  for (let i = 0; i < blackHoleViews.length; i++) {
    const v = blackHoleViews[i];
    const active = sim.blackHole === i;
    const targetOpacity = active ? 0.16 : 0.07;
    v.disc.material.opacity += (targetOpacity - v.disc.material.opacity) * (1 - Math.exp(-8 * dt));
    for (let j = 0; j < v.rings.length; j++) v.rings[j].rotation.z += dt * (active ? 2.2 : 0.8) * (j % 2 ? -1 : 1);
    for (const bit of v.bits) {
      bit.angle += dt * bit.speed * (active ? 1.9 : 1);
      bit.mesh.position.set(Math.cos(bit.angle) * bit.radius, Math.sin(bit.angle) * bit.radius, 0.8);
      bit.mesh.rotation.z += dt * 3;
    }
    v.core.scale.setScalar(1 + Math.sin(clock * 5 + i * 1.3) * (active ? 0.16 : 0.07));
  }
  for (let i = 0; i < windZoneViews.length; i++) {
    const v = windZoneViews[i], zone = level.windZones[i];
    const active = sim.windZone === i;
    const targetOpacity = active ? 0.22 : 0.09;
    v.panel.material.opacity += (targetOpacity - v.panel.material.opacity) * (1 - Math.exp(-8 * dt));
    v.edges.material.opacity = active ? 1 : 0.55;
    for (const streak of v.streaks) {                  // air rushing along the push direction
      const step = streak.speed * dt * (active ? 1.7 : 1);
      streak.mesh.position.x += v.ux * step;
      streak.mesh.position.y += v.uy * step;
      const m = streak.mesh.position;
      if (Math.abs(m.x) > zone.w / 2 || Math.abs(m.y) > zone.h / 2) {
        const along = -Math.max(zone.w, zone.h) / 2;   // restart at the back of the current
        const side = (Math.random() - 0.5) * Math.min(zone.w, zone.h);
        m.x = v.ux * along - v.uy * side;
        m.y = v.uy * along + v.ux * side;
      }
    }
    for (const arrow of v.arrows) {                    // arrowheads bob along the push
      const bob = Math.sin(clock * 4 + i * 1.7 + arrow.offset) * 0.7;
      arrow.mesh.position.set(v.ux * (arrow.offset + bob), v.uy * (arrow.offset + bob), 1.05);
    }
  }
  for (let i = 0; i < portalViews.length; i++) {
    const v = portalViews[i];
    v.flash = Math.max(0, v.flash - dt * 2.5);
    for (const ring of [v.a, v.b]) {
      ring.outer.rotation.z += dt * 1.4;
      ring.inner.rotation.z -= dt * 2.2;
      ring.disc.material.opacity = 0.14 + Math.sin(clock * 5 + i * 1.3) * 0.05;
      ring.group.scale.setScalar(1 + Math.sin(clock * 3 + i) * 0.03 + v.flash * 0.45);
    }
  }
  if (sim.windZone >= 0 && level.windZones) {          // kicked-up snow while riding a current
    windParticleTimer -= dt;
    if (windParticleTimer <= 0) {
      windParticleTimer = 0.1;
      const z = level.windZones[sim.windZone];
      burst(sim.x + (Math.random() - 0.5) * z.w * 0.6, sim.y + (Math.random() - 0.5) * z.h * 0.6,
        Math.random() < 0.5 ? 0xffffff : 0xa8f4ff, 1, 2, 0.5);
    }
  }
  for (let i = 0; i < walkerViews.length; i++) {
    const v = walkerViews[i], w = (level.walkers || [])[i], st = sim.walkerState[i];
    if (!st || !w) continue;
    const squashT = st.dead ? clamp(1 - (sim.t - st.squashedAt) * 3.2, 0.12, 1) : 1;
    v.group.visible = !st.dead || sim.t - st.squashedAt < 0.5;
    v.group.position.set(st.x, w.y + (st.dead ? 0 : Math.abs(Math.sin(sim.t * 9 + i * 1.3)) * 0.08), 0.2);
    v.group.scale.set((st.dead ? 1 : st.dir) * (1 + (1 - squashT) * 0.7), squashT, 1);
    if (!st.dead) {
      const shuffle = Math.sin(sim.t * 11 + i * 1.7) * 0.16;
      v.feetL.position.x = -0.38 + shuffle;
      v.feetR.position.x = 0.38 - shuffle;
    }
  }
  for (let i = 0; i < coinViews.length; i++) {
    const v = coinViews[i], coin = (level.coins || [])[i];
    if (!coin) continue;
    v.visible = !sim.coinCollected[i];
    v.rotation.y += dt * 4.5;
    v.position.y = coin.y + Math.sin(clock * 3 + i * 1.4) * 0.12;
  }
  for (let i = 0; i < questionViews.length; i++) {
    const v = questionViews[i], block = (level.questionBlocks || [])[i];
    if (!block) continue;
    v.bump = Math.max(0, (v.bump || 0) - dt * 2.6);
    v.group.position.y = block.y + Math.sin(Math.min(1, v.bump) * Math.PI) * 0.45;
    if (sim.questionHit[i]) v.setUsed();
  }
  for (let i = 0; i < cacheViews.length; i++) {
    const v = cacheViews[i], cache = level.coinCaches[i];
    const collected = sim.cacheCollected[i];
    v.open += ((collected ? 1 : 0) - v.open) * (1 - Math.exp(-9 * dt));
    v.lid.rotation.x = -0.18 - v.open * 1.25;
    v.coins.visible = !collected;
    v.halo.visible = !collected;
    v.halo.rotation.z += dt * 1.8;
    v.halo.scale.setScalar(1 + Math.sin(clock * 6 + i) * 0.1);
    v.group.position.y = cache.y + (collected ? 0 : Math.sin(clock * 3 + i) * 0.08);
  }
  for (let i = 0; i < archerViews.length; i++) {
    const v = archerViews[i], a = level.archers[i];
    const direction = a.direction ?? -1;
    const dx = sim.x - a.x;
    const dy = sim.y + 0.65 - (a.y + ARCHER_RULES.muzzleHeight);
    const inFront = direction === 0 || dx * direction >= 2;
    const inRange = inFront && Math.hypot(dx, dy) <= (a.range || ARCHER_RULES.range);
    const charge = state === 'playing' && inRange
      ? clamp(1 - sim.archerCooldowns[i] / ARCHER_RULES.drawTime, 0, 1)
      : 0;
    // The model is made aiming left. Mirroring the actor also mirrors its aim.
    const localDx = inFront ? dx * v.actor.scale.x : -1;
    v.bow.rotation.z = Math.atan2(dy, localDx) - Math.PI;
    v.loaded.visible = charge > 0 || v.flash > 0;
    v.loaded.position.x = charge * 0.28;
    v.drawArm.rotation.z = 1.05 - charge * 0.8;
    v.warning.visible = charge > 0.03;
    v.warning.scale.setScalar(1 + Math.sin(clock * 16) * 0.14 + charge * 0.15);
    v.warning.rotation.z += dt * 2;
    v.flash = Math.max(0, v.flash - dt * 7);
  }
  for (let i = 0; i < arrowViews.length; i++) {
    const view = arrowViews[i], arrow = sim.arrows[i];
    view.visible = Boolean(arrow);
    if (!arrow) continue;
    view.position.set(arrow.x, arrow.y, 0.65);
    view.rotation.z = Math.atan2(arrow.vy, arrow.vx) - Math.PI;
  }
  for (const v of padViews) {
    v.squash = Math.max(0, v.squash - dt * 5);
    v.group.scale.y = 1 - 0.4 * Math.sin(v.squash * Math.PI);   // squish, then spring back
  }
  starView.rotation.y += dt * (state === 'won' ? 9 : 2);
  starView.position.y = starBaseY + Math.sin(clock * 3) * 0.35;
  for (const c of driftingClouds) {
    c.cloud.position.x += c.speed * dt;
    if (c.cloud.position.x > c.xTo) c.cloud.position.x = c.xFrom;
  }
  updateSnowfall(dt);
}

function updateLava(dt) {
  lavaView.group.visible = hardcoreMode && state !== 'menu' && state !== 'shop' && state !== 'credits';
  if (!lavaView.group.visible) return;
  lavaView.group.position.set(lavaX, cam.y, 3);
  lavaView.edge.scale.x = 1 + Math.sin(clock * 7) * 0.18;
  for (let i = 0; i < lavaView.flames.length; i++) {
    const flame = lavaView.flames[i];
    flame.position.x = Math.sin(clock * 5 + i * 1.7) * 0.35;
    flame.scale.y = 1.15 + Math.sin(clock * 8 + i) * 0.3;
    flame.rotation.z += dt * (i % 2 ? 1 : -1);
  }
  if (state !== 'playing') return;
  lavaParticleTimer -= dt;
  if (lavaParticleTimer <= 0) {
    lavaParticleTimer = 0.12;
    const y = cam.y + (Math.random() - 0.5) * viewHalfHeight * 2;
    burst(lavaX + 0.6, y, Math.random() < 0.5 ? 0xff6a00 : 0xffe14d, 1, 3, 0.65);
  }
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  const scale = Math.min(1, RETRO_HEIGHT / h);                 // never draw more pixels than the retro height
  renderer.setSize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)), false);
  camera.aspect = w / h;
  // On narrow (portrait) screens, move back a little so more of the course
  // fits widthways — but only a little: fully matching the landscape width
  // made portrait phones pull the camera ~100 units back, leaving the
  // stickman about 13 pixels tall (invisible!). Cap the height instead: the
  // character stays readable, the camera lookahead shrinks to fit, and a
  // "rotate your phone" hint shows in portrait. Landscape is unchanged.
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const halfHeightForWidth = 19 / Math.max(0.2, camera.aspect);
  viewHalfHeight = Math.min(Math.max(tanHalf * CAMERA_DISTANCE, halfHeightForWidth), 17.5);
  viewDistance = viewHalfHeight / tanHalf;
  camera.position.z = viewDistance;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

// The physics always runs in small fixed steps, so the game plays the same
// on a slow computer and a fast one.
const STEP = 1 / 120;
let lastFrame = performance.now();
let timeLeft = 0;

function frame(now) {
  const elapsed = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  clock += elapsed;
  readInput();
  if (touchControlsEl) {   // on-screen controls only while playing (menus stay clickable)
    const showTouch = touchUiOn && (state === 'playing' || state === 'dead' || state === 'won');
    if (showTouch !== touchUiShown) { touchUiShown = showTouch; touchControlsEl.classList.toggle('hidden', !showTouch); }
  }

  timeLeft += elapsed;
  while (timeLeft >= STEP) {
    stepGame(STEP);
    timeLeft -= STEP;
  }

  updateStickman(elapsed);
  updateFlightAura(elapsed);
  updateRope(elapsed);
  updateWorld(elapsed);
  updateLava(elapsed);
  updateSkinTrail(elapsed);
  updateParticles(elapsed);
  updateMusic();

  camera.position.x = cam.x;
  camera.position.y = cam.y;
  hud.timer.textContent = runTime.toFixed(2);
  if (hardcoreMode) {
    const lavaGap = Math.max(0, Math.ceil(sim.x - lavaX));
    hud.hardcoreStatus.textContent = sim.timeScale < 1
      ? `HARDCORE · LAVA ${Math.round(sim.timeScale * 100)}% SPEED · ${lavaGap}m`
      : `HARDCORE · LAVA ${lavaGap}m BEHIND`;
    hud.hardcoreStatus.classList.toggle('danger', state === 'playing' && lavaGap <= 8);
  }

  const slowActive = state === 'playing' && sim.slowZone >= 0;
  hud.slowmoStatus.classList.toggle('hidden', !slowActive);
  if (slowActive) hud.slowmoStatus.textContent = `SLOW MOTION · ${Math.round(sim.timeScale * 100)}% SPEED`;
  const windActive = state === 'playing' && sim.windZone >= 0;
  hud.windStatus.classList.toggle('hidden', !windActive);
  if (windActive) hud.windStatus.textContent = `WIND CURRENT · LIFT ${Math.round(sim.windGust * 100)}%`;
  const moonActive = state === 'playing' && sim.moonZone >= 0;
  hud.moonStatus.classList.toggle('hidden', !moonActive);
  if (moonActive) hud.moonStatus.textContent = `🌙 MOON GRAVITY · ${Math.round((sim.gravityScale || 1) * 100)}% GRAVITY`;
  const holeActive = state === 'playing' && sim.blackHole >= 0;
  hud.blackHoleStatus.classList.toggle('hidden', !holeActive);
  if (holeActive) hud.blackHoleStatus.textContent = '🕳️ BLACK HOLE · GRAVITY PULL';
  const showPotion = state === 'playing' && !level.jumpOnly && (profile.flightPotion > 0 || sim.flightTime > 0);
  hud.potionStatus.classList.toggle('hidden', !showPotion);
  hud.potionStatus.classList.toggle('active', sim.flightTime > 0);
  hud.potionStatus.textContent = sim.flightTime > 0 ? `FLIGHT ${sim.flightTime.toFixed(1)}s` : 'FLIGHT POTION · F';

  // Progress is based on distance from the start to the finish, not time.
  // Projecting onto the start→finish direction works for courses that go
  // right, climb up, drop down, or any mix of those.
  const progX = level.finishX - level.start.x, progY = level.finishY - level.start.y;
  const progLen2 = progX * progX + progY * progY;
  const percent = Math.round(clamp(progLen2 ? ((sim.x - level.start.x) * progX + (sim.y - level.start.y) * progY) / progLen2 : 0, 0, 1) * 100);
  if (percent !== progressPercent) {
    progressPercent = percent;
    hud.levelProgressFill.style.width = percent + '%';
    hud.levelProgressMarker.style.left = percent + '%';
    hud.levelProgress.setAttribute('aria-valuenow', String(percent));
    hud.levelProgress.setAttribute('aria-valuetext', percent + '% complete');
  }

  // Speedometer: the needle swings further right the faster the stickman moves.
  const speed = Math.hypot(sim.vx, sim.vy);
  speedoShown += (Math.min(1, speed / SETTINGS.maxSpeed) - speedoShown) * (1 - Math.exp(-14 * elapsed));
  speedoNeedle.setAttribute('transform', `rotate(${(-90 + 180 * speedoShown).toFixed(1)} 100 110)`);
  const speedText = String(Math.round(speed * SPEEDOMETER.scale));
  if (speedText !== speedoText) { speedoNumber.textContent = speedText; speedoText = speedText; }
  const hint = clock < noticeUntil ? notice
    : state === 'playing' && hooksThisSession < 3 && levelIndex === 0
      ? `Hold ${KEY('SPACE')} or the mouse button to hook &nbsp;·&nbsp; let go to fly &nbsp;·&nbsp; ${KEY('↓')} jump`
      : '';
  if (hint !== lastHint) { hud.hint.innerHTML = hint; lastHint = hint; }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// --- Shop screen ---
function colorCss(color) { return '#' + color.toString(16).padStart(6, '0'); }

function miniStick(skin, danceId = '', hatId = 'none', shirtId = 'none', pantsId = 'none') {
  const style = `--skin:${colorCss(skin.color)};--scarf:${colorCss(skin.scarf)}`;
  const showAccessory = skin.accessory && (hatId === 'none' || skin.accessory === 'visor' || skin.accessory === 'wings');   // wings + visors work with hats
  const accessory = showAccessory ? `<i class="accessory accessory-${skin.accessory}"></i>` : '';
  return `<span class="mini-stick skin-${skin.id} pants-${pantsId} ${danceId ? 'dance-' + danceId : ''}" style="${style}" aria-hidden="true">`
    + '<i class="head"></i><i class="body"></i>'
    + `<i class="shirt shirt-${shirtId}"></i><i class="pants"></i><i class="scarf"></i>`
    + '<i class="arm arm-left"></i><i class="arm arm-right"></i>'
    + '<i class="leg leg-left"></i><i class="leg leg-right"></i>' + accessory
    + `<i class="hat hat-${hatId}"></i></span>`;
}

let shopFilterMode = 'all';   // All / Owned / Not owned, chosen by the filter buttons

function randomOutfit() {
  wakeAudio();
  const picks = [];
  for (const [kind, type] of Object.entries(SHOP_TYPES)) {
    const ownedItems = type.items.filter((item) => profile[type.owned].includes(item.id));
    if (!ownedItems.length) continue;
    const pick = ownedItems[Math.floor(Math.random() * ownedItems.length)];
    profile[type.selected] = pick.id;
    picks.push(pick.name);
  }
  applySkin();
  saveProfile();
  hud.shopMessage.textContent = `🎲 Random outfit: ${picks.join(' · ')}!`;
  sounds.buy();
  renderShop();
}

function renderShop() {
  grantMilestoneSkins();      // sync earned milestone skins before showing who owns what
  grantFinalRewards();        // + the final-level outfit/achievement, if earned
  updateCoinLabels();
  const finishedLevels = completedLevelCount();
  const selectedSkin = SKINS.find((item) => item.id === profile.selectedSkin) || SKINS[0];
  // Collection progress across every buyable/earnable item.
  let collectionTotal = 0, collectionOwned = 0;
  for (const type of Object.values(SHOP_TYPES)) for (const item of type.items) {
    if (!item.price && !item.requiredLevels && !item.finalReward) continue;
    collectionTotal++;
    if (profile[type.owned].includes(item.id)) collectionOwned++;
  }
  const collectionPct = collectionTotal ? Math.round(collectionOwned / collectionTotal * 100) : 0;
  if (hud.shopCollection) hud.shopCollection.textContent = `🏆 Collection: ${collectionOwned}/${collectionTotal} items owned (${collectionPct}%)`
    + (profile.achievements.includes('everything-conquered')
      ? ` · 👑 Achievement: EVERYTHING CONQUERED!`
      : ` · 👑 Achievement locked: beat The Everything Fortress!`);
  if (hud.shopCollectionFill) hud.shopCollectionFill.style.width = collectionPct + '%';
  const shopQuery = (hud.shopSearch?.value || '').trim().toLowerCase();
  const shopSort = hud.shopSort?.value || 'featured';
  const groups = [
    { ...SHOP_TYPES.Skins, kind: 'Skins', parent: hud.shopSkins },
    { ...SHOP_TYPES.Hats, kind: 'Hats', parent: hud.shopHats },
    { ...SHOP_TYPES.Shirts, kind: 'Shirts', parent: hud.shopShirts },
    { ...SHOP_TYPES.Pants, kind: 'Pants', parent: hud.shopPants },
    { ...SHOP_TYPES.Dances, kind: 'Dances', parent: hud.shopDances },
  ];
  for (const group of groups) {
    group.parent.innerHTML = '';
    const items = [...group.items];
    if (shopSort === 'priceAsc') items.sort((a, b) => a.price - b.price);
    else if (shopSort === 'priceDesc') items.sort((a, b) => b.price - a.price);
    else if (shopSort === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
    let shownInGroup = 0;
    for (const item of items) {
      const owned = profile[group.owned].includes(item.id);
      const equipped = profile[group.selected] === item.id;
      // Milestone skins are locked until enough different levels are finished.
      // Final-reward items are locked until The Everything Fortress is beaten
      // (once beaten, grantFinalRewards above has already given them to you).
      const locked = (Boolean(item.requiredLevels) && finishedLevels < item.requiredLevels)
        || (Boolean(item.finalReward) && !owned);
      if (shopFilterMode === 'owned' && !owned) continue;
      if (shopFilterMode === 'buy' && owned) continue;
      if (shopQuery && !`${item.name} ${item.desc} ${item.rarity || 'common'}`.toLowerCase().includes(shopQuery)) continue;
      shownInGroup++;
      const card = document.createElement('div');
      const rarity = item.rarity || 'common';
      card.className = `shop-item rarity-${rarity}` + (equipped ? ' equipped' : '') + (locked ? ' locked' : '');
      let preview;
      if (group.kind === 'Skins') preview = miniStick(item, '', profile.selectedHat, profile.selectedShirt, profile.selectedPants);
      else if (group.kind === 'Hats') preview = miniStick(selectedSkin, '', item.id, profile.selectedShirt, profile.selectedPants);
      else if (group.kind === 'Shirts') preview = miniStick(selectedSkin, '', profile.selectedHat, item.id, profile.selectedPants);
      else if (group.kind === 'Pants') preview = miniStick(selectedSkin, '', profile.selectedHat, profile.selectedShirt, item.id);
      else preview = miniStick(selectedSkin, item.id, profile.selectedHat, profile.selectedShirt, profile.selectedPants);
      const affordNote = !owned && !locked && item.price && profile.coins < item.price ? ` · need ${(item.price - profile.coins).toLocaleString()} more` : '';
      const rarityLabel = item.requiredLevels ? `${item.requiredLevels}-LEVEL MILESTONE`
        : item.finalReward ? '👑 FINAL LEVEL REWARD' : rarity;
      const priceLabel = item.requiredLevels
        ? (locked ? `Locked · ${finishedLevels}/${item.requiredLevels} levels finished` : `★ Earned at ${item.requiredLevels} levels`)
        : item.finalReward
          ? (locked ? 'Locked · beat The Everything Fortress!' : '★ FINAL LEVEL REWARD — yours forever!')
          : (item.price ? `<span class="coin"></span>${item.price.toLocaleString()}${affordNote}` : 'Free');
      card.innerHTML = preview + (item.isNew ? '<span class="new">NEW</span>' : '')
        + `<span class="rarity">${rarityLabel}</span>`
        + `<span class="name">${item.name}</span>`
        + `<span class="desc">${item.desc}</span>`
        + `<span class="price">${priceLabel}</span>`;
      const button = document.createElement('button');
      button.textContent = equipped ? 'Equipped' : locked ? (item.finalReward ? 'Locked · final level!' : `Locked · ${finishedLevels}/${item.requiredLevels}`) : owned ? 'Equip' : 'Buy';
      button.disabled = equipped || locked;
      button.className = owned || locked ? '' : 'buy' + (affordNote ? ' cant-afford' : '');
      button.setAttribute('aria-pressed', String(equipped));
      button.addEventListener('click', () => buyOrEquip(group.kind, item.id));
      card.appendChild(button);
      group.parent.appendChild(card);
    }
    if (!shownInGroup) {
      const empty = document.createElement('p');
      empty.className = 'shop-empty';
      empty.textContent = 'Nothing matches — try a different search or filter.';
      group.parent.appendChild(empty);
    }
  }
  renderPotionShop();
  renderSecretCodeStatus();
}

function buyOrEquip(kind, id) {
  grantMilestoneSkins();      // milestone skins are earned, never bought
  grantFinalRewards();        // final-level rewards are earned too, never bought
  const type = SHOP_TYPES[kind];
  if (!type) return;
  const item = type.items.find((entry) => entry.id === id);
  if (!item) return;
  const owned = profile[type.owned].includes(id);
  if (!owned && item.finalReward) {                    // safety net: the button is disabled too
    hud.shopMessage.textContent = `👑 ${item.name} cannot be bought! Beat The Everything Fortress (the very last Game World level) to earn it forever!`;
    sounds.no();
    return;
  }
  if (!owned && item.requiredLevels) {                 // safety net: the button is disabled too
    const finished = completedLevelCount();
    hud.shopMessage.textContent = finished < item.requiredLevels
      ? `Locked! Finish ${item.requiredLevels - finished} more level${item.requiredLevels - finished === 1 ? '' : 's'} to earn ${item.name}. You have finished ${finished}/${item.requiredLevels}.`
      : `${item.name} earned!`;
    if (finished < item.requiredLevels) { sounds.no(); return; }
  }
  if (!owned) {
    if (profile.coins < item.price) {
      const needed = item.price - profile.coins;
      hud.shopMessage.textContent = `You need ${needed.toLocaleString()} more coin${needed === 1 ? '' : 's'} for ${item.name}. Finish levels quickly to earn more!`;
      sounds.no();
      return;
    }
    profile.coins -= item.price;
    profile[type.owned].push(id);
    hud.shopMessage.textContent = `${item.name} unlocked and equipped!`;
    sounds.buy();
  } else {
    hud.shopMessage.textContent = `${item.name} equipped!`;
  }
  profile[type.selected] = id;
  if (kind !== 'Dances') applySkin();
  saveProfile();
  renderShop();
}

// --- Secret code: one free Mythic skin, chosen at random, once ever ---
function normalizeSecretCode(text) {
  return String(text || '').toLowerCase().trim().replace(/[\s_-]+/g, ' ');
}

function renderSecretCodeStatus() {
  const used = profile.secretCodeRedeemed === true;
  const prize = SKINS.find((skin) => skin.id === profile.secretCodeReward);
  hud.secretCodeInput.disabled = used;
  hud.secretCodeButton.disabled = used;
  hud.secretCodeButton.textContent = used ? 'Code Used ✓' : 'Redeem Code';
  hud.secretCodeStatus.textContent = used
    ? `✓ Already redeemed${prize ? ` — you won the ${prize.name}!` : ''} One code works only once, ever.`
    : 'Type the secret code and press Redeem (or Enter). One use only — and the Mythic skin you win is random, you cannot choose!';
  if (used) hud.secretCodeInput.value = '';
}

function redeemSecretCode() {
  wakeAudio();
  if (profile.secretCodeRedeemed === true) {
    hud.shopMessage.textContent = 'That secret code has already been redeemed. It only works once, ever!';
    sounds.no();
    renderSecretCodeStatus();
    return;
  }
  if (normalizeSecretCode(hud.secretCodeInput.value) !== SECRET_CODE) {
    hud.shopMessage.textContent = "Hmm, that code didn't work. Check the spelling and try again!";
    sounds.no();
    return;
  }
  // You don't get to choose: a random Mythic skin you do not own yet.
  const pool = SKINS.filter((skin) => skin.mythic && !profile.ownedSkins.includes(skin.id));
  if (!pool.length) {
    hud.shopMessage.textContent = 'You already own all five Mythic skins, so there is nothing new to win. Your code was NOT used up!';
    sounds.no();
    return;
  }
  const prize = pool[Math.floor(Math.random() * pool.length)];
  profile.secretCodeRedeemed = true;      // used up for good, even after closing the game
  profile.secretCodeReward = prize.id;
  profile.ownedSkins.push(prize.id);
  profile.selectedSkin = prize.id;        // winner is equipped straight away, like a purchase
  applySkin();
  saveProfile();
  hud.secretCodeInput.value = '';
  hud.shopMessage.textContent = `🎉 SECRET CODE! You won the ${prize.name} Mythic skin FREE (worth ${MYTHIC_SKIN_PRICE.toLocaleString()} coins) — picked at random for you, and now equipped! The code cannot be used again.`;
  sounds.win();
  renderShop();
}

function showShop() {
  if (state !== 'menu') showLevelSelect();
  state = 'shop';
  hideLevelSelect();
  hideOverlay();
  hidePublishedOverlay();
  hud.shopMessage.textContent = 'Equip permanent gear, or buy a one-use Flight Potion. Carry only one potion!';
  renderShop();
  hud.shop.classList.remove('hidden');
}

function hideShop() { hud.shop.classList.add('hidden'); }
function closeShop() { showLevelSelect(); }

document.getElementById('shop-button').addEventListener('click', () => { wakeAudio(); showShop(); });
document.getElementById('shop-search').addEventListener('input', renderShop);
document.getElementById('shop-sort').addEventListener('change', renderShop);
document.getElementById('shop-random').addEventListener('click', randomOutfit);
document.querySelectorAll('[data-shop-filter]').forEach((btn) => btn.addEventListener('click', () => {
  shopFilterMode = btn.dataset.shopFilter;
  document.querySelectorAll('[data-shop-filter]').forEach((b) => b.classList.toggle('active', b === btn));
  renderShop();
}));
document.getElementById('save-button').addEventListener('click', () => {
  const saved = saveGame();
  hud.levelSelectMessage.textContent = saved
    ? 'Progress saved! Best times, Hardcore wins, coins and items are safe in this browser.'
    : 'Could not save. Check that this browser allows site data, then try again.';
});
document.getElementById('credits-button').addEventListener('click', showCredits);
document.getElementById('credits-back').addEventListener('click', showLevelSelect);
document.getElementById('hardcore-toggle').addEventListener('click', () => { wakeAudio(); toggleHardcore(); });
document.getElementById('shop-back').addEventListener('click', closeShop);
document.getElementById('secret-code-button').addEventListener('click', redeemSecretCode);
document.getElementById('secret-code-input').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  e.stopPropagation();
  redeemSecretCode();
});
document.getElementById('buy-flight-potion').addEventListener('click', () => { wakeAudio(); buyFlightPotion(); });
document.getElementById('potion-status').addEventListener('click', activateFlightPotion);

// ============================================================
// 8b. LEVEL MAKER — draw your own courses, playtest and save them
// ============================================================
// A maker draft is a plain list of things (anchors, platforms, boosts...).
// Saving turns a draft into a real level (see draftToLevel) and adds it to
// the end of LEVELS, so your levels play with all the usual game rules:
// wind currents, archers, slow-mo zones, ziplines, magic portals, snow
// and castles and all.
const CUSTOM_LEVELS_KEY = 'stickman-swing-custom-levels-v1';
const MAKER_DRAFT_KEY = 'stickman-swing-maker-draft-v1';
const MAKER_MAX_LEVELS = 10;
const makerEl = document.getElementById('level-maker');
const makerCanvas = document.getElementById('maker-canvas');
const makerCtx = makerCanvas.getContext('2d');
const makerNameInput = document.getElementById('maker-name');
const makerSnowyInput = document.getElementById('maker-snowy');
const makerCastleInput = document.getElementById('maker-castle');
const makerPropsEl = document.getElementById('maker-props');
const makerSavedListEl = document.getElementById('maker-saved-list');
const makerMessageEl = document.getElementById('maker-message');
const makerAuthorInput = document.getElementById('maker-author');
const makerPublishStatusEl = document.getElementById('maker-publish-status');

function makerNewId() { return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function makerNum(value, fallback) { const n = Number(value); return Number.isFinite(n) ? n : fallback; }
function makerPoint(p, fallback) { return { x: makerNum(p && p.x, fallback.x), y: makerNum(p && p.y, fallback.y) }; }
const MAKER_LISTS = {
  anchor: 'anchors', platform: 'platforms', pad: 'pads', boost: 'boosts',
  wind: 'windZones', slow: 'slowZones', moon: 'moonZones', cache: 'coinCaches', archer: 'archers', zipline: 'ziplines', portal: 'portals',
  walker: 'walkers', coin: 'coins', question: 'questionBlocks', blackhole: 'blackHoles',
};

// Clean up any draft (from a save file or a template) so every field exists
// and every number is a real number. Bad entries are dropped, never crash.
function normalizeDraft(input) {
  const d = input && typeof input === 'object' ? input : {};
  const list = (key, make) => (Array.isArray(d[key]) ? d[key] : []).map(make).filter(Boolean);
  const castle = Boolean(d.castle);   // a level is snowy OR castle, never both (castle wins)
  return {
    id: typeof d.id === 'string' && d.id ? d.id : makerNewId(),
    name: (typeof d.name === 'string' && d.name.trim() ? d.name.trim() : 'My Level').slice(0, 40),
    snowy: Boolean(d.snowy) && !castle,
    castle,
    start: makerPoint(d.start, { x: 0, y: 0 }),
    finish: makerPoint(d.finish, { x: 80, y: 6 }),
    platforms: list('platforms', (p) => {
      const plat = { x: makerNum(p.x, 0), y: makerNum(p.y, 0), w: clamp(makerNum(p.w, 12), 2, 60) };
      if (['ground', 'brick', 'pipe', 'block'].includes(p.kind)) plat.kind = p.kind;   // mushroom-kingdom look
      return plat;
    }),
    anchors: list('anchors', (a) => {
      const anchor = { x: makerNum(a.x, 0), y: makerNum(a.y, 10) };
      if (a.move) anchor.move = { dx: makerNum(a.move.dx, 2), dy: makerNum(a.move.dy, 0), seconds: clamp(makerNum(a.move.seconds, 3), 0.8, 10), start: makerNum(a.move.start, 0) };
      return anchor;
    }),
    pads: list('pads', (p) => ({ x: makerNum(p.x, 0), y: makerNum(p.y, 0), w: clamp(makerNum(p.w, 9), 3, 30) })),
    boosts: list('boosts', (b) => ({ x: makerNum(b.x, 0), y: makerNum(b.y, 10), vx: makerNum(b.vx, 30), vy: makerNum(b.vy, 12), radius: 2.4 })),
    windZones: list('windZones', (z) => ({ x: makerNum(z.x, 0), y: makerNum(z.y, 12), w: clamp(makerNum(z.w, 20), 4, 60), h: clamp(makerNum(z.h, 30), 4, 60), forceX: makerNum(z.forceX, 8), forceY: makerNum(z.forceY, 52) })),
    slowZones: list('slowZones', (z) => ({ x: makerNum(z.x, 0), y: makerNum(z.y, 12), w: clamp(makerNum(z.w, 26), 4, 60), h: clamp(makerNum(z.h, 32), 4, 60), scale: clamp(makerNum(z.scale, 0.45), 0.1, 1) })),
    moonZones: list('moonZones', (z) => ({ x: makerNum(z.x, 0), y: makerNum(z.y, 12), w: clamp(makerNum(z.w, 30), 4, 60), h: clamp(makerNum(z.h, 26), 4, 60), scale: clamp(makerNum(z.scale, 0.32), 0.08, 1) })),
    blackHoles: list('blackHoles', (h) => ({ x: makerNum(h.x, 0), y: makerNum(h.y, 12), radius: clamp(makerNum(h.radius, 20), 6, 40), core: clamp(makerNum(h.core, 2.1), 1, 5), strength: clamp(makerNum(h.strength, 120), 20, 300) })),
    coinCaches: list('coinCaches', (c) => ({ x: makerNum(c.x, 0), y: makerNum(c.y, 0), value: clamp(Math.round(makerNum(c.value, 25)), 0, 999) })),
    walkers: list('walkers', (w) => ({ x: makerNum(w.x, 0), y: makerNum(w.y, 0), range: clamp(makerNum(w.range, 6), 1, 30), speed: clamp(makerNum(w.speed, 3.2), 0.5, 10), direction: w.direction === 1 ? 1 : -1, value: 5 })),
    coins: list('coins', (c) => ({ x: makerNum(c.x, 0), y: makerNum(c.y, 2), value: 1 })),
    questionBlocks: list('questionBlocks', (b) => ({ x: makerNum(b.x, 0), y: makerNum(b.y, 6), w: 2.3, h: 2.3, value: clamp(Math.round(makerNum(b.value, 5)), 1, 50) })),
    archers: list('archers', (a) => ({
      x: makerNum(a.x, 0), y: makerNum(a.y, 0), direction: a.direction === 1 ? 1 : -1,
      range: clamp(makerNum(a.range, 29), 5, 60), delay: makerNum(a.delay, 1.5),
      interval: clamp(makerNum(a.interval, 3.4), 0.8, 10), speed: makerNum(a.speed, 22), aimLead: makerNum(a.aimLead, 0.85),
    })),
    ziplines: list('ziplines', (z) => {
      const start = makerPoint(z.start, { x: 0, y: 20 }), end = makerPoint(z.end, { x: 40, y: 12 });
      return Math.hypot(end.x - start.x, end.y - start.y) > 4 ? { start, end } : null;
    }),
    // A portal pair is two rings linked together — same shape the game plays with.
    portals: list('portals', (p) => {
      const a = makerPoint(p.a, { x: 0, y: 10 }), b = makerPoint(p.b, { x: 40, y: 12 });
      return Math.hypot(b.x - a.x, b.y - a.y) > 4
        ? { a, b, radius: clamp(makerNum(p.radius, 2.8), 1.5, 5) } : null;
    }),
  };
}

function starterDraft(kind = 'starter') {
  const base = { id: makerNewId(), start: { x: 0, y: 0 }, finish: { x: 84, y: 6 } };
  if (kind === 'blank') {
    return normalizeDraft({ ...base, name: 'My Blank Level', platforms: [{ x: 42, y: -4, w: 14 }], anchors: [{ x: 14, y: 13 }, { x: 30, y: 16 }, { x: 46, y: 14 }, { x: 62, y: 15 }] });
  }
  if (kind === 'castle') {
    // A ready-made castle course: stone anchors route, a portal shortcut in
    // the middle, a long zipline over the back half, one archer and a cache.
    return normalizeDraft({
      ...base, name: 'Castle Portal Course', castle: true, finish: { x: 185, y: 10 },
      platforms: [{ x: 58, y: -3, w: 16 }, { x: 112, y: -2, w: 14 }],
      anchors: [
        { x: 14, y: 13 }, { x: 27, y: 17 }, { x: 40, y: 15 }, { x: 53, y: 19 }, { x: 66, y: 16 },
        { x: 79, y: 20 }, { x: 92, y: 17 }, { x: 105, y: 21 }, { x: 118, y: 17 }, { x: 131, y: 15 },
        { x: 144, y: 18 }, { x: 157, y: 16 }, { x: 170, y: 19 },
      ],
      pads: [{ x: 33, y: -2, w: 9 }, { x: 86, y: -1, w: 9 }, { x: 150, y: -2, w: 9 }],
      portals: [{ a: { x: 59.5, y: 11.5 }, b: { x: 111.5, y: 13 }, radius: 2.8 }],
      ziplines: [{ start: { x: 79, y: 19.5 }, end: { x: 170, y: 18.5 } }],
      archers: [{ x: 124, y: 2, direction: -1, range: 29, delay: 1.5, interval: 3.4, speed: 22, aimLead: 0.85 }],
      coinCaches: [{ x: 98, y: 11, value: 25 }],
    });
  }
  if (kind === 'tower') {
    // A course that goes UP: zigzag anchors climb a wind column to a finish
    // island high above the start, with trampoline platforms to rescue falls.
    return normalizeDraft({
      ...base, name: 'Upward Tower', finish: { x: 10, y: 78 },
      platforms: [{ x: -14, y: 20, w: 10 }, { x: 22, y: 38, w: 10 }, { x: -14, y: 56, w: 10 }],
      anchors: [
        { x: 6, y: 12 }, { x: -4, y: 24 }, { x: 8, y: 36 }, { x: -4, y: 48 },
        { x: 8, y: 60 }, { x: 0, y: 74 }, { x: 6, y: 84 },
      ],
      // A trampoline on the start island bounces you into the wind column,
      // which lifts you all the way up (hook the anchors to steer).
      pads: [{ x: 0, y: 0, w: 8 }, { x: -14, y: 20, w: 8 }, { x: 22, y: 38, w: 8 }, { x: -14, y: 56, w: 8 }],
      windZones: [{ x: 4, y: 34, w: 26, h: 68, forceX: 1, forceY: 48 }],
      boosts: [{ x: 10, y: 58, vx: 6, vy: 26 }],
    });
  }
  if (kind === 'drop') {
    // A course that goes DOWN: start on a high cloud, dive anchor to anchor.
    return normalizeDraft({
      ...base, name: 'Downhill Drop', start: { x: 0, y: 70 }, finish: { x: 96, y: 6 },
      platforms: [{ x: 30, y: 44, w: 12 }, { x: 62, y: 26, w: 12 }],
      anchors: [
        { x: 12, y: 62 }, { x: 26, y: 54 }, { x: 40, y: 46 }, { x: 54, y: 38 },
        { x: 68, y: 30 }, { x: 82, y: 22 }, { x: 92, y: 16 },
      ],
      pads: [{ x: 30, y: 44, w: 9 }, { x: 62, y: 26, w: 9 }],
      boosts: [{ x: 48, y: 40, vx: 26, vy: 4 }],
    });
  }
  if (kind === 'mushroom') {
    // A ready-made Game World course: ground patios, pixel block rows and a
    // trail of gold anchors — no walkers, Bonus Blocks or loose coins.
    return normalizeDraft({
      ...base, name: 'Game World Maker', finish: { x: 150, y: 10 },
      platforms: [
        { x: 26, y: 0, w: 24, kind: 'ground' }, { x: 58, y: 12, w: 10, kind: 'brick' },
        { x: 92, y: 2, w: 24, kind: 'ground' }, { x: 122, y: 14, w: 10, kind: 'brick' },
      ],
      anchors: [
        { x: 10, y: 13 }, { x: 23, y: 16 }, { x: 36, y: 14 }, { x: 49, y: 17 }, { x: 62, y: 15 },
        { x: 75, y: 18 }, { x: 88, y: 16 }, { x: 101, y: 19 }, { x: 114, y: 17 }, { x: 127, y: 20 }, { x: 140, y: 18 },
      ],
      pads: [{ x: 92, y: 2, w: 9 }],
      blackHoles: [{ x: 75, y: 11, radius: 20, core: 2.1, strength: 120 }],
    });
  }
  if (kind === 'snow') {
    return normalizeDraft({
      ...base, name: 'Snowy Wind Ride', snowy: true, finish: { x: 98, y: 10 },
      platforms: [{ x: 50, y: -4, w: 16 }],
      anchors: [{ x: 14, y: 13 }, { x: 28, y: 17 }, { x: 52, y: 18 }, { x: 68, y: 15 }, { x: 84, y: 17 }],
      pads: [{ x: 38, y: -2, w: 10 }],
      windZones: [{ x: 36, y: 12, w: 20, h: 30, forceX: 8, forceY: 52 }, { x: 74, y: 14, w: 20, h: 30, forceX: 9, forceY: 54 }],
    });
  }
  return normalizeDraft({
    ...base, name: 'My First Level',
    platforms: [{ x: 38, y: -4, w: 14 }, { x: 66, y: 0, w: 12 }],
    anchors: [{ x: 10, y: 12 }, { x: 22, y: 16 }, { x: 34, y: 13 }, { x: 47, y: 16 }, { x: 59, y: 13 }, { x: 71, y: 14 }],
    pads: [{ x: 28, y: -2, w: 9 }, { x: 53, y: -3, w: 9 }],
  });
}

function loadMakerJson(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
let customDrafts = [];
{
  const saved = loadMakerJson(CUSTOM_LEVELS_KEY);
  if (Array.isArray(saved)) customDrafts = saved.map((d) => normalizeDraft(d));
}
let makerDraft = normalizeDraft(loadMakerJson(MAKER_DRAFT_KEY) || starterDraft());

function persistCustomDrafts() { try { localStorage.setItem(CUSTOM_LEVELS_KEY, JSON.stringify(customDrafts)); return true; } catch { return false; } }
function persistMakerWork() { try { localStorage.setItem(MAKER_DRAFT_KEY, JSON.stringify(makerDraft)); } catch { /* keeping it just for this visit is fine */ } }

// Turn a maker draft into a playable level. The START and FINISH markers grow
// their own islands (the finish island goes last, where the finish gate is drawn).
function draftToLevel(draftRaw, publishedInfo = null) {
  const d = normalizeDraft(draftRaw);
  const length = Math.max(10, Math.hypot(d.finish.x - d.start.x, d.finish.y - d.start.y));
  const rises = d.finish.y > d.start.y + 10;   // uphill courses finish high above the start
  const drops = d.finish.y < d.start.y - 10;   // downhill courses finish far below it
  const gold = Math.max(10, Math.round(15 + length / 5));
  let theme = {};
  if (d.castle) {
    let hash = 0;
    for (const ch of d.id) hash += ch.charCodeAt(0);
    theme = { ...CASTLE_THEMES[hash % CASTLE_THEMES.length] };
  } else if (d.snowy) {
    let hash = 0;
    for (const ch of d.id) hash += ch.charCodeAt(0);
    theme = { ...SNOW_THEMES[hash % SNOW_THEMES.length] };
  }
  return {
    name: d.name, custom: true, customId: d.id,
    bestKey: publishedInfo ? 'published:' + publishedInfo.id : 'custom:' + d.id,
    publishedId: publishedInfo ? publishedInfo.id : null,
    author: publishedInfo ? publishedInfo.author || 'Anonymous' : null,
    tip: d.castle ? 'My castle level! Fly through the MAGIC PORTALS and mind the archers!'
      : d.snowy ? 'My snowy level! Ride the WIND CURRENTS up and forwards!'
        : rises ? 'This level climbs UP! Swing anchor to anchor into the sky and reach the FINISH high above!'
          : drops ? 'This level drops DOWN! Dive from anchor to anchor and swoop into the FINISH far below!'
            : d.blackHoles.length ? 'My level has a 🕳️ BLACK HOLE! Its gravity pulls you in — orbit it, or dive at the core to slingshot out!'
            : d.moonZones.length ? 'My level has 🌙 MOON GRAVITY zones! Inside them gravity is weak — you float!'
            : (d.walkers.length || d.questionBlocks.length) ? 'My Game World level! Stomp glitchbugs on their backs, bonk Bonus Blocks from below and grab the coins!'
            : d.portals.length ? 'My level has MAGIC PORTALS! Fly into a ring, pop out of its twin!'
              : 'My own level! Swing from the gold anchors to FINISH!',
    castle: d.castle, snowy: d.snowy, snowDensity: d.snowy ? 0.75 : 0, theme,
    camMinY: Math.min(8, Math.floor(d.start.y)),
    start: { ...d.start },
    platforms: [
      { x: d.start.x, y: d.start.y, w: 12 },
      ...d.platforms,
      { x: d.finish.x, y: d.finish.y, w: 36 },
    ],
    anchors: d.anchors, pads: d.pads, boosts: d.boosts,
    windZones: d.windZones, slowZones: d.slowZones, moonZones: d.moonZones, blackHoles: d.blackHoles, coinCaches: d.coinCaches, archers: d.archers,
    walkers: d.walkers, questionBlocks: d.questionBlocks, coins: d.coins,
    ziplines: d.ziplines.map((z) => ({ start: { ...z.start }, end: { ...z.end }, startBaseY: z.start.y - 10, endBaseY: z.end.y - 10, radius: 5 })),
    portals: d.portals.map((p) => ({ a: { ...p.a }, b: { ...p.b }, radius: p.radius })),
    finishX: d.finish.x, finishY: d.finish.y,
    // The gate is drawn on the left part of the finish island; reaching it
    // wins from any direction (across, up or down).
    finishPoint: { x: d.finish.x - 9, y: d.finish.y + 1.5 }, finishRadius: 5,
    coinTimes: { gold, silver: Math.round(gold * 1.35) },
  };
}

// Levels published by players through the server (filled in by fetchPublishedLevels).
let publishedLevels = [];   // [{ id, name, author, createdAt, plays, draft }]
let publishedLoadError = '';

function syncCustomLevels() {
  for (let i = LEVELS.length - 1; i >= 0; i--) if (LEVELS[i].custom) LEVELS.splice(i, 1);
  for (const d of customDrafts) LEVELS.push(draftToLevel(d));
  for (const entry of publishedLevels) LEVELS.push(draftToLevel(entry.draft, entry));
}
syncCustomLevels();

function syncPlaytestLevel() {
  // Replace a saved level in place (keeps its number); append a brand-new draft at the end.
  const at = LEVELS.findIndex((lv) => lv.custom && lv.customId === makerDraft.id);
  const lv = draftToLevel(makerDraft);
  if (at >= 0) LEVELS[at] = lv; else LEVELS.push(lv);
}

// --- Maker view (camera) and coordinates ---
const makerView = { x: 42, y: 8, scale: 8 };
let makerCssW = 800, makerCssH = 400;
let makerTool = 'select';
let makerSel = { type: null, index: -1 };
let makerDrag = null;
let makerPendingZip = null;
let makerPendingPortal = null;   // first ring clicked, waiting for its twin
let makerMouseWorld = { x: 0, y: 0 };
const makerHistory = [];

function makerResize() {
  const rect = makerCanvas.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) { makerCssW = rect.width; makerCssH = rect.height; }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  makerCanvas.width = Math.max(1, Math.round(makerCssW * dpr));
  makerCanvas.height = Math.max(1, Math.round(makerCssH * dpr));
  drawMaker();
}
function makerWorldToScreen(x, y) {
  return { x: makerCssW / 2 + (x - makerView.x) * makerView.scale, y: makerCssH / 2 - (y - makerView.y) * makerView.scale };
}
function makerScreenToWorld(e) {
  const rect = makerCanvas.getBoundingClientRect();
  const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
  return { x: makerView.x + (sx - makerCssW / 2) / makerView.scale, y: makerView.y - (sy - makerCssH / 2) / makerView.scale };
}
function makerSnap(v) { return Math.round(v * 2) / 2; }
function makerFitView() {
  const pts = [makerDraft.start, makerDraft.finish];
  const add = (x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) pts.push({ x, y }); };
  for (const p of makerDraft.platforms) { add(p.x - p.w / 2, p.y); add(p.x + p.w / 2, p.y); }
  for (const a of makerDraft.anchors) add(a.x, a.y);
  for (const z of makerDraft.ziplines) { add(z.start.x, z.start.y); add(z.end.x, z.end.y); }
  for (const p of makerDraft.portals) { add(p.a.x, p.a.y); add(p.b.x, p.b.y); }
  for (const w of makerDraft.walkers) { add(w.x - w.range, w.y); add(w.x + w.range, w.y + 1.3); }
  for (const c of makerDraft.coins) add(c.x, c.y);
  for (const b of makerDraft.questionBlocks) { add(b.x - 1.2, b.y - 1.2); add(b.x + 1.2, b.y + 1.2); }
  for (const key of ['windZones', 'slowZones', 'moonZones']) for (const z of makerDraft[key]) { add(z.x - z.w / 2, z.y - z.h / 2); add(z.x + z.w / 2, z.y + z.h / 2); }
  for (const h of makerDraft.blackHoles) { add(h.x - h.radius, h.y - h.radius); add(h.x + h.radius, h.y + h.radius); }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  minX -= 14; maxX += 14; minY -= 10; maxY += 12;
  makerView.scale = clamp(Math.min(makerCssW / (maxX - minX), makerCssH / (maxY - minY)), 1.5, 32);
  makerView.x = (minX + maxX) / 2;
  makerView.y = (minY + maxY) / 2;
  drawMaker();
}

function makerSelectedObject() {
  if (makerSel.type === 'start') return makerDraft.start;
  if (makerSel.type === 'finish') return makerDraft.finish;
  const arr = makerDraft[MAKER_LISTS[makerSel.type]];
  return arr && makerSel.index >= 0 ? arr[makerSel.index] : null;
}
function makerPushHistory() {
  makerHistory.push(JSON.stringify(makerDraft));
  if (makerHistory.length > 40) makerHistory.shift();
}
function makerAfterChange() { persistMakerWork(); drawMaker(); refreshMakerProps(); }
function makerMessage(text, kind = '') {
  makerMessageEl.textContent = text;
  makerMessageEl.className = kind;
}

// --- Drawing the editor canvas ---
function makerRect(cx, cy, w, h) {
  const p = makerWorldToScreen(cx - w / 2, cy + h / 2);
  return { x: p.x, y: p.y, w: w * makerView.scale, h: h * makerView.scale };
}
function makerBBox(type, obj) {
  switch (type) {
    case 'start': return { cx: obj.x, cy: obj.y - 0.85, w: 12.6, h: 1.9 };
    case 'finish': return { cx: obj.x, cy: obj.y + 3.5, w: 36.6, h: 10.2 };
    case 'platform': return { cx: obj.x, cy: obj.y - 0.85, w: Math.max(obj.w, 2), h: 1.9 };
    case 'pad': return { cx: obj.x, cy: obj.y - 0.4, w: obj.w, h: 1.4 };
    case 'boost': return { cx: obj.x, cy: obj.y, w: 4.6, h: 4.6 };
    case 'walker': return { cx: obj.x, cy: obj.y + 0.65, w: 2.4, h: 1.6 };
    case 'coin': return { cx: obj.x, cy: obj.y, w: 1.4, h: 1.4 };
    case 'question': return { cx: obj.x, cy: obj.y, w: obj.w || 2.3, h: obj.h || 2.3 };
    case 'wind': case 'slow': case 'moon': return { cx: obj.x, cy: obj.y, w: obj.w, h: obj.h };
    case 'blackhole': return { cx: obj.x, cy: obj.y, w: obj.radius * 2, h: obj.radius * 2 };
    case 'cache': return { cx: obj.x, cy: obj.y + 0.5, w: 3.2, h: 2.8 };
    case 'archer': return { cx: obj.x, cy: obj.y + 1.1, w: 3.6, h: 4.6 };
    case 'zipline': return { cx: (obj.start.x + obj.end.x) / 2, cy: (obj.start.y + obj.end.y) / 2, w: Math.abs(obj.end.x - obj.start.x) + 2, h: Math.abs(obj.end.y - obj.start.y) + 2 };
    case 'portal': return { cx: (obj.a.x + obj.b.x) / 2, cy: (obj.a.y + obj.b.y) / 2, w: Math.abs(obj.b.x - obj.a.x) + obj.radius * 2 + 1, h: Math.abs(obj.b.y - obj.a.y) + obj.radius * 2 + 1 };
    case 'anchor': return { cx: obj.x, cy: obj.y, w: 2.8 + (obj.move ? Math.abs(obj.move.dx) * 2 : 0), h: 2.8 + (obj.move ? Math.abs(obj.move.dy) * 2 : 0) };
    default: return { cx: obj.x || 0, cy: obj.y || 0, w: 2, h: 2 };
  }
}
function drawMakerPlatform(x, y, w, snowy, castle = false) {
  const top = makerWorldToScreen(x - w / 2, y);
  const bodyH = Math.max(6, 1.7 * makerView.scale);
  const s = makerView.scale;
  makerCtx.fillStyle = castle ? '#7d7690' : snowy ? '#a8dcf2' : '#c98b4a';
  makerCtx.fillRect(top.x, top.y, w * s, bodyH);
  makerCtx.beginPath();
  makerCtx.moveTo(top.x, top.y + bodyH);
  makerCtx.lineTo(top.x + w * s / 2, top.y + bodyH + Math.min(52, w * s * 0.3));
  makerCtx.lineTo(top.x + w * s, top.y + bodyH);
  makerCtx.closePath();
  makerCtx.fillStyle = castle ? '#554e66' : snowy ? '#8fa8bc' : '#9b5d34';
  makerCtx.fill();
  makerCtx.fillStyle = castle ? '#a39cb5' : snowy ? '#ffffff' : '#58d13d';
  makerCtx.fillRect(top.x, top.y, w * s, Math.max(3, 0.5 * s));
}
function drawMaker() {
  if (state !== 'maker') return;
  const ctx = makerCtx, W = makerCssW, H = makerCssH, s = makerView.scale;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (makerDraft.castle) { sky.addColorStop(0, '#2b2440'); sky.addColorStop(0.6, '#6b5b95'); sky.addColorStop(1, '#ffb36b'); }
  else if (makerDraft.snowy) { sky.addColorStop(0, '#5b8fd6'); sky.addColorStop(0.6, '#bfe4f8'); sky.addColorStop(1, '#ffffff'); }
  else { sky.addColorStop(0, '#3f9be0'); sky.addColorStop(0.6, '#8fd0ff'); sky.addColorStop(1, '#d8f4ff'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // grid every 5 units
  ctx.strokeStyle = 'rgba(27,42,107,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  const leftW = makerView.x - W / 2 / s, rightW = makerView.x + W / 2 / s;
  const bottomW = makerView.y - H / 2 / s, topW = makerView.y + H / 2 / s;
  for (let gx = Math.floor(leftW / 5) * 5; gx <= rightW; gx += 5) { const p = makerWorldToScreen(gx, 0); ctx.moveTo(p.x, 0); ctx.lineTo(p.x, H); }
  for (let gy = Math.floor(bottomW / 5) * 5; gy <= topW; gy += 5) { const p = makerWorldToScreen(0, gy); ctx.moveTo(0, p.y); ctx.lineTo(W, p.y); }
  ctx.stroke();
  const snowy = makerDraft.snowy;
  const castle = makerDraft.castle;
  // slow-mo and wind zones first (translucent backgrounds)
  for (const z of makerDraft.slowZones) {
    const r = makerRect(z.x, z.y, z.w, z.h);
    ctx.fillStyle = 'rgba(143,123,255,0.20)'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = '#9ffff3'; ctx.lineWidth = 1.5; ctx.strokeRect(r.x, r.y, r.w, r.h);
    const c = makerWorldToScreen(z.x, z.y);
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(5, 0.9 * s), 0, Math.PI * 2); ctx.strokeStyle = '#ffffff'; ctx.stroke();
  }
  for (const z of makerDraft.moonZones) {
    const r = makerRect(z.x, z.y, z.w, z.h);
    ctx.fillStyle = 'rgba(183,154,255,0.20)'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = '#d9c8ff'; ctx.lineWidth = 1.5; ctx.strokeRect(r.x, r.y, r.w, r.h);
    const c = makerWorldToScreen(z.x, z.y);
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(5, 0.9 * s), 0.6, Math.PI * 1.7); ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = Math.max(2, 0.22 * s); ctx.stroke();
  }
  for (const z of makerDraft.windZones) {
    const r = makerRect(z.x, z.y, z.w, z.h);
    ctx.fillStyle = 'rgba(168,244,255,0.20)'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.strokeRect(r.x, r.y, r.w, r.h);
    const len = Math.hypot(z.forceX, z.forceY) || 1, ux = z.forceX / len, uy = z.forceY / len;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1.5, 0.12 * s);
    for (let i = -1; i <= 1; i++) {
      const c = makerWorldToScreen(z.x + ux * i * 6 - uy * i * 3, z.y + uy * i * 6 + ux * i * 3);
      const a = Math.atan2(-uy, ux);
      ctx.beginPath();
      ctx.moveTo(c.x - Math.cos(a) * 0.8 * s, c.y + Math.sin(a) * 0.8 * s);
      ctx.lineTo(c.x + Math.cos(a) * 0.8 * s, c.y - Math.sin(a) * 0.8 * s);
      ctx.stroke();
    }
  }
  // black holes: pull circle, black core, glowing rim and a swirl arc
  for (const h of makerDraft.blackHoles) {
    const c = makerWorldToScreen(h.x, h.y);
    const rr = Math.max(10, h.radius * s), cr = Math.max(4, h.core * s);
    ctx.fillStyle = 'rgba(90,42,255,0.16)';
    ctx.beginPath(); ctx.arc(c.x, c.y, rr, 0, Math.PI * 2); ctx.fill();
    ctx.setLineDash([6, 5]); ctx.strokeStyle = '#b79aff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(c.x, c.y, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ff9d5c'; ctx.lineWidth = Math.max(2, 0.2 * s);
    ctx.beginPath(); ctx.arc(c.x, c.y, cr * 1.9, 0.4, 2.8); ctx.stroke();
    ctx.beginPath(); ctx.arc(c.x, c.y, cr * 1.9, 3.6, 5.6); ctx.stroke();
    ctx.fillStyle = '#050510';
    ctx.beginPath(); ctx.arc(c.x, c.y, cr * 0.75, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c368ff'; ctx.lineWidth = Math.max(2, 0.22 * s);
    ctx.beginPath(); ctx.arc(c.x, c.y, cr, 0, Math.PI * 2); ctx.stroke();
  }
  // ziplines
  for (const z of makerDraft.ziplines) {
    const a = makerWorldToScreen(z.start.x, z.start.y), b = makerWorldToScreen(z.end.x, z.end.y);
    ctx.strokeStyle = '#34425f'; ctx.lineWidth = Math.max(2, 0.14 * s);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.fillStyle = '#ffd21f';
    ctx.beginPath(); ctx.arc(a.x, a.y, Math.max(4, 0.5 * s), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8590c';
    ctx.fillRect(b.x - 3, b.y - 3, 6, 6);
  }
  // magic portal pairs: two glowing rings (same colour = linked twins)
  makerDraft.portals.forEach((p, i) => {
    const colors = PORTAL_COLORS[i % PORTAL_COLORS.length];
    const css = (c) => '#' + c.toString(16).padStart(6, '0');
    const ca = makerWorldToScreen(p.a.x, p.a.y), cb = makerWorldToScreen(p.b.x, p.b.y);
    ctx.setLineDash([5, 5]);
    ctx.globalAlpha = 0.45; ctx.strokeStyle = css(colors[0]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ca.x, ca.y); ctx.lineTo(cb.x, cb.y); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    for (const c of [ca, cb]) {
      const rr = Math.max(9, p.radius * s);
      ctx.fillStyle = css(colors[0]); ctx.globalAlpha = 0.18;
      ctx.beginPath(); ctx.arc(c.x, c.y, rr, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = css(colors[0]); ctx.lineWidth = Math.max(2, 0.3 * s);
      ctx.beginPath(); ctx.arc(c.x, c.y, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = css(colors[1]); ctx.lineWidth = Math.max(1.5, 0.12 * s);
      ctx.beginPath(); ctx.arc(c.x, c.y, rr * 0.68, 0, Math.PI * 2); ctx.stroke();
    }
  });
  if (makerPendingZip) {
    const a = makerWorldToScreen(makerPendingZip.x, makerPendingZip.y);
    const b = makerWorldToScreen(makerMouseWorld.x, makerMouseWorld.y);
    ctx.setLineDash([6, 5]); ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
  }
  if (makerPendingPortal) {
    const a = makerWorldToScreen(makerPendingPortal.x, makerPendingPortal.y);
    const b = makerWorldToScreen(makerMouseWorld.x, makerMouseWorld.y);
    ctx.setLineDash([6, 5]); ctx.strokeStyle = '#c368ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
    for (const c of [a, b]) {
      ctx.strokeStyle = '#c368ff'; ctx.lineWidth = Math.max(2, 0.3 * s);
      ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(9, 2.8 * s), 0, Math.PI * 2); ctx.stroke();
    }
  }
  // platforms, then the START and FINISH islands
  for (const p of makerDraft.platforms) drawMakerPlatform(p.x, p.y, p.w, snowy, castle);
  drawMakerPlatform(makerDraft.start.x, makerDraft.start.y, 12, snowy, castle);
  drawMakerPlatform(makerDraft.finish.x, makerDraft.finish.y, 36, snowy, castle);
  ctx.font = '900 13px "Trebuchet MS", Arial, sans-serif';
  ctx.textAlign = 'center';
  const sp = makerWorldToScreen(makerDraft.start.x, makerDraft.start.y);
  ctx.fillStyle = '#1e9a52'; ctx.fillRect(sp.x - 2, sp.y - 2.2 * s, 4, 2.2 * s);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1b2a6b';
  ctx.fillText('START', sp.x, sp.y - 2.7 * s);
  const fp = makerWorldToScreen(makerDraft.finish.x, makerDraft.finish.y);
  ctx.strokeStyle = '#e84353'; ctx.lineWidth = Math.max(2, 0.3 * s);
  for (const dx of [-5.5, 5.5]) { const pp = makerWorldToScreen(makerDraft.finish.x + dx, makerDraft.finish.y); ctx.beginPath(); ctx.moveTo(pp.x, pp.y); ctx.lineTo(pp.x, pp.y - 9 * s); ctx.stroke(); }
  if (s > 3) {
    ctx.fillStyle = '#ffd21f';
    ctx.fillRect(fp.x - 5.5 * s, fp.y - 9 * s, 11 * s, Math.max(14, 1.8 * s));
    ctx.fillStyle = '#1b2a6b';
    ctx.fillText('FINISH', fp.x, fp.y - 7.6 * s);
  }
  // trampolines
  for (const pad of makerDraft.pads) {
    const r = makerRect(pad.x, pad.y - 0.35, pad.w, 0.7);
    ctx.fillStyle = snowy ? '#bffcff' : '#ff4b4b'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = snowy ? '#6fb6d6' : '#ffe14d'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = r.x + r.w / 4; x < r.x + r.w; x += r.w / 4) { ctx.moveTo(x, r.y); ctx.lineTo(x, r.y + r.h); }
    ctx.stroke();
  }
  // anchors (gold diamonds; moving ones show their sliding rail)
  for (const a of makerDraft.anchors) {
    if (a.move) {
      const p1 = makerWorldToScreen(a.x - a.move.dx, a.y - a.move.dy);
      const p2 = makerWorldToScreen(a.x + a.move.dx, a.y + a.move.dy);
      ctx.strokeStyle = '#2a2d45'; ctx.lineWidth = Math.max(2, 0.16 * s);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
    const p = makerWorldToScreen(a.x, a.y), rr = Math.max(5, 0.55 * s);
    ctx.fillStyle = '#ffc21a'; ctx.strokeStyle = '#1b2a6b'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - rr); ctx.lineTo(p.x + rr, p.y); ctx.lineTo(p.x, p.y + rr); ctx.lineTo(p.x - rr, p.y); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // boost rings
  for (const b of makerDraft.boosts) {
    const p = makerWorldToScreen(b.x, b.y), rr = Math.max(7, 1.5 * s);
    ctx.strokeStyle = '#08b8c4'; ctx.lineWidth = Math.max(2.5, 0.22 * s);
    ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#36ffe1';
    ctx.beginPath(); ctx.moveTo(p.x - rr * 0.45, p.y - rr * 0.4); ctx.lineTo(p.x + rr * 0.35, p.y); ctx.lineTo(p.x - rr * 0.45, p.y + rr * 0.4); ctx.closePath(); ctx.fill();
  }
  // coin caches
  for (const c of makerDraft.coinCaches) {
    const r = makerRect(c.x, c.y + 0.45, 1.9, 0.95);
    ctx.fillStyle = '#8a4f26'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#ffd21f'; ctx.fillRect(r.x, r.y, r.w, Math.max(3, r.h * 0.3));
    const p = makerWorldToScreen(c.x, c.y + 0.4);
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(4, 0.35 * s), 0, Math.PI * 2); ctx.fill();
  }
  // loose coins
  for (const c of makerDraft.coins) {
    const p = makerWorldToScreen(c.x, c.y), rr = Math.max(4, 0.55 * s);
    ctx.fillStyle = '#ffc21a'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, rr * 0.55, 0, Math.PI * 2); ctx.stroke();
  }
  // ? blocks
  for (const b of makerDraft.questionBlocks) {
    const r = makerRect(b.x, b.y, b.w || 2.3, b.h || 2.3);
    ctx.fillStyle = '#f8a020'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = '#7a3c00'; ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#fff6e0'; ctx.font = `900 ${Math.max(11, 1.5 * s)}px "Trebuchet MS", Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', r.x + r.w / 2, r.y + r.h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }
  // glitchbug walkers (with their patrol faded in underneath)
  makerDraft.walkers.forEach((w, wi) => {
    const shellColors = ['#ff4fd8', '#ff8a36', '#8f7bff'];
    const a1 = makerWorldToScreen(w.x - w.range, w.y), a2 = makerWorldToScreen(w.x + w.range, w.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(a1.x, a1.y + 3); ctx.lineTo(a2.x, a2.y + 3); ctx.stroke();
    const p = makerWorldToScreen(w.x, w.y);
    ctx.fillStyle = shellColors[wi % shellColors.length];
    ctx.fillRect(p.x - 0.95 * s, p.y - 1.2 * s, 1.9 * s, 1.05 * s);   // boxy bug body
    ctx.fillStyle = '#2a2d45';
    ctx.fillRect(p.x - 0.75 * s, p.y - 1.35 * s, 1.5 * s, 0.18 * s);  // dark back plate
    ctx.fillStyle = '#ffffff';                                       // big eyes
    ctx.beginPath(); ctx.arc(p.x - 0.42 * s, p.y - 0.72 * s, Math.max(2, 0.2 * s), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + 0.42 * s, p.y - 0.72 * s, Math.max(2, 0.2 * s), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a2d45'; ctx.lineWidth = 2;                  // antennae
    ctx.beginPath(); ctx.moveTo(p.x - 0.6 * s, p.y - 1.35 * s); ctx.lineTo(p.x - 0.8 * s, p.y - 1.7 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x + 0.6 * s, p.y - 1.35 * s); ctx.lineTo(p.x + 0.8 * s, p.y - 1.7 * s); ctx.stroke();
  });
  // archers
  for (const a of makerDraft.archers) {
    const base = makerWorldToScreen(a.x, a.y);
    ctx.fillStyle = '#75819b'; ctx.fillRect(base.x - 0.8 * s, base.y, 1.6 * s, Math.max(8, 2.2 * s));
    ctx.fillStyle = '#8e44ad'; ctx.fillRect(base.x - 0.4 * s, base.y - 1.7 * s, 0.8 * s, 1.1 * s);
    ctx.fillStyle = '#f2b27d'; ctx.beginPath(); ctx.arc(base.x, base.y - 2 * s, Math.max(3, 0.4 * s), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#63307d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(base.x + (a.direction === 1 ? 0.9 : -0.9) * s, base.y - 1.4 * s, Math.max(4, 0.55 * s), -1.1, 1.1, a.direction === 1); ctx.stroke();
  }
  // level name tag
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(27,42,107,0.75)';
  ctx.font = '900 16px "Trebuchet MS", Arial, sans-serif';
  ctx.fillText(makerDraft.name, 14, 24);
  // selection outline
  const selObj = makerSelectedObject();
  if (selObj && makerSel.type) {
    const bb = makerBBox(makerSel.type, selObj);
    const r = makerRect(bb.cx, bb.cy, bb.w, bb.h);
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = '#ffe45c'; ctx.lineWidth = 2.5;
    ctx.strokeRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8);
    ctx.setLineDash([]);
  }
}

// --- Picking things with the mouse / finger ---
function makerPx(x, y) { return makerWorldToScreen(x, y); }
function makerDistPx(x1, y1, x2, y2) {
  const a = makerPx(x1, y1), b = makerPx(x2, y2);
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function makerSegmentPx(z, wx, wy) {
  const a = makerPx(z.start.x, z.start.y), b = makerPx(z.end.x, z.end.y), p = makerPx(wx, wy);
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len2, 0, 1);
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}
function makerHitTest(w) {
  const near = 16;   // pixels of wobble room
  const f = makerDraft.finish;
  if (Math.abs(w.x - f.x) <= 18 && w.y >= f.y - 1 && w.y <= f.y + 9.5) return { type: 'finish', index: -1 };
  const st = makerDraft.start;
  if (Math.abs(w.x - st.x) <= 6.5 && w.y >= st.y - 1.5 && w.y <= st.y + 2.6) return { type: 'start', index: -1 };
  const tryList = (type, test) => {
    const arr = makerDraft[MAKER_LISTS[type]];
    for (let i = arr.length - 1; i >= 0; i--) if (test(arr[i])) return { type, index: i };
    return null;
  };
  return tryList('cache', (c) => makerDistPx(w.x, w.y, c.x, c.y + 0.5) < Math.max(near, 1.4 * makerView.scale))
    || tryList('boost', (b) => makerDistPx(w.x, w.y, b.x, b.y) < Math.max(near, 1.6 * makerView.scale))
    || tryList('anchor', (a) => makerDistPx(w.x, w.y, a.x, a.y) < Math.max(near, 1.1 * makerView.scale))
    || tryList('archer', (a) => Math.abs(w.x - a.x) <= 1.8 && w.y >= a.y - 2.6 && w.y <= a.y + 2.4)
    || tryList('pad', (p) => Math.abs(w.x - p.x) <= p.w / 2 && w.y >= p.y - 1.1 && w.y <= p.y + 0.4)
    || tryList('portal', (p) => makerDistPx(w.x, w.y, p.a.x, p.a.y) < Math.max(near, p.radius * makerView.scale) || makerDistPx(w.x, w.y, p.b.x, p.b.y) < Math.max(near, p.radius * makerView.scale))
    || tryList('zipline', (z) => makerSegmentPx(z, w.x, w.y) < near)
    || tryList('blackhole', (h) => makerDistPx(w.x, w.y, h.x, h.y) < Math.max(near, h.radius * makerView.scale))
    || tryList('wind', (z) => Math.abs(w.x - z.x) <= z.w / 2 && Math.abs(w.y - z.y) <= z.h / 2)
    || tryList('slow', (z) => Math.abs(w.x - z.x) <= z.w / 2 && Math.abs(w.y - z.y) <= z.h / 2)
    || tryList('moon', (z) => Math.abs(w.x - z.x) <= z.w / 2 && Math.abs(w.y - z.y) <= z.h / 2)
    || tryList('walker', (wk) => makerDistPx(w.x, w.y, wk.x, wk.y + 0.6) < Math.max(near, 1.3 * makerView.scale))
    || tryList('question', (b) => Math.abs(w.x - b.x) <= (b.w || 2.3) / 2 + 0.4 && Math.abs(w.y - b.y) <= (b.h || 2.3) / 2 + 0.4)
    || tryList('coin', (c) => makerDistPx(w.x, w.y, c.x, c.y) < Math.max(near, 0.9 * makerView.scale))
    || tryList('platform', (p) => Math.abs(w.x - p.x) <= p.w / 2 && w.y >= p.y - 1.9 && w.y <= p.y + 0.4);
}
function makerCreateAt(tool, p) {
  const makers = {
    anchor: () => ({ x: p.x, y: p.y }),
    platform: () => ({ x: p.x, y: p.y, w: 12 }),
    pad: () => ({ x: p.x, y: p.y, w: 9 }),
    boost: () => ({ x: p.x, y: p.y, vx: 30, vy: 12, radius: 2.4 }),
    wind: () => ({ x: p.x, y: p.y, w: 20, h: 30, forceX: 8, forceY: 52 }),
    slow: () => ({ x: p.x, y: p.y, w: 26, h: 32, scale: 0.45 }),
    moon: () => ({ x: p.x, y: p.y, w: 30, h: 26, scale: 0.32 }),
    blackhole: () => ({ x: p.x, y: p.y, radius: 20, core: 2.1, strength: 120 }),
    cache: () => ({ x: p.x, y: p.y, value: 25 }),
    walker: () => ({ x: p.x, y: p.y, range: 6, speed: 3.2, direction: -1, value: 5 }),
    coin: () => ({ x: p.x, y: p.y, value: 1 }),
    question: () => ({ x: p.x, y: p.y, w: 2.3, h: 2.3, value: 5 }),
    archer: () => ({ x: p.x, y: p.y, direction: -1, range: 29, delay: 1.5, interval: 3.4, speed: 22, aimLead: 0.85 }),
  };
  const arr = makerDraft[MAKER_LISTS[tool]];
  arr.push(makers[tool]());
  return { type: tool, index: arr.length - 1 };
}
function deleteMakerSelection() {
  if (!makerSel.type) return;
  if (makerSel.type === 'start' || makerSel.type === 'finish') { makerMessage('START and FINISH stay — drag them to a new spot instead!', 'err'); sounds.no(); return; }
  const arr = makerDraft[MAKER_LISTS[makerSel.type]];
  if (!arr || makerSel.index < 0) return;
  makerPushHistory();
  arr.splice(makerSel.index, 1);
  makerSel = { type: null, index: -1 };
  makerAfterChange();
}

makerCanvas.addEventListener('pointerdown', (e) => {
  if (state !== 'maker') return;
  e.preventDefault();
  const w = makerScreenToWorld(e);
  makerMouseWorld = w;
  try { makerCanvas.setPointerCapture(e.pointerId); } catch { /* synthetic clicks in tests have no real pointer */ }
  if (makerTool === 'portal') {
    const p = { x: makerSnap(w.x), y: makerSnap(w.y) };
    if (!makerPendingPortal) { makerPendingPortal = p; drawMaker(); }
    else {
      makerPushHistory();
      makerDraft.portals.push({ a: makerPendingPortal, b: p, radius: 2.8 });
      makerSel = { type: 'portal', index: makerDraft.portals.length - 1 };
      makerPendingPortal = null;
      makerAfterChange();
    }
    return;
  }
  if (makerTool === 'zipline') {
    const p = { x: makerSnap(w.x), y: makerSnap(w.y) };
    if (!makerPendingZip) { makerPendingZip = p; drawMaker(); }
    else {
      makerPushHistory();
      makerDraft.ziplines.push({ start: makerPendingZip, end: p });
      makerSel = { type: 'zipline', index: makerDraft.ziplines.length - 1 };
      makerPendingZip = null;
      makerAfterChange();
    }
    return;
  }
  if (makerTool === 'erase') {
    const hit = makerHitTest(w);
    if (hit) { makerSel = hit; deleteMakerSelection(); }
    return;
  }
  if (makerTool !== 'select') {
    makerPushHistory();
    makerSel = makerCreateAt(makerTool, { x: makerSnap(w.x), y: makerSnap(w.y) });
    makerAfterChange();
    return;
  }
  const hit = makerHitTest(w);
  if (hit) {
    makerSel = hit;
    makerPushHistory();
    const obj = makerSelectedObject();
    makerDrag = {
      mode: 'obj', moved: false,
      base: obj && obj.x !== undefined ? { x: obj.x, y: obj.y } : null,
      orig: (hit.type === 'zipline' || hit.type === 'portal') ? JSON.parse(JSON.stringify(obj)) : null,
      grab: w,
    };
    refreshMakerProps();
  } else {
    makerSel = { type: null, index: -1 };
    makerDrag = { mode: 'pan', lastX: e.clientX, lastY: e.clientY };
    refreshMakerProps();
  }
  drawMaker();
});
makerCanvas.addEventListener('pointermove', (e) => {
  if (state !== 'maker') return;
  const w = makerScreenToWorld(e);
  makerMouseWorld = w;
  if (!makerDrag) { if (makerPendingZip || makerPendingPortal) drawMaker(); return; }
  if (makerDrag.mode === 'pan') {
    makerView.x -= (e.clientX - makerDrag.lastX) / makerView.scale;
    makerView.y -= (e.clientY - makerDrag.lastY) / makerView.scale;
    makerDrag.lastX = e.clientX; makerDrag.lastY = e.clientY;
    drawMaker();
    return;
  }
  const obj = makerSelectedObject();
  if (!obj) return;
  makerDrag.moved = true;
  if (makerDrag.orig) {           // zipline/portal: move both ends together
    const dx = makerSnap(w.x - makerDrag.grab.x), dy = makerSnap(w.y - makerDrag.grab.y);
    if (makerDrag.orig.start) {
      obj.start = { x: makerDrag.orig.start.x + dx, y: makerDrag.orig.start.y + dy };
      obj.end = { x: makerDrag.orig.end.x + dx, y: makerDrag.orig.end.y + dy };
    } else {
      obj.a = { x: makerDrag.orig.a.x + dx, y: makerDrag.orig.a.y + dy };
      obj.b = { x: makerDrag.orig.b.x + dx, y: makerDrag.orig.b.y + dy };
    }
  } else if (makerDrag.base) {
    obj.x = makerSnap(w.x + (makerDrag.base.x - makerDrag.grab.x));
    obj.y = makerSnap(w.y + (makerDrag.base.y - makerDrag.grab.y));
  }
  drawMaker();
});
function makerEndDrag() {
  if (!makerDrag) return;
  const wasObj = makerDrag.mode === 'obj' && makerDrag.moved;
  makerDrag = null;
  if (wasObj) makerAfterChange();   // saves the moved position + refreshes the settings panel
}
window.addEventListener('pointerup', makerEndDrag);
window.addEventListener('pointercancel', makerEndDrag);
makerCanvas.addEventListener('wheel', (e) => {
  if (state !== 'maker') return;
  e.preventDefault();
  const before = makerScreenToWorld(e);
  makerView.scale = clamp(makerView.scale * Math.exp(-e.deltaY * 0.0012), 2, 40);
  const rect = makerCanvas.getBoundingClientRect();
  const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
  makerView.x = before.x - (sx - makerCssW / 2) / makerView.scale;
  makerView.y = before.y + (sy - makerCssH / 2) / makerView.scale;
  drawMaker();
}, { passive: false });
makerCanvas.addEventListener('contextmenu', () => { makerPendingZip = null; makerPendingPortal = null; drawMaker(); });

// --- Settings panel for the selected thing ---
function makerRangeRow(label, field, min, max, step, value) {
  return `<label>${label}: <span data-out="${field}">${value}</span></label>`
    + `<input type="range" data-field="${field}" min="${min}" max="${max}" step="${step}" value="${value}">`;
}
function refreshMakerProps() {
  const obj = makerSelectedObject();
  if (!obj || !makerSel.type) {
    makerPropsEl.innerHTML = '<p class="maker-prop-note">Click something with the ✋ Select tool to move it or change its settings here.</p>';
    return;
  }
  const names = { start: 'START flag', finish: 'FINISH gate', anchor: 'Anchor ◆', platform: 'Platform', pad: 'Trampoline', boost: 'Boost ring', wind: 'Wind zone', slow: 'Slow-mo zone', moon: 'Moon gravity 🌙', blackhole: 'Black hole 🕳️', cache: 'Coin cache', archer: 'Archer', zipline: 'Zipline', portal: 'Magic portal 🔮', walker: 'Glitchbug 👾', coin: 'Coin', question: 'Bonus Block ★' };
  let html = `<p class="maker-prop-note"><b style="color:#ffe45c">${names[makerSel.type]}</b> — drag it to move it.</p>`;
  if (makerSel.type === 'zipline') {
    const len = Math.round(Math.hypot(obj.end.x - obj.start.x, obj.end.y - obj.start.y));
    html += `<p class="maker-prop-note">Length: ${len} spaces. Drag it to move both ends together.</p>`;
  } else if (makerSel.type === 'portal') {
    const len = Math.round(Math.hypot(obj.b.x - obj.a.x, obj.b.y - obj.a.y));
    html += `<p class="maker-prop-note">Rings are ${len} spaces apart. Fly into one ring, pop out of the other — it works both ways! Drag to move both rings together.</p>`;
    html += makerRangeRow('Ring size (bigger = easier to jump into)', 'radius', 1.5, 5, 0.1, obj.radius);
  } else {
    html += `<label>Sideways position X</label><input type="number" data-field="x" step="0.5" value="${obj.x}">`;
    html += `<label>Height position Y</label><input type="number" data-field="y" step="0.5" value="${obj.y}">`;
  }
  if (makerSel.type === 'platform') {
    html += makerRangeRow('How wide?', 'w', 2, 40, 1, obj.w);
    const kindValue = obj.kind || 'normal';
    html += '<label>Platform look</label><select data-field="kind">'
      + `<option value="normal" ${kindValue === 'normal' ? 'selected' : ''}>🌿 Normal island</option>`
      + `<option value="ground" ${kindValue === 'ground' ? 'selected' : ''}>🟧 Ground block</option>`
      + `<option value="brick" ${kindValue === 'brick' ? 'selected' : ''}>🟪 Pixel block row</option>`
      + `<option value="pipe" ${kindValue === 'pipe' ? 'selected' : ''}>🛢️ Data tube (about 5 wide looks best)</option>`
      + `<option value="block" ${kindValue === 'block' ? 'selected' : ''}>🟨 Solid blocks</option></select>`;
  }
  if (makerSel.type === 'pad') html += makerRangeRow('How wide?', 'w', 3, 20, 1, obj.w);
  if (makerSel.type === 'boost') html += makerRangeRow('Push rightwards', 'vx', -10, 50, 1, obj.vx) + makerRangeRow('Launch upwards', 'vy', -10, 35, 1, obj.vy);
  if (makerSel.type === 'anchor') {
    html += `<label><input type="checkbox" data-field="moving" ${obj.move ? 'checked' : ''}> Slides back and forth</label>`;
    if (obj.move) {
      html += makerRangeRow('Slide sideways', 'dx', -6, 6, 0.5, obj.move.dx)
        + makerRangeRow('Slide up/down', 'dy', -6, 6, 0.5, obj.move.dy)
        + makerRangeRow('Slide speed (seconds)', 'seconds', 1, 8, 0.5, obj.move.seconds);
    }
  }
  if (makerSel.type === 'wind') html += makerRangeRow('Width', 'w', 4, 50, 1, obj.w) + makerRangeRow('Height', 'h', 6, 50, 1, obj.h) + makerRangeRow('Push rightwards', 'forceX', -20, 25, 1, obj.forceX) + makerRangeRow('Lift upwards', 'forceY', -10, 70, 1, obj.forceY);
  if (makerSel.type === 'slow') html += makerRangeRow('How slow? (smaller = slower)', 'scale', 0.15, 0.9, 0.05, obj.scale) + makerRangeRow('Width', 'w', 6, 50, 1, obj.w) + makerRangeRow('Height', 'h', 8, 50, 1, obj.h);
  if (makerSel.type === 'moon') html += makerRangeRow('Gravity here? (smaller = floatier)', 'scale', 0.12, 0.8, 0.02, obj.scale) + makerRangeRow('Width', 'w', 6, 55, 1, obj.w) + makerRangeRow('Height', 'h', 8, 50, 1, obj.h);
  if (makerSel.type === 'blackhole') html += makerRangeRow('Pull zone size (how far its gravity reaches)', 'radius', 6, 40, 1, obj.radius) + makerRangeRow('Pull strength (bigger = stronger pull)', 'strength', 20, 300, 5, obj.strength) + makerRangeRow('Core size (dive inside it to slingshot out)', 'core', 1, 5, 0.1, obj.core) + '<p class="maker-prop-note">Fly close to orbit it — or dive at the glowing core to get flung out at high speed!</p>';
  if (makerSel.type === 'cache') html += makerRangeRow('Coins inside', 'value', 5, 200, 5, obj.value);
  if (makerSel.type === 'walker') {
    html += `<label>First direction…</label><select data-field="direction">`
      + `<option value="-1" ${obj.direction === -1 ? 'selected' : ''}>← Left</option>`
      + `<option value="1" ${obj.direction === 1 ? 'selected' : ''}>Right →</option></select>`
      + makerRangeRow('Patrol range (each way)', 'range', 1, 24, 0.5, obj.range)
      + makerRangeRow('Walking speed', 'speed', 0.5, 9, 0.1, obj.speed)
      + '<p class="maker-prop-note">Place it ON a platform top. Stomp its back to bounce (holding SPACE bounces higher); its sides end the run!</p>';
  }
  if (makerSel.type === 'question') html += makerRangeRow('Coins inside', 'value', 1, 50, 1, obj.value) + '<p class="maker-prop-note">Headbutt it from below to collect!</p>';
  if (makerSel.type === 'coin') html += '<p class="maker-prop-note">A loose coin worth 1. Fly through it to collect!</p>';
  if (makerSel.type === 'archer') {
    html += `<label>Shoots…</label><select data-field="direction">`
      + `<option value="-1" ${obj.direction === -1 ? 'selected' : ''}>Left (at you coming from the left)</option>`
      + `<option value="1" ${obj.direction === 1 ? 'selected' : ''}>Right</option></select>`
      + makerRangeRow('How far can it shoot?', 'range', 10, 55, 1, obj.range);
  }
  if (makerSel.type !== 'start' && makerSel.type !== 'finish') {
    html += '<label></label><button id="maker-delete" class="maker-btn danger" type="button">Delete this</button>';
  } else {
    html += '<p class="maker-prop-note">START and FINISH can be moved, but not deleted.</p>';
  }
  makerPropsEl.innerHTML = html;
}
let makerPropsSnapshot = null;
makerPropsEl.addEventListener('focusin', () => {
  if (makerPropsSnapshot === null) makerPropsSnapshot = JSON.stringify(makerDraft);
});
function makerApplyProp(e) {
  const field = e.target && e.target.dataset && e.target.dataset.field;
  const obj = makerSelectedObject();
  if (!field || !obj) return;
  if (field === 'moving') {
    if (e.target.checked) obj.move = { dx: 2, dy: 0, seconds: 3, start: 0 };
    else delete obj.move;
    persistMakerWork(); drawMaker(); refreshMakerProps();
    return;
  }
  if (field === 'kind') {
    if (e.target.value === 'normal') delete obj.kind; else obj.kind = e.target.value;
    persistMakerWork(); drawMaker(); refreshMakerProps();
    return;
  }
  const value = Number(e.target.value);
  if (!Number.isFinite(value)) return;
  if (['dx', 'dy', 'seconds'].includes(field)) {
    if (!obj.move) obj.move = { dx: 2, dy: 0, seconds: 3, start: 0 };
    obj.move[field] = value;
  } else if (field === 'direction') obj.direction = value === 1 ? 1 : -1;
  else if (field === 'value') obj.value = clamp(Math.round(value), 0, 999);
  else if (field === 'scale') obj.scale = clamp(value, 0.1, 1);
  else if (field === 'w' || field === 'h') obj[field] = Math.max(2, value);
  else obj[field] = value;
  const out = makerPropsEl.querySelector(`[data-out="${field}"]`);
  if (out) out.textContent = e.target.value;
  persistMakerWork();
  drawMaker();
}
makerPropsEl.addEventListener('input', makerApplyProp);
makerPropsEl.addEventListener('change', (e) => {
  makerApplyProp(e);
  if (makerPropsSnapshot !== null) {
    makerHistory.push(makerPropsSnapshot);
    if (makerHistory.length > 40) makerHistory.shift();
    makerPropsSnapshot = null;
  }
});
makerPropsEl.addEventListener('click', (e) => { if (e.target.id === 'maker-delete') deleteMakerSelection(); });

function makerSyncInputs() {
  makerNameInput.value = makerDraft.name;
  makerSnowyInput.checked = makerDraft.snowy;
  makerCastleInput.checked = makerDraft.castle;
}
function undoMaker() {
  if (!makerHistory.length) { makerMessage('Nothing to undo yet.', 'err'); return; }
  makerDraft = normalizeDraft(JSON.parse(makerHistory.pop()));
  makerSel = { type: null, index: -1 };
  makerPendingZip = null;
  makerPendingPortal = null;
  makerSyncInputs(); persistMakerWork(); drawMaker(); refreshMakerProps();
  makerMessage('Undone!', 'ok');
}

// --- Saved levels list, loading, saving and playtesting ---
function loadMakerDraft(draft) {
  makerPushHistory();
  makerDraft = normalizeDraft(draft);
  makerSel = { type: null, index: -1 };
  makerPendingZip = null;
  makerPendingPortal = null;
  makerSyncInputs(); persistMakerWork();
  makerFitView(); refreshMakerProps();
  makerMessage(`Loaded “${makerDraft.name}”.`, 'ok');
}
function renderMakerSavedList() {
  const heading = document.getElementById('maker-saved-heading');
  if (heading) heading.textContent = `My saved levels (${customDrafts.length}/${MAKER_MAX_LEVELS})`;
  makerSavedListEl.innerHTML = '';
  if (!customDrafts.length) {
    const p = document.createElement('p');
    p.className = 'maker-prop-note';
    p.textContent = 'No saved levels yet. Build something and press 💾 Save level!';
    makerSavedListEl.appendChild(p);
    return;
  }
  for (const d of customDrafts) {
    const row = document.createElement('div');
    row.className = 'maker-saved-row';
    const name = document.createElement('span');
    name.className = 'maker-saved-name';
    const linkedId = savedPublishedLinks()[d.id];
    const isPublished = Boolean(linkedId && publishedLevels.some((e) => e.id === linkedId));
    name.textContent = d.name + (isPublished ? ' 🌍' : '');
    const loadBtn = document.createElement('button');
    loadBtn.className = 'maker-btn'; loadBtn.type = 'button'; loadBtn.textContent = 'Load';
    loadBtn.addEventListener('click', () => loadMakerDraft(d));
    const delBtn = document.createElement('button');
    delBtn.className = 'maker-btn danger'; delBtn.type = 'button'; delBtn.textContent = '✕';
    delBtn.title = 'Delete this saved copy from THIS browser only — a published copy stays online for everyone';
    delBtn.addEventListener('click', () => {
      const wasPublished = isPublished;   // deleting only removes YOUR saved copy in this browser...
      customDrafts = customDrafts.filter((item) => item.id !== d.id);
      persistCustomDrafts(); syncCustomLevels(); renderMakerSavedList();
      fetchPublishedLevels();           // ...the published copy lives on the server and stays published for everyone
      makerMessage(wasPublished
        ? `Deleted “${d.name}” from this browser. Its 🌍 published copy stays online for everyone — press Unpublish in the hub to remove it for good.`
        : `Deleted “${d.name}”.`, 'ok');
    });
    row.append(name, loadBtn, delBtn);
    makerSavedListEl.appendChild(row);
  }
}
function makerValidate() {
  const errs = [];
  if (!makerDraft.name.trim()) errs.push('Give your level a name in the top box first.');
  if (!makerDraft.anchors.length) errs.push('Add at least one gold ◆ anchor for your hook to grab!');
  if (Math.hypot(makerDraft.finish.x - makerDraft.start.x, makerDraft.finish.y - makerDraft.start.y) < 15) errs.push('Move the FINISH gate further from START (at least 15 spaces — up, down or across!).');
  if (makerDraft.portals.some((p) => Math.hypot(p.b.x - p.a.x, p.b.y - p.a.y) <= 4)) errs.push('Portal rings need to be more than 4 spaces apart. Drag a portal pair further apart!');
  return errs;
}
function makerSyncName() {
  makerDraft.name = makerNameInput.value.trim() || 'My Level';
  makerNameInput.value = makerDraft.name;
}
function saveMakerLevel() {
  makerSyncName();
  const errs = makerValidate();
  if (errs.length) { makerMessage(errs[0], 'err'); sounds.no(); return; }
  const clean = normalizeDraft(makerDraft);
  makerDraft = clean;
  const at = customDrafts.findIndex((d) => d.id === clean.id);
  if (at < 0 && customDrafts.length >= MAKER_MAX_LEVELS) {
    makerMessage(`You already have ${MAKER_MAX_LEVELS} saved levels — delete one with ✕ first!`, 'err'); sounds.no(); return;
  }
  if (at >= 0) customDrafts[at] = clean; else customDrafts.push(clean);
  if (!persistCustomDrafts()) { makerMessage('Could not save — this browser may be blocking saved data.', 'err'); sounds.no(); return; }
  persistMakerWork(); syncCustomLevels(); renderMakerSavedList();
  makerMessage(`Saved “${clean.name}”! Find it with a ★ MY LEVEL badge at the end of the level select.`, 'ok');
  sounds.buy();
}
function playtestMakerLevel() {
  makerSyncName();
  const errs = makerValidate();
  if (errs.length) { makerMessage(errs[0], 'err'); sounds.no(); return; }
  syncPlaytestLevel();
  const idx = LEVELS.findIndex((lv) => lv.customId === makerDraft.id);
  if (idx < 0) return;
  hideMakerOverlay();
  startLevel(idx);
}

// --- Opening the maker, toolbar buttons and keys ---
function setMakerTool(tool) {
  makerTool = tool;
  document.querySelectorAll('[data-maker-tool]').forEach((btn) => btn.classList.toggle('active', btn.dataset.makerTool === tool));
  makerCanvas.style.cursor = tool === 'select' ? 'default' : tool === 'erase' ? 'not-allowed' : 'crosshair';
  if (tool !== 'zipline') makerPendingZip = null;
  if (tool !== 'portal') makerPendingPortal = null;
  drawMaker();
}
function hideMakerOverlay() { if (makerEl) makerEl.classList.add('hidden'); }
function openMaker() {
  wakeAudio();
  state = 'maker';
  hideLevelSelect(); hideShop(); hideOverlay(); hidePublishedOverlay();
  lavaView.group.visible = false;
  makerEl.classList.remove('hidden');
  makerSyncInputs();
  if (makerAuthorInput) makerAuthorInput.value = savedAuthorName();
  setMakerTool(makerTool);
  renderMakerSavedList(); refreshMakerProps();
  makerMessage(customDrafts.length
    ? 'Pick a tool and click the grid — or load a saved level on the right!'
    : 'Pick a tool and click the grid to build your first level!');
  requestAnimationFrame(() => { makerResize(); makerFitView(); });
}
function closeMaker() { hideMakerOverlay(); showLevelSelect(); }

document.getElementById('maker-button').addEventListener('click', openMaker);
document.getElementById('maker-back').addEventListener('click', closeMaker);
document.getElementById('maker-play').addEventListener('click', playtestMakerLevel);
document.getElementById('maker-save').addEventListener('click', saveMakerLevel);
document.getElementById('maker-fit').addEventListener('click', makerFitView);
document.getElementById('maker-undo').addEventListener('click', undoMaker);
document.getElementById('maker-zoom-in').addEventListener('click', () => { makerView.scale = clamp(makerView.scale * 1.3, 2, 40); drawMaker(); });
document.getElementById('maker-zoom-out').addEventListener('click', () => { makerView.scale = clamp(makerView.scale / 1.3, 2, 40); drawMaker(); });
document.querySelectorAll('[data-maker-tool]').forEach((btn) => btn.addEventListener('click', () => setMakerTool(btn.dataset.makerTool)));
document.querySelectorAll('[data-maker-template]').forEach((btn) => btn.addEventListener('click', () => loadMakerDraft(starterDraft(btn.dataset.makerTemplate))));
makerNameInput.addEventListener('input', () => { makerDraft.name = makerNameInput.value; persistMakerWork(); drawMaker(); });
makerSnowyInput.addEventListener('change', () => { makerPushHistory(); makerDraft.snowy = makerSnowyInput.checked; if (makerDraft.snowy) { makerDraft.castle = false; makerCastleInput.checked = false; } makerAfterChange(); });
makerCastleInput.addEventListener('change', () => { makerPushHistory(); makerDraft.castle = makerCastleInput.checked; if (makerDraft.castle) { makerDraft.snowy = false; makerSnowyInput.checked = false; } makerAfterChange(); });
window.addEventListener('resize', () => { if (state === 'maker') makerResize(); });
window.addEventListener('keydown', (e) => {
  if (state !== 'maker') return;
  if (e.code === 'Escape') {
    if (makerPendingPortal) { makerPendingPortal = null; drawMaker(); }
    else if (makerPendingZip) { makerPendingZip = null; drawMaker(); }
    else closeMaker();
    return;
  }
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  if (e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); deleteMakerSelection(); }
  else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undoMaker(); }
  else if (e.code === 'KeyF') makerFitView();
});

// ============================================================
// 8c. PUBLISHED LEVELS — share your maker levels with everyone
// ============================================================
// Publishing sends the level to the game server (server.js), which saves it
// in published-levels.json. Every player opening the game through that
// server downloads the list and can play them from the 🌍 hub (and they
// also appear at the end of the normal level select).
const AUTHOR_KEY = 'stickman-swing-author-name';
const PUBLISHED_CODES_KEY = 'stickman-swing-my-published-codes-v1';

function savedAuthorName() {
  try { return localStorage.getItem(AUTHOR_KEY) || ''; } catch { return ''; }
}
function myDeleteCodes() {
  try { return JSON.parse(localStorage.getItem(PUBLISHED_CODES_KEY) || '{}'); } catch { return {}; }
}
function rememberDeleteCode(id, code) {
  if (!id || !code) return;
  try { const codes = myDeleteCodes(); codes[id] = code; localStorage.setItem(PUBLISHED_CODES_KEY, JSON.stringify(codes)); } catch { /* keeping it just for this visit is fine */ }
}
function forgetDeleteCode(id) {
  try { const codes = myDeleteCodes(); delete codes[id]; localStorage.setItem(PUBLISHED_CODES_KEY, JSON.stringify(codes)); } catch { /* ignore */ }
}
// Which of my Maker levels have been published (maker draft id → published id)?
// This only decides the 🌍 badge and the delete message — the server copy
// itself never depends on it, so deleting a saved copy above can never
// unpublish the level everyone else plays.
const PUBLISHED_LINKS_KEY = 'stickman-swing-my-published-links-v1';
function savedPublishedLinks() {
  try { return JSON.parse(localStorage.getItem(PUBLISHED_LINKS_KEY) || '{}'); } catch { return {}; }
}
function rememberPublishedLink(makerId, publishedId) {
  if (!makerId || !publishedId) return;
  try { const links = savedPublishedLinks(); links[makerId] = publishedId; localStorage.setItem(PUBLISHED_LINKS_KEY, JSON.stringify(links)); } catch { /* ignore */ }
}
function forgetPublishedLinks(publishedId) {
  try {
    const links = savedPublishedLinks();
    for (const key of Object.keys(links)) if (links[key] === publishedId) delete links[key];
    localStorage.setItem(PUBLISHED_LINKS_KEY, JSON.stringify(links));
  } catch { /* ignore */ }
}

function hidePublishedOverlay() { if (hud.published) hud.published.classList.add('hidden'); }
function closePublishedHub() { showLevelSelect(); }

function showPublishedHub() {
  wakeAudio();
  if (state !== 'menu' && state !== 'published') showLevelSelect();
  state = 'published';
  hideLevelSelect(); hideShop(); hideMakerOverlay(); hideOverlay();
  lavaView.group.visible = false;
  hud.published.classList.remove('hidden');
  renderPublishedHub();
  fetchPublishedLevels();   // refresh the list in the background
}

function publishedBadges(draft) {
  const badges = [];
  if (draft.finish && draft.start && draft.finish.y > draft.start.y + 10) badges.push('⬆ CLIMBS UP');
  if (draft.finish && draft.start && draft.finish.y < draft.start.y - 10) badges.push('⬇ DROPS DOWN');
  if (draft.snowy) badges.push('SNOWY');
  if (draft.castle) badges.push('🏰 CASTLE');
  if (draft.portals?.length) badges.push('MAGIC PORTALS');
  if (draft.boosts?.length) badges.push('BOOST RINGS');
  if (draft.ziplines?.length) badges.push('ZIPLINE');
  if (draft.windZones?.length) badges.push('WIND CURRENTS');
  if (draft.slowZones?.length) badges.push(`${draft.slowZones.length} SLOW ZONE${draft.slowZones.length === 1 ? '' : 'S'}`);
  if (draft.moonZones?.length) badges.push('🌙 MOON GRAVITY');
  if (draft.blackHoles?.length) badges.push('🕳️ BLACK HOLES');
  if (draft.walkers?.length) badges.push(`👾 ${draft.walkers.length} GLITCHBUG${draft.walkers.length === 1 ? '' : 'S'}`);
  if (draft.questionBlocks?.length) badges.push(`? ${draft.questionBlocks.length} BLOCK${draft.questionBlocks.length === 1 ? '' : 'S'}`);
  if (draft.coins?.length) badges.push(`🪙 ${draft.coins.length} COINS`);
  if (draft.archers?.length) badges.push(`${draft.archers.length} ARCHER${draft.archers.length === 1 ? '' : 'S'}`);
  if (draft.coinCaches?.length) badges.push(`${draft.coinCaches.length} COIN CACHE${draft.coinCaches.length === 1 ? '' : 'S'}`);
  badges.push(`◆ ${draft.anchors?.length || 0} anchors`);
  return badges;
}

function renderPublishedHub() {
  const list = hud.publishedList;
  if (!list) return;
  list.innerHTML = '';
  hud.publishedMessage.textContent = publishedLoadError;
  hud.publishedMessage.className = publishedLoadError ? 'err' : '';
  if (publishedLoadError) {
    const p = document.createElement('p');
    p.textContent = 'Published levels live on the game server — start it with “npm start” and open http://localhost:3000 to share and play them.';
    list.appendChild(p);
    return;
  }
  const query = (hud.publishedSearch.value || '').trim().toLowerCase();
  const shown = publishedLevels.filter((e) => !query
    || String(e.name || '').toLowerCase().includes(query)
    || String(e.author || '').toLowerCase().includes(query));
  if (!shown.length) {
    const p = document.createElement('p');
    p.textContent = publishedLevels.length
      ? 'No published levels match your search.'
      : 'No levels published yet — be the first! Open the Level Maker and press 🚀 Publish to everyone.';
    list.appendChild(p);
    return;
  }
  const myCodes = myDeleteCodes();
  for (const entry of shown) {
    const card = document.createElement('div');
    card.className = 'published-card';
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = entry.name;                    // textContent, never HTML: other players' names stay harmless text
    const byline = document.createElement('span');
    byline.className = 'byline';
    byline.textContent = 'by ' + (entry.author || 'Anonymous');
    const when = entry.createdAt && !Number.isNaN(Date.parse(entry.createdAt))
      ? new Date(entry.createdAt).toLocaleDateString() : '';
    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = [when, `▶ ${entry.plays || 0} play${entry.plays === 1 ? '' : 's'}`].filter(Boolean).join(' · ');
    card.append(name, byline, meta);
    const levelObj = LEVELS.find((lv) => lv.publishedId === entry.id);
    const best = levelObj ? bestTime(levelObj) : 0;
    if (best) {
      const bestEl = document.createElement('span');
      bestEl.className = 'best';
      bestEl.textContent = 'Your best: ' + best.toFixed(2) + ' s';
      card.appendChild(bestEl);
    }
    const badges = document.createElement('span');
    badges.className = 'badges';
    for (const label of publishedBadges(entry.draft)) {
      const badge = document.createElement('span');
      badge.className = 'mechanic';
      badge.textContent = label;
      badges.appendChild(badge);
    }
    card.appendChild(badges);
    const playBtn = document.createElement('button');
    playBtn.className = 'play';
    playBtn.type = 'button';
    playBtn.textContent = '▶ Play this level';
    playBtn.addEventListener('click', () => { wakeAudio(); playPublishedLevel(entry.id); });
    card.appendChild(playBtn);
    if (myCodes[entry.id]) {                          // only the publisher's own browser holds the key to remove it
      const delBtn = document.createElement('button');
      delBtn.className = 'unpublish';
      delBtn.type = 'button';
      delBtn.textContent = 'Unpublish my level';
      delBtn.addEventListener('click', () => unpublishLevel(entry));
      card.appendChild(delBtn);
    }
    list.appendChild(card);
  }
}

async function fetchPublishedLevels() {
  try {
    const res = await fetch('/api/levels');
    if (!res.ok) throw new Error('no levels');
    const data = await res.json();
    publishedLevels = (Array.isArray(data.levels) ? data.levels : [])
      .filter((e) => e && e.id && e.draft)
      .map((e) => ({ ...e, draft: normalizeDraft(e.draft) }));
    publishedLoadError = '';
    syncCustomLevels();   // published levels also join the end of the level select
  } catch {
    publishedLoadError = 'Could not reach the game server.';
  }
  if (state === 'published') renderPublishedHub();
  else if (state === 'menu') renderLevelCards();
  return publishedLevels;
}

function recordPublishedPlay(id) {
  const entry = publishedLevels.find((e) => e.id === id);
  if (entry) entry.plays = (entry.plays || 0) + 1;
  fetch('/api/levels/' + encodeURIComponent(id) + '/play', { method: 'POST' }).catch(() => { /* counting plays is a nice-to-have */ });
}

function playPublishedLevel(id) {
  const idx = LEVELS.findIndex((lv) => lv.publishedId === id);
  if (idx < 0) {
    hud.publishedMessage.textContent = 'That level disappeared — press ↻ Refresh.';
    hud.publishedMessage.className = 'err';
    fetchPublishedLevels();
    return;
  }
  hidePublishedOverlay();
  startLevel(idx);
}

async function unpublishLevel(entry) {
  if (!window.confirm(`Unpublish “${entry.name}”? Everyone will stop seeing it.`)) return;
  const code = myDeleteCodes()[entry.id];
  if (!code) return;
  try {
    const res = await fetch('/api/levels/' + encodeURIComponent(entry.id), {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deleteCode: code }),
    });
    if (!res.ok) throw new Error('no');
    publishedLevels = publishedLevels.filter((e) => e.id !== entry.id);
    forgetDeleteCode(entry.id);
    forgetPublishedLinks(entry.id);
    syncCustomLevels();
    renderPublishedHub();
    hud.publishedMessage.textContent = `Unpublished “${entry.name}”.`;
    hud.publishedMessage.className = '';
  } catch {
    hud.publishedMessage.textContent = 'Could not unpublish — is the game server still running?';
    hud.publishedMessage.className = 'err';
  }
}

async function publishMakerLevel() {
  makerSyncName();
  const errs = makerValidate();
  if (errs.length) { makerMessage(errs[0], 'err'); sounds.no(); return; }
  const author = (makerAuthorInput.value || '').trim().slice(0, 24);
  try { localStorage.setItem(AUTHOR_KEY, author); } catch { /* just for this visit is fine */ }
  const publishBtn = document.getElementById('maker-publish');
  publishBtn.disabled = true;
  makerPublishStatusEl.textContent = 'Publishing…';
  try {
    const res = await fetch('/api/levels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: makerDraft.name, author: author || 'Anonymous', draft: normalizeDraft(makerDraft) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'The server said no.');
    if (data.level) {
      rememberDeleteCode(data.level.id, data.deleteCode);
      rememberPublishedLink(makerDraft.id, data.level.id);
      const entry = { ...data.level, draft: normalizeDraft(data.level.draft) };
      publishedLevels = [entry, ...publishedLevels.filter((e) => e.id !== entry.id)];
      syncCustomLevels();
    }
    makerPublishStatusEl.textContent = `🎉 “${makerDraft.name}” is published! Everyone can play it in 🌍 Published Levels.`;
    makerMessage('Published! It is in 🌍 Published Levels on the main menu.', 'ok');
    sounds.buy();
  } catch (err) {
    makerPublishStatusEl.textContent = '';
    makerMessage(`Could not publish (${err.message || 'no server'}). Publishing needs the game opened through the server: “npm start”, then http://localhost:3000.`, 'err');
    sounds.no();
  } finally {
    publishBtn.disabled = false;
  }
}

document.getElementById('published-button').addEventListener('click', showPublishedHub);
document.getElementById('published-back').addEventListener('click', closePublishedHub);
document.getElementById('published-make').addEventListener('click', openMaker);
document.getElementById('published-refresh').addEventListener('click', () => fetchPublishedLevels());
hud.publishedSearch.addEventListener('input', renderPublishedHub);
document.getElementById('maker-publish').addEventListener('click', publishMakerLevel);
makerAuthorInput.addEventListener('input', () => { try { localStorage.setItem(AUTHOR_KEY, makerAuthorInput.value.trim().slice(0, 24)); } catch { /* ignore */ } });
if (!makerAuthorInput.value) makerAuthorInput.value = savedAuthorName();

// --- Start ---
grantMilestoneSkins();        // anyone who already finished 50+ levels gets their skin right away
grantFinalRewards();          // anyone who already beat the final level gets the ultimate outfit + achievement
applySkin();
updateCoinLabels();
startLevel(0);
resize();
showLevelSelect();                // the game opens on the level select
fetchPublishedLevels();           // quietly load levels everyone has published, for the 🌍 hub and level select
window.gameStarted = true;          // tells index.html that everything loaded fine
frame(performance.now());            // draw the first picture right away, then keep going

// Handy for testing: open the browser console and type "game" to peek inside.
window.game = {
  SETTINGS,
  HARDCORE,
  LEVELS,
  SKINS,
  HATS,
  SHIRTS,
  DANCES,
  ACHIEVEMENTS,
  grantFinalRewards,
  hasBeatenFinalLevel,
  SECRET_CODE,
  redeemSecretCode,
  restart,
  startLevel,
  nextLevel,
  anchorAt,
  get state() { return state; },
  get sim() { return sim; },
  get level() { return level; },
  get levelIndex() { return levelIndex; },
  get hardcoreMode() { return hardcoreMode; },
  get lavaX() { return lavaX; },
  unlockedCount,
  isLevelOpen,
  builtInLevelCount,
  completedLevelCount,
  grantMilestoneSkins,
  saveGame,
  hasBeatenHardcore,
  showShop,
  rewardForTime,
  get coins() { return profile.coins; },
  get secretCodeRedeemed() { return profile.secretCodeRedeemed === true; },
  get profile() { return JSON.parse(JSON.stringify(profile)); },
  get windZone() { return sim.windZone; },
  maker: {
    open: openMaker,
    get draft() { return JSON.parse(JSON.stringify(makerDraft)); },
    get saved() { return customDrafts.map((d) => d.name); },
    screenFor(x, y) { const p = makerWorldToScreen(x, y); const r = makerCanvas.getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; },
  },
  published: {
    get levels() { return publishedLevels.map((e) => ({ id: e.id, name: e.name, author: e.author, plays: e.plays || 0 })); },
    refresh: fetchPublishedLevels,
    showHub: showPublishedHub,
  },
  get wingsVisible() { return stickman.accessories.wings.visible; },
  get time() { return runTime; },
  get musicStep() { return music.step; },
  get audioState() { return audio ? audio.state : 'not started'; },
  get audioTime() { return audio ? audio.currentTime : 0; },
};
