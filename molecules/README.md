# The Molecular Cabinet // an illustrated encyclopaedia

Thirteen plates — eight virus particles and five small molecules — each a
three-dimensional model built entirely from geometry, set in the manner of an
old plate book: paper, ink, gilding. Open `index.html` from any static server
(GitHub Pages serves it at `../molecules/`). three.js r187 arrives as an ES
module importmap from jsDelivr; everything else is local.

## Design

The page is a cabinet, not an app. A masthead and a lede in justified serif;
a contents leaf with dot leaders; and one plate at a time — a framed figure on
graph paper with crop marks, a magnification, a scale bar and a fig. number —
with the catalogue entry beneath it: name, blurb, a specimen table of family,
genome, dimensions and first observation, and a marginalia line. The 3D stage
sits inside the frame like an engraving under glass: ivory paper ground, oxblood
and bottle-green accents, brass metals, and a studio environment so the gilding
has something to reflect. Type is Cormorant Garamond and IBM Plex Mono.

## What's modelled

Nothing is downloaded and nothing is photographed. Every plate is assembled in
`js/viruses.js` and `js/molecules.js` from three.js primitives — spheres,
lathes, tubes along curves, instanced meshes — with a seeded random
(`js/geometry.js`) so each specimen looks the same on every visit:

1. **Bacteriophage T4** — icosahedral head under a brass protein lattice,
   contractile sheath of stacked rings, baseplate, tail pins and six
   knee-jointed fibres.
2. **SARS-CoV-2** — wrinkled envelope, thirty-four spike trimers on a Fibonacci
   lattice, membrane studs, and a coiled RNA inside (visible in X-ray).
3. **Influenza A** — haemagglutinin mushrooms and neuraminidase boxes, plus the
   eight-segment genome as eight helical ribonucleoproteins.
4. **HIV-1** — gp120/gp41 clubs over an envelope, a *conical* capsid, and two
   wound RNA strands.
5. **Tobacco mosaic virus** — a right-handed helix of ~200 instanced capsomeres
   around a coiled RNA axis.
6. **Rabies virus** — a lathed bullet (flat budding foot, domed nose) with G
   protein spikes placed by the surface's own ellipsoid normals.
7. **Ebola virus** — a shepherd's-crook filament with a side branch, studded
   with spike trimers following the tube's Frenet frames.
8. **Human adenovirus** — flat-shaded icosahedral capsid, twelve penton buttons,
   twelve bent fibres with knobs.
9. **Water, methane, benzene** — exact bond lengths and angles (104.5°,
   tetrahedral 109.5°, the aromatic hexagon).
10. **Buckminsterfullerene C₆₀** — *constructed*, not copied: truncate an
    icosahedron at a third of every edge and you get exactly sixty vertices and
    ninety bonds. See `truncatedIcosahedron()` in `js/geometry.js`.
11. **Caffeine** — the purine skeleton as a hexagon fused to a pentagon along
    one edge (`regularPolygonFromEdge`), then carbonyls, three N-methyl groups
    and the ring hydrogen, all placed by vector arithmetic.

## The stage

`js/scene.js` keeps one renderer and one camera for the whole cabinet. A model
is fitted from its bounding sphere, so a 300 nm rod and a 0.3 nm molecule share
the same frame; plates enter with a cubic ease-out, and turning a page disposes
the previous model's geometry and materials. Controls: drag to orbit, scroll to
approach, **Rotate** (auto-orbit), **X-ray** (wireframe — the reward for the
opaque envelopes is the genome inside), **Reset view**. Keyboard: `↑ ↓` or
`J K` turn the pages, `R` resets. Rendering pauses when the tab is hidden or
the plate is off-screen, and `prefers-reduced-motion` starts the cabinet still.

## Files

    index.html          the cabinet: masthead, contents, plate, caption
    css/style.css       paper, ink, gilding — the whole look
    js/geometry.js      seeded random, Fibonacci lattice, polygon & cage construction
    js/materials.js     the house palette as three.js materials
    js/viruses.js       plates I–VIII, built from primitives
    js/molecules.js     plates IX–XIII, ball-and-stick from real angles
    js/data.js          the catalogue: names, specimens, blurbs, marginalia
    js/scene.js         renderer, studio light, camera fit, transitions
    js/main.js          turning the pages