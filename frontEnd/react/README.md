# CareAnywhere React frontend

## Local development

Run `npm ci` and `npm start` in `backEnd/node`. Set `OPENAI_API_KEY` in the backend environment for chat. The Node server listens on port 5000 by default.

In a second terminal, run `npm ci` and `npm run dev` in `frontEnd/react`. Vite forwards local Assistant requests to Node on port 5000. Camera, voice and automatic location access require HTTPS or localhost. Nearby Healthcare also supports choosing a location on the map.

## Index the Assistant's reference book

Keep `Medical_book.pdf` in `backEnd/node/src/data`. Run the backend with Node.js 22.13 or later. The first book search after startup builds the index in memory. Restart the backend after replacing the PDF.

Node searches the local index and sends up to three matching excerpts to OpenAI with the request. Book references show the PDF page and the passage's line range within the extracted text on that page. The reference is an older volume with limited topic coverage.

## Production setup

- Build from `frontEnd/react` with `npm run build`. Serve the generated `dist` directory.
- Set `VITE_SERVER_URL` before building to the public HTTPS origin of the Node backend. Keep provider credentials in the Node environment.
- The Node backend allows `https://careanywhere.netlify.app` by default. For an additional frontend domain, set `CLIENT_URL` on the Node host to that frontend's HTTPS origin.
- Configure the frontend host to serve `index.html` for client-side routes such as `/nearby-healthcares`. On Netlify, the SPA rewrite has source `/*`, destination `/index.html`, and status `200`.
- Use HTTPS for both services. The Assistant is available to guests, and Node applies a per-IP rate limit. If you deploy behind a reverse proxy, verify how the host forwards client IPs and configure trusted proxies for that deployment.

The production frontend build and lint checks are available as `npm run build` and `npm run lint`.
