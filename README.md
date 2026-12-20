# Christmas Tree 2.0 · Lucy

[Open the gift](https://christmas-tree-2-0-lucy.pages.dev/) · [Jump to the decorated tree](https://christmas-tree-2-0-lucy.pages.dev/?theme=green&view=tree&decorated)

Unwrap a glowing gift, draw a spiral of light and watch it grow into a Christmas tree. Make a heart with both hands to light up the greeting, then sweep your fingertips across the sky to let it snow.

[![green tree with Merry Christmas lettering and glowing hearts](docs/green.png)](https://christmas-tree-2-0-lucy.pages.dev/?theme=green&view=tree&decorated)

## Pick a color

Click any picture to open that tree. You can switch colors at any time using the dots on the right.

| Pink | Baby Blue |
| --- | --- |
| [![pink tree with Merry Christmas lettering and glowing hearts](docs/pink.png)](https://christmas-tree-2-0-lucy.pages.dev/?theme=pink&view=tree&decorated) | [![babyblue tree with Merry Christmas lettering and glowing hearts](docs/blue.png)](https://christmas-tree-2-0-lucy.pages.dev/?theme=babyblue&view=tree&decorated) |
| **Lavender** | **Silver White** |
| [![lavender tree with Merry Christmas lettering and glowing hearts](docs/purple.png)](https://christmas-tree-2-0-lucy.pages.dev/?theme=lavender&view=tree&decorated) | [![silver tree with Merry Christmas lettering and glowing hearts](docs/silver.png)](https://christmas-tree-2-0-lucy.pages.dev/?theme=silver&view=tree&decorated) |

## Play without a camera

Click the gift to begin. Open **Gesture Guide** and use the buttons to trace the light, release stardust, grow the tree, decorate it and light up the greeting. Move your pointer through the decorated branches to scatter the particles. Drag to rotate the tree and scroll to zoom.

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

Hand tracking runs in your browser with MediaPipe. The first load needs an internet connection to fetch the tracking model and runtime. **Camera** toggles the preview. To play without camera access, decline the browser prompt.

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

## Credits

The particle tree draws inspiration from [ZekangLi-Zico/Christmas-Tree](https://github.com/ZekangLi-Zico/Christmas-Tree).
