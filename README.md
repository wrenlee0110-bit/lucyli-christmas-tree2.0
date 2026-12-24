# Christmas Tree 2.0 · Lucy

[Open the gift](https://christmas-tree-2-0-lucy.pages.dev/) · [Jump to the decorated tree](https://christmas-tree-2-0-lucy.pages.dev/?theme=green&view=tree&decorated)

Unwrap a glowing gift, draw a spiral of light and watch it grow into a Christmas tree. Make a heart with both hands to light up the greeting, then sweep your fingertips across the sky to let it snow.

[![green tree with Merry Christmas lettering and glowing hearts](docs/green.png)](https://christmas-tree-2-0-lucy.pages.dev/?theme=green&view=tree&decorated)

## Pick a color

Click any picture to open that tree. The carousel on the right shows all five colors. Tap a dot, swipe vertically or scroll over it to change the color of the scene and controls.

| Pink | Baby Blue |
| --- | --- |
| [![pink tree with Merry Christmas lettering and glowing hearts](docs/pink.png)](https://christmas-tree-2-0-lucy.pages.dev/?theme=pink&view=tree&decorated) | [![babyblue tree with Merry Christmas lettering and glowing hearts](docs/blue.png)](https://christmas-tree-2-0-lucy.pages.dev/?theme=babyblue&view=tree&decorated) |
| **Lavender** | **Silver White** |
| [![lavender tree with Merry Christmas lettering and glowing hearts](docs/purple.png)](https://christmas-tree-2-0-lucy.pages.dev/?theme=lavender&view=tree&decorated) | [![silver tree with Merry Christmas lettering and glowing hearts](docs/silver.png)](https://christmas-tree-2-0-lucy.pages.dev/?theme=silver&view=tree&decorated) |

## Play without a camera

Click the gift to begin. Open **Gesture Guide** and use the buttons to trace the light, release stardust, grow the tree, decorate it and light up the greeting. Move your pointer through the decorated branches to scatter the particles. Drag to rotate the tree. Pinch or scroll over the scene to zoom at any stage, starting with the gift.

## Play with your hands

Allow camera access when prompted. Keep your hands in view and try these gestures in order.

| Gesture | What happens |
| --- | --- |
| Close your left hand into a fist | Open the gift |
| Draw a circle with your right index finger | Trace the spiral |
| Open your left palm | Release stardust |
| Draw another circle or close your left fist | Grow the tree |
| Close your right fist | Hang the ornaments |
| Move your open right hand | Rotate the tree |
| Swipe to the right | Reveal “Merry Christmas” |
| Form a heart with both hands | Light up the greeting and hearts |
| Pinch your thumb and index finger near the top of the frame and move sideways | Sprinkle snow along your path |

Hand tracking runs in your browser with MediaPipe. The first load needs an internet connection to fetch the tracking model and runtime. Open **Recording** and turn **Camera** off to stop the camera and hand tracking. To play without camera access, decline the browser prompt.

## Gesture hints and recording

Each visit starts in English. Open **Gesture Guide** to switch to 中文 or back to English. On touchscreens, tap outside the panels to close one at a time. Gesture Guide closes first, followed by Recording on the next tap. The hint at the top follows the current step. You can keep the guide and **Recording** open together. Neither the panels nor the hints appear in the video.

Choose **Original** for the full scene with a camera inset, or **3:4** (1080 × 1440) or **9:16** (1080 × 1920) for the camera above the tree. Press **Record**, then **Pause** or **Resume** as needed. **Export** ends the recording.

With the camera visible, Export saves three silent clips with a shared ID. **Combined** uses the selected layout, **Camera** includes the full mirrored camera view, and **Tree** contains the scene alone. Turn the camera off before recording to save only the tree. Recording runs in the browser. If automatic downloads are blocked, use the individual links before starting a new recording. The format is MP4 or WebM depending on browser support.

## Run locally

Install Node.js 24 and Git, then run these commands in a terminal.

```sh
git clone https://github.com/wrenlee0110-bit/lucyli-christmas-tree2.0.git
cd lucyli-christmas-tree2.0
npm ci
npm run dev
```

Open the local URL printed by Vite. Camera controls require localhost or HTTPS.

## Publish your own copy

Run `npm run build` and use `npm run preview` to check the production build. Upload the contents of `dist/` to a static host such as Cloudflare Pages.

For GitHub Pages, select **GitHub Actions** under **Settings → Pages**, then run **Deploy Christmas Tree to GitHub Pages** from the **Actions** tab.
