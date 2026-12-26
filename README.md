# Stillwater

Stillwater turns a photo into a painting you can watch and follow, one brushstroke at a time. Choose a guided Bob Ross landscape study or open a photo from your device. Follow the brush as it mixes paint, lays in large shapes and turns onto its edge for branches, foam and other fine details.

![Stillwater showing the painting plan, a partially painted Quiet Pond, the reference and the wooden palette](studio.png)

## From photo to painting

These three uploads were painted locally in Stillwater. Each result is the canvas saved at the end of all five stages. Select any image to open the full-size file. A fresh run varies the paint mix and brushwork.

| Original photo | Stillwater painting |
| :---: | :---: |
| [![Black-and-white portrait by a waterfront railing](examples/pexels-dnrgs-24038237.jpg)](examples/pexels-dnrgs-24038237.jpg) | [![Stillwater painting of the black-and-white portrait by a waterfront railing](examples/24038237-painting.png)](examples/24038237-painting.png) |
| [![Profile against a teal night sky and city lights](examples/pexels-h-i-nguy-n-1627264-8024774.jpg)](examples/pexels-h-i-nguy-n-1627264-8024774.jpg) | [![Stillwater painting of the profile against a teal night sky and city lights](examples/8024774-painting.png)](examples/8024774-painting.png) |
| [![Night portrait framed by illuminated buildings](examples/pexels-nguy-n-thanh-nhan-715221458-26522388.jpg)](examples/pexels-nguy-n-thanh-nhan-715221458-26522388.jpg) | [![Stillwater painting of the night portrait framed by illuminated buildings](examples/26522388-painting.png)](examples/26522388-painting.png) |

