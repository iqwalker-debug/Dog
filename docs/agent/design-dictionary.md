# Game design dictionary, checked against the dog game

Read on 2026-12-31. The terms below were checked by reading the code at commit 8b74495 (newest look plus pee checkpoints).
Line numbers are from that commit. Nobody has played these gaps on a phone for this list; it is a code check, not a playtest.

## 1. Sources

| Source | Read | Not read |
|---|---|---|
| [The Critical-Glossary](https://www.gamedeveloper.com/design/game-design-dictionary), Richard Terrell, 2011 (a PDF linked from the article, which states 450 terms) | About 400 headwords, A to "puzzle stage" | "Puzzle stage" to Z: the copy was cut off |
| [The Indie Game Studio Glossary](https://medium.com/kitfox-games/the-indie-game-studio-glossary-6ea8d422065c), Tanya X. Short, 2020 | All, about 290 terms and sub-terms | - |
| [Games User Research Glossary](https://start.playtestcloud.com/insightful/games-user-research-glossary), PlaytestCloud, 2025 | All, 88 terms | - |
| [Glow Scotland glossary](https://blogs.glowscotland.org.uk/nl/CHSCGDGD/glossary/), no author shown | All, 82 terms | - |
| [The Art of Serious Game Design, glossary](https://pressbooks.library.torontomu.ca/guide/chapter/1-glossary/), The Chang School, Toronto Metropolitan University | All, 30 terms | - |
| [Game Feel](https://eolt.org/articles/game-feel/), Martin Pichlmair, 2022 | All (an article, about 30 terms) | - |
| [Glossary of video game terms](https://en.wikipedia.org/wiki/1v1), Wikipedia | 302 headwords: 0-9 to C and part of D word for word, the rest of D to G only as a summary | H to Z |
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

### Being built now

| Term | What a player meets now | Fix |
|---|---|---|
| Core loop, attrition point | A phone has no way to the next level: only the L key goes there, and the win message says "Press L" (`world.js:387`, `:566`) | A finish card with a Next button (this change) |
| Goal | No level says what to do. The swimming hole, the first level, has no goal and no counter | A stated goal on every level, and one for the swimming hole (this change) |
| Onboarding, scaffolding, training level | The help line is hidden on phones, so nothing explains the controls. On a computer it is one long list of keys | Short hints, one at a time, that go away once you did the thing (this change) |
| Climax, outcome | The trail stops 12 m before the end of the path and nothing happens (`trail.js:534`) | An end card for the walk (this change) |
| Signposting, frustration curve | Treats lie in random places over up to 110 m, and nothing points to the last ones | Sniff: the dog's nose shows the way to the nearest treat (this change) |
| Diegetic UI | Help is text on the glass only | The scent is drawn in the world, not as an arrow (this change) |
| Pause, level select | No pause and no list of levels | A pause card with both (this change) |
| Juice, game feel | Creek and bluff are silent and have no splashes, dust, zoom or hit pause: only the river sets `feel` | Sounds and specks on both (this change) |
| Multiple goals, 100% | Checkpoints and catches count toward nothing, and no result is kept after a level | Paws per level, kept in the browser (this change) |
| Immediacy | A catch counts only when you throw the ball again (`world.js:408`) | Count it when the dog catches it (this change) |

### Left open

| Term | What a player meets now | Possible fix |
|---|---|---|
| Primary mechanic: jump, with coyote time and input buffer | The dog cannot jump. Only the stone at the swimming hole throws it into the air (`swimhole.js`, `leap`) | A hop with a short grace time; needs work on gait and paws first |
| Agency, easy but deep | The ball lands about 7 to 11 m away (calculated for flat ground), chosen at random, up to 14 degrees to either side (`world.js:412`). Skill does not change it | Hold to throw further, always straight ahead |
| Dead zone | The first touch already walks the dog at 60% (`world.js:474`), 50% on the trail. A tap moves the dog | No movement until the finger moves a few pixels |
| Controller standards | Drag walks on every level, but "drag up far to run" works only in `world.js` levels, not at the swimming hole or on the trail | The same drag rule in all three loops |
| Difficulty curve | River, creek and bluff ask the same: 12 treats, 4 checkpoints, 3 poops, in any order | Change one thing per level, such as fewer checkpoints |
| Game mode: contrary motion, obstacle | Nothing works against the player on the three open levels except the stamina bar | Leash tangle (Dog PR 26) tests this on the trail |
| Adaptive music | No music at all, only a quiet water noise on the river (`feel.js`) | A soft layer that grows when you run; needs a listening test |
| Multimodal feedback | The trail and the swimming hole make no sound | Use `createSound` there too |
| Affordance | Nothing shows that the signal wants the dogs to sit, except the help line phones do not see (`trail.js:25`) | A hint near the signal |
| Checkpoint | None on the trail or at the swimming hole; a reload starts from zero | Save the place on the trail |
| Mental model, consistency | Space splashes at the swimming hole, calls the dogs on the trail, and does nothing elsewhere | One main button with one meaning |
| Controller redundancy | No gamepad support | Read the browser's gamepad input |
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
