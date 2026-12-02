# CareAnywhere React frontend

## Local development

Run `npm ci` and `npm start` in `backEnd/node`. Set `CARE_ANYWHERE_MONDODB_URL`, `JWT_SECRET` (at least 32 bytes of random data), and `OPENAI_API_KEY` in the backend environment. MongoDB must support transactions (MongoDB Atlas or a replica set). The database account must be able to create indexes and read and write the `CareAnywhere` database. The Node server listens on port 5000 by default.

In a second terminal, run `npm ci` and `npm run dev` in `frontEnd/react`. Vite forwards local Assistant requests to Node on port 5000. Camera, voice and automatic location access require HTTPS or localhost. Nearby Healthcare also supports choosing a location on the map.

Guests can chat and switch between temporary conversations until they refresh. Signed-in users' conversations and attachments are saved to their MongoDB account and can be opened, renamed, or deleted through Chat History.

## Add PDF reference books

Place text-based reference PDFs in `backEnd/node/src/data/books`. Use Node.js 22.13 or later. The backend discovers added, changed, and removed PDFs on the next book search and keeps the index in memory. The files need to be available to the backend on each deployment.

Node sends up to three matching excerpts across the local PDFs to OpenAI. Book references display the filename, PDF page, and line range in the extracted text. Use PDFs you have permission to use for this purpose.

## Production setup

- Build from `frontEnd/react` with `npm run build`. Serve the generated `dist` directory.
- Set `VITE_SERVER_URL` before building to the public HTTPS origin of the Node backend. Keep provider credentials in the Node environment.
- The Node backend allows `https://careanywhere.netlify.app` by default. For an additional frontend domain, set `CLIENT_URL` on the Node host to that frontend's HTTPS origin.
- Set `NODE_ENV=production` and the database and JWT variables on the Node host. Netlify and Render are separate sites, so production sessions use secure, partitioned cookies. Browsers that block these cookies may require hosting the frontend and API on the same site.
- Configure the frontend host to serve `index.html` for client-side routes such as `/nearby-healthcares`. On Netlify, the SPA rewrite has source `/*`, destination `/index.html`, and status `200`.
- Use HTTPS for both services. The Assistant is available to guests, and Node applies a per-IP rate limit. If you deploy behind a reverse proxy, verify how the host forwards client IPs and configure trusted proxies for that deployment.

The production frontend build and lint checks are available as `npm run build` and `npm run lint`.
