# Matchwise

A student-focused resume analyzer with SQLite-backed local accounts, Netlify-hosted accounts, and free, practical skill-building suggestions.

## Run locally

1. Install Node.js 22.5 or newer.
2. In this folder, run `npm install`.
3. Run `npm start`.
4. Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

The server creates `data/matchwise.sqlite` automatically. Account emails are stored in that database. Passwords are protected with a unique salt and a one-way scrypt hash; readable passwords are never saved. Sessions use an HTTP-only cookie and are stored server-side. Resume files are read in memory for analysis and are not written to the database or disk.

The match score is a transparent estimate based on recognizable skills and keywords, not a hiring prediction. PDF, DOCX, TXT, and Markdown resumes are supported; scanned-image PDFs need OCR and are not supported.

## Deploy to Netlify

The Netlify site needs its serverless function as well as the static page. Deploy the project folder through a Git-connected Netlify site, or use the Netlify CLI; uploading only the HTML files will not provide registration, sign-in, or resume analysis. This analyzer uses its built-in skill matching logic and does not require an external AI/API key.

1. Install the project dependencies with `npm install`.
2. Link this folder to your Netlify site with `npx netlify login` and `npx netlify link`.
3. Deploy the built site and API with `npx netlify deploy --build --prod`.

`netlify.toml` builds the public site into `dist`, routes `/api/*` to the Netlify Function, and selects Node 22. The function stores account records and sessions in persistent Netlify Blobs; no database URL or extra secret is required. Passwords are protected with salted scrypt hashes, and resume contents are processed in memory and discarded after analysis. Redeploy after changing these files before testing the hosted sign-in page.

For local development, use the Express/SQLite setup above. For a public deployment outside Netlify, use HTTPS and a persistent database; the local SQLite server is not a suitable serverless deployment backend.

On static hosts such as GitHub Pages, pasted resume text and TXT/Markdown files are analyzed locally in the browser. PDF and DOCX uploads need the server backend and are supported by the Netlify deployment.

Run the backend and analyzer tests with `npm test`.
