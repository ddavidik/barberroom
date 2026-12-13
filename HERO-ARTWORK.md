# Active artwork

`content/site.json` selects the shared room; `content/barbers.json` selects barber photos, sprites and masks. `bun run assets:build` creates responsive WebP files and `src/generated/artwork.json`. Keep the source files below so a fresh checkout can rebuild them.

| Source in `public/images/`                  | Use                                                                                 |
| ------------------------------------------- | ----------------------------------------------------------------------------------- |
| `barber-room-stage-v4.png`                  | Shared roster room; keep the original tall composition                              |
| `filas-sprite.png` + `filas-silhouette.svg` | Filas resting pose; the mask preserves dark clothing while removing the black matte |
| `lukas-character.png`                       | Lukáš resting pose and game character                                               |
| `lukas-whistle.png`                         | Lukáš game whistle pose                                                             |
| `freezer-character.png`                     | Freezer resting pose and rhythm-game character                                      |
| `filas.jpg`, `lukas.jpg`, `freezer.jpg`     | Selector photos, booking identity and failed-sprite fallback                        |
| `filas-kickflip.png`                        | Filas game animation atlas                                                          |
| `filas-deck.png`                            | Skateboard deck print                                                               |
| `filas-pause.png`                           | Filas pause portrait                                                                |
| `shop-graffiti-sign-clean.png`              | Cleaned sign face used by the Filas game                                            |
| `menu-razor.png`                            | Paired menu markers                                                                 |
| `logo-trans.png`                            | Original corner logo and favicon                                                    |
| `barber-room-og-image.png`                  | Social preview                                                                      |

Each roster character has one resting pose. Selection uses a brief arrival animation; reduced motion disables it. A failed sprite falls back to the original barber photo. Lukáš's game crops sprites relative to their loaded dimensions so every optimized size remains visible.

Regenerate the Filas mask with `python3 scripts/create-sprite-mask.py`. The build composites it with the original sprite; no raster-embedding SVG wrapper is needed.

Review screenshots, rejected drafts and duplicate generation outputs are not source assets. Browser reports and Lighthouse output belong in `test-results/`. Existing 3D authoring sources and their required references remain under `assets/filas`; they are separate from the active sprite-based site.
