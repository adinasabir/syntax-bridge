SYNTAX BRIDGE - Netlify chatbot patch

Files in this patch:
1. netlify/functions/chat.ts
   Server-side Gemini endpoint. The Gemini API key is read from Netlify environment variables.
2. netlify.toml
   Builds the Vite site from dist, deploys Netlify Functions, and routes /api/chat to the function.
3. ChatbotPanel.tsx
   Updated frontend component. It still POSTs to /api/chat, but now reads the function's JSON response instead of expecting an SSE stream.

Apply:
- Copy netlify/ into the root of your project (merge folders if asked).
- Copy netlify.toml into the project root.
- Replace the existing ChatbotPanel.tsx with this updated file, keeping its original path under src/components (or wherever it currently lives).
- In Netlify Site configuration > Environment variables, add GEMINI_API_KEY with your real Gemini API key. Do not put the key in frontend code, index.html, or a committed .env file.
- Trigger a fresh deploy after applying these files.

The local Express server.ts can remain for local development. Netlify uses the function for the deployed /api/chat route.
