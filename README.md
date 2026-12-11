# Second Look

A daily photo quiz with ten rounds. Each round shows a real photograph and an AI image of the same subject. Pick which one was generated.

## Preview

Open `index.html` in a modern browser. All twenty images are bundled. For testing clipboard behavior, serve the folder on localhost or open the published HTTPS site.

## Publish on GitHub Pages

1. Unzip the release and upload its contents to the root of your repository's `main` branch. Keep `images/` next to `index.html`.
2. In **Settings → Pages**, under **Build and deployment**, choose **Deploy from a branch**.
3. Select **main** and **/(root)**, then save. Open the site URL shown there once GitHub has deployed it.

[GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Add pairs or schedule a puzzle

- Add both images to `images/`. In `photos.js`, give the pair a unique `id`, a `theme`, and `real` and `ai` image objects with a relative `src` and descriptive `alt`. Supply an answer-reveal `note` and the real photo's `source`.
- To curate a puzzle, add a UTC date in `YYYY-MM-DD` format to `SECOND_LOOK_DAYS` with exactly ten distinct pair IDs. Other dates draw ten pairs from the pool and shuffle the order. The side containing the AI image is assigned by date in both modes.
- The starter pool has ten pairs, so the same subjects recur in different orders and positions. Add more pairs for greater daily variety. Editing the pool can change unscheduled puzzles, so use date entries to keep selected days stable.
- Each puzzle resets at midnight UTC. Progress is saved in the current browser. This version uses a new save key for the paired format. Answers are visible in the page source because scoring runs in the browser.

## Photo credits

Wikimedia Commons photographs were resized and re-encoded for the site, and the cards may crop their display. The original license applies to each listed photograph.

| Asset | Photograph | Photographer | License |
| --- | --- | --- | --- |
| 11.jpg | [Landwasser Viaduct](https://commons.wikimedia.org/wiki/File:RhB_Ge_4-4_II_614_Glacier_Express_on_Landwasser_Viaduct.jpg) | Kabelleger / David Gubler | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 13.jpg | [Amsterdam Flower Market](https://commons.wikimedia.org/wiki/File:Amsterdam_Flower_Market_(26004514590).jpg) | Tobias Niepel | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| 16.jpg | [South Stack Lighthouse](https://commons.wikimedia.org/wiki/File:South_Stack_Lighthouse,_Holy_Island_(507274)_(32980523711).jpg) | Robert David Linsdell | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| 18.jpg | [Puffin Standing on Cliff Edge](https://commons.wikimedia.org/wiki/File:Puffin_Standing_on_Cliff_Edge.jpg) | Eric Kilby | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |

The alpine lake, ocean, granite cliffs, waterfall, night sky, and street café photographs are from [Unsplash](https://unsplash.com/license). A source link appears after each answer and in the final review. The other ten images were created with OpenAI image generation.

