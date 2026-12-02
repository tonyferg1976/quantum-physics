# Quantum Observatory

An interactive 3D journey through 20 core concepts of quantum physics, built for university students. Each station pairs a live simulation with a narrated tour from Professor Phi, the maths at three depths (intuitive, undergraduate, advanced) with a guided derivation, common misconceptions and a checkpoint quiz. Hover any coloured symbol in an equation and the matching part of the 3D scene lights up.

**Live site:** https://tonyferg1976.github.io/quantum-physics/

## The journey

| Act | Stations |
|---|---|
| 1. Cracks in classical physics | 1 Blackbody radiation · 2 Photoelectric effect · 3 Atomic spectra and the Bohr model · 4 Matter waves |
| 2. The wave function | 5 Double-slit experiment · 6 Born rule · 7 Schrödinger equation · 8 Particle in a box |
| 3. Strange behaviour | 9 Uncertainty principle · 10 Superposition · 11 Measurement and collapse · 12 Tunnelling · 13 Harmonic oscillator |
| 4. Atoms and spin | 14 Hydrogen orbitals · 15 Spin and Stern–Gerlach · 16 Pauli exclusion and the periodic table |
| 5. The deep end | 17 Entanglement · 18 Bell's theorem · 19 Decoherence · 20 Qubits and quantum gates |

## Maths Toolkit

Seven short rooms on the maths the stations use, built on the same engine: T1 Complex numbers and phase · T2 Vectors, matrices and eigenvalues · T3 Dirac notation and Hilbert space · T4 Differential equations · T5 Fourier transforms · T6 Probability and statistics · T7 Tensor products. Each station's maths tab links to the rooms it relies on.

## How it's built

- `index.html` is the observatory map, with the journey path and saved progress.
- `assets/station.js` is the shared engine: page layout, Three.js scene and camera, narrator (browser speech synthesis with captions), KaTeX maths rendered as native MathML with symbols linked to the scene, derivation stepper, quiz and progress tracking. It also has physics helpers: a Crank–Nicolson Schrödinger solver, complex wave-function ribbons and a Bloch sphere.
- `assets/station.css` is the shared look.
- `stations/NN-name/index.html` holds each station's content and simulation as one `QO.station({...})` call; `toolkit/N-name/index.html` does the same for the toolkit rooms (with `series:'toolkit'`).

No build step. Three.js r128 and KaTeX 0.16.9 load from cdnjs.

## Running it

- Serve the folder with `python3 -m http.server` and visit http://localhost:8000, or
- enable GitHub Pages (Settings → Pages → Deploy from branch → `main` / root).

Opening the files directly from disk works in most browsers, but a local server is more reliable.

## Notes

- Simulations use natural units (ħ = m = 1) where noted on each station.
- Narration uses the device's built-in voices, so it sounds different on each computer.
- The physics content should be reviewed by a lecturer before classroom use.
