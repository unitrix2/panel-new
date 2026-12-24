# Rail Studio

[Open the designer](https://unitrix2.github.io/panel-new/)

The four design views share train details in two pairs. Destination and Panel share a route. Link name plate and Link panel share two routes, with separate short badge names and full titles.

## Development

Use Node 22, then run `npm ci`, `npm run dev` and `npm run build`. GitHub Actions publishes dist on pushes to main.

- src/model.ts defines project data, defaults, dimensions and import validation.
- src/engine/layout.ts assigns logical roles and positions in millimetres.
- src/engine/edit.ts propagates changes within logical groups.
- src/engine/blend.ts crossfades user-supplied images locally.
- src/Board.tsx renders the SVG preview and handles dragging.
- src/Inspector.tsx and src/Photos.tsx edit individual elements.
- src/store.ts persists the local draft and handles undo and redo.
- src/engine/export.ts produces PNG and SVG files.

## Data and output

Photos and projects stay in the browser profile. On a shared device others using that profile may see them. Download a project JSON before clearing site data. The JSON includes images. Imported trial files transfer train details only.

Print fits previews to A4. SVG uses nominal physical dimensions and references installed fonts. Check a proof before printing. This is the independent board designer preview, not the production order management system.
