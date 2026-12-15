# Stickman Swing

A small 3D game inspired by Stickman Hook. You are a stickman with a grappling
hook: swing from anchor to anchor, build up speed, and reach the finish island
as fast as you can. Fall off the bottom of the screen and you fail.

## How to run it

You need [Node.js](https://nodejs.org) installed. Then, in this folder:

1. `npm install` — downloads the three.js library (only needed once)
2. `npm start` — starts the game server
3. Open <http://localhost:3000> in your browser

Stop the server with `Ctrl+C`.

## Website deployment

The game is also published at
<https://bro-w8asec.github.io/GAMES/cool-stuffs/>.

Every push to this repository's `main` branch runs **Update website**, which
notifies **BRO-W8ASEC/bro-w8asec.github.io** to rebuild and deploy. The website
build pulls the latest game `main` and includes three.js, so visitors do not
need a local server or an external library CDN.

**One-time setup:** add the **SITE_DEPLOY_TOKEN** Actions secret to this
repository and switch the website's Pages source to **GitHub Actions**.
Follow the [website setup instructions](https://github.com/BRO-W8ASEC/bro-w8asec.github.io#one-time-deployment-setup)
for token permissions and the first deployment. The normal `GITHUB_TOKEN`
cannot notify a different repository.

You can retry a notification under **Actions → Update website → Run workflow**.
Then check **Deploy website** in the website repository to confirm deployment.
Only updates pushed to `main` are published; local edits and other branches
do not change the live game.

## Controls

| Input | What it does |
| --- | --- |
| Hold `Space`, the mouse button, or your finger | Throw your hook at the anchor with the green ring |
| Let go | Release and fly |
| `A` / `D` or `←` / `→` | Push left / right (swings harder, steers in the air, runs on the ground) |
| `↓` (bottom arrow key) | Jump: on the ground, off a swing or zipline, or once per flight in mid-air (landing or grabbing a hook/zipline refills the mid-air jump) |
| `R` | Restart the level |
| `L` or `Esc` | Open the level select (the game pauses while it is open) |
| `S` | Open the shop; press it again (or `Esc`) to go back |
| **Save** button | Save best times, unlocked levels, Hardcore wins, coins, and items |
| **Credits** button | View the credits from the level-select menu |
| `H` | Toggle Hardcore Mode while on the level select |
| `F` | Drink a held Flight Potion during a level |
| `Enter` | After finishing a level: go on to the next one |
| `1`, `2`, ... | Pick that level (locked levels say no) |
| `N` | Music on / off |
| `M` | Mute all sound |
| **Touch controls** | On phones/tablets/handhelds: **◀ ▶ D-pad** and a draggable **joystick** (bottom-left) steer, **HOOK** (bottom-right, hold) swings, **JUMP ↓** jumps. Tap the 🎮 button (top-left) to show/hide them. Touching the screen elsewhere also hooks. Portrait phones get a closer camera (so the stickman stays readable), a rotate-for-a-bigger-view hint, and scaled lookahead; landscape is unchanged and best. |
| **Gamepad** (incl. Anbernic & other handhelds) | A trusted gamepad works in any browser: hold **A / RB / RT** to hook, **B / X / Y** or D-pad Down to jump, **D-pad ←/→** or the **left stick** to steer, **Start** for menus/next level, **Select** for the shop. In menus the D-pad/stick moves a gold highlight and **A** picks, **B** goes back. |

## Levels

The game opens on a level select screen. Click a card, or press its number, to play.

1. **Sunny Meadow** — the gentle one, with trampolines under the first few gaps.
2. **Cloudy Peaks** — longer and harder: no safety net at the start, a long climb, big gaps high up, and a fast run close to the clouds.
3. **Stormy Ridge** — anchors that slide along rails, a long trampoline bridge with no anchor above it, and a low run with no safety net.
4. **Skyline Slalom** — swooping uphill and downhill waves, moving anchors, and another anchor-free trampoline bridge.
5. **Champion's Gauntlet** — a long gauntlet combining high gaps, fast drops, moving anchors, and the longest trampoline bridge.
6. **Turbo Towers** — introduces boost rings, with four huge gaps to launch across.
7. **Supersonic Skyline** — five bigger boost-ring crossings mixed with fast moving anchors.
8. **Trampoline Trail** — four long trampoline bridges with safe swinging sections between them.
9. **Ring Runner** — a fast chain of six boost-ring crossings and very few anchors.
10. **Moving Madness** — nearly every anchor moves, including one on a diagonal rail.
11. **Cloudbreaker** — boost-assisted climbs through the highest cloud layer in the game.
12. **Mega Zipline** — climb to the launch tower, then ride a massive zipline over a 300-unit gap.
13. **Grand Finale** — a long course combining boosts, moving anchors, and two trampoline bridges.
14. **Arrow Alley** — three slow-shooting archers introduce the art of dodging arrows.
15. **Bowman's Bluff** — four archers watch a course full of moving anchors.
16. **Quiver Quarry** — bounce across four long trampoline bridges beneath five archers.
17. **Crossfire Canyon** — boost through five firing positions, including arrows from both sides.
18. **Falcon Fortress** — climb through six elevated archer watchtowers.
19. **Arrowstorm Ascent** — six quicker archers guard a fast mix of boosts and moving anchors.
20. **Siege of the Sky** — ride a huge zipline through a six-archer siege and a slow-motion bubble, with a forgiving finish landing.
21. **Royal Arrow Gauntlet** — a much gentler course with five slow-shooting archers, a huge slow-motion zone, wide safety pads, and forgiving boost rings.
22. **Time Bubble Trail** — three glowing clock zones introduce slow-motion swinging.
23. **Archer Avalanche** — a full-speed downhill run through five archers and swooping waves.
24. **Slowmo Springs** — slow-motion bouncing across long trampoline bridges.
25. **Hourglass Heights** — three time bubbles punctuate a high fortress climb.
26. **Quicksilver Quarry** — fast moving rails and six archers, with no slow zones.
27. **Warp Ring Crossing** — a gentle boost course with four archers, six mid-gap rescue anchors, strong slow-motion bubbles, wide pads, and a 75-coin cache.
28. **Temporal Zipline** — a huge cable ride through two time bubbles, with gentler archers and a safe finish landing.
29. **Crossfire Crown** — a much gentler course with four crossfire archers, two slow zones, rescue anchors, seven boost rings, and wide safety pads.
30. **Chronosphere Crown** — five time bubbles with a wide trampoline and a 50-coin cache in each, plus eight archers, boosts, and rails.
31. **Treasure Trail** — three introductory coin caches worth 90 coins in total.
32. **Golden Gust** — fast moving rails and one time bubble, with no treasure.
33. **Bandit Bounce** — four caches worth 120 coins hidden along trampoline routes.
34. **Chestkeeper Cliffs** — three valuable caches and two time bubbles on a high climb.
35. **Ruby Ring Rush** — boost rings and slow zones, but no treasure.
36. **Vault in the Clouds** — five caches worth 150 coins along a huge zipline.
37. **Loot Lagoon** — four rich caches worth 140 coins above a trampoline lagoon.
38. **Treasure Tempest** — a full-speed boost course with no caches.
39. **Royal Mint** — five caches worth 200 coins, six guards, and three time bubbles.
40. **Fortune Finale** — six 50-coin caches and every major mechanic, with 300 coins to discover.
41. **Neon Night Flight** — electric boost rings, midnight time bubbles, and three neon caches.
42. **Dragon's Hoard** — a sunset climb with four dragon chests worth 180 coins.
43. **Crystal Cloud Garden** — sparkling trampolines, three time bubbles, and four crystal caches.
44. **Thunderbolt Railway** — moving storm anchors and a lightning-fast zipline.
45. **Candy Cloud Carnival** — pink skies, forgiving boost rings, and four sweet caches.
46. **Meteor Mile** — six red-hot boost crossings through crossfire.
47. **Clockwork Citadel** — five mint chests, four time bubbles, and moving machinery.
48. **Sky Pirate Plunder** — six pirate caches worth 270 coins along a huge zipline.
49. **Voidwalker Gauntlet** — a dark, time-bending course with eight guardians.
50. **Celebration Universe** — the ultimate bright-sky finale with eight caches worth 600 coins and every major skill.

Levels unlock in order: level 1 is open from the start, finishing it opens level 2, and so on.
If you finished Stormy Ridge before the new levels were added, Skyline Slalom unlocks automatically.
Each level keeps its own best time. The small bar beneath the timer shows your current distance
from the start to the finish. The browser remembers your progress automatically, and the **Save**
button on the level-select screen saves it again with a confirmation message. Your progress remains
the next time you open the game (unless you clear the browser's site data).

## Completion credits

Beating **Level 50: Celebration Universe** shows a special **GAME COMPLETE!** screen with the final
time and coin reward, followed by the credits: **Thurston Beers**, **Jacob Beers**, **Made with AI**,
and **Inspired by Stickman Hook**. Replay, level-select, and shop controls remain available. Other levels
keep the normal finish screen. You can also view the same credits at any time with the **Credits** button
on the level-select menu; use **Back**, `L`, or `Esc` to return.

## Level sky themes

Levels 41–50 have custom low-poly scenery palettes. Their sky gradient, horizon fog, cloud sea,
clouds, mountains, and snowy peaks change together. Explore neon midnight, dragon sunset, crystal
blue, storm grey, candy pink, meteor red, clockwork gold, pirate teal, void purple, and celebration
skies. Older levels keep the original blue-sky theme.

## Snow expedition (Levels 51–100) and Wind Currents

The 50 snowy levels run from **First Flurry** to **Eternal Winter**. Everything turns wintery: islands are covered in white snow with
snow-capped pine trees, snowballs instead of flowers, and icicles underneath; trampolines
turn icy blue; snow falls all around you (more and more the further you go); and the
cloud sea and mountains stay icy white.

These levels also introduce a brand-new mechanic: **Wind Currents**. Glowing rectangles
of rushing air — look for the white streaks and arrowheads — push you forwards and lift
you upwards while you are inside, kind of like an invisible elevator. The wind **gusts**:
it breathes in and out, and the HUD shows its current strength (`WIND CURRENT · LIFT %`).
Ride a strong gust up, then fly out at the top. Wind does not affect you while standing
on the ground or riding a zipline. Level cards for these levels show a **WIND CURRENTS** badge.

## Castle Siege (Levels 101–150) and Magic Portals

The final 50 levels are a castle siege, from **Gatehouse Gauntlet** to **Kingsfall Citadel**, and
they are much harder than the snowy expedition: longer courses (36–58 anchors), wider gaps,
more and faster moving anchors (from the 2nd castle level on), up to 11 quicker archers with
better aim, tighter gold times, and a much sparser trampoline safety net. Everything turns to stone: grey battlements, torches, and corner towers
with cone roofs and flags replace the trees and flowers, under five castle sky palettes
(twilight stone, crimson keep, emerald fortress, moonlit keep, and obsidian doom). Level cards
show **CASTLE** and **MAGIC PORTALS** badges.

These levels introduce a brand-new mechanic: **Magic Portals**. Glowing rings come in linked
pairs of the same colour. Fly into one ring and you pop out of its twin ring further ahead,
keeping your speed — a shortcut over the hardest stretches (and a way back if you fall, since
portals work both ways). Teleporting lets go of any hook or zipline, and a short cooldown stops
an instant there-and-back loop. Early castle levels have 2 gentle pairs; the finale has 4.
Portal rings are a touch smaller and the shortcuts shorter than a castaway might wish.
The normal anchor route always stays swingable, so portals are a shortcut, never a blind
leap of faith. Finishing all 150 levels also finally earns the **Eternal Nova** milestone skin.

About half the castle levels (24 of them, including the Kingsfall finale) also stretch a golden
**zipline** high over the course between two anchors: swing through the bottom of the start
anchor's arc while holding to grab the handle, ride downhill over the traps below, and launch
off near the far anchor — or release early (or press `↓`) to jump off. Castle ziplines are
placed to stay clear of the portal rings, so a ride never teleports halfway. Their level cards
show the **MASSIVE ZIPLINE** badge.

## Space Expedition (Levels 153–200) and Moon Gravity

After the two up-and-down courses (**Skyward Staircase** and **Cloudfall Drop**, levels 151–152),
48 space levels run from **Lunar Launch** to **Moonfall Marathon**. Islands become grey
moon-rock with craters and glowing crystals, planets (one ringed!) and a starfield hang in the
dark sky behind the course, and the skies run through five deep-space palettes.

The brand-new mechanic is **🌙 Moon Gravity**: glowing purple zones where gravity drops to
about a third of normal (weaker still deeper in). Inside a zone your swings float wide and
slow, jumps hang in the air, and letting go near the top of a swing sends you drifting a long
way — the HUD shows `MOON GRAVITY · % GRAVITY` while you are inside. The anchor route always
works in normal gravity too, so moon zones reward smooth, gentle swinging. Deeper levels add
wormhole portal pairs, skyhook ziplines, solar-wind currents and time-dilation slow zones.
Finishing all **200 levels** earns the **Universe Crown** milestone skin. The Level Maker has a
**🌙 Moon gravity** tool, and published levels can use it too. The **last 12 space levels
(189–200)** are far harder and break left-to-right: even ones **climb steeply** to a finish
island high in the sky, odd ones soar over a **high peak then plunge** back down — wider gaps,
bigger swings, weaker gravity (22%), faster sliders and sparser rescues throughout (look for
the **⬆ CLIMBS UP** / **⬆⬇ UP & DOWN** badges).

## Inside the Game (Levels 201–251)

Fifty-one bright courses set **inside a video game** — from **Press Start Plains** to
**Grand Game Finale**, plus **40 brand-new extremely-hard levels** and one final boss course.
The ground is a pixel circuit, and giant game props (pixel cubes, joysticks and cartridges)
drift in the background.

They play **like the other swinging levels**: part of the main adventure (same unlock chain,
saved best times carried over under the old level names), with gold anchors over the whole
course and **way less land** — just the start island, a few small mid islands and
pixel-block stepping stones, sparse trampolines underneath, and the finish island. The
**FINISH sign hangs near the far end of the finish island**, at the very end of the level.
Like levels 1–200, there are no walkers, no coin blocks and no loose coins scattered on the
ground — coins come from finishing fast and from treasure chests.

Courses go **up and down**, honestly: rolling waves, **climbs UP** that really rise
42–62 units to a sky-high finish, **drops DOWN** that start on a high island (38–50 up)
and plunge to a low finish, big swooping waves, and peak-then-plunge levels whose anchors
soar 20+ units over the middle before dropping back. Level cards label them CLIMBS UP /
DROPS DOWN / UP & DOWN to match. These courses are also **much harder** than the old
walking-style ones: wider anchor gaps (spacing 13.2–16.2, like the castle/space endgame),
bigger waves, faster and wider sliding anchors from level 202, fewer mid islands and
trampolines, and stronger wind/moon effects — with the finale packing 62 anchors and
10 archers. The usual gadgets join in gradually, the same way they do in the main adventure:

- **Boost rings** (from level 204), **archers** (from 203), **magic portals** (from 205),
  **black holes** (from 206) — gravity wells that pull you into an orbit, with a
  slingshot bounce if you dive at the core,
  **ziplines** and **moon gravity** (from 207/208), **wind currents** (from 209) and
  **slow zones** (from 210) — plus trampolines and coin caches floating along the route
  in almost every level. The extreme half of the set mixes them all harder.
- **Wrapping rope** (every level): if your taut rope line would cut through an
  island, it catches the island's corner and bends there — swing around the corner
  and it unwraps itself. The rope is drawn bent, and your swing pivots on the corner.
- **Jump is the same as every other level:** ↓ (or the on-screen/gamepad jump button)
  jumps — on the ground, off a swing/zipline, or once in mid-air — and holding
  SPACE/mouse/touch grabs hooks. No special jump rules in the Game World.

### 👑 The Everything Fortress (Level 251)

The last Game World level throws **everything** in at once: a zipline, portals, boost rings,
wind currents, moon gravity, slow zones, 3 black holes, 10 archers, trampolines and eight treasure
chests. It is the hardest level in the game — but beating it grants the ultimate unbuyable
outfit (**KING OF EVERYTHING** skin, **Crown of Everything** hat, **Regalia of Everything**
shirt, **Pants of Everything** pants and dance, all auto-equipped) plus the
**👑 EVERYTHING CONQUERED** achievement.

Level cards carry the **🎮 INSIDE THE GAME** badge plus the usual feature badges
(portals, ziplines, boosts, archers, moon gravity, climbs/drops, caches...). For your own
maker levels, the Level Maker has the **🕳️ Black hole** tool (place it, then slide
its pull size/strength/core size) and still has optional **👾 Glitchbug**, **★ Bonus Block** and
**🪙 Coin** tools, a “Platform look” picker (ground / pixel blocks / data tube / blocks),
and a ready-made **🎮 Inside the Game course** template — but the built-in levels don't
use the glitchbugs, Bonus Blocks or loose coins.

## Boost Rings

Level 6 introduces glowing **cyan boost rings**, and several later levels use them too. Fly through
one to get an immediate forward and upward launch. Rings let you cross gaps that are far too wide for normal swinging. A ring turns
blue-grey briefly after firing, then lights up again when it is ready. Missing a ring usually means
landing on a safety trampoline or falling, so aim for the middle!

## Ziplines

Mega Zipline introduces golden zipline handles. Hold `Space`, the mouse button, or your finger and
touch the handle to grab on. The ride accelerates automatically, so you can enjoy the huge downhill
crossing. Release to jump off early, or stay on to the end for an automatic launch. The golden ring
and arrows mark the handle and the direction of travel.

## Archers and arrows

Level 14 introduces low-poly archers on floating watchtowers. An archer only shoots when you are
in front of it and within its limited range. A **red ring** appears while it draws its bow, giving
you a short warning before each shot. Archers predict some of your movement when aiming, then the
arrow flies straight with a slight downward arc; it does not follow you after being fired. Change
speed, direction, or height to spoil their aim. They reload fairly quickly, so do not stand still!

One arrow hit ends the run, but restarting is instant. Later archer levels gradually add moving
anchors, trampoline bridges, boost rings, crossfire, and a zipline. Level cards show how many archers
are waiting in each course.

## Coin caches

Golden treasure chests first appear in Level 27 and return in Level 31. Touch a chest to open it
and immediately add its coins to your saved shop balance—you keep them even if you fall afterward.
Gold particles, a chest-opening
animation, and a reward jingle confirm the collection. If you are not already carrying a Flight
Potion, each cache also has a 12% chance to contain one. Each chest opens only once per attempt,
but it refills when you restart or replay the level, making treasure routes a fun way to save for gear.

Seven of levels 31–40 contain caches worth **25–50 coins each**. More treasure routes appear in
levels 41–50, including the 600-coin Celebration Universe. Level cards show how many caches each
course contains. Cache rewards are fixed and are not multiplied by Hardcore Mode.

## Flight Potion

Buy a **Flight Potion for 500 coins** in the shop's Potions section, or find one in a coin cache
with a **12% chance**. You can hold only **one at a time**, so caches cannot overfill your inventory.
The potion you are holding is saved in your browser profile.

Press **F** or click/tap the on-screen **FLIGHT POTION** button during a level to drink it. Activation
consumes the potion and gives **6 seconds of flight** with glowing wings, an aura, and particles.
The stickman flies forward automatically; hold **Space**, the mouse button, or touch to rise and
release to descend gently. Use **D/Right** to fly forward faster or **A/Left** to reverse and fly
backward. When the timer ends, normal grappling returns. The potion cannot be activated again while
already flying.

## Slow-motion zones

Levels 20 and 21 include glowing **clock zones**, which return in six of levels 22–30. Entering
one slows the player and the level's physics, including arrows, moving anchors, ziplines, and the
Hardcore lava wall. Everything returns to normal speed as soon as you
leave the rectangle. The zone brightens while active, and the HUD shows the current physics speed.

This extra reaction time is useful for lining up a hook or dodging an arrow, but the speed-run timer
keeps counting real seconds. Waiting inside a zone therefore will not improve your best time. Six
of levels 22–30 contain slow zones; their level cards show how many zones they have.

## Hardcore Mode

Use the **Hardcore** button on the level select, or press `H`, to turn Hardcore Mode on or off.
The choice is remembered by the browser. Hardcore can be used on any unlocked level. After you beat
a level on Hardcore, its level card displays a red **HARDCORE BEATEN** badge, including after reloading.

In Hardcore Mode, a glowing lava wall appears just beyond the left side of the screen. It waits
until your first hook, then slowly moves right. Touching the lava ends the run immediately, so
keep swinging forwards. The HUD shows roughly how far behind the lava is and flashes when it gets
close. In a slow-motion zone, the lava advances at the same reduced speed as the player and returns
to full speed on exit. The HUD shows its current speed percentage. Restarting or choosing a level
resets the lava; turning Hardcore off restores normal rules.

Hardcore finishes award **50% more coins**: **8 coins** for finishing, **18** for silver, or
**30** for gold. The level cards show these boosted prizes while Hardcore is active.

## Level Maker

Press **Level Maker** on the level-select screen to build your own courses. Pick a tool, then
click the grid to place things:

- **◆ Anchor** — gold grapple points (tick *Slides back and forth* to make one move)
- **Platform**, **Trampoline**, **Boost ring**, treasure **Coin cache**, **Archer** (aims left or right)
- **Wind zone** and **Slow-mo zone** rectangles, and **Ziplines** (click twice: start, then end)
- **🔮 Portal** (click twice: one ring, then its twin) — flying into a ring pops you out of the
  other one, both ways; drag a pair to move both rings together and set the ring size in the
  settings panel (bigger is easier to jump into)
- Drag the **START** flag and **FINISH** gate to move them; drag empty space to pan, scroll to zoom
- Click any placed thing with the ✋ Select tool to move it and change its settings (widths,
  boost strength, wind lift, archer range, and more) in the settings panel. `Delete` removes it,
  `Ctrl+Z` / **Undo** undoes, `F` fits the whole level on screen

**▶ Playtest** tries your level right away. **💾 Save level** keeps it forever (up to 10 levels):
saved levels appear at the end of the level select with a **★ MY LEVEL** badge, plus a snow badge
if you ticked *Make it a snowy level* (or a castle badge and a portal badge). Work in progress saves itself in the browser as you edit.
Starter/blank/snowy/castle templates are one click away, plus **⬆ Upward tower** and
**⬇ Downhill drop** for courses that climb or dive instead of going right (FINISH just needs to
be at least 15 spaces from START, in any direction; the last two built-in courses,
**Skyward Staircase** and **Cloudfall Drop**, do the same) — the **🏰 Castle portals** template is a
ready-made stone course with a portal shortcut, a long zipline, an archer and a coin cache, or
tick *Make it a castle level* on any draft for grey stone islands with battlements, torches and
corner towers under a castle sky (a level is snowy **or** castle, never both). Custom levels are just for fun: they don't count
toward milestone skins, don't unlock story levels, and pay **no shop coins** — neither the finish
reward nor their coin caches add anything to your shop balance.

## Published levels 🌍

In the Level Maker's side panel, type your creator name and press **🚀 Publish to everyone**.
The server saves the level in `published-levels.json`, and every player who opens the game
through that server can play it from the **🌍 Published Levels** button on the main menu
(searchable by level name or creator, with play counts) — published levels also appear at the
end of the normal level select with a **🌍 PUBLISHED** badge. The hub's **↻ Refresh** button
picks up levels other players have just published. Only the browser that published a level can
**Unpublish** it again. Deleting your saved copy with ✕ in the Level Maker only removes it from
your browser — the published copy stays online for everyone until you unpublish it in the hub. Publishing needs the game opened through the server (`npm start`, then
`http://localhost:3000`) — a level published this way is shared with everyone using that same
server, and like maker levels it pays no shop coins.

## Coins and the shop

Every finish earns **5 coins**. Beat the silver or gold target shown on a level card to earn
**12 or 20 coins** instead. Coin caches in later levels provide larger bonuses. You can replay
levels and their treasure routes to keep saving up for expensive items.

Open the **Shop** from the level select or press `S`. Coins buy stickman skins, clothes, and victory dances.
The shop has a **search box**, **All / Owned ✓ / Not owned** filters, and **sorting** (featured,
price either way, or name). The header shows your **collection progress** (`🏆 Collection: X/Y`)
with a progress bar, cards you cannot afford yet say how many coins you still need, and the
**🎲 Surprise me!** button equips a random outfit from everything you own.
There are **28 skins, 15 hat choices, 15 shirt choices, 11 pants choices, and 14 dances**—83 cosmetic items, plus the
consumable Flight Potion—with
common, rare, epic, legendary, mythic, and milestone rarities. The shop has large animated previews, NEW badges, and
glowing legendary cards. Wearable gear includes a wizard hat, Viking helmet, transparent space
helmet, flowing royal cape, dragon armor, and astro suit. Clothes are real low-poly 3D models and
move with the stickman; hats, shirts and pants can be mixed with any skin. Choose **No Hat**, **No Shirt** or **No Pants**
to take clothing off. The **Video Game Person** skin dresses you as a hero from inside a video game. A hat replaces a skin's headgear (crown, halo, horns, crystal), but the
**Space Helmet and every other hat can be worn with the milestone Legend skins** — their wings sit
on your back, so the wings (and the Shadow Ninja/Neon Rider visors) stay on when you put a hat on. Premium skins add glowing colors, accessories, or particle trails. Frost Spirit
has an ice crown, Voidwalker has a dark halo, and Prism Legend animates through rainbow colors.
Hero Pose and the particle-filled Prism Party add new victory celebrations. Prices go all the way
up to **1,500 coins** for Prism Legend — except the five **Mythic skins at 10,000 coins each**
(Solar Titan, Void Emperor, Crystal Sovereign, Neon Overlord, and Diamond Empress). Mythic skins
animate through rainbow colours, glow, and leave five-colour particle trails; their shop cards
are dark purple with a pulsing gold glow.

### Secret code skin (free, random, once only)

The shop has a **secret-code box** at the top. Typing the code `time to swing` (capitals and
extra spaces/hyphens/underscores don't matter) and pressing **Redeem Code** (or Enter) wins
**one Mythic skin for free**: a random one of the five you don't already own yet — you cannot
choose, and the winner is equipped straight away. The code works **once per save, ever**: after
redeeming, the box is disabled and the shop remembers which skin you won. If you already bought
all five Mythic skins, redeeming does not use the code up; it just tells you there is nothing new
to win.

### Milestone skins (earned, never bought)

Every **50 different levels** you finish earns a special skin for free — no coins needed, and
replays of a level you already beat do not count twice. The level-select screen shows how close
you are (for example, "finished 37/50").

- **50-Star Legend** (finish 50 levels) — rainbow-shifting armor, big golden wings that flap,
  and a gold/pink/cyan star trail. Finishing the game's 50th level unlocks it.
- **Century Phoenix** (finish 100 levels) — fiery phoenix wings and a blazing trail.
- **Eternal Nova** (finish 150 levels) — rainbow cosmic armor with glowing wings.
- **Universe Crown** (finish 200 levels) — the ultimate rainbow crown skin.

The 200 skin unlocks automatically if future levels push the total that high (100 and 150 are
now reachable: finish every level up to **Eternal Winter** / **Kingsfall Citadel**).
When you earn one, the finish screen announces it with fireworks; then press `S` to equip it
in the shop. If you finished 50 levels before this update, the skin is added to your shop
automatically on your next visit.

Buying an item equips it immediately; click any other owned item to equip that instead. Your coins,
purchases, and equipped items are saved in the browser. Existing saves automatically receive the
free clothing choices. Dances play automatically after every win.

## Files

- `index.html` — the page, plus the text drawn on top of the game (timer, messages)
- `game.js` — the whole game, in numbered sections:
  1. `SETTINGS` — numbers that change how the game feels (gravity, hook range, speed...)
  2. `LEVELS` — where the anchors, trampolines, archers, slow zones, coin caches and finish line are
  3. `PHYSICS` — the rules of movement
  4. `SCENE` — camera, lights, sky
  5. `MODELS` — islands, anchors, trampolines, the stickman
  6. `EFFECTS` — particles, sound effects and the music
  7. `INPUT` — keyboard, mouse, touch
  8. `GAME LOOP` — ties it all together
- `server.js` — a tiny web server that hands these files to the browser

## Easy things to change

- **Make it feel different:** edit the numbers in `SETTINGS` at the top of `game.js`.
- **Change a level:** move, add or remove anchors in `LEVELS`.
- **Make an anchor slide:** add `move: { dx: 2.5, dy: 0, seconds: 3 }` to it. `dx` and `dy` are how far it
  travels sideways and upwards; `seconds` is how long one there-and-back trip takes.
- **Add a boost ring:** add `{ x: 50, y: 12, vx: 30, vy: 12 }` to a level's `boosts` list. `vx` and
  `vy` are the minimum forward and upward speeds given to the player.
- **Add a level:** copy one whole block inside `LEVELS`, give it a new `name`, and change the numbers.
  The level select, `Enter` and the number keys pick it up automatically.
- **Add a zipline:** give a level a `ziplines` list with `start` and `end` points. `startBaseY` and
  `endBaseY` tell the towers where the ground is, and `radius` changes the handle's grabbing distance.
- **Change a level's sky:** give it a `theme` with `skyTop`, `skyMid`, `horizon`, `sea`, `cloud`,
  `mountainA`, `mountainB`, and `snow` color numbers. Levels without a theme use the original blue sky.
- **Add a coin cache:** add `{ x: 100, y: 8, value: 30 }` to a level's `coinCaches` list.
  `value` is the number of shop coins awarded. Optional `radius` changes its collection distance.
  Chests reset on restart, and their coins are saved immediately when collected.
- **Add a slow zone:** add `{ x: 100, y: 12, w: 20, h: 28 }` to a level's `slowZones` list.
  `x` and `y` are the middle, while `w` and `h` are its width and height. Add `scale: 0.4` for
  40% physics speed, or change the shared default in `SLOW_ZONE_RULES`. Entering and leaving is
  automatic; there is no extra button to press.
- **Add an archer:** add `{ x: 80, y: 2 }` to a level's `archers` list. Optional `range`, `delay`,
  `interval`, and `speed` numbers adjust how far it sees, its first-shot warning, base time between
  shots, and arrow speed. Use `direction: 1` to face right; the default faces left. `ARCHER_RULES`
  contains the shared defaults, the bow-drawing warning, `aimLead` for aiming ahead of movement,
  and `reloadMultiplier` for making every archer reload faster or slower. An individual archer can
  also have `aimLead: 0.45` to predict less movement and make its shots easier to dodge.
- **Sharper picture:** raise `RETRO_HEIGHT` in `game.js` (for example to `720`).
  The picture is drawn small and stretched up on purpose, to look like an old console.
- **Change the music:** it is written as text in `MUSIC` (section 6 of `game.js`).
  `bpm` is the speed, `lead` is the melody (one string per bar, `-` means silence),
  and `chords` is the bass note for each bar.
- **Change the speedometer:** `SPEEDOMETER` in `game.js` has `scale` and `unit`. The game has no real
  kilometres, so `scale` decides how game speed is turned into the number shown (5 means 20 units per second
  shows as 100 km/h).
