# For Mum, with love

Run from this folder with npm ci, then npm run dev. Use npm run build to create the production site in dist.

The home page opens the 3D island and requires WebGL 2. The earlier gift and 2D pages remain in the source without public navigation.

Drag to orbit, scroll or pinch to zoom, and walk with A/D or the arrows. Use Boat to take the girl onto the pond, switch direction with the arrows and choose Return to land. Jump takes her to the spring pad. Tap Temple to ring the bell or Cake to make a wish. On a small screen, More reveals the other activities.

Edit src/story.ts for chapter text and the family cast. The music loop uses the piano, guitar and sitar photos in public/instruments. Browsers that restrict autoplay start the music on the first interaction.

## GitHub Pages

In the GitHub repository, select GitHub Actions under Settings > Pages > Source.
Push to main or run the Deploy birthday site workflow from the Actions tab.
The workflow uses the Pages base path and publishes dist.
