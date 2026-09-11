# Filas character

The card uses `public/models/filas-v3.glb`; `filas-v3.blend` is the editable source scene with packed appearance textures. Earlier versions are retained for comparison.

Version 3 is a neutral A-pose correction. Both original anatomical hands remain connected to the wrists, with no replacement grip or trimmer. Facial proportions and ear flare are adjusted, and the existing illustrated portrait fades into the side skin rather than stretching across it. Its material is baked to a standard texture for consistent Blender/glTF rendering. The original real close-up guides proportions; the final texture uses the earlier illustrated turnaround. A direct photo projection was rejected during visual inspection.

The current card retains the center-card light-up and subtle idle movement. Selection proceeds directly to booking; the trimmer gesture is disabled while the neutral model is being refined.

Version 2 replaces disconnected skin primitives with fitted CC0 human anatomy: connected head, ears, neck and limbs; blended shoulder/elbow weights; a relaxed left hand; and a remeshed right grip bridged into the wrist. The trimmer stays upright during Idle and points toward the viewer during Select.

## Rebuild and inspect

Run from the repository root with Blender installed:

```sh
FILAS_NEUTRAL=1 /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python scripts/build-filas.py
FILAS_VERSION=v3 /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python scripts/render-filas-detail.py
FILAS_VERSION=v3 /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python scripts/verify-filas.py
cp assets/filas/previews/idle-v3.png public/images/filas-3d-v3.png
```

`build-filas.py` generates the scene, GLB and transparent previews. `filas_anatomy.py` fits and weights the anatomy. `filas_portrait.py` adjusts the head and bakes its blended texture. The detail renderer produces front, quarter, clay and hand views. Verification reimports the GLB and checks the skeleton, clips, finite vertices and A-pose arm directions; results are saved in `verification-v3.json`. Omitting the environment variables rebuilds/checks V2 instead.

## Card behavior

- The visible center card lights up and loops Idle.
- V3 sets `animateSelection: false` and proceeds directly to service selection. The previous Select animation remains supported for other models.
- Reduced-motion, unsupported WebGL and rendering failures use the poster.
- The 3D stage loads lazily; off-center animation pauses.

## Appearance limits

The face texture derives from the supplied likeness reference. This is fitted reference-based anatomy, not a scan or a bespoke portrait sculpt. Likeness remains approximate; side skin and hand skin have less detail than the face and tattooed arms. Clothing and tattoo projection still has visible transitions. Back clothing and unseen tattoo details are inferred.

Source credits are in the repository's `CREDITS.md`.
