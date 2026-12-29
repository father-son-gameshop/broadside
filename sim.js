// Broadside simulation: pure logic, no DOM. Used by index.html and sim.test.js.
(function (root) {
  const G = 40;          // game gravity, m/s^2: keeps shell flight times playable
  const SEA = 12000;      // radius of the battle area, m
  const CLASSES = {
    // air = the planes a flight deck carries; sub = runs submerged, so guns and missiles do little
    // docks = the ships it carries and can launch in battle
    mothership:   { name: 'Mothership',      hp: 5000, speed: 22, turn: 0.12, len: 440, aa: 3.5, guns: 12, range: 2600, dmg: 32, reload: 4, missiles: 60, torps: 36,
      air: { fighter: 30, interceptor: 10, strike: 10, bomber: 24, torpedo: 24, heavy: 6, stealth: 4, gunship: 6, drone: 20, helo: 0 },
      docks: { carrier: 6, escort: 6, dreadnought: 6, superbattleship: 6, arsenal: 6, dronecarrier: 6, command: 6,
        battleship: 12, battlecruiser: 8, heavycruiser: 8, cruiser: 8, aegis: 8, monitor: 8, repair: 8, hybrid: 8, assault: 8, rocketship: 8, ironclad: 8, minelayer: 8, heavydestroyer: 10,
        frigate: 16, destroyer: 16, corvette: 16, missileboat: 16, torpedoboat: 16, submarine: 12, stealthship: 12, hovercraft: 16, gunboat: 16, littoral: 16, cutter: 16, catamaran: 16, hydrofoil: 16,
        missilesub: 6, minisub: 12, lightcarrier: 6, flakship: 8, fastattack: 16, icebreaker: 8,
        missiledestroyer: 12, railship: 8, assaultcarrier: 6, rocketcruiser: 10,
        lasership: 8, abmcruiser: 8, stealthbattleship: 8, supercruiser: 8, missilebattleship: 8 } },
    carrier:      { name: 'Supercarrier',    hp: 2200, speed: 30, turn: 0.16, len: 280, aa: 2.5, guns: 8, range: 2200, dmg: 26, reload: 5, missiles: 20, torps: 18, air: { fighter: 24, interceptor: 6, strike: 8, bomber: 18, torpedo: 18, heavy: 4, stealth: 3, gunship: 4, drone: 12, attack: 4, carpet: 2, patrol: 4, jetbomber: 4, reaper: 6, tdrone: 6, helo: 0 } },
    escort:       { name: 'Escort carrier',  hp: 450,  speed: 30, turn: 0.2,  len: 170, aa: 1.0, guns: 1, range: 900,  dmg: 9,  reload: 3, missiles: 0, torps: 0, air: { fighter: 8, bomber: 4, torpedo: 4, helo: 0 } },
    dreadnought:  { name: 'Dreadnought',     hp: 1300, speed: 22, turn: 0.13, len: 240, aa: 1.0, guns: 8, range: 2100, dmg: 30, reload: 9, missiles: 0, torps: 0 },
    battleship:   { name: 'Battleship',      hp: 900,  speed: 26, turn: 0.17, len: 200, aa: 0.9, guns: 6, range: 1800, dmg: 26, reload: 8, missiles: 0, torps: 0 },
    battlecruiser:{ name: 'Battlecruiser',   hp: 650,  speed: 36, turn: 0.2,  len: 215, aa: 1.0, guns: 6, range: 1800, dmg: 23, reload: 8, missiles: 2, torps: 0 },
    heavycruiser: { name: 'Heavy cruiser',   hp: 520,  speed: 31, turn: 0.22, len: 180, aa: 1.2, guns: 4, range: 1600, dmg: 19, reload: 5.5, missiles: 4, torps: 6 },
    cruiser:      { name: 'Cruiser',         hp: 360,  speed: 33, turn: 0.26, len: 150, aa: 1.2, guns: 3, range: 1300, dmg: 15, reload: 4.5, missiles: 4, torps: 0 },
    frigate:      { name: 'Frigate',         hp: 260,  speed: 38, turn: 0.36, len: 120, aa: 1.6, guns: 2, range: 1100, dmg: 10, reload: 2.5, missiles: 4, torps: 3 },
    destroyer:    { name: 'Destroyer',       hp: 200,  speed: 42, turn: 0.42, len: 100, aa: 0.7, guns: 2, range: 900,  dmg: 9,  reload: 2.5, missiles: 0, torps: 6 },
    corvette:     { name: 'Corvette',        hp: 150,  speed: 46, turn: 0.45, len: 90,  aa: 0.8, guns: 1, range: 900,  dmg: 9,  reload: 2, missiles: 2, torps: 3 },
    missileboat:  { name: 'Missile boat',    hp: 90,   speed: 55, turn: 0.6,  len: 60,  aa: 0.4, guns: 1, range: 600,  dmg: 6,  reload: 1.5, missiles: 8, torps: 0 },
    torpedoboat:  { name: 'Torpedo boat',    hp: 80,   speed: 58, turn: 0.65, len: 55,  aa: 0.4, guns: 1, range: 600,  dmg: 6,  reload: 1.5, missiles: 0, torps: 9 },
    aegis:        { name: 'Aegis cruiser',   hp: 480,  speed: 34, turn: 0.28, len: 165, aa: 3.2, guns: 2, range: 1400, dmg: 14, reload: 3, missiles: 24, torps: 6 },
    arsenal:      { name: 'Arsenal ship',    hp: 420,  speed: 28, turn: 0.2,  len: 180, aa: 0.8, guns: 1, range: 900,  dmg: 9,  reload: 3, missiles: 60, torps: 0 },
    monitor:      { name: 'Monitor',         hp: 700,  speed: 20, turn: 0.2,  len: 130, aa: 0.6, guns: 2, range: 2400, dmg: 80, reload: 11, missiles: 0, torps: 0 },
    dronecarrier: { name: 'Drone carrier',   hp: 380,  speed: 32, turn: 0.24, len: 160, aa: 1.0, guns: 1, range: 900,  dmg: 9,  reload: 3, missiles: 0, torps: 0, air: { drone: 40, fighter: 4 } },
    stealthship:  { name: 'Stealth destroyer', hp: 260, speed: 40, turn: 0.4, len: 130, aa: 1.3, guns: 2, range: 1300, dmg: 13, reload: 3, missiles: 8, torps: 6, stealth: true },
    repair:       { name: 'Repair ship',     hp: 500,  speed: 30, turn: 0.22, len: 150, aa: 1.0, guns: 1, range: 900,  dmg: 9,  reload: 3, missiles: 0, torps: 0, repair: true },
    hovercraft:   { name: 'Hovercraft',      hp: 70,   speed: 70, turn: 0.8,  len: 50,  aa: 0.5, guns: 1, range: 700,  dmg: 7,  reload: 1.2, missiles: 4, torps: 0 },
    gunboat:      { name: 'Gunboat',         hp: 130,  speed: 40, turn: 0.45, len: 75,  aa: 0.9, guns: 4, range: 900,  dmg: 9,  reload: 2, missiles: 0, torps: 0 },
    superbattleship: { name: 'Super battleship', hp: 1600, speed: 27, turn: 0.14, len: 270, aa: 1.8, guns: 8, range: 2300, dmg: 36, reload: 9, missiles: 4, torps: 0 },
    hybrid:       { name: 'Battle carrier',  hp: 700,  speed: 28, turn: 0.18, len: 220, aa: 1.3, guns: 4, range: 1600, dmg: 22, reload: 7, missiles: 4, torps: 0, air: { fighter: 6, bomber: 4, torpedo: 4 } },
    assault:      { name: 'Assault ship',    hp: 600,  speed: 29, turn: 0.2,  len: 200, aa: 1.4, guns: 2, range: 1000, dmg: 10, reload: 3, missiles: 8, torps: 0, air: { attack: 8, gunship: 4, fighter: 4 } },
    littoral:     { name: 'Littoral ship',   hp: 170,  speed: 52, turn: 0.5,  len: 95,  aa: 1.2, guns: 2, range: 900,  dmg: 9,  reload: 1.8, missiles: 6, torps: 3 },
    cutter:       { name: 'Cutter',          hp: 180,  speed: 38, turn: 0.42, len: 85,  aa: 0.8, guns: 2, range: 1000, dmg: 10, reload: 2.2, missiles: 0, torps: 0 },
    rocketship:   { name: 'Rocket ship',     hp: 240,  speed: 30, turn: 0.3,  len: 110, aa: 0.6, guns: 10, range: 1400, dmg: 8, reload: 7, missiles: 12, torps: 0 },
    ironclad:     { name: 'Coastal battleship', hp: 800, speed: 22, turn: 0.18, len: 140, aa: 0.7, guns: 4, range: 1600, dmg: 28, reload: 7, missiles: 0, torps: 0 },
    catamaran:    { name: 'Catamaran',       hp: 160,  speed: 56, turn: 0.5,  len: 80,  aa: 1.0, guns: 2, range: 900,  dmg: 9,  reload: 1.8, missiles: 8, torps: 0, twin: true },
    hydrofoil:    { name: 'Hydrofoil',       hp: 75,   speed: 75, turn: 0.55, len: 45,  aa: 0.4, guns: 1, range: 700,  dmg: 8,  reload: 1.2, missiles: 4, torps: 2, foil: true },
    minelayer:    { name: 'Mine cruiser',    hp: 330,  speed: 32, turn: 0.28, len: 135, aa: 1.0, guns: 3, range: 1100, dmg: 12, reload: 3.5, missiles: 0, torps: 12 },
    command:      { name: 'Command ship',    hp: 550,  speed: 30, turn: 0.2,  len: 190, aa: 2.0, guns: 2, range: 1300, dmg: 14, reload: 3, missiles: 16, torps: 0 },
    heavydestroyer: { name: 'Heavy destroyer', hp: 340, speed: 40, turn: 0.35, len: 145, aa: 1.5, guns: 4, range: 1400, dmg: 14, reload: 3, missiles: 10, torps: 8 },
    submarine:    { name: 'Submarine',       hp: 220,  speed: 24, turn: 0.25, len: 95,  aa: 0,   guns: 0, range: 900,  missiles: 0, torps: 18, sub: true },
    missilesub:   { name: 'Missile submarine', hp: 320, speed: 22, turn: 0.18, len: 170, aa: 0,  guns: 0, range: 900,  missiles: 40, torps: 12, sub: true },
    minisub:      { name: 'Midget submarine', hp: 90,  speed: 30, turn: 0.45, len: 45,  aa: 0,   guns: 0, range: 900,  missiles: 0, torps: 6, sub: true },
    lightcarrier: { name: 'Light carrier',   hp: 750,  speed: 31, turn: 0.19, len: 215, aa: 1.6, guns: 3, range: 1300, dmg: 12, reload: 3, missiles: 4, torps: 0, air: { fighter: 12, bomber: 8, torpedo: 8 } },
    flakship:     { name: 'Air defence ship', hp: 310, speed: 36, turn: 0.32, len: 135, aa: 4.0, guns: 6, range: 1200, dmg: 8,  reload: 1.4, missiles: 12, torps: 0 },
    fastattack:   { name: 'Fast attack craft', hp: 85, speed: 66, turn: 0.7,  len: 52,  aa: 0.6, guns: 2, range: 700,  dmg: 7,  reload: 1.2, missiles: 4, torps: 2 },
    icebreaker:   { name: 'Armoured icebreaker', hp: 850, speed: 20, turn: 0.2, len: 155, aa: 0.8, guns: 2, range: 1200, dmg: 16, reload: 4, missiles: 2, torps: 0 },
    missiledestroyer: { name: 'Guided missile destroyer', hp: 320, speed: 40, turn: 0.38, len: 140, aa: 2.0, guns: 2, range: 1300, dmg: 13, reload: 3, missiles: 32, torps: 6 },
    railship:     { name: 'Railgun ship',    hp: 600,  speed: 28, turn: 0.22, len: 185, aa: 1.0, guns: 2, range: 3000, dmg: 55, reload: 6, missiles: 4, torps: 0 },
    assaultcarrier: { name: 'Assault carrier', hp: 1100, speed: 28, turn: 0.17, len: 250, aa: 2.0, guns: 4, range: 1500, dmg: 14, reload: 4, missiles: 8, torps: 0, air: { fighter: 10, attack: 8, gunship: 4 } },
    rocketcruiser: { name: 'Rocket cruiser', hp: 450,  speed: 32, turn: 0.26, len: 170, aa: 1.2, guns: 12, range: 1500, dmg: 9, reload: 6, missiles: 16, torps: 0 },
    lasership:    { name: 'Laser cruiser',   hp: 420,  speed: 34, turn: 0.3,  len: 160, aa: 4.0, guns: 2, range: 1600, dmg: 18, reload: 2.5, missiles: 8, torps: 0 },
    abmcruiser:   { name: 'Missile defence cruiser', hp: 460, speed: 32, turn: 0.26, len: 175, aa: 3.6, guns: 2, range: 1400, dmg: 14, reload: 3, missiles: 36, torps: 0 },
    stealthbattleship: { name: 'Stealth battleship', hp: 850, speed: 30, turn: 0.18, len: 210, aa: 1.4, guns: 5, range: 2000, dmg: 28, reload: 7, missiles: 12, torps: 0, stealth: true },
    supercruiser: { name: 'Supercruiser',    hp: 800,  speed: 38, turn: 0.26, len: 225, aa: 2.0, guns: 6, range: 2000, dmg: 24, reload: 6, missiles: 20, torps: 8 },
    missilebattleship: { name: 'Missile battleship', hp: 950, speed: 26, turn: 0.16, len: 235, aa: 2.2, guns: 4, range: 1800, dmg: 24, reload: 7, missiles: 48, torps: 0 },
  };
  // weapon: what Space drops, ammo: how many. gun = machine-gun damage per second. hunts = goes after aircraft.
  const PLANES = {
    fighter:     { name: 'Fighter',        hp: 40,  speed: 210, turn: 2.2, ammo: 1,  weapon: 'rocket',  gun: 30, hunts: true },
    interceptor: { name: 'Interceptor',    hp: 35,  speed: 270, turn: 2.6, ammo: 2,  weapon: 'missile', gun: 34, hunts: true },
    strike:      { name: 'Strike jet',     hp: 55,  speed: 200, turn: 1.8, ammo: 4,  weapon: 'missile', gun: 22 },
    bomber:      { name: 'Dive bomber',    hp: 60,  speed: 145, turn: 1.3, ammo: 1,  weapon: 'bomb',    gun: 18 },
    torpedo:     { name: 'Torpedo bomber', hp: 55,  speed: 130, turn: 1.2, ammo: 1,  weapon: 'torpedo', gun: 18 },
    heavy:       { name: 'Heavy bomber',   hp: 170, speed: 115, turn: 0.8, ammo: 10, weapon: 'bomb',    gun: 22 },
    stealth:     { name: 'Stealth bomber', hp: 60,  speed: 175, turn: 1.4, ammo: 2,  weapon: 'bomb',    gun: 18, bomb: 150, stealth: true },
    gunship:     { name: 'Gunship',        hp: 150, speed: 120, turn: 1.6, ammo: 16, weapon: 'rocket',  gun: 60 },
    drone:       { name: 'Attack drone',   hp: 15,  speed: 160, turn: 2.8, ammo: 1,  weapon: 'crash',   gun: 8 },
    multirole:   { name: 'Multirole jet',  hp: 60,  speed: 230, turn: 2.0, ammo: 6,  weapon: 'missile', gun: 30, hunts: true },
    attack:      { name: 'Tank buster',    hp: 130, speed: 140, turn: 1.7, ammo: 8,  weapon: 'rocket',  gun: 90 },
    carpet:      { name: 'Carpet bomber',  hp: 200, speed: 105, turn: 0.7, ammo: 30, weapon: 'bomb',    gun: 20 },
    patrol:      { name: 'Sea hunter',     hp: 120, speed: 110, turn: 1.0, ammo: 4,  weapon: 'torpedo', gun: 16 },
    stealthfighter: { name: 'Stealth fighter', hp: 45, speed: 260, turn: 2.5, ammo: 2, weapon: 'missile', gun: 34, hunts: true, stealth: true },
    rocketplane: { name: 'Rocket plane',   hp: 30,  speed: 330, turn: 1.5, ammo: 3,  weapon: 'rocket',  gun: 40, hunts: true },
    jetbomber:   { name: 'Jet bomber',     hp: 90,  speed: 230, turn: 1.2, ammo: 6,  weapon: 'bomb',    gun: 20 },
    fortress:    { name: 'Flying fortress', hp: 260, speed: 95, turn: 0.6, ammo: 50, weapon: 'bomb',    gun: 45 },
    reaper:      { name: 'Armed drone',    hp: 40,  speed: 120, turn: 1.6, ammo: 4,  weapon: 'missile', gun: 10 },
    tdrone:      { name: 'Torpedo drone',  hp: 25,  speed: 150, turn: 2.0, ammo: 2,  weapon: 'torpedo', gun: 8 },
    seaplane:    { name: 'Seaplane',       hp: 90,  speed: 120, turn: 1.3, ammo: 4,  weapon: 'bomb',    gun: 20 },
    tiltrotor:   { name: 'Tiltrotor',      hp: 120, speed: 150, turn: 1.8, ammo: 10, weapon: 'rocket',  gun: 40 },
    scramjet:    { name: 'Hypersonic jet', hp: 40,  speed: 380, turn: 1.3, ammo: 4,  weapon: 'missile', gun: 36, hunts: true },
    glider:      { name: 'Glide bomber',   hp: 70,  speed: 170, turn: 1.1, ammo: 3,  weapon: 'bomb',    gun: 16, bomb: 140 },
    guard:       { name: 'Patrol plane',   hp: 70,  speed: 180, turn: 2.2, ammo: 4,  weapon: 'missile', gun: 34, hunts: true, guard: true }, // stays by its ship
    nightfighter:  { name: 'Night fighter',   hp: 50,  speed: 240, turn: 2.4, ammo: 4, weapon: 'missile', gun: 36, hunts: true },
    missilebomber: { name: 'Missile bomber',  hp: 180, speed: 130, turn: 0.8, ammo: 8, weapon: 'missile', gun: 20 },
    bunker:        { name: 'Bunker buster',   hp: 100, speed: 150, turn: 1.0, ammo: 1, weapon: 'bomb',    gun: 16, bomb: 260 },
    kamikaze:      { name: 'Suicide drone',   hp: 12,  speed: 200, turn: 3.0, ammo: 1, weapon: 'crash',   gun: 6 },
    asw:           { name: 'Sub hunter',      hp: 110, speed: 120, turn: 1.2, ammo: 6, weapon: 'torpedo', gun: 14 },
    blimp:         { name: 'Attack airship',  hp: 320, speed: 60,  turn: 0.9, ammo: 40, weapon: 'rocket', gun: 50 },
    lightjet:      { name: 'Light jet',        hp: 30,  speed: 250, turn: 2.8, ammo: 2,  weapon: 'rocket',  gun: 26, hunts: true },
    superiority:   { name: 'Super fighter',    hp: 90,  speed: 290, turn: 2.6, ammo: 8,  weapon: 'missile', gun: 45, hunts: true },
    strategic:     { name: 'Giant bomber',     hp: 340, speed: 100, turn: 0.5, ammo: 80, weapon: 'bomb',    gun: 30 },
    hgunship:      { name: 'Heavy gunship',    hp: 260, speed: 105, turn: 1.3, ammo: 30, weapon: 'rocket',  gun: 130 },
    raptor: { name: 'Raptor', hp: 55, speed: 300, turn: 2.8, ammo: 6, weapon: 'missile', gun: 40, hunts: true, stealth: true },
    eagle: { name: 'Strike Eagle', hp: 80, speed: 230, turn: 2.0, ammo: 10, weapon: 'missile', gun: 34, hunts: true },
    f47: { name: 'F-47 Sixth-gen fighter', hp: 80, speed: 340, turn: 2.8, ammo: 8, weapon: 'missile', gun: 55, hunts: true, stealth: true },
    warthog: { name: 'Warthog', hp: 200, speed: 150, turn: 1.6, ammo: 12, weapon: 'rocket', gun: 150 },
    spectre: { name: 'Spectre gunship', hp: 300, speed: 110, turn: 1.2, ammo: 40, weapon: 'rocket', gun: 150 },
    spirit: { name: 'Spirit bomber', hp: 110, speed: 190, turn: 1.1, ammo: 4, weapon: 'bomb', gun: 20, bomb: 220, stealth: true },
    stratofortress: { name: 'Stratofortress', hp: 300, speed: 120, turn: 0.6, ammo: 60, weapon: 'bomb', gun: 30 },
    switchblade: { name: 'Switchblade drone', hp: 10, speed: 240, turn: 3.2, ammo: 1, weapon: 'crash', gun: 4 },
    spaceplane: { name: 'Space plane', hp: 60, speed: 420, turn: 1.2, ammo: 6, weapon: 'bomb', gun: 20, bomb: 180 },
    nukebomber: { name: 'Nuclear bomber', hp: 160, speed: 180, turn: 0.8, ammo: 1, weapon: 'bomb', gun: 20, bomb: 700 },
    torpedojet: { name: 'Torpedo jet', hp: 60, speed: 220, turn: 1.8, ammo: 3, weapon: 'torpedo', gun: 24 },
    airfortress: { name: 'Sky fortress', hp: 420, speed: 85, turn: 0.5, ammo: 60, weapon: 'missile', gun: 80 },
    helo:        { name: 'Helicopter',     hp: 90,  speed: 85,  turn: 2.6, ammo: 12, gun: 18 }, // ammo = total of HELO_LOAD
  };
  const NO_PLANES = Object.fromEntries(Object.keys(PLANES).map(k => [k, 0]));
  const HELO_LOAD = { bomb: 6, torp: 2, missile: 4 };
  const HANGAR = CLASSES.carrier.air;
  const MAX_AIRBORNE = 15;
  const PLAYER_HANGAR = { fighter: 60, interceptor: 30, strike: 30, bomber: 45, torpedo: 45, heavy: 20, stealth: 12, gunship: 20, drone: 60, multirole: 24, attack: 20, carpet: 10, patrol: 16, stealthfighter: 20, rocketplane: 20, jetbomber: 20, fortress: 8, reaper: 30, tdrone: 30, seaplane: 20, tiltrotor: 16, scramjet: 16, glider: 16, guard: 16, nightfighter: 20, missilebomber: 10, bunker: 10, kamikaze: 40, asw: 16, blimp: 6, lightjet: 30, superiority: 16, strategic: 6, hgunship: 10, raptor: 30, eagle: 30, f47: 20, warthog: 24, spectre: 10, spirit: 10, stratofortress: 10, switchblade: 80, spaceplane: 8, nukebomber: 4, torpedojet: 20, airfortress: 4, helo: 40 };
  const PLAYER_AIRBORNE = 80;
  const MAX_LAUNCHED = 150;
  const RANK = 14;          // big fleets start in blocks this many ships wide  // carried ships on the water at once, so the game stays smooth
  // the boat the human picks: every one is far tougher and better armed than the AI version
  const LOADOUT = {
    mothership:    { hp: 40000, guns: 80, missiles: 20000, torps: 8000, helo: 900, maxAir: 200, air: Object.fromEntries(Object.entries(PLAYER_HANGAR).map(([k, n]) => [k, n * 15])) },
    carrier:       { hp: 4500, guns: 24, missiles: 220, torps: 120, helo: 50, air: PLAYER_HANGAR },
    escort:        { hp: 1400, guns: 8,  missiles: 60,  torps: 36,  helo: 16, air: { fighter: 20, bomber: 12, torpedo: 12, strike: 8, drone: 16 } },
    dreadnought:   { hp: 3400, guns: 22, missiles: 80,  torps: 48,  helo: 16 },
    battleship:    { hp: 2800, guns: 20, missiles: 80,  torps: 48,  helo: 24 },
    battlecruiser: { hp: 2200, guns: 16, missiles: 100, torps: 48,  helo: 20 },
    heavycruiser:  { hp: 1900, guns: 14, missiles: 130, torps: 60,  helo: 20 },
    cruiser:       { hp: 1500, guns: 12, missiles: 160, torps: 48,  helo: 20 },
    frigate:       { hp: 1200, guns: 10, missiles: 110, torps: 60,  helo: 18 },
    destroyer:     { hp: 1100, guns: 10, missiles: 80,  torps: 108, helo: 16 },
    corvette:      { hp: 900,  guns: 8,  missiles: 80,  torps: 60,  helo: 10 },
    missileboat:   { hp: 700,  guns: 6,  missiles: 200, torps: 12,  helo: 6 },
    torpedoboat:   { hp: 650,  guns: 6,  missiles: 40,  torps: 114, helo: 6 },
    submarine:     { hp: 1000, guns: 4,  missiles: 90,  torps: 114, helo: 6 },
    aegis:         { hp: 1700, guns: 8,  missiles: 190, torps: 48,  helo: 18 },
    arsenal:       { hp: 1500, guns: 6,  missiles: 210, torps: 24,  helo: 10 },
    monitor:       { hp: 2400, guns: 20, missiles: 40,  torps: 24,  helo: 8 },
    dronecarrier:  { hp: 1300, guns: 8,  missiles: 60,  torps: 36,  helo: 14, air: { drone: 120, fighter: 16, interceptor: 8 } },
    stealthship:   { hp: 1200, guns: 10, missiles: 120, torps: 60,  helo: 14 },
    repair:        { hp: 1800, guns: 8,  missiles: 60,  torps: 36,  helo: 16 },
    hovercraft:    { hp: 600,  guns: 6,  missiles: 80,  torps: 24,  helo: 4 },
    gunboat:       { hp: 850,  guns: 16, missiles: 50,  torps: 30,  helo: 6 },
    superbattleship: { hp: 3900, guns: 24, missiles: 100, torps: 60, helo: 24 },
    hybrid:        { hp: 2400, guns: 16, missiles: 110, torps: 48,  helo: 24, air: { fighter: 30, bomber: 18, torpedo: 18, jetbomber: 8, stealthfighter: 8 } },
    assault:       { hp: 2200, guns: 10, missiles: 100, torps: 36,  helo: 45, air: { attack: 20, gunship: 16, fighter: 16, reaper: 16 } },
    littoral:      { hp: 900,  guns: 10, missiles: 110, torps: 60,  helo: 10 },
    cutter:        { hp: 950,  guns: 12, missiles: 40,  torps: 30,  helo: 8 },
    rocketship:    { hp: 1100, guns: 22, missiles: 150, torps: 24,  helo: 8 },
    ironclad:      { hp: 2000, guns: 14, missiles: 40,  torps: 24,  helo: 8 },
    catamaran:     { hp: 800,  guns: 10, missiles: 120, torps: 24,  helo: 8 },
    hydrofoil:     { hp: 600,  guns: 8,  missiles: 70,  torps: 48,  helo: 4 },
    minelayer:     { hp: 1300, guns: 10, missiles: 60,  torps: 96,  helo: 10 },
    command:       { hp: 1900, guns: 8,  missiles: 120, torps: 24,  helo: 30, air: { fighter: 12, reaper: 16, tdrone: 16, seaplane: 12 } },
    heavydestroyer:{ hp: 1400, guns: 14, missiles: 110, torps: 84,  helo: 16 },
    missilesub:    { hp: 1300, guns: 4,  missiles: 200, torps: 72,  helo: 6 },
    minisub:       { hp: 700,  guns: 4,  missiles: 30,  torps: 80,  helo: 4 },
    lightcarrier:  { hp: 2100, guns: 12, missiles: 90,  torps: 36,  helo: 24, air: { fighter: 30, bomber: 20, torpedo: 20, strike: 10, nightfighter: 12, asw: 8 } },
    flakship:      { hp: 1300, guns: 16, missiles: 160, torps: 24,  helo: 10 },
    fastattack:    { hp: 650,  guns: 8,  missiles: 90,  torps: 36,  helo: 4 },
    icebreaker:    { hp: 2500, guns: 10, missiles: 50,  torps: 24,  helo: 12 },
    missiledestroyer: { hp: 1500, guns: 10, missiles: 200, torps: 60, helo: 14 },
    railship:      { hp: 2100, guns: 18, missiles: 60,  torps: 24,  helo: 10 },
    assaultcarrier: { hp: 3200, guns: 14, missiles: 110, torps: 36, helo: 45, air: { fighter: 36, attack: 24, gunship: 16, hgunship: 8, superiority: 8 } },
    rocketcruiser: { hp: 1700, guns: 24, missiles: 180, torps: 36,  helo: 12 },
    lasership:     { hp: 1600, guns: 10, missiles: 100, torps: 24,  helo: 12 },
    abmcruiser:    { hp: 1700, guns: 8,  missiles: 200, torps: 24,  helo: 14 },
    stealthbattleship: { hp: 2600, guns: 18, missiles: 120, torps: 36, helo: 16 },
    supercruiser:  { hp: 2500, guns: 18, missiles: 150, torps: 60,  helo: 20 },
    missilebattleship: { hp: 2900, guns: 16, missiles: 210, torps: 36, helo: 20 },
  };
  // two of every boat on each side. Only America has the mothership. Your boat starts in the middle of the front rank.
  function battleFleets(boat) {
    if (!LOADOUT[boat]) throw new Error(`unknown boat: ${boat}`);
    const twoEach = Object.keys(CLASSES).flatMap(k => [k, k]);
    const blue = [...twoEach], playerIndex = Math.floor(RANK / 2);
    blue.splice(blue.indexOf(boat), 1);
    blue.splice(playerIndex, 0, boat);
    return { blue, red: twoEach.filter(k => k !== 'mothership'), playerIndex };
  }
  const TORP = { speed: 75, run: 1600, dmg: 100 };
  const MISSILE = { speed: 240, turn: 1.6, life: 14, dmg: 60, range: 2600 };
  const EASE = 0.25;        // damage your boat and aircraft take, so one human can beat the AI

  function rng(seed) { // mulberry32
    return function () {
      let t = (seed += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const dist = (a, b) => { const x = a.x - b.x, y = a.y - b.y; return Math.sqrt(x * x + y * y); }; // far faster than Math.hypot
  const bearing = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const nearest = (from, list) => list.reduce((best, o) => (!best || dist(from, o) < dist(from, best) ? o : best), null);
  // where a target will be after t seconds
  const lead = (o, t) => ({ x: o.x + Math.cos(o.heading) * o.speed * t, y: o.y + Math.sin(o.heading) * o.speed * t });

  // Low-arc firing solution for a target d metres away (d <= range).
  function ballistics(d, range) {
    const v2 = range * G;
    const theta = 0.5 * Math.asin(clamp(d / range, 0, 1));
    const T = (2 * Math.sqrt(v2) * Math.sin(theta)) / G;
    return { T: Math.max(T, 0.3), apex: (G * T * T) / 8 };
  }

  // ---- patrol boats: they stay aboard until you send them. Machine gun and small rockets. ----
  const BOAT = { speed: 130, hp: 30, wave: 1, gunRange: 500, gun: 1.5, rocket: 10 };
  // bigger ship, many more: mothership 144, battleship 10, gunboat 2
  const boatCount = key => Math.ceil((CLASSES[key].len / 90) ** 2) * (key === 'mothership' ? 40 : 2);

  // load: 'gun' or 'rocket' boats carry twice as much of that one weapon; none = both
  function sendBoats(w, s, target, wave = BOAT.wave, load) {
    const n = Math.min(wave, s.boats || 0);
    if (s.hp <= 0 || s.dived || !n) return 0;
    for (let k = 0; k < n; k++) {
      const i = (w.boatsSent = (w.boatsSent || 0) + 1), side = i % 2 ? 1 : -1, off = side * (CLASSES[s.key].len / 8 + 25), along = (k - n / 2) * 18;
      w.boats.push({ team: s.team, home: s, target: target?.key ? target : null, i, load, kind: load === 'gun' ? 2 : load === 'rocket' ? 0 : i % 3, hp: BOAT.hp * (s === w.player ? 3 : 1), cool: 0, rocketCool: 2 + (i % 5),
        x: s.x + Math.cos(s.heading) * along - Math.sin(s.heading) * off, y: s.y + Math.sin(s.heading) * along + Math.cos(s.heading) * off, heading: s.heading });
    }
    s.boats -= n;
    return n;
  }

  const callBoats = (w, s) => w.boats.forEach(b => { if (b.home === s) b.returning = true; });

  function stepBoats(w, dt) {
    for (const b of w.boats) {
      let t = b.returning ? null : b.target;
      if (!b.returning && !(t && t.hp > 0)) t = b.target = nearest(b, alive(w, 1 - b.team));
      let goal = b.home;
      if (t) { // race in a ring round the enemy
        const len = CLASSES[t.key].len, ra = len * 0.6 + 60 + b.kind * 35, rb = len * 0.2 + 70 + b.kind * 35;
        const q = (w.t * (80 + b.kind * 15)) / ((ra + rb) / 2) + b.i * 2.4;
        const u = Math.cos(q) * ra, v = Math.sin(q) * rb, cos = Math.cos(t.heading), sin = Math.sin(t.heading);
        goal = { x: t.x + u * cos - v * sin, y: t.y + u * sin + v * cos };
      }
      const d = dist(b, goal);
      if (d > 1) b.heading = bearing(b, goal);
      const go = Math.min((b.returning ? Math.max(BOAT.speed, b.home.speed * 1.5 + 20) : BOAT.speed) * dt, d);
      b.x += Math.cos(b.heading) * go; b.y += Math.sin(b.heading) * go;
      if (b.returning && dist(b, b.home) < CLASSES[b.home.key].len / 2 + 40) { b.home.boats++; b.gone = true; continue; }
      if (!t) continue;
      b.cool -= dt; b.rocketCool -= dt;
      if (dist(b, t) < BOAT.gunRange) {
        b.hp -= CLASSES[t.key].aa * 1.5 * dt; // the enemy shoots back
        if (b.load !== 'rocket' && b.cool <= 0) { b.cool = 0.5; emit(w, 'tracer', t, { fx: b.x, fy: b.y }); damage(w, t, BOAT.gun * (b.load ? 2 : 1), t); }
        if (b.load !== 'gun' && b.rocketCool <= 0) { b.rocketCool = b.load ? 4 : 8; w.shells.push({ kind: 'barrage', team: b.team, x0: b.x, y0: b.y, x1: t.x, y1: t.y, t: 0, T: 0.8, apex: 25, dmg: BOAT.rocket }); }
      }
      if (b.hp <= 0) { b.gone = true; emit(w, 'airburst', b); }
    }
    w.boats = w.boats.filter(b => !b.gone);
  }

  function makeShip(key, team, x, y, rand) {
    const c = CLASSES[key];
    return {
      key, team, hp: c.hp, maxHp: c.hp, x, y, heading: team ? Math.PI : 0,
      throttle: 0.7, rudder: 0, speed: 0, cool: rand() * 3,
      missiles: c.missiles, torps: c.torps, msCool: 4 + rand() * 4, tpCool: rand() * 4,
      hangar: c.air ? { ...c.air } : null, docks: c.docks ? { ...c.docks } : null, deployCool: 6,
      queue: [], deck: 0, target: null, wave: 0, fire: 0, flood: 0, dived: !!c.sub, rudderBias: rand() * 6, flares: 2, flCool: 0,
    };
  }

  // send out one of the carried ships alongside. Returns the new ship, or null.
  function deploy(w, s, key) {
    if (s.hp <= 0 || !s.docks?.[key] || s.deployCool > 0 || w.ships.filter(o => o.mother === s && o.hp > 0).length >= MAX_LAUNCHED) return null;
    s.docks[key]--;
    s.deployCool = s === w.player ? 0.3 : 8;
    const side = (w.deployed = (w.deployed || 0) + 1) % 2 ? 1 : -1;
    const off = side * (CLASSES[s.key].len / 4 + 90), along = (w.rand() - 0.5) * CLASSES[s.key].len;
    const ship = makeShip(key, s.team, s.x + Math.cos(s.heading) * along - Math.sin(s.heading) * off, s.y + Math.sin(s.heading) * along + Math.cos(s.heading) * off, w.rand);
    ship.heading = s.heading;
    ship.mother = s;
    if (s === w.player) {
      const sub = !!CLASSES[key].sub, n = w.ships.filter(o => o.mother === s && o.hp > 0 && !!CLASSES[o.key].sub === sub).length;
      Object.assign(ship, (sub ? subSlot : slot)(s, n), { speed: Math.max(0, s.speed) });
    }
    w.ships.push(ship);
    emit(w, 'takeoff', s, { team: s.team });
    return ship;
  }

  // fleets: two arrays of class keys. playerIndex: ship of team 0 commanded by a human, or -1.
  function createWorld(fleetA, fleetB, seed, playerIndex = -1) {
    const rand = rng(seed);
    const ships = [];
    [fleetA, fleetB].forEach((fleet, team) => {
      fleet.forEach((key, i) => {
        const big = fleet.length > 20; // too many for one line: stack them in ranks
        const x = big ? 2000 + Math.floor(i / RANK) * 700 : (CLASSES[key].air ? 2000 : 1500);
        const y = big ? ((i % RANK) - (RANK - 1) / 2) * 600 : (i - (fleet.length - 1) / 2) * Math.min(320, 3600 / fleet.length);
        ships.push(makeShip(key, team, (team ? 1 : -1) * (x + rand() * 100), (team ? -1 : 1) * y + rand() * 60 - 30, rand));
      });
    });
    const player = playerIndex >= 0 ? ships[playerIndex] : null;
    // only you launch ships: an AI mothership doing it too would bury the sea in boats
    if (player) ships.forEach(s => { if (s !== player) s.docks = null; });
    if (player) {
      const l = LOADOUT[player.key];
      player.boats = boatCount(player.key);
      player.docks = { ...player.docks, submarine: player.key === 'mothership' ? 24 : 4 };
      Object.assign(player, { throttle: 0.5, cool: 0, msCool: 0, tpCool: 0, rkCool: 0, svCool: 0, rlCool: 0, flCool: 0, mgCool: 0, stCool: 0, mgaCool: 0,
        hp: l.hp, maxHp: l.hp, gunCount: l.guns, missiles: l.missiles, torps: l.torps, flares: 30, barrages: BARRAGE.salvos, storms: 8, megas: 12, strikes: 8, asCool: 0, cruises: 10, crCool: 0, charges: 25, dcCool: 0, emps: 5, empCool: 0, mines: 40, mnCool: 0, longs: 30, lgCool: 0, smokes: 8, smoke: 0, smCool: 0, acCool: 0, samCool: 0, arCool: 0, laser: false, lsCool: 0, bsCool: 0, fkCool: 0, npCool: 0, napalms: 12, clCool: 0, trCool: 0, auto: false,
        maxAir: l.maxAir || PLAYER_AIRBORNE, hangar: { ...NO_PLANES, ...l.air, helo: l.helo, guard: player.key === 'mothership' ? 400 : l.air ? 24 : 8 } });
      Object.assign(player, { nukes: 4, nkCool: 0, orbitals: 8, obCool: 0, interceptors: 60, icCool: 0, bmCool: 0, hypers: 20, hyCool: 0, ballistics: 10, blCool: 0, arty: 20, artCool: 0 });
      if (player.key === 'mothership') { // the mothership carries far more of everything
        for (const k of ['barrages', 'storms', 'megas', 'strikes', 'cruises', 'charges', 'emps', 'mines', 'longs', 'smokes', 'napalms', 'flares', 'hypers', 'ballistics', 'arty', 'nukes', 'orbitals', 'interceptors']) player[k] *= 30;
        player.docks = Object.fromEntries(Object.entries(player.docks).map(([k, n]) => [k, n * 8]));
      }
    }
    // against a human the enemy carries a smaller air wing: the AI never tires or forgets to launch
    if (player) ships.filter(s => s.team === 1 && s.hangar).forEach(s => Object.assign(s, { hangar: { ...NO_PLANES, fighter: 9, bomber: 6, torpedo: 6, strike: 3, heavy: 2, drone: 4, attack: 2, patrol: 2, guard: 4, nightfighter: 3, missilebomber: 2, kamikaze: 4, bunker: 2, asw: 3, blimp: 1 } }));
    // China carries a few patrol boats too
    if (player) ships.filter(s => s.team === 1).forEach(s => { s.boats = Math.min(8, boatCount(s.key)); });
    return { zoo: player ? makeZoo(player, seed) : null, ships, planes: [], shells: [], torpedoes: [], missiles: [], mines: [], boats: [], events: [], t: 0, rand, player, piloted: null, pilotNext: false, controls: { rudder: 0, throttle: 1, fire: false } };
  }

  // during a step the two lists are built once (w.live); a ship sunk mid-step is ignored by damage()
  const alive = (w, team) => w.live?.[team] || w.ships.filter(s => s.hp > 0 && s.team === team);
  const emit = (w, type, at, extra) => w.events.push({ type, x: at.x, y: at.y, ...extra });

  function damage(w, s, amount, at, torpedo) {
    if (s.hp <= 0) return;
    const hit = amount;
    if (s === w.player) amount *= EASE;
    if (torpedo) s.flood = 12;                       // a holed hull slows the ship
    else if (s.dived) amount *= 0.35;                // water protects a dived submarine
    if (CLASSES[s.key].stealth) amount *= 0.55;      // hard to get a good hit on
    else if (hit < 8 && CLASSES[s.key].len >= 150) amount *= 0.6; // small calibres bounce off armour
    if (amount >= 20 && w.rand() < 0.3) s.fire = 8;  // a heavy hit can start a fire
    if (amount >= 45 && w.rand() < 0.25) s.flood = Math.max(s.flood, 6); // or wreck the engines for a while
    s.hp = Math.max(0, s.hp - amount);
    emit(w, amount < 4 ? 'ping' : 'boom', at, { size: amount, team: s.team });
    if (!s.hp) emit(w, 'sunk', s, { key: s.key, team: s.team });
  }

  // is a point inside a ship's hull outline?
  function inHull(s, x, y, pad = 6) {
    const c = CLASSES[s.key], dx = x - s.x, dy = y - s.y;
    const along = dx * Math.cos(s.heading) + dy * Math.sin(s.heading);
    const across = dy * Math.cos(s.heading) - dx * Math.sin(s.heading);
    return Math.abs(along) <= c.len / 2 && Math.abs(across) <= c.len / 12 + pad;
  }

  // ---- orders (used by the player and the AI) ----
  function launch(w, s, type, n = 3) {
    if (!s.hangar || s.hp <= 0 || s.dived) return 0; // nothing takes off from under water
    const airborne = w.planes.filter(p => p.home === s).length + s.queue.length;
    const count = Math.max(0, Math.min(n, s.hangar[type] || 0, (s.maxAir || MAX_AIRBORNE) - airborne));
    if (!count) return 0;
    s.hangar[type] -= count;
    for (let i = 0; i < count; i++) s.queue.push(type);
    return count;
  }

  function recall(w, s) {
    s.queue.splice(0).forEach(type => s.hangar[type]++);
    w.planes.forEach(p => { if (p.home === s) p.returning = true; });
    if (s === w.player) { w.piloted = null; w.pilotNext = false; }
  }

  // anything that can be locked: ships, aircraft, torpedoes and missiles of the other side
  const targets = (w, team) => [...alive(w, 1 - team), ...[w.planes, w.torpedoes, w.missiles, w.mines].flatMap(l => l.filter(o => o.team !== team && o.hp > 0 && !o.dead))];
  const msRange = (w, s) => (s === w.player ? SEA * 2 : MISSILE.range);
  // the player's missiles (and their helicopters') are faster and turn harder
  function addMissile(w, from, team, target, heading, fast) {
    w.missiles.push({ team, x: from.x, y: from.y, heading, target, fast, t: 0, hp: 1 });
  }

  function fireMissile(w, s, target) {
    if (s.hp <= 0 || !s.missiles || s.msCool > 0 || !target || target.hp <= 0 || dist(s, target) > msRange(w, s)) return false;
    s.missiles--; s.msCool = s === w.player ? 0.4 : 3;
    addMissile(w, s, s.team, target, bearing(s, target), s === w.player);
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  function dropTorpedo(w, team, from, heading) {
    w.torpedoes.push({ team, x: from.x, y: from.y, heading, t: 0, hp: 1 });
  }

  // a spread from a ship: three, or six from the player
  function fireTorpedoes(w, s, point) {
    if (s.hp <= 0 || !s.torps || s.tpCool > 0) return false;
    const a = bearing(s, point), n = Math.min(s === w.player ? 6 : 3, s.torps);
    for (let i = 0; i < n; i++) dropTorpedo(w, s.team, s, a + (i - (n - 1) / 2) * 0.07);
    s.torps -= n; s.tpCool = s === w.player ? 3 : 8;
    emit(w, 'launch', s, { weapon: 'torpedo' });
    return true;
  }

  // ---- the player's batteries ----
  const CANNON = { range: 2200, dmg: 22, reload: 2 };
  const BARRAGE = { range: 1800, rockets: 36, dmg: 14, reload: 6, salvos: 20 };
  const SALVO = { missiles: 8, reload: 4 };
  const STORM = { missiles: 30, reload: 15 };
  const MEGA = { range: 3500, dmg: 350, blast: 180, reload: 8 };

  // aim point pulled back to within range
  function clampRange(s, point, range) {
    const d = Math.min(dist(s, point), range), a = bearing(s, point);
    return { d, a, x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d };
  }
  function scatter(w, at, sd) {
    const r = Math.sqrt(-2 * Math.log(1 - w.rand())) * sd, q = w.rand() * Math.PI * 2;
    return { x1: at.x + Math.cos(q) * r, y1: at.y + Math.sin(q) * r };
  }

  function fireCannons(w, s, point) {
    if (s.hp <= 0 || s.cool > 0 || s.dived) return false;
    const at = clampRange(s, point, CANNON.range), fly = ballistics(at.d, CANNON.range);
    for (let i = 0; i < s.gunCount; i++) {
      w.shells.push({ kind: 'shell', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 0.012 * at.d + 6), t: -i * 0.06, ...fly, dmg: CANNON.dmg });
    }
    s.cool = CANNON.reload;
    emit(w, 'gun', s, { heading: at.a });
    return true;
  }

  function fireBarrage(w, s, point) {
    if (s.hp <= 0 || !s.barrages || s.rkCool > 0 || s.dived) return false;
    const at = clampRange(s, point, BARRAGE.range);
    for (let i = 0; i < BARRAGE.rockets; i++) {
      w.shells.push({ kind: 'barrage', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 55), t: -i * 0.07, T: 1 + at.d / 500, apex: 60 + at.d / 12, dmg: BARRAGE.dmg });
    }
    s.barrages--; s.rkCool = BARRAGE.reload;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // missiles fanned out at one target
  function fireSalvo(w, s, target) {
    if (s.hp <= 0 || !s.missiles || s.svCool > 0 || !target || target.hp <= 0 || dist(s, target) > msRange(w, s)) return false;
    const n = Math.min(SALVO.missiles * (s.key === 'mothership' ? 4 : 1), s.missiles);
    for (let i = 0; i < n; i++) addMissile(w, s, s.team, target, bearing(s, target) + (i - (n - 1) / 2) * 0.25, true);
    s.missiles -= n; s.svCool = SALVO.reload;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // the biggest warhead aboard: everything near where it lands is wrecked
  function fireNuke(w, s, point) {
    if (s.hp <= 0 || !s.nukes || s.nkCool > 0) return false;
    const at = clampRange(s, point, SEA * 2);
    w.shells.push({ kind: 'mega', team: s.team, x0: s.x, y0: s.y, x1: at.x, y1: at.y, t: 0, T: 3 + at.d / 900, apex: 900 + at.d / 6, dmg: 2500, blast: 700 });
    s.nukes--; s.nkCool = 20;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // from orbit, straight down on the spot
  function fireOrbital(w, s, point) {
    if (s.hp <= 0 || !s.orbitals || s.obCool > 0) return false;
    const at = clampRange(s, point, SEA * 2);
    w.shells.push({ kind: 'mega', team: s.team, x0: at.x, y0: at.y, x1: at.x, y1: at.y, t: 0, T: 2.5, apex: 1500, dmg: 700, blast: 250 });
    s.orbitals--; s.obCool = 12;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // a beam that never misses and never runs out; burns ships, planes and missiles
  function fireBeam(w, s, t) {
    if (s.hp <= 0 || s.dived || s.bmCool > 0 || !(t?.hp > 0) || dist(s, t) > 2500) return false;
    s.bmCool = 0.2;
    emit(w, 'tracer', t, { fx: s.x, fy: s.y });
    if (CLASSES[t.key]) damage(w, t, 14, t);
    else if ((t.hp -= 30) <= 0) { t.dead = true; emit(w, 'airburst', t); }
    return true;
  }

  // shoot down the nearest incoming missile
  function fireInterceptor(w, s) {
    if (s.hp <= 0 || !s.interceptors || s.icCool > 0) return false;
    const m = nearest(s, w.missiles.filter(o => o.team !== s.team && !o.dead && dist(s, o) < 2500));
    if (!m) return false;
    m.dead = true; s.interceptors--; s.icCool = 0.3;
    emit(w, 'launch', s, { weapon: 'missile' }); emit(w, 'airburst', m);
    return true;
  }

  // one missile at everything the enemy has, going round again if there are few targets
  function fireStorm(w, s, only) {
    const list = only ? [only] : targets(w, s.team);
    if (s.hp <= 0 || !s.storms || s.stCool > 0 || !list.length) return false;
    for (let i = 0; i < STORM.missiles; i++) addMissile(w, s, s.team, list[i % list.length], (i / STORM.missiles) * Math.PI * 2, true);
    s.storms--; s.stCool = STORM.reload;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // one huge shell that damages every enemy ship near where it lands
  function fireMega(w, s, point) {
    if (s.hp <= 0 || !s.megas || s.mgaCool > 0 || s.dived) return false;
    const at = clampRange(s, point, MEGA.range);
    w.shells.push({ kind: 'mega', team: s.team, x0: s.x, y0: s.y, x1: at.x, y1: at.y, t: 0, T: 1 + at.d / 900, apex: 150 + at.d / 10, dmg: MEGA.dmg, blast: MEGA.blast });
    s.megas--; s.mgaCool = MEGA.reload;
    emit(w, 'gun', s, { heading: at.a });
    return true;
  }

  const RAIL = { range: 3500, dmg: 120, reload: 4, speed: 1600 };
  // one fast, accurate slug
  function fireRail(w, s, point) {
    if (s.hp <= 0 || s.rlCool > 0 || s.dived) return false;
    const at = clampRange(s, point, RAIL.range);
    w.shells.push({ kind: 'rail', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 8), t: 0, T: 0.1 + at.d / RAIL.speed, apex: 0, dmg: RAIL.dmg });
    s.rlCool = RAIL.reload;
    emit(w, 'gun', s, { heading: at.a });
    return true;
  }

  // decoy flares: most missiles closing on the ship turn away after a false target
  function fireFlares(w, s) {
    if (s.hp <= 0 || !s.flares || s.flCool > 0) return false;
    s.flares--; s.flCool = 3;
    for (const m of w.missiles) {
      if (m.target !== s || dist(s, m) > 900 || w.rand() > 0.85) continue;
      const side = m.heading + (w.rand() < 0.5 ? 1.8 : -1.8);
      m.target = { x: s.x + Math.cos(side) * 700, y: s.y + Math.sin(side) * 700, hp: 1 };
    }
    emit(w, 'flares', s);
    return true;
  }

  const MG = { range: 1200, dmg: 3, interval: 0.07 };
  // one machine-gun round; call every frame while the gun is on. Also chips enemy planes in the line of fire.
  function fireMG(w, s, point) {
    if (s.hp <= 0 || s.mgCool > 0 || s.dived) return false;
    const at = clampRange(s, point, MG.range);
    w.shells.push({ kind: 'mg', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 0.012 * at.d + 3), t: 0, T: 0.05 + at.d / 1500, apex: 0, dmg: MG.dmg });
    const p = nearest(s, w.planes.filter(o => o.team !== s.team && o.hp > 0 && dist(s, o) < MG.range && Math.abs(angleDiff(bearing(s, o), at.a)) < 0.08));
    if (p) p.hp -= MG.dmg;
    s.mgCool = MG.interval;
    emit(w, 'mg', s);
    return true;
  }

  // submarines only: go under or come up. Torpedoes and missiles work either way, guns and aircraft only on top.
  function dive(s) {
    if (s.hp <= 0 || !CLASSES[s.key].sub) return false;
    s.dived = !s.dived;
    return true;
  }

  // ---- more of the player's weapons ----
  // bombers from over the horizon carpet the spot the mouse is on
  function fireAirstrike(w, s, point) {
    if (s.hp <= 0 || !s.strikes || s.asCool > 0 || s.dived) return false;
    for (let i = 0; i < 30; i++) {
      const at = scatter(w, point, 90);
      w.shells.push({ kind: 'bomb', team: s.team, x0: at.x1, y0: at.y1, ...at, t: -i * 0.06, T: 2.5, apex: 0, dmg: 45 });
    }
    s.strikes--; s.asCool = 12;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // one very big missile with any range
  function fireCruise(w, s, target) {
    const ship = target?.key ? target : nearest(target || s, alive(w, 1 - s.team));
    if (s.hp <= 0 || !s.cruises || s.crCool > 0 || !ship) return false;
    addMissile(w, s, s.team, ship, bearing(s, ship), true);
    Object.assign(w.missiles.at(-1), { dmg: 400, big: true, t: -20 });
    s.cruises--; s.crCool = 6;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // barrels that sink and explode: full damage to submerged submarines, and they clear torpedoes
  function fireDepthCharges(w, s, point) {
    if (s.hp <= 0 || !s.charges || s.dcCool > 0) return false;
    const at = clampRange(s, point, 900);
    for (let i = 0; i < 8; i++) {
      w.shells.push({ kind: 'depth', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 70), t: -i * 0.1, T: 1.5, apex: 60, dmg: 60, blast: 100, deep: true });
    }
    s.charges--; s.dcCool = 5;
    emit(w, 'launch', s, { weapon: 'torpedo' });
    return true;
  }

  // electric pulse: enemy ships close by stop moving and shooting, and missiles drop out of the sky
  function fireEMP(w, s) {
    if (s.hp <= 0 || !s.emps || s.empCool > 0) return false;
    for (const o of alive(w, 1 - s.team)) if (dist(s, o) < 2200) o.stun = 8;
    for (const m of w.missiles) if (m.team !== s.team && dist(s, m) < 2200) m.dead = true;
    s.emps--; s.empCool = 20;
    emit(w, 'emp', s);
    return true;
  }

  // a floating mine left behind the stern
  function dropMine(w, s) {
    if (s.hp <= 0 || !s.mines || s.mnCool > 0) return false;
    const back = CLASSES[s.key].len / 2 + 30;
    w.mines.push({ team: s.team, x: s.x - Math.cos(s.heading) * back, y: s.y - Math.sin(s.heading) * back, t: 0, hp: 1 });
    s.mines--; s.mnCool = 0.6;
    return true;
  }

  // take a launched ship back aboard. Its aircraft now fly home to the mothership.
  function recallShip(w, s, ship) {
    if (s.hp <= 0 || ship?.mother !== s || ship.hp <= 0 || !w.ships.includes(ship)) return null;
    w.ships.splice(w.ships.indexOf(ship), 1);
    w.planes.forEach(p => { if (p.home === ship) p.home = s; });
    ship.hp = 0; // missiles already flying at it lose their lock
    s.docks[ship.key]++;
    return ship;
  }

  // every gun on both sides at once: a volley at each of the four nearest ships
  function fireBroadside(w, s, only) {
    const near = (only ? [only] : alive(w, 1 - s.team)).filter(o => dist(s, o) < CANNON.range).sort((a, b) => dist(s, a) - dist(s, b)).slice(0, 4);
    if (s.hp <= 0 || s.dived || s.bsCool > 0 || !near.length) return false;
    for (const o of near) {
      const d = dist(s, o), fly = ballistics(d, CANNON.range), at = lead(o, fly.T);
      for (let i = 0; i < Math.ceil(s.gunCount / 2); i++) w.shells.push({ kind: 'shell', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 0.012 * d + 6), t: -i * 0.05, ...fly, dmg: CANNON.dmg });
      emit(w, 'gun', s, { heading: bearing(s, o) });
    }
    s.bsCool = 7;
    return true;
  }

  // a rocket that splits into a wide shower of small bombs
  function fireCluster(w, s, point) {
    if (s.hp <= 0 || s.dived || s.clCool > 0) return false;
    const at = clampRange(s, point, 2000);
    for (let i = 0; i < 60; i++) w.shells.push({ kind: 'barrage', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 120), t: -i * 0.015, T: 1 + at.d / 600, apex: 220, dmg: 10 });
    s.clCool = 9;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // torpedoes out in every direction at once
  function fireTorpedoRing(w, s) {
    if (s.hp <= 0 || s.trCool > 0 || s.torps < 12) return false;
    for (let i = 0; i < 12; i++) dropTorpedo(w, s.team, s, s.heading + (i / 12) * Math.PI * 2);
    s.torps -= 12; s.trCool = 8;
    emit(w, 'launch', s, { weapon: 'torpedo' });
    return true;
  }

  // a shell that bursts in the sky and shreds every aircraft near the mouse
  function fireFlak(w, s, point) {
    if (s.hp <= 0 || s.dived || s.fkCool > 0) return false;
    const at = clampRange(s, point, 1800);
    for (const p of w.planes) if (p.team !== s.team && dist(p, at) < 180) p.hp -= 70;
    for (let i = 0; i < 9; i++) emit(w, 'airburst', { x: at.x + (w.rand() - 0.5) * 300, y: at.y + (w.rand() - 0.5) * 300 });
    s.fkCool = 1.5;
    emit(w, 'gun', s, { heading: at.a });
    return true;
  }

  // burning fuel over a wide area: every ship caught in it is set on fire
  function fireNapalm(w, s, point) {
    if (s.hp <= 0 || s.dived || !s.napalms || s.npCool > 0) return false;
    const at = clampRange(s, point, 2400);
    w.shells.push({ kind: 'napalm', team: s.team, x0: s.x, y0: s.y, x1: at.x, y1: at.y, t: 0, T: 1 + at.d / 900, apex: 100 + at.d / 10, dmg: 60, blast: 220, burn: 20 });
    s.napalms--; s.npCool = 8;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // fast cannon: a tight burst at short range
  function fireAutocannon(w, s, point) {
    if (s.hp <= 0 || s.dived || s.acCool > 0) return false;
    const at = clampRange(s, point, 900);
    for (let i = 0; i < 8; i++) w.shells.push({ kind: 'mg', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 0.01 * at.d + 3), t: -i * 0.03, T: 0.05 + at.d / 1300, apex: 0, dmg: 8 });
    s.acCool = 0.35;
    emit(w, 'mg', s);
    return true;
  }

  // the longest gun aboard: three heavy shells, slow to arrive and less accurate the further they fly
  function fireLongGun(w, s, point) {
    if (s.hp <= 0 || s.dived || !s.longs || s.lgCool > 0) return false;
    const at = clampRange(s, point, 6000);
    for (let i = 0; i < 3; i++) w.shells.push({ kind: 'shell', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 0.008 * at.d + 5), t: -i * 0.15, T: 1.5 + at.d / 700, apex: at.d / 6, dmg: 90 });
    s.longs--; s.lgCool = 6;
    emit(w, 'gun', s, { heading: at.a });
    return true;
  }

  // one anti-air missile at each enemy aircraft or missile within reach, eight at most
  function fireSAM(w, s) {
    const list = [...w.planes, ...w.missiles].filter(o => o.team !== s.team && o.hp > 0 && !o.dead && dist(s, o) < 3000).slice(0, Math.min(8, s.missiles));
    if (s.hp <= 0 || s.dived || s.samCool > 0 || !list.length) return false;
    for (const o of list) addMissile(w, s, s.team, o, bearing(s, o), true);
    s.missiles -= list.length; s.samCool = 2.5;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // a rocket that carries a torpedo far out, drops it in the water and lets it run at the nearest enemy
  function fireASROC(w, s, point) {
    if (s.hp <= 0 || s.torps < 2 || s.arCool > 0) return false;
    const at = clampRange(s, point, 3500);
    for (let i = 0; i < 2; i++) w.shells.push({ kind: 'asroc', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 60), t: -i * 0.3, T: 1 + at.d / 600, apex: 120 + at.d / 12, dmg: 0 });
    s.torps -= 2; s.arCool = 6;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // smoke screen: enemy gunners and missile crews cannot see you well
  function fireSmoke(w, s) {
    if (s.hp <= 0 || s.dived || !s.smokes || s.smCool > 0) return false;
    s.smokes--; s.smoke = 15; s.smCool = 20;
    return true;
  }

  // a missile so fast that nothing can shoot it down
  function fireHypersonic(w, s, point) {
    if (s.hp <= 0 || !s.hypers || s.hyCool > 0) return false;
    const at = clampRange(s, point, 8000);
    w.shells.push({ kind: 'rail', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 10), t: 0, T: 0.3 + at.d / 2500, apex: 0, dmg: 280 });
    s.hypers--; s.hyCool = 5;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // up to the edge of space and straight down: the biggest blast aboard
  function fireBallistic(w, s, point) {
    if (s.hp <= 0 || !s.ballistics || s.blCool > 0) return false;
    const at = clampRange(s, point, SEA * 2);
    w.shells.push({ kind: 'mega', team: s.team, x0: s.x, y0: s.y, x1: at.x, y1: at.y, t: 0, T: 2 + at.d / 1200, apex: 600 + at.d / 6, dmg: 500, blast: 300 });
    s.ballistics--; s.blCool = 14;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  function fireArtillery(w, s, point) {
    if (s.hp <= 0 || s.dived || !s.arty || s.artCool > 0) return false;
    const at = clampRange(s, point, 3000);
    for (let i = 0; i < 48; i++) w.shells.push({ kind: 'barrage', team: s.team, x0: s.x, y0: s.y, ...scatter(w, at, 80), t: -i * 0.05, T: 1 + at.d / 550, apex: 120 + at.d / 10, dmg: 14 });
    s.arty--; s.artCool = 10;
    emit(w, 'launch', s, { weapon: 'missile' });
    return true;
  }

  // the one-button trigger: every weapon that is loaded and can reach fires at the target
  // every weapon by name: [ammo field, how far it reaches, how to fire it at t]
  const far = () => Infinity, to = n => () => n;
  const WEAPONS = {
    cannon: [null, to(CANNON.range), (w, s, t, d, at) => fireCannons(w, s, at(ballistics(Math.min(d, CANNON.range), CANNON.range).T))],
    broadside: [null, to(CANNON.range), (w, s, t) => fireBroadside(w, s, t)],
    barrage: ['barrages', to(BARRAGE.range), (w, s, t, d, at) => fireBarrage(w, s, at(1 + d / 500))],
    cluster: [null, to(2000), (w, s, t, d, at) => fireCluster(w, s, at(1 + d / 600))],
    napalm: ['napalms', to(2400), (w, s, t, d, at) => fireNapalm(w, s, at(1 + d / 900))],
    artillery: ['arty', to(3000), (w, s, t, d, at) => fireArtillery(w, s, at(1 + d / 550))],
    mega: ['megas', to(MEGA.range), (w, s, t, d, at) => fireMega(w, s, at(1 + d / 900))],
    rail: [null, to(RAIL.range), (w, s, t, d, at) => fireRail(w, s, at(d / RAIL.speed))],
    longgun: ['longs', to(6000), (w, s, t, d, at) => fireLongGun(w, s, at(1.5 + d / 700))],
    hypersonic: ['hypers', to(8000), (w, s, t, d, at) => fireHypersonic(w, s, at(0.3 + d / 2500))],
    ballistic: ['ballistics', far, (w, s, t, d, at) => fireBallistic(w, s, at(2 + d / 1200))],
    autocannon: [null, to(900), (w, s, t, d, at) => fireAutocannon(w, s, at(d / 1300))],
    mg: [null, to(MG.range), (w, s, t, d, at) => fireMG(w, s, at(d / 1500))],
    torps: ['torps', to(TORP.run), (w, s, t, d, at) => fireTorpedoes(w, s, at(d / TORP.speed))],
    ring: ['torps', to(TORP.run), (w, s) => fireTorpedoRing(w, s)],
    asroc: ['torps', to(3500), (w, s, t, d) => d >= TORP.run && fireASROC(w, s, t)],
    missile: ['missiles', msRange, (w, s, t) => fireMissile(w, s, t)],
    salvo: ['missiles', msRange, (w, s, t) => fireSalvo(w, s, t)],
    storm: ['storms', far, (w, s, t) => fireStorm(w, s, t)],
    cruise: ['cruises', far, (w, s, t) => fireCruise(w, s, t)],
    strike30: ['strikes', far, (w, s, t, d, at) => fireAirstrike(w, s, at(2.5))],
    orbital: ['orbitals', far, (w, s, t) => fireOrbital(w, s, t)],
    beam: [null, to(2500), (w, s, t) => fireBeam(w, s, t)],
    nuke: ['nukes', far, (w, s, t, d, at) => fireNuke(w, s, at(3 + d / 900))],
    // defence: these pick their own danger
    abm: ['interceptors', far, (w, s) => fireInterceptor(w, s)],
    sam: [null, far, (w, s) => fireSAM(w, s)],
    flak: [null, far, (w, s) => {
      const plane = nearest(s, w.planes.filter(p => p.team !== s.team && p.hp > 0 && dist(s, p) < 1800));
      return !!plane && fireFlak(w, s, plane);
    }],
    depth: ['charges', far, (w, s) => {
      const sub = nearest(s, alive(w, 1 - s.team).filter(o => o.dived && dist(s, o) < 900));
      return !!sub && fireDepthCharges(w, s, sub);
    }],
    flares: ['flares', far, (w, s) => w.missiles.some(m => m.target === s && dist(s, m) < 600) && fireFlares(w, s)],
    // only when picked: not part of "fire everything"
    emp: ['emps', far, (w, s) => fireEMP(w, s)],
    dropmine: ['mines', far, (w, s) => dropMine(w, s)],
    smoke: ['smokes', far, (w, s) => fireSmoke(w, s)],
  };
  const EVERYTHING = Object.keys(WEAPONS).filter(k => !['emp', 'dropmine', 'smoke', 'nuke'].includes(k));

  // fire one weapon at t. Returns false if it cannot: reloading, out of ammo or too far.
  function fireWeapon(w, s, name, t) {
    if (!(t?.hp > 0)) t = nearest(s, alive(w, 1 - s.team));
    if (s.hp <= 0 || !t) return false;
    const [, reach, fire] = WEAPONS[name], d = dist(s, t);
    return d <= reach(w, s) && !!fire(w, s, t, d, T => lead(t, T));
  }

  // why a picked weapon is not firing: '' means it is fine
  function weaponState(w, s, name, t) {
    const [ammo, reach] = WEAPONS[name];
    if (ammo && !s[ammo]) return 'NONE LEFT';
    return t && dist(s, t) > reach(w, s) ? 'TOO FAR' : '';
  }

  // one button: everything that is ready, at your target
  function fireAll(w, s) {
    const n = EVERYTHING.filter(name => fireWeapon(w, s, name, s.target)).length;
    s.laser = true;
    return n;
  }

  // everything that can hit one plane, missile, torpedo or mine
  function fireAir(w, s, t) {
    fireMissile(w, s, t); fireSAM(w, s); fireFlak(w, s, t); fireAutocannon(w, s, t); fireMG(w, s, t);
    s.laser = true;
  }

  // ---- AI ----
  // close, damaged and carrier targets come first, so a fleet gangs up on the same ship
  function pickTarget(s, foes) {
    const score = f => dist(s, f) * (0.4 + f.hp / f.maxHp) * (CLASSES[f.key].air ? 0.7 : 1);
    return foes.reduce((best, f) => (!best || score(f) < score(best) ? f : best), null);
  }

  // ships you launched hold formation behind you, fourteen abreast, filled from the middle out
  // (a formation may trail past the edge of the battle area: squashing it inside would stack the ships)
  function slot(boss, i) {
    const col = i % 14, back = CLASSES[boss.key].len / 2 + 220 + Math.floor(i / 14) * 300, side = (col % 2 ? -1 : 1) * Math.ceil(col / 2) * 170;
    const cos = Math.cos(boss.heading), sin = Math.sin(boss.heading);
    return { x: boss.x - cos * back - sin * side, y: boss.y - sin * back + cos * side };
  }
  // submarines escort beside and a little ahead of you, where you can see them
  function subSlot(boss, i) {
    const len = CLASSES[boss.key].len, side = (i % 2 ? -1 : 1) * (len / 4 + 130 + Math.floor(i / 6) * 120), fwd = len / 2 + Math.floor((i % 6) / 2) * 180;
    const cos = Math.cos(boss.heading), sin = Math.sin(boss.heading);
    return { x: boss.x + cos * fwd - sin * side, y: boss.y + sin * fwd + cos * side };
  }
  function station(w, s, boss) {
    const sub = !!CLASSES[s.key].sub, mine = w.ships.filter(o => o.mother === boss && o.hp > 0 && !!CLASSES[o.key].sub === sub);
    const spot = sub ? subSlot(boss, mine.indexOf(s)) : slot(boss, mine.indexOf(s));
    const cos = Math.cos(boss.heading), sin = Math.sin(boss.heading);
    const d = dist(s, spot), top = topSpeed(w, s);
    if (d > 350) return { want: bearing(s, spot), throttle: 1 };
    // close: run parallel to you, easing toward the spot and matching your speed
    const pinned = Math.hypot(boss.x, boss.y) > SEA - 1 && boss.x * cos + boss.y * sin > 0; // held at the sea edge
    const going = pinned ? 0 : Math.max(0, boss.speed);
    const ahead = (spot.x - s.x) * cos + (spot.y - s.y) * sin;
    return { want: bearing(s, { x: spot.x + cos * 300, y: spot.y + sin * 300 }), throttle: clamp((going + ahead * 0.1) / top, 0, 1) };
  }

  // launched ships get extra speed so they can keep up with you
  // your own ship sails twice as fast, so the big sea is not a slog
  const topSpeed = (w, s) => (s === w.player ? CLASSES[s.key].speed * 2
    : w.player && s.mother === w.player ? Math.max(CLASSES[s.key].speed, CLASSES[w.player.key].speed * 2) * 1.4 : CLASSES[s.key].speed);

  function shipAI(w, s) {
    const c = CLASSES[s.key];
    const foes = alive(w, 1 - s.team);
    const target = pickTarget(s, foes);
    if (!target) return;
    const d = dist(s, target), b = bearing(s, target), isCarrier = !!c.air && Object.values(s.hangar).some(n => n > 0);
    const hurt = s.hp < s.maxHp * 0.25;
    const lead1 = s.mother === w.player && w.player?.hp > 0 ? w.player : null;
    let want = b;                                          // close in
    if (isCarrier) want = d < 2600 ? b + Math.PI : b + Math.PI / 2; // stand off
    else if (d < c.range * 0.4 || (hurt && d < c.range)) want = b + Math.PI;
    else if (d < c.range * 0.8) want = b + Math.PI / 2;    // broadside
    if (!lead1 && Math.hypot(s.x, s.y) > SEA * 0.85) want = Math.atan2(-s.y, -s.x) + (isCarrier ? 1 : 0);
    let throttle = 1;
    if (lead1) ({ want, throttle } = station(w, s, lead1));
    // keep clear of friends (ships in your formation sit closer together)
    const room = o => (lead1 ? 110 : (c.len + CLASSES[o.key].len) / 2 + 60);
    const friend = nearest(s, alive(w, s.team).filter(o => o !== s && dist(s, o) < room(o)));
    if (friend && lead1) want += clamp(angleDiff(bearing(friend, s), want), -0.4, 0.4); // a nudge, so formations don't weave
    else if (friend) want = bearing(friend, s);
    // weave while shells are coming down nearby
    else if (w.shells.some(sh => sh.team !== s.team && sh.kind !== 'mg' && Math.hypot(sh.x1 - s.x, sh.y1 - s.y) < 200)) want += Math.sin(w.t * 0.8 + s.rudderBias) * 0.7;
    // comb the tracks: turn into a torpedo that is close
    const fish = nearest(s, w.torpedoes.filter(t => t.team !== s.team && dist(s, t) < 450));
    if (fish) want = fish.heading + Math.PI;
    s.rudder = clamp(angleDiff(want, s.heading) * 2, -1, 1);
    s.throttle = fish ? 1 : throttle;

    // your own side waits: no friendly planes in your sky at the start, only once the enemy is close
    const holding = w.player && s.team === w.player.team && d > 1500 && w.t < 25;
    if (isCarrier && !holding) {
      s.target = foes.find(f => CLASSES[f.key].air) || target; // hunt the enemy carriers
      const inAir = type => w.planes.filter(p => p.home === s && p.type === type).length + s.queue.filter(q => q === type).length;
      if (inAir('fighter') < 4) launch(w, s, 'fighter', 4 - inAir('fighter'));
      else {
        const strikers = Object.keys(PLANES).filter(t => !PLANES[t].hunts && t !== 'helo');
        if (!strikers.some(inAir)) {
          const ready = strikers.filter(t => s.hangar[t] > 0);
          if (ready.length) launch(w, s, ready[s.wave++ % ready.length], 4);
        }
        if (inAir('interceptor') < 2) launch(w, s, 'interceptor', 2);
        if (inAir('nightfighter') < 2) launch(w, s, 'nightfighter', 2);
      }
    }
    // China sends patrol boats when you get close (at most 40 out, so the sea stays readable and smooth)
    if (s.boats && d < 1500 && w.boats.filter(b => b.team === s.team).length < 40) sendBoats(w, s, target, 4);
    if (w.player && s.team === 1 && s.hangar?.guard && d < 2000) launch(w, s, 'guard', 2);
    if (s.docks) deploy(w, s, Object.keys(s.docks).find(k => s.docks[k] > 0));
    if (w.missiles.some(m => m.target === s && dist(s, m) < 500)) fireFlares(w, s);
    // shoot down an armed aircraft that gets close, otherwise hit the ship
    const threat = nearest(s, w.planes.filter(p => p.team !== s.team && p.hp > 0 && !PLANES[p.type].hunts && p.ammo && dist(s, p) < 900));
    if (threat || !(target.smoke > 0)) fireMissile(w, s, threat || target);
    if (d < TORP.run * 0.6) fireTorpedoes(w, s, lead(target, d / TORP.speed));
  }

  function guns(w, s) {
    const c = CLASSES[s.key];
    if (!c.guns || s.cool > 0) return;
    const target = pickTarget(s, alive(w, 1 - s.team).filter(f => dist(s, f) <= c.range));
    if (!target) return;
    const T = ballistics(dist(s, target), c.range).T;
    // allow for the turn the target is making while the shells are in the air
    const aim = lead({ ...target, heading: target.heading + target.rudder * CLASSES[target.key].turn * T / 2 }, T);
    const d = Math.min(dist(s, aim), c.range), a = bearing(s, aim), sd = (0.018 * d + 5) * (target.smoke > 0 ? 4 : 1);
    for (let i = 0; i < c.guns; i++) {
      const r = Math.sqrt(-2 * Math.log(1 - w.rand())) * sd, q = w.rand() * Math.PI * 2;
      w.shells.push({
        kind: 'shell', x0: s.x, y0: s.y, x1: s.x + Math.cos(a) * d + Math.cos(q) * r, y1: s.y + Math.sin(a) * d + Math.sin(q) * r,
        t: 0, ...ballistics(d, c.range), team: s.team, dmg: c.dmg,
      });
    }
    s.cool = c.reload;
    emit(w, 'gun', s, { heading: a });
  }

  // each ship's anti-aircraft fire works on one incoming thing at a time
  function antiAir(w, s, dt) {
    const c = CLASSES[s.key];
    const m = nearest(s, w.missiles.filter(o => o.team !== s.team && dist(s, o) < 420));
    if (m) {
      emit(w, 'flak', m, { fx: s.x, fy: s.y });
      if (w.rand() < 0.6 * c.aa * (s === w.player ? 3 : 1) * dt) { m.dead = true; emit(w, 'airburst', m); }
      return;
    }
    const p = nearest(s, w.planes.filter(o => o.team !== s.team && o.hp > 0 && dist(s, o) < 420));
    if (!p) return;
    p.hp -= 3.5 * c.aa * (s === w.player ? 3 : 1) * (PLANES[p.type].stealth ? 0.2 : 1) * dt * (p.home === w.player ? EASE : 1);
    if (w.rand() < 4 * dt) emit(w, 'flak', p, { fx: s.x, fy: s.y });
  }

  function steer(o, want, turn, dt) {
    o.heading += clamp(angleDiff(want, o.heading), -turn * dt, turn * dt);
  }

  const BOMB_FALL = 2; // seconds
  // where a bomb dropped now would land
  const impact = p => lead(p, PLANES[p.type].weapon === 'rocket' ? 0.8 : BOMB_FALL);

  // drop one of the plane's weapons at goal; ship is needed for missiles to home on
  function release_(w, p, goal, ship) {
    const spec = PLANES[p.type];
    if (spec.weapon === 'missile' && !ship) return;
    p.ammo--; p.relCool = spec.weapon === 'missile' ? 0.8 : 0.2;
    if (spec.weapon === 'torpedo') dropTorpedo(w, p.team, p, bearing(p, goal));
    else if (spec.weapon === 'missile') addMissile(w, p, p.team, ship, bearing(p, ship), p.home === w.player);
    else {
      const bomb = spec.weapon === 'bomb', spread = bomb ? 26 : 18;
      const at = spec.weapon === 'crash' ? lead(p, 0.2) : goal;
      w.shells.push({
        kind: bomb ? 'bomb' : 'rocket', team: p.team, x0: p.x, y0: p.y,
        x1: at.x + (w.rand() - 0.5) * 2 * spread, y1: at.y + (w.rand() - 0.5) * 2 * spread,
        t: 0, T: bomb ? BOMB_FALL : spec.weapon === 'crash' ? 0.2 : 0.8, apex: 0, dmg: spec.bomb || (bomb ? 65 : spec.weapon === 'crash' ? 55 : 18),
      });
      if (spec.weapon === 'crash') p.landed = true; // the drone is the weapon
    }
    emit(w, 'release', p, { weapon: p.type });
  }

  // helicopter weapons: 'bomb' | 'torp' | 'missile'. Returns false if reloading or out.
  function heloFire(w, p, weapon, goal) {
    const cool = `${weapon}Cool`;
    if (p.hp <= 0 || !p.load[weapon] || p[cool] > 0 || (weapon === 'missile' && !goal)) return false;
    if (weapon === 'torp') dropTorpedo(w, p.team, p, bearing(p, goal));
    else if (weapon === 'missile') addMissile(w, p, p.team, goal, bearing(p, goal), p.home === w.player);
    else {
      const at = impact(p);
      w.shells.push({ kind: 'bomb', team: p.team, x0: p.x, y0: p.y, x1: at.x + (w.rand() - 0.5) * 30, y1: at.y + (w.rand() - 0.5) * 30, t: 0, T: BOMB_FALL, apex: 0, dmg: 65 });
    }
    p.load[weapon]--; p.ammo--; p[cool] = weapon === 'bomb' ? 0.5 : 1.5;
    emit(w, 'release', p, { weapon: p.type });
    return true;
  }

  // every aircraft's machine gun: an enemy aircraft ahead first, otherwise strafe a ship.
  // Returns false when there is nothing in the sights.
  function gun(w, p, dt) {
    const dps = PLANES[p.type].gun;
    const ahead = (o, range, arc) => dist(p, o) < range && Math.abs(angleDiff(bearing(p, o), p.heading)) < arc;
    const enemy = nearest(p, w.planes.filter(o => o.team !== p.team && o.hp > 0 && ahead(o, 300, 0.45)));
    const ship = enemy ? null : nearest(p, alive(w, 1 - p.team).filter(o => ahead(o, 350, 0.25)));
    if (!enemy && !ship) return false;
    if (enemy) enemy.hp -= dps * dt * (enemy.home === w.player ? EASE : 1);
    else damage(w, ship, dps * 0.3 * dt, p);
    if (w.rand() < 10 * dt) emit(w, 'tracer', enemy || ship, { fx: p.x, fy: p.y });
    return true;
  }

  // the plane the human is flying: rudder -1..1, throttle 0.6..1.3, fire = trigger held
  function pilot(w, p, dt) {
    const c = w.controls, spec = PLANES[p.type];
    const helo = p.type === 'helo';
    p.heading += clamp(c.rudder, -1, 1) * spec.turn * dt;
    p.speed = spec.speed * clamp(c.throttle, helo ? 0 : 0.6, 1.3); // a helicopter can hover
    if (c.gun && p.hp > 0 && !gun(w, p, dt) && w.rand() < 10 * dt) {
      emit(w, 'tracer', lead({ ...p, speed: 300 }, 1), { fx: p.x, fy: p.y }); // firing at empty sky
    }
    if (helo) {
      if (c.fire) heloFire(w, p, 'bomb');
      if (c.torp) heloFire(w, p, 'torp', lead({ ...p, speed: 100 }, 1)); // straight ahead, even when hovering
      if (c.missile) heloFire(w, p, 'missile', c.lock);
    } else if (p.hp > 0 && c.fire && p.ammo && !(p.relCool > 0)) {
      const ship = c.lock?.key ? c.lock : nearest(p, alive(w, 1 - p.team));
      release_(w, p, spec.weapon === 'torpedo' ? lead(p, 1) : impact(p), ship);
    }
    p.awayFromDeck ||= dist(p, p.home) > 250;
    if (p.awayFromDeck && p.home.hp > 0 && dist(p, p.home) < 110) { p.landed = true; p.home.hangar[p.type]++; }
  }

  // flies at the target, using missiles from afar, torpedoes closer in and bombs overhead
  function heloAI(w, p, dt) {
    const home = p.home;
    p.speed = p.returning ? Math.max(PLANES.helo.speed, home.speed * 1.5 + 20) : PLANES.helo.speed;
    const target = home.target?.hp > 0 ? home.target : nearest(p, alive(w, 1 - p.team));
    if (!p.ammo) p.returning = true;
    let goal = home;
    gun(w, p, dt);
    if (p.hp < PLANES.helo.hp * 0.3) p.returning = true; // badly hit: get home
    if (!p.returning && target) {
      const d = dist(p, target);
      goal = lead(target, BOMB_FALL);
      const ahead = Math.abs(angleDiff(bearing(p, target), p.heading)) < 0.35;
      if (d < 1600) heloFire(w, p, 'missile', target);
      if (d < 600 && ahead) heloFire(w, p, 'torp', lead(target, d / TORP.speed));
      if (dist(impact(p), goal) < 70) heloFire(w, p, 'bomb');
      if (d > 700 && p.lane) { const a = bearing(p, goal); goal = { x: goal.x - Math.sin(a) * p.lane * 3, y: goal.y + Math.cos(a) * p.lane * 3 }; }
    } else if (dist(p, home) < 90) {
      p.landed = true; home.hangar.helo++; return;
    }
    steer(p, bearing(p, goal), PLANES.helo.turn, dt);
  }

  function planeAI(w, p, dt) {
    if (p.type === 'helo') return heloAI(w, p, dt);
    const spec = PLANES[p.type], home = p.home;
    let goal = null;
    gun(w, p, dt);
    if (p.hp < spec.hp * 0.3) p.returning = true; // badly hit: get home
    if (spec.hunts && !p.returning) {
      // bombers, torpedo planes and helicopters that still carry weapons come first
      const rank = o => dist(p, o) * (!PLANES[o.type].hunts && o.ammo ? 0.5 : 1);
      let enemy = null, best = Infinity; // one pass: hundreds of planes can be up
      for (const o of w.planes) if (o.team !== p.team && o.hp > 0 && dist(spec.guard ? home : p, o) < 1800 && rank(o) < best) { enemy = o; best = rank(o); }
      if (enemy) goal = lead(enemy, dist(p, enemy) / spec.speed * 0.6); // aim ahead of it
    }
    // patrol planes only go for ships that come close to home
    const target = spec.guard ? nearest(home, alive(w, 1 - p.team).filter(o => dist(home, o) < 1500))
      : (p.type === 'asw' && nearest(p, alive(w, 1 - p.team).filter(o => CLASSES[o.key].sub && dist(p, o) < 4000))) || (home.target && home.target.hp > 0 ? home.target : null);
    if (!goal && !p.returning && p.ammo && target) {
      const d = dist(p, target);
      const release = { torpedo: 450, rocket: 250, bomb: 70, missile: 1200, crash: 70 }[spec.weapon];
      const eta = spec.weapon === 'torpedo' ? d / TORP.speed : spec.weapon === 'bomb' ? BOMB_FALL : spec.weapon === 'missile' ? 0 : d / 400;
      goal = lead(target, eta);
      const lined = dist(p, goal) <= release && Math.abs(angleDiff(bearing(p, goal), p.heading)) < 0.35;
      if (lined && !(p.relCool > 0)) release_(w, p, goal, target);
      else if (p.type === 'torpedo' && d > 1000) { // come in from the side, where the hull is longest
        const side = Math.sin(angleDiff(bearing(target, p), target.heading)) < 0 ? -1 : 1;
        goal = { x: goal.x - Math.sin(target.heading) * side * 500, y: goal.y + Math.cos(target.heading) * side * 500 };
      }
    }
    if (!p.ammo && !spec.hunts) p.returning = true;
    if (!goal) {
      if (p.returning) {
        goal = home;
        if (dist(p, home) < 90) { p.landed = true; home.hangar[p.type]++; return; }
      } else {
        // circle the carrier and wait for an order
        const a = bearing(home, p) + 0.6;
        const ring = spec.guard ? CLASSES[home.key].len / 2 + 180 : 450;
        goal = { x: home.x + Math.cos(a) * ring, y: home.y + Math.sin(a) * ring };
      }
    }
    p.speed = p.returning ? Math.max(spec.speed, home.speed * 1.5 + 20) : spec.speed;
    let want = bearing(p, goal);
    // weave if an enemy fighter is on our tail
    if (!spec.hunts && w.planes.some(o => o.team !== p.team && PLANES[o.type].hunts && dist(o, p) < 300)) want += Math.sin(p.age * 4) * 0.8;
    steer(p, want, spec.turn, dt);
  }

  // ---- sea animals: they wander near your ship and flee from explosions (after the owner's Minecraft-mini) ----
  // They cannot be hurt. Own random numbers, so they never change how a battle goes.
  const ANIMALS = { whale: { n: 3, speed: 9 }, orca: { n: 3, speed: 22 }, dolphin: { n: 8, speed: 34 }, shark: { n: 5, speed: 18 }, turtle: { n: 4, speed: 5 }, gull: { n: 14, speed: 40 } };
  const FLEE = { time: 3, range: 300 };

  // dolphins ride ahead of the bow, the rest roam all around
  function roam(zoo, a, p) {
    const bow = a.kind === 'dolphin', ahead = bow ? CLASSES[p.key].len / 2 + 160 : 0, r = bow ? 150 : 900;
    a.goal = { x: p.x + Math.cos(p.heading) * ahead + (zoo.rand() - 0.5) * 2 * r, y: p.y + Math.sin(p.heading) * ahead + (zoo.rand() - 0.5) * 2 * r };
    a.wait = bow ? 2 : 4 + zoo.rand() * 5;
  }

  function makeZoo(p, seed) {
    const zoo = { rand: rng(seed + 99), list: [] };
    for (const [kind, { n }] of Object.entries(ANIMALS)) for (let i = 0; i < n; i++) {
      const a = { kind, phase: zoo.rand() * 6, heading: 0, flee: 0, x: 0, y: 0 };
      roam(zoo, a, p); Object.assign(a, a.goal); roam(zoo, a, p);
      zoo.list.push(a);
    }
    return zoo;
  }

  function stepZoo(w, dt) {
    const p = w.player, bangs = w.events.filter(e => e.type === 'boom' || e.type === 'sunk');
    for (const a of w.zoo.list) {
      const bang = bangs.find(e => dist(a, e) < FLEE.range);
      if (bang) { a.flee = FLEE.time; a.heading = bearing(bang, a); }
      a.flee -= dt; a.wait -= dt;
      if (dist(a, p) > 2500) { roam(w.zoo, a, p); Object.assign(a, a.goal); } // left behind: meet the ship again
      if (a.flee <= 0) {
        if (a.wait <= 0 || dist(a, a.goal) < 20) roam(w.zoo, a, p);
        a.heading += clamp(angleDiff(bearing(a, a.goal), a.heading), -2 * dt, 2 * dt);
      }
      // a dolphin keeps up with the ship it is playing with
      const speed = (ANIMALS[a.kind].speed + (a.kind === 'dolphin' ? Math.abs(p.speed) : 0)) * (a.flee > 0 ? 2 : 1);
      a.x += Math.cos(a.heading) * speed * dt; a.y += Math.sin(a.heading) * speed * dt;
    }
  }

  function step(w, dt) {
    if (w.zoo) stepZoo(w, dt);
    w.t += dt;
    w.live = null;
    w.live = [alive(w, 0), alive(w, 1)];
    // Everyone decides from the same positions, then everyone moves: no first-mover edge.
    for (const s of w.ships) if (s.hp > 0 && s !== w.player && !(s.stun > 0)) shipAI(w, s);
    for (const p of w.planes) (p === w.piloted ? pilot : planeAI)(w, p, dt);

    stepBoats(w, dt);

    for (const s of w.ships) {
      if (s.hp <= 0) { s.speed = 0; s.queue.length = 0; continue; }
      const c = CLASSES[s.key];
      if (s.fire > 0) { s.fire -= dt; if (s.hp > 1) s.hp = Math.max(1, s.hp - 2 * dt); } // fire cripples, never sinks
      s.flood -= dt;
      const top = topSpeed(w, s) * (0.5 + 0.5 * s.hp / s.maxHp) * (s.flood > 0 ? 0.7 : 1) * (s.stun > 0 ? 0 : 1);
      s.stun -= dt;
      if (c.repair) for (const o of alive(w, s.team)) if (dist(s, o) < 500) o.hp = Math.min(o.maxHp, o.hp + 8 * dt); // damage slows the ship
      s.speed += clamp(s.throttle * top - s.speed, -6 * dt, 6 * dt);
      s.heading += s.rudder * c.turn * dt * clamp(Math.abs(s.speed) / (c.speed * 0.4), 0, 1);
      s.x += Math.cos(s.heading) * s.speed * dt;
      s.y += Math.sin(s.heading) * s.speed * dt;
      const out = Math.hypot(s.x, s.y);
      if (out > SEA && !(w.player && s.mother === w.player)) { s.x *= SEA / out; s.y *= SEA / out; }
      s.cool -= dt; s.msCool -= dt; s.tpCool -= dt; s.deck -= dt; s.rkCool -= dt; s.svCool -= dt; s.rlCool -= dt; s.flCool -= dt; s.mgCool -= dt; s.stCool -= dt; s.mgaCool -= dt; s.deployCool -= dt; s.asCool -= dt; s.crCool -= dt; s.dcCool -= dt; s.empCool -= dt; s.mnCool -= dt; s.lsCool -= dt; s.bsCool -= dt; s.fkCool -= dt; s.npCool -= dt; s.clCool -= dt; s.trCool -= dt; s.acCool -= dt; s.lgCool -= dt; s.samCool -= dt; s.arCool -= dt; s.smCool -= dt; s.smoke -= dt; s.hyCool -= dt; s.blCool -= dt; s.artCool -= dt; s.nkCool -= dt; s.obCool -= dt; s.icCool -= dt; s.bmCool -= dt;
      if (s.smoke > 0) emit(w, 'smoke', s);
      if (s.auto && s.cool <= 0 && !s.dived) { // turrets firing by themselves at the nearest ship in range
        const t = nearest(s, alive(w, 1 - s.team).filter(o => dist(s, o) < CANNON.range));
        if (t) fireCannons(w, s, lead(t, ballistics(dist(s, t), CANNON.range).T));
      }
      if (s.queue.length && s.deck <= 0) {
        const type = s.queue.shift();
        w.planes.push({ type, team: s.team, home: s, x: s.x, y: s.y, heading: s.heading, speed: PLANES[type].speed,
          hp: PLANES[type].hp, ammo: PLANES[type].ammo, load: type === 'helo' ? { ...HELO_LOAD } : null, returning: false, age: 0 });
        // helicopters fan out into seven lanes so a squadron does not fly as one column
        const p = w.planes.at(-1), flown = s === w.player && w.pilotNext;
        if (type === 'helo' && !flown) {
          p.lane = ((w.lanes = (w.lanes || 0) + 1) % 7 - 3) * 70;
          p.x -= Math.sin(p.heading) * p.lane; p.y += Math.cos(p.heading) * p.lane;
        }
        s.deck = s === w.player ? 0.2 : 0.7;
        if (s === w.player && w.pilotNext) { w.piloted = w.planes.at(-1); w.pilotNext = false; }
        emit(w, 'takeoff', s, { team: s.team });
      }
      if (s.stun > 0) continue;
      if (s !== w.player) guns(w, s); // the player fires their own guns
      antiAir(w, s, dt);
      if (s.laser && s.lsCool <= 0 && !s.dived) { // the laser burns down whatever is flying or swimming closest
        const t = nearest(s, targets(w, s.team).filter(o => !o.key && dist(s, o) < 700));
        if (t) { t.hp = 0; t.dead = true; s.lsCool = 0.3; emit(w, 'tracer', t, { fx: s.x, fy: s.y }); emit(w, 'airburst', t); }
      }
    }

    w.planes = w.planes.filter(p => {
      if (p.landed) return false;
      if (p.hp <= 0 || (p.returning && p.home.hp <= 0)) { emit(w, 'airburst', p, { plane: p.type, team: p.team }); return false; }
      p.age += dt; p.relCool -= dt; p.bombCool -= dt; p.torpCool -= dt; p.missileCool -= dt;
      p.x += Math.cos(p.heading) * p.speed * dt;
      p.y += Math.sin(p.heading) * p.speed * dt;
      return true;
    });
    if (w.piloted && !w.planes.includes(w.piloted)) w.piloted = null;

    w.missiles = w.missiles.filter(m => {
      m.t += dt;
      if (m.dead) return false;
      const speed = m.fast ? 420 : MISSILE.speed, t = m.target;
      if (t.hp > 0 && !t.landed) steer(m, bearing(m, t), m.fast ? 4 : MISSILE.turn, dt);
      m.x += Math.cos(m.heading) * speed * dt;
      m.y += Math.sin(m.heading) * speed * dt;
      if (t.key) { // aimed at a ship: any enemy hull in the way stops it
        const hit = alive(w, 1 - m.team).find(s => dist(s, m) < CLASSES[s.key].len / 3 + 12);
        if (hit) { damage(w, hit, m.dmg || MISSILE.dmg, m); return false; }
      } else if (t.hp > 0 && !t.landed && dist(m, t) < 35) { // aircraft, torpedo, missile or decoy
        t.hp = 0; t.dead = true;
        emit(w, 'airburst', m);
        return false;
      }
      if (m.t < (m.fast ? 60 : MISSILE.life)) return true; // yours fly far enough to reach any lock
      emit(w, 'splash', m, { size: 20 });
      return false;
    });

    w.torpedoes = w.torpedoes.filter(o => {
      o.t += dt;
      if (o.hp <= 0) return false;
      o.x += Math.cos(o.heading) * TORP.speed * dt;
      o.y += Math.sin(o.heading) * TORP.speed * dt;
      const hit = alive(w, 1 - o.team).find(s => inHull(s, o.x, o.y));
      if (hit) { damage(w, hit, TORP.dmg, o, true); emit(w, 'splash', o, { size: 90 }); return false; }
      return o.t * TORP.speed < TORP.run;
    });

    w.mines = w.mines.filter(m => {
      m.t += dt;
      if (m.hp <= 0) return false;
      const hit = m.t > 3 && alive(w, 1 - m.team).find(s => inHull(s, m.x, m.y, 40));
      if (hit) { damage(w, hit, 180, m, true); emit(w, 'splash', m, { size: 120 }); return false; }
      return true;
    });

    w.shells = w.shells.filter(sh => {
      sh.t += dt;
      if (sh.t < sh.T) return true;
      const at = { x: sh.x1, y: sh.y1 };
      if (sh.kind === 'asroc') {
        const prey = nearest(at, alive(w, 1 - sh.team));
        if (prey) dropTorpedo(w, sh.team, at, bearing(at, lead(prey, dist(at, prey) / TORP.speed)));
        emit(w, 'splash', at, { size: 40 });
        return false;
      }
      if (sh.blast) {
        for (const s of alive(w, 1 - sh.team)) {
          if (sh.burn && dist(s, at) < sh.blast + CLASSES[s.key].len / 2) s.fire = sh.burn;
          if (dist(s, at) < sh.blast + CLASSES[s.key].len / 2) damage(w, s, sh.deep && !s.dived ? sh.dmg / 3 : sh.dmg, s, sh.deep);
        }
        if (sh.deep) {
          for (const o of w.torpedoes) if (o.team !== sh.team && dist(o, at) < sh.blast) o.hp = 0;
          emit(w, 'splash', at, { size: 140 });
        } else emit(w, 'boom', at, { size: 220, team: 1 - sh.team });
        return false;
      }
      const hit = alive(w, 1 - sh.team).find(s => inHull(s, at.x, at.y));
      if (hit) damage(w, hit, sh.dmg, at);
      else emit(w, 'splash', at, { size: sh.dmg });
      return false;
    });
    w.live = null;
  }

  // 0 or 1 = winning team, 'draw' = both gone, null = still fighting
  function winner(w) {
    const a = alive(w, 0).length, b = alive(w, 1).length;
    if (a && b) return null;
    return a ? 0 : b ? 1 : 'draw';
  }

  // One headless battle. On timeout the fleet with more of its hit points left wins.
  function runBattle(fleetA, fleetB, seed, maxT = 400) {
    const w = createWorld(fleetA, fleetB, seed);
    while (w.t < maxT && winner(w) === null) { step(w, 0.2); w.events.length = 0; }
    if (winner(w) !== null) return winner(w);
    const left = team => {
      const mine = w.ships.filter(s => s.team === team);
      return mine.reduce((n, s) => n + s.hp, 0) / mine.reduce((n, s) => n + s.maxHp, 0);
    };
    const a = left(0), b = left(1);
    return Math.abs(a - b) < 0.01 ? 'draw' : a > b ? 0 : 1;
  }

  // ---- Grid battle ----
  const N = 10;
  const FLEET = [['Flagship', 5], ['Ironclad', 4], ['Frigate', 3], ['Raider', 3], ['Cutter', 2]];
  const newBoard = () => ({ ships: [], shots: Array(N * N).fill(null) });

  function place(board, len, x, y, horiz) {
    const cells = [];
    for (let i = 0; i < len; i++) {
      const cx = x + (horiz ? i : 0), cy = y + (horiz ? 0 : i);
      if (cx >= N || cy >= N) return false;
      cells.push(cy * N + cx);
    }
    if (board.ships.some(s => s.some(c => cells.includes(c)))) return false;
    board.ships.push(cells);
    return true;
  }

  function randomFleet(board, rand) {
    while (board.ships.length < FLEET.length) {
      place(board, FLEET[board.ships.length][1], Math.floor(rand() * N), Math.floor(rand() * N), rand() < 0.5);
    }
    return board;
  }

  // 'miss' | 'hit' | 'sunk', or null if the cell was already shot
  function fire(board, i) {
    if (board.shots[i]) return null;
    const ship = board.ships.find(s => s.includes(i));
    if (!ship) return (board.shots[i] = 'miss');
    board.shots[i] = 'hit';
    if (!ship.every(c => board.shots[c])) return 'hit';
    ship.forEach(c => (board.shots[c] = 'sunk'));
    return 'sunk';
  }

  const lost = board => board.ships.every(s => s.every(c => board.shots[c]));

  // Picks a cell using only what an opponent can see (board.shots).
  function cpuShot(board, rand) {
    const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? undefined : board.shots[y * N + x]);
    let best = [], bestScore = -1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (at(x, y) !== null) continue;
      let score = (x + y) % 2 ? 0 : 1; // search on a checkerboard
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (at(x + dx, y + dy) !== 'hit') continue;
        score = Math.max(score, at(x + 2 * dx, y + 2 * dy) === 'hit' ? 20 : 10); // extend a line
      }
      if (score > bestScore) { best = []; bestScore = score; }
      if (score === bestScore) best.push(y * N + x);
    }
    return best[Math.floor(rand() * best.length)];
  }

  const api = { G, SEA, CLASSES, PLANES, HANGAR, PLAYER_HANGAR, TORP, MISSILE, rng, ballistics, sendBoats, callBoats, boatCount, BOAT, fireCluster, fireTorpedoRing, fireAutocannon, fireLongGun, fireSAM, fireASROC, fireSmoke, fireHypersonic, fireBallistic, fireArtillery, fireAll, fireAir, fireNuke, fireOrbital, fireBeam, fireInterceptor, fireWeapon, weaponState, createWorld, step, winner, runBattle,
    CANNON, BARRAGE, RAIL, MG, SALVO, STORM, MEGA, HELO_LOAD, MAX_LAUNCHED, LOADOUT, battleFleets, targets, fireStorm, fireMega, heloFire, fireMG, fireRail, fireFlares, fireCannons, fireBarrage, fireSalvo, gun, dive, deploy, recallShip, fireAirstrike, fireCruise, fireDepthCharges, fireEMP, dropMine, fireBroadside, fireFlak, fireNapalm, clampRange, alive, nearest, impact, launch, recall, fireMissile, fireTorpedoes,
    N, FLEET, newBoard, place, randomFleet, fire, lost, cpuShot };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Sim = api;
})(this);
