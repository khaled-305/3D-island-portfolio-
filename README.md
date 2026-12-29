# Chikeziem Nwadinobi

![Chikeziem Nwadinobi, Senior Software Engineer and Technical Lead](public/portfolio-preview.jpg)

This portfolio collects my work on backend performance, AI-assisted code review and hospital management APIs. Read the [case studies](src/constants/index.js), browse [my GitHub projects](https://github.com/khaled-305?tab=repositories) or [view my CV](public/Chikeziem-Nwadinobi-CV.pdf).

## Exploring the island

The camera moves automatically as a biplane circles the village. Visitors can pause the scene. Sound starts only when requested.

Select **Project map** or drag the island to see the case studies. Turn it with a swipe, the arrow buttons or the left and right arrow keys. Each smaller island links to a case study. Press Escape to close the map.

## How it works

- The first frame is a responsive WebP render. The [live 3D scene](src/components/IslandExplorer.jsx) loads automatically and takes over from the same camera angle. The text, links and CV work independently of WebGL.
- The [biplane](src/components/Flight.jsx) banks along a closed flight path. [Six gulls](src/models/Bird.jsx) fly in two groups. They share the scene with the terrain so buildings and trees can hide them as they pass.
- The [windmill](src/models/Windmill.jsx) turns above the garden bridge. In the [courtyard](src/models/CourtyardPlay.jsx), the ball follows the thrower’s hand, flies to the retriever’s mouth and returns on a second throw. The actors and their contact shadows share three draw calls.
- The [waterfall](src/models/islandWater.js) uses one mesh for the current, jets, droplets and mist. [Instanced vegetation](src/models/islandSurface.js) and [village details](src/models/islandVillage.js) share the island’s cached shadows.
- Rendering stops offscreen and in hidden tabs. Reduced motion and data saver start with the still frame. The play control starts animation on request. Without WebGL, visitors can browse every case study below the scene.

## Local development

Use Node.js 26 and npm.

```sh
npm ci
npm run dev
```

Run `npm run lint` and `npm run build` to check the source and build the production site. Use `npm run preview` to serve the resulting `dist` directory.

The [illustration notes](docs/illustrations.md) describe the scenic artwork and the social preview. The [footer](src/components/Footer.jsx) credits the original island and fox models.
