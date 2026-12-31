# Game design dictionary, checked against the dog game

Read on 2026-12-31. The terms below were checked by reading the code at commit 8b74495 (newest look plus pee checkpoints).
Line numbers are from that commit. Section 3 also says what was then built and where. This is a code check, not a test with players.

## 1. Sources

| Source | Read | Not read |
|---|---|---|
| [The Critical-Glossary](https://critical-gaming.squarespace.com/storage/Critical-Gaming_glossary_Richard_Terrell.pdf), Richard Terrell, 2011 (a PDF; its [article](https://www.gamedeveloper.com/design/game-design-dictionary) states 450 terms) | All: A to "puzzle stage" first, the rest after the work below was built | - |
| [The Indie Game Studio Glossary](https://medium.com/kitfox-games/the-indie-game-studio-glossary-6ea8d422065c), Tanya X. Short, 2020 | All, about 290 terms and sub-terms | - |
| [Games User Research Glossary](https://start.playtestcloud.com/insightful/games-user-research-glossary), PlaytestCloud, 2025 | All, 88 terms | - |
| [Glow Scotland glossary](https://blogs.glowscotland.org.uk/nl/CHSCGDGD/glossary/), no author shown | All, 82 terms | - |
| [The Art of Serious Game Design, glossary](https://pressbooks.library.torontomu.ca/guide/chapter/1-glossary/), The Chang School, Toronto Metropolitan University | All, 30 terms | - |
| [Game Feel](https://eolt.org/articles/game-feel/), Martin Pichlmair, 2022 | All (an article, about 30 terms) | - |
| [Glossary of video game terms](https://en.wikipedia.org/wiki/1v1), Wikipedia | 302 headwords: 0-9 to C and part of D word for word, the rest of D to G only as a summary | H to Z |
| [CritPoints Glossary](https://critpoints.net/2016/05/01/critpoints-glossary), Celia Wagar | The index of about 258 names, the first part word for word | The rest only as a summary |
| [PlayStation gaming glossary](https://www.playstation.com/en-hr/editorial/playstation-ultimate-gaming-glossary/), Sony | All, 113 terms | - |
| [Pixel Poppers, game design glossary](https://pixelpoppers.com/glossary/game-design/) | All, 14 terms | - |
| [Fundamentals of Game Design, glossary](https://oreilly.com/library/view/fundamentals-of-game/9780321685377/go01.html), Ernest Adams | 3 entries (a preview) | The rest |
| Unity, game development terms | - | All: the page now redirects elsewhere |

Counts are as reported while reading, and the sources overlap. The distinct total was not counted. A term in two sources is listed once below.

## 2. What the game has

| Term | In the game | Where |
|---|---|---|
| Collectible | 12 treats per level, with a counter | `src/world.js:344` |
| Checkpoint, save | Hydrants and cones save the level in the browser | `src/marks.js` |
| Continue, respawn | R or a button goes back to the last checkpoint; a reload starts there | `src/marks.js` |
| Restart with a guard | "Start over" needs two taps, because it deletes the save | `src/marks.js` |
| Power-up, buff | Poop: 1.35 times the speed for 30 s | `src/marks.js` (`RULES`) |
| Debuff, interesting choice | The same poop halves the stamina bar | `src/marks.js` (`RULES`) |
| Energy, decay, cycle | Running empties the bar in 12 s, rest fills it in 8 s | `src/marks.js` (`RULES`) |
| HUD | Stamina bar, treats, catches, checkpoints | `src/marks.js`, `src/world.js:606` |
| Signifier | A yellow drop over a fresh checkpoint, a green tick over the saved one | `src/marks.js` |
| Diegetic feedback | Sweat drops when tired, green stink when strong | `src/marks.js` |
| Agency | Any steering stops the pee at once | `src/marks.js` |
| Minimal interaction | Stop beside a hydrant and the dog pees: no button | `src/marks.js` |
| Hit pause | The world slows for 0.07 s when you catch the ball (river) | `src/world.js:557` |
| Juice, multimodal feedback | Paw sounds, splashes, dust, petals, run zoom (river) | `src/feel.js`, `src/world.js:588` |
| Ambient feedback | Plants bend, water rings, foam behind swimming dogs | `src/scenery.js`, `src/mirror.js` |
| Organic motion | Planted paws, tail, ears and body follow speed and slope | `src/gait.js`, `src/dogmesh.js` |
| Character-relative controls | Left and right turn the dog, the lens follows | `src/world.js` |
| Third-person perspective | A low chase camera on every level you play as a dog | `src/world.js` |
| First-person perspective | The trail, from the walker's eyes; View switches to third person | `src/levels/trail.js` |
| Camera (one of the 3 Cs) | The lens goes round rocks; what hides the dog melts | `src/sight.js` |
| Collision | Water edge, rocks, props and boats stop the dog; it slides along them | `src/world.js`, `src/levels/pool.js` |
| NPC, artificial intelligence | Buddies follow, wander, sniff and chase the ball | `src/world.js` |
| Emotional contagion | People turn to the pack and wave | `src/levels/trail.js` (`meet`) |
| Toy | Two swim rings and a beach ball that glide when bumped | `src/levels/pool.js:306` |
| Core mechanic key | At the signal the four dogs must sit before it clears | `src/levels/trail.js` |
| Landmark (our word, not from the lists) | Bell tower, lighthouse, dock | `creek.js`, `trail.js`, `river.js` in `src/levels/` |
| Linear game and open-ended level | The trail is a line; the other levels can be crossed in any order | `src/levels/` |
| Character select | Tap Dog, or keys 1 to 0, to change breed | `src/touch.js`, `src/world.js` |
| Accessible | Reduced-motion setting stops the zoom and the hit pause; touch buttons speak to screen readers | `src/world.js:356`, `src/touch.js` |
| Dynamic resolution, frame rate | The drawn size follows the measured frame rate | `src/painterly.js` |
| Level of detail, baked light, mipmaps | Less fur far away; pictures painted ahead of time | `src/dog.js:337`, `tools/blender/` |

## 3. Gaps, ranked by effect on a player

Order is a judgment: how many players meet it, phone first, then how much it blocks play.

### Built from this list (31 Dec 2026)

| Term | What a player met before | What is there now |
|---|---|---|
| Goal, outcome | No level said what to do | Three goals per level, each worth one paw; the first ends the level (`src/guide.js`) |
| Core loop, attrition point | A phone had no way to the next level: only the L key went there | An end card with Next level; Menu opens any of the five |
| Onboarding, instructional scaffolding | The help line was hidden on phones, and one long list on a computer | One hint at a time; it goes when you did it and does not come back |
| Pause, level select, reapproachability | No pause, no list of levels | Menu, P or Esc: pause, goals, levels, start over. It opens when you leave the tab |
| Signposting, diegetic UI | Nothing pointed to the last treats | Sniff (Q): paw prints in the air lead to the nearest treat (`src/scent.js`) |
| Soft lock | On the bluff 2 of 12 treats lay outside the walkable ground, so it could not be finished | Treats are placed only where the dog can go |
| Climax | The trail stopped 12 m before its end and nothing happened | The end card |
| Multiple goals | Checkpoints and catches counted toward nothing, no result was kept | Best paws per level, kept in the browser |
| Juice, multimodal feedback | Creek and bluff were silent, without splashes or dust | Sounds and specks on both |
| Immediacy | A catch counted only at the next throw | It counts at the catch |
| Agency, easy but deep | The throw had a random length and up to 14 degrees of random side | The ball goes where the dog looks, further when the dog runs |
| Dead zone | A trembling thumb steered | The first 10 px sideways do nothing |
| Controller standards | "Drag up far to run" worked on three levels only | It works on all five |
| Affordance | Nothing told a phone player that the signal wants the dogs to sit | A hint near the signal |

### Left open

| Term | What a player meets now | Possible fix |
|---|---|---|
| Primary mechanic: jump, with coyote time and input buffer | The dog cannot jump. Only the stone at the swimming hole throws it into the air (`swimhole.js`, `leap`) | A hop with a short grace time; needs work on gait and paws first |
| Difficulty curve | River, creek and bluff ask the same: 12 treats, 4 checkpoints, 3 poops, in any order | Change one thing per level, such as fewer checkpoints |
| Game mode: contrary motion, obstacle | Nothing works against the player on the three open levels except the stamina bar | Leash tangle (Dog PR 26) tests this on the trail |
| Adaptive music | No music at all, only a quiet water noise on the river (`feel.js`) | A soft layer that grows when you run; needs a listening test |
| Multimodal feedback | The trail and the swimming hole make no sound | Use `createSound` there too |
| Checkpoint | None on the trail or at the swimming hole; a reload starts from zero | Save the place on the trail |
| Mental model, consistency | Space splashes at the swimming hole, calls the dogs on the trail, and does nothing elsewhere | One main button with one meaning |
| Controller redundancy | No gamepad support | Read the browser's gamepad input |
| Progress | Treats found at the pool are lost when you leave the level | Save them, with a Start over button |
| Screen composition | On a phone the right-hand dog of the trail walks behind the buttons | Move the pack or the buttons |
| Tension timer | Nothing presses the player for a moment | A short optional dash, such as a treat that floats away; no timer on the level itself |
| Setpiece | No level has one scripted moment to remember | One per level, such as a train that passes the trail |
| Skill ceiling, viable options | One way to do each thing; a good player does nothing differently | Needs the jump or a harder throw first |
| Playtest, task success rate | No recorded test with new players on these levels | Three people, five minutes each; note where they stop |

## 4. Left out on purpose

Counts are rough, from reading the lists, and are not a measurement.

- **Business and marketing**, about 110 terms (revenue, funding, publishers, advertising): nothing a player meets.
- **Production and team work**, about 80 (sprint, milestone, source control, contracts): how a studio works.
- **Multiplayer and esports**, about 60 (clan, ranked play, griefing, deathmatch): the game is for one player.
- **Combat**, about 90 (combos, frame traps, damage per second, aiming): no dog fights here.
- **Theory and criticism**, about 50 (narratology, story acting, memory types): no check in the code is possible.
- **Research methods**, about 45 (retention, funnel, eye tracking): useful only once people test the game.
- **Genres, hardware and history**, about 80 (arcade, 16-bit, platformer): labels, not features.

Two groups go against how this game should treat players, so they stay out even if they fit:

- **Dark patterns, fear of missing out, compulsion loop**: no timers that punish a break, no daily pressure.
- **Gacha, microtransactions, pay-to-win**: nothing for sale and no paid chance.

One term is a warning for our own work: the **overjustification effect**. Rewards for everything can make play feel like
a chore. Paws should stay few, and running about with nothing to collect should stay fun.
