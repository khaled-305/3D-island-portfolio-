# Portfolio scene

## Mountain sunrise

I generated the mountain background with the built-in imagegen tool, then encoded two WebP sizes for the website. The full version is `public/dawn.webp` (1672 × 941) and the phone version is `public/dawn-mobile.webp` (1140 × 642). The preload in `index.html` and the CSS in `src/pages/home.css` switch at 720 pixels.

The final prompt was

> Create ONLY a landscape BACKGROUND plate, an epic atmospheric wide 16:9 aerial vista from an original adventure movie at the break of dawn. NO foreground subjects, no text, no UI, no logo. Viewed from a high aircraft above an incredible expanse of voluptuous rolling storm clouds and a vast valley of distant rugged mountains. Overwhelming cinematic sense of scale, danger and discovery. On the LEFT third, dark moody midnight petrol-blue sky with sculptural shaded storm clouds and soft silhouettes of jagged forested peaks emerging from mist, mostly shadow, low contrast, quiet for later addition of a title. In the middle a dazzling break in the storm: small intense low golden sun just above a faraway blue horizon at x=49% y=39%, softly lit golden mist, radiant amber god rays cutting diagonally down into the valley. A tremendous, sweeping bank of puffy cumulus with gorgeous sunlit molten orange and warm peach edges rising at the extreme RIGHT, with a lighter luminous patch of clear turquoise blue sky breaking through in the upper center-right. The lower quarter opens onto multiple atmospheric layers of misty blue peaks, intricate distant cliffs above a sea of clouds and a winding ribbon of glinting bright gold river far, far below. Foreground dark navy silhouetted crags and wispy vapor at the two extreme bottom corners, low. Plenty of breathing room / glowing mist for a 3D subject that will be added separately in front of the middle-right. Highly refined hyper-realistic volumetric light, powerful teal shadows against warm honey-orange sunshine, gorgeous hand-painted cinematic detail, epic IMAX adventure feature film visual effects quality. No buildings, no aircraft, no people, no birds, no floating objects, no floating islands, no stars, absolutely no text, no letterbox bars. Wide landscape.

## Opening frame

The first frame is a transparent render from `src/components/IslandExplorer.jsx`. The plane, birds, water, windmill and courtyard all share one Three.js camera. The opening pose catches the retriever in midair. The footer credits the source model.

- `public/island-poster.webp` is the 1320 × 1050 render. The phone version is `public/island-pocket.webp` at 660 × 525.
- To refresh these images, enable reduced motion, open the project map and close it after the model appears. Capture the paused canvas against transparency with the sky, text and controls hidden. Keep the 88∶70 aspect ratio so the camera matches when rendering starts.
- `public/island-surfaces-mobile.webp` is a 640 × 640 copy of the existing texture atlas for smaller screens.
- `public/portfolio-preview.jpg` is the 1200 × 630 social image. It shows the paused homepage with only the name, role, background and island visible.