The original photos come from Pexels. See the [waterfront portrait](https://www.pexels.com/photo/24038237/), [profile at night](https://www.pexels.com/photo/8024774/) and [street portrait](https://www.pexels.com/photo/26522388/).

## Run it

1. Download or clone the repository. If you downloaded a ZIP, extract it first.
2. Open [index.html](index.html) in a current browser with WebGL 2 enabled. Chrome is tested. The app needs no build step, account, API key or package installation.
3. Choose a guided study or select **Upload photo**. Analysis begins only after selection. A guided study opens with a paused preview. Select **Play** to start on blank canvas. Uploaded photos start playing automatically.

![Opening gallery with three guided studies and a photo upload button](examples/gallery.png)

For an existing local web server that serves this folder as **stillwater** on port 88, open [localhost:88/stillwater/](http://localhost:88/stillwater/). For a separate local preview, run the following from the repository root with Python 3 installed, then open [localhost:8000](http://localhost:8000/).

~~~sh
python -m http.server 8000 --bind 127.0.0.1
~~~

All scripts, sample images and brush resources are bundled. The app processes uploaded images in the browser tab. The credit links open Gallerix when selected. The background worker reports its current task and region counts as it plans. Uploads reuse cached p5.brush textures. Guided studies also generate custom curves, which can take longer on slower graphics hardware. If WebGL 2 is unavailable, check hardware acceleration and reload.

## Paint along

| Control | What it does |
| --- | --- |
| Reference arrows | Switch between the three guided studies. |
| Upload photo | Start a five-stage study from an image on your device. |
| Painting plan | Select a step to jump to its beginning. The active instruction stays in place until the next step. |
| Pause after each step | Stop at each boundary to try the technique yourself. Press Play to continue. |
| Play, pause and timeline | Watch or scrub through the same painting. Space toggles playback when the page has focus. |
| Speed | Try 1× to follow the brush or 20× for an overview. High speeds can skip brush positions while retaining the paint marks. |
| Restart | Begin a new variation with a fresh mixing and brush seed. |
| Save painting | Download the current canvas as a PNG without the controls or animated brush. |

### Follow an uploaded photo

Select a shape in the desktop painting plan to jump to its first stroke. In the waterfront example, the brush establishes the skyline and buildings, adds the figure and railing, then fills gaps and places highlights.

![The waterfront portrait during step four, with the object list, reference and paint palette visible](examples/object-plan.png)

## Three guided studies

Each study has **27 steps in four stages**. The plans are specific to these compositions. Follow the rows from left to right to see how the same amount of playback time reveals different features.

![Quiet Pond, Mt by the Sea and Misty Waterfall at 10, 25, 50, 75 and 100 percent of playback](progress.png)

- [Quiet Pond](https://gallerix.org/storeroom/1972648217/N/648787926/) starts with the meadow beneath the pond. Trace the shoreline, pull the trunks upward and add the smaller branches.
- [Mt by the Sea](https://gallerix.org/storeroom/1972648217/N/1583800376/) builds a violet ridge and broken snow faces before adding the headland, curling waves and white spray.
- [Misty Waterfall](https://gallerix.org/storeroom/1972648217/N/211759891/) places dark ledges over a river. Brush down through the channel, then turn sideways for the pool ripples.

![The three references and their four painting stages](study.png)

## How the painting works

1. **Analyze the reference.** [planner.js](planner.js) samples the longest edge at 320 pixels for guided studies and 400 pixels for uploads. It uses local color changes to estimate stroke directions and tests corrections on a hidden simulation. Smooth areas can keep their first strokes while sharper edges receive more work. The three examples also use authored paths and feature positions in the planner and [lessons.js](lessons.js).
2. **Plan the paint loads.** [pigment.js](pigment.js) groups similar colors within a lesson. A load has a fixed mix of up to four pigments. Wide and long strokes use more paint. When the brush needs a different color or runs low, it returns to the palette.
3. **Turn one flat brush.** [brush-model.js](brush-model.js) projects a fixed handle, ferrule and bristle tip. Wrist rotation and contact pressure determine the footprint. A steady pull can keep the face flat, while curved sweeps follow the bend and roll onto an edge as the brush lifts. The visible tool and the deposited paint use the same motion. Broad areas require overlapping sweeps. A fine line uses the edge of the same brush.
4. **Lay down paint.** [media.js](media.js) renders local [p5.brush](https://github.com/acamposuribe/p5.brush) textures. It clips the paint to the area reached by the bristles, lets the underlying color show through and carries a trace of it along the stroke. A depleted brush leaves broken streaks.
5. **Replay the plan.** [studio.js](studio.js) coordinates the brush, palette, instructions and playback clock. Cached marks keep a run repeatable when seeking. The visible painting is assembled from strokes. The reference is never faded into the canvas.

### Current limitations

Uploads follow **Light and color → Background shapes → Foreground objects → Missing details → Shadows and light**. The first upload loads the bundled PP-MobileSeg model in the worker. [objects.js](objects.js) separates connected regions, merges small fragments into adjacent masks and orders up to twelve major shapes using their category and position. Select a shape in the desktop guide to jump to its first brushstroke. Shape boundaries guide the direction and reach of each pull. The bristles can overlap an edge.

Touching objects can merge. The model may mislabel unfamiliar subjects or divide one object into several pieces. If inference is unavailable, the planner uses its earlier color-based regions. After the first three layers, [photo.js](photo.js) rehearses the loaded brush on a hidden canvas. It compares the result with the photo, fits strokes inside missing shapes and estimates how much nearby paint each stroke would disturb. It rehearses those strokes before choosing the smaller accents. Steps four and five use up to 40% and 21% of the first three steps’ combined stroke count, rounded up. Playback time also depends on brush travel and palette visits. The finishing strokes use color and contrast and can miss facial features or lettering. Restart varies the paint and brushwork while keeping the same planned paths. The paint model approximates wet color pickup and thinning without simulating fluid dynamics or drying time. Fine details are limited by the reference and the analysis resolution. A square guided study exports at 1280 × 1280 pixels and a square upload at 1600 × 1600 pixels.

## Development and tests

The local server uses [analysis-worker.js](analysis-worker.js) directly. Run `node bundle-worker.cjs` after editing the worker or its imports to refresh the packaged copy for opening index.html directly. Run `node bake-tips.cjs` with Chrome and the test dependencies installed to regenerate the shared p5.brush textures if the brush definitions change.

Run `node build-scene.cjs` after changing the ONNX runtime to regenerate the offline model bundle. It verifies the local model checksum. Node.js and npm are needed for rebuilding and tests. Browser tests use an installed copy of Google Chrome.

~~~sh
npm ci
npm test
~~~

The default test opens the local HTML file. To run the suite against the existing server in PowerShell, use:

~~~powershell
$env:STUDIO_URL = 'http://localhost:88/stillwater/'
npm test
~~~

The suite checks the lesson order, brush scale, paint loads, pause boundaries, seeking, PNG download, photo upload and mobile layout. It blocks external browser requests and regenerates the screenshots. Fresh runs vary, so review image changes before committing. See [the painting study guide](skills/painting-study/SKILL.md) for visual checks.

## Credits

The [PP-MobileSeg ADE20K export](https://huggingface.co/srom5/pp-mobileseg-base-ade20k-onnx) by srom5 is based on [PaddleSeg](https://github.com/PaddlePaddle/PaddleSeg) ([Apache 2.0](vendor/scene/LICENSE.txt)). ADE20K label names are adapted from TensorFlow.js Models DeepLab 0.2.2. [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) is bundled with its [license](vendor/scene/ONNX-LICENSE.txt) and [third-party notices](vendor/scene/ONNX-NOTICES.txt).

The standalone [p5.brush 3.3.2](vendor/brush.js) distribution by Alejandro Campos Uribe is included under its [MIT license](vendor/p5.brush-LICENSE.md). The three 150-pixel Bob Ross reference previews come from the [Gallerix collection](https://gallerix.org/storeroom/1972648217/). Rights to the artwork remain with the respective rights holders.
