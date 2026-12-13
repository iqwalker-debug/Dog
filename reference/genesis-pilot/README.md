# Genesis Axiom AI · offline pilot

This folder holds the complete browser pilot. It runs without access to ChatGPT Sites, an AI key, a package install or an account. Use fictional data. Refreshing clears edits.

## Try it

1. Run `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` from this folder.
2. Open http://127.0.0.1:8080/ in a browser.
3. Tap the globe in the search bar.
4. Select a building or tap a line. Drag to rotate. Use Fit to reset.
5. Try Quick fix on the blocked booking. Apply to sample and use Undo.
6. Select Team and open Playbooks. Try Staffing gap with 36 available hours against 36 required hours.
7. Search the map for AI status to see the sample limits.

## Integration notes

Use this folder as a reference. Do not replace the authenticated app with dist/index.html. Keep authentication, permissions, safety checks and server data in the host. This copy starts with synthetic records and deliberately disables cloud access. The sample does not issue AI requests, change real bookings, send messages or collect payments. Keep client data and credentials out of the sample.

The HTML contains the implementation. Search by the function names below. Keep the relative path to dist/cues for audio fallback.

| Feature | Source in dist/index.html |
| --- | --- |
| City map and search | showBusinessMap, hubArt, fillFind |
| Area state and measured links | citySignals, businessPaths, ownerHubs, ownerPaths |
| Globe drawing and input | #planetView, globeGeometry, globeLayout, businessGlobe |
| Fix preview and reversal | quickPlans, showQuick, applyPlan, undoPlan |
| Source checks and comparisons | researchIndex, verdict, compareFrames |
| Custom business and area setup | templates5, measures5, areaSetup, editPath |
| Playbook scenarios | recipes5, solveLever, evaluateRecipe, runBook |
| Sample and provider limits | sampleStatus, providers, prepareSearch |

The camera projects business relationships. Pins stay selectable on the far side. Width shows count, brightness represents the share, and color follows the source. A dashed link has no confirmed flow. A warning can change to a review state. Only a separate decision can confirm a booking.

## Checks

Run the following from this folder with Node 24. The last check also uses Python, python-flint and Lean 4.12.0. Set LEAN to the path of the Lean executable if needed.

```sh
node checks/engine.cjs
node checks/entries-test.cjs
node checks/playbooks.cjs
node checks/globe.cjs
node checks/pilot.cjs
python3 checks/verify.py
```

The arithmetic certificate covers fixed fictional flows. It does not prove business outcomes, model quality or mobile performance. The provider tests in the separate Genesis app use simulated responses. No live model was verified.

Acceptance check — run the five Node tests and the arithmetic verification. Each must exit with code 0.
