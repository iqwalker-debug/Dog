# Credits

- **EZ-Tree** by Dan Greenheck — procedural trees, bark and leaf textures. MIT. https://github.com/dgreenheck/ez-tree
  (oak bark texture originally from Poly Haven, `bark_brown_02`, CC0)
- **N8AO** by N8python — ambient occlusion. ISC. https://github.com/N8python/n8ao
- **postprocessing** by pmndrs — required by N8AO. Zlib. https://github.com/pmndrs/postprocessing
- **Poly Haven** textures (CC0, public domain) in `public/textures/`:
  `rock_boulder_dry`, `dry_riverbed_rock`, `forest_ground_04`, `river_small_rocks`. https://polyhaven.com
- `public/models/{river,boathouse}.glb`, `public/bake/{river,boathouse,horizon,bed,sand,net,reef}.webp`: made for this game by the scripts in `tools/blender/river_*.py` and `tools/reef_bake.py` (Blender, no outside models or textures); the city shore in `horizon.webp` is then painted by `tools/shore.py`.
- `public/bake/rock.webp`, `public/bake/plates.webp`, `public/bake/dabs.webp`: made for this game by `tools/rock.py` and `tools/plates.py` (numpy, no outside textures).
- `public/bake/turf.webp`: made for this game by `tools/blender/plants.py` (Blender, no outside models or textures).
- `public/bake/wild.webp`: made for this game by `tools/blender/plants.py wild` (Blender for the plants, NumPy for the bark; no outside models or textures).
- `public/bake/belltown.webp`: made for this game by `tools/blender/belltown.py` (Blender; invented tower and village, no outside models or textures).
- `public/bake/posters.webp`: drawn for this game by `tools/posters.py` (Pillow, no outside pictures).
- `public/models/people.glb`, `public/bake/people.webp`: made for this game by `tools/blender/people.py` (Blender, no outside models or textures).
- `public/bake/valley.webp`: made for this game by `tools/valley.py` (numpy, Pillow, no outside textures).
- `public/bake/{vista,coast}.webp`: made for this game by `tools/blender/vista.py` (Blender, no outside models or textures).
- `public/models/halt.glb`, `public/bake/halt.webp`: made for this game by `tools/blender/halt.py` (Blender, no outside models or textures).
- `public/models/dog-raccoon.glb`, `public/bake/dog-raccoon.webp`, `dog-raccoon-n.webp`, `dog-skunk.webp`: made for this game by `tools/blender/dogs/raccoon.py` (Blender, no outside models or textures).
- `public/models/rest.glb`, `public/bake/rest.webp`: made for this game by `tools/blender/rest.py` (Blender, no outside models or textures).
- `public/bake/farmland.webp`: made for this game by `tools/blender/farmland.py` (Blender, no outside models or textures).
- `public/models/beach.glb`, `public/bake/beach.webp`: made for this game by `tools/blender/beach.py` (Blender, no outside models or textures).
- `public/bake/trees-open.webp`: made for this game by `tools/blender/trees.py` (Blender, no outside models or textures).
- `public/bake/swimhole.webp`: made for this game by `tools/blender/swimhole.py` (Blender and numpy, no outside models or textures; the wall's letters start from the Inter typeface, SIL Open Font License).
- **three.js** — MIT. https://threejs.org

## Genesis owner map (genesis/ app, not the game)
- `reference/genesis-pilot/` (page, SVG art, voice cues in `dist/cues/*.mp3`): supplied by Ian's ChatGPT pilot,
  commit 57b3b3a. How the cues were made and their license are not verified. The page is served at `/map/` on staging
  only; since 13 Dec 2026 the cues are not deployed (sound cut).
