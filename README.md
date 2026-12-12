# For Mum, with love

Run from this folder with npm ci, then npm run dev. Use npm run build to create the production site in dist.

Edit src/birthday.ts to customize the letter, photo captions and story, and Open when notes.

Put an MP3 in public/audio and set voice.file to a path like audio/mum.mp3. Set voice.words to the recording transcript. When the file is blank, the page can read the sample message aloud using the browser's voice.

Put the photos in public/photos. Set each photo's file to a path like photos/then.jpg and supply its alt text. Blank slots display decorative placeholders.

## GitHub Pages

In the GitHub repository, select GitHub Actions under Settings > Pages > Source.
Push to main or run the Deploy birthday site workflow from the Actions tab.
The workflow uses the Pages base path and publishes dist.
