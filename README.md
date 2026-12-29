# Broadside

**▶ [Play now](https://father-son-gameshop.github.io/broadside/)**

*A game from [Father & Son Game Shop](https://github.com/father-son-gameshop).*

![3D carrier command: the carrier at sea with the weapon buttons, ship status and radar](docs/images/carrier-command.png)

An original naval battle game and simulator. Open `index.html` in a browser; no install, no server.

| Mode | What you do |
|---|---|
| Grid battle | Place five ships, trade shots with the computer on a 10×10 grid |
| 3D carrier command | Command a carrier in 3D (loads Three.js from a CDN, so needs internet) |
| Carrier chart | The same battle on a top-down chart |
| Battle simulator | Choose two fleets, batch-run battles for win rates, or watch one |

Before each battle you pick one of 34 boats. The mothership is the most powerful, then the supercarrier. Every boat carries submarines, and launched ships follow yours. Enter sends patrol boats (one per press, machine guns and small rockets) at your target; R calls them back. Bigger boats carry more. Shift+Enter sends one patrol plane that circles you and fights off anything close. China uses patrol boats and patrol planes too. The mothership
carries every other ship: U opens the launch menu (the battle pauses) where you pick exactly which one to send;
Backspace calls the last one back. It carries several of every ship, with up to 100 out at once. Extra weapons: Y air strike, I cruise missile, comma depth charges, period mine,
slash EMP, L laser defence. Extra aircraft: = multirole jet, [ tank buster, ] carpet bomber, \ patrol plane, Shift+1..6 stealth fighter, rocket
plane, jet bomber, flying fortress, armed drone, torpedo drone, Shift+7..0 seaplane, tiltrotor, hypersonic jet, glide bomber. More weapons: O cluster rocket, ` torpedo ring, Z broadside, X flak burst, apostrophe fire
bomb, semicolon automatic turrets. Aircraft keys: 1 fighter, 2 dive bomber,
3 torpedo bomber, 4 helicopter, 6 interceptor, 7 strike jet, 8 heavy bomber, 9 stealth bomber, 0 gunship, - drone. You are America against China,
with two of every boat on each side; only America has the mothership. Only carriers have planes; every boat has helicopters (4 fly one, 5 send ten). Every
aircraft has a machine gun (hold Shift). While flying a helicopter: S hover, Space bomb, X torpedo, Z missile. K missile
storm, J mega shell. Missiles lock on to whatever the mouse points at: ship, plane, helicopter, torpedo or missile.
Heavy hits can start fires, torpedoes flood and slow a ship, and submarines are hard to hurt without torpedoes.
A submarine starts under water: P surfaces or dives. Guns and helicopters only work on the surface.

Ship controls: W/S throttle, A/D rudder; click an enemy to set the target; M machine gun on/off, hold G cannons, B rocket barrage, F missile,
N eight-missile salvo, T torpedoes, H railgun,
C decoy flares; in 3D also
Q/E look and wheel zoom. Press 1 (fighter), 2 (dive bomber) or 3 (torpedo bomber) to launch one plane and fly it:
A/D turn, W/S faster/slower, Space rocket, bomb or torpedo, Shift machine gun, Tab next plane, V back to the ship, R recall all. Fly over your
carrier to land. Planes you are not flying fly themselves.

- `models.js`: the 3D ships, aircraft and crew.
- `fx.js`: smoke, fire, spray and sound, driven by sim events.
- `sim.js`: all game logic. Ship stats are in `CLASSES`, aircraft in `PLANES`; `G` sets shell flight time, `SEA` the battle area.
- Test: `node --test`

## Newest additions

- Boats: missile submarine, midget submarine, light carrier, air defence ship, fast attack craft, armoured icebreaker.
- Planes (buttons only): night fighter, missile bomber, bunker buster, suicide drone, sub hunter, attack airship.
- Weapon buttons, aimed at your target: autocannon (900 m), long gun, anti-air missiles, rocket torpedo, smoke screen.
- **Send a submarine**: it escorts beside and slightly ahead of you, under water.
- Small calibres do less to large ships, heavy hits can damage engines, small boats toss more on the swell.

## One-button play

- Hold **Space** (or the FIRE button, or turn **Auto fire** on) to fire every ready weapon at your target. Click an enemy to change target.
- **Z** sends planes, **X** sends a ship, **Enter** sends a patrol boat. Everything else is in the fold-out.
- More units: guided missile destroyer, railgun ship, assault carrier, rocket cruiser; light jet, super fighter, giant bomber, heavy gunship; hypersonic missile, ballistic missile, rocket artillery.
- The Mothership carries far more planes, ships, boats and ammunition.

## Pick what you send

Z (planes), X (ships), Enter (patrol boats) and **Pick a submarine** open a menu showing what is left aboard. The battle pauses, you click one, it goes out. Esc closes the menu. Patrol boats come as Patrol (both weapons), Gun or Rocket.

## Choose what to shoot

Press **Pick a target** (or click an enemy), then **SHOOT IT**. Auto fire turns on and keeps shooting that one thing until it is destroyed, then stops. The **Auto fire** button on its own shoots the closest ship, then the next.

## Pick your weapons

Every weapon is an on/off button. Turning one on starts auto fire with just the picked weapons; **TOO FAR** or **NONE LEFT** shows why one is quiet. With none picked, Fire and Auto fire use everything.

## Even more

Five new ships, twelve new planes (several from the World War III game) and four new weapons: laser beam, orbital strike, tactical nuke (only fires when you turn it on) and missile interceptor. The mothership carries several times more of everything.

## Sea animals

Whales, orcas, dolphins, sharks, turtles and seagulls wander near your ship and flee from explosions (learned from the Minecraft-mini game). Dolphins swim ahead of the bow. They cannot be hurt.
