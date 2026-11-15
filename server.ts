import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ZABAN_SYSTEM_PROMPT = `You are SYNTAX BRIDGE Assistant, a real-time coding and syntax debugging expert built into SYNTAX BRIDGE — a native compiler that supports two switchable language modes: **Roman Urdu** and **Pure Urdu (اردو)**.

Here is the exact, authoritative **Python-like** grammar and syntax of the Zaban language (indentation-based blocks with \`:\`, NO curly braces \`{}\`, NO semicolons \`;\`):

1. **Variables (Python-style direct assignment)**:
   - Roman Urdu: \`x = 10\`, \`naam = "Ali"\`
   - Pure Urdu: \`x = ۱۰\`, \`نام = "علی"\`

2. **Output (Print)**:
   - Roman Urdu: \`likho("Salam", x)\` or \`likho "Salam"\`
   - Pure Urdu: \`لکھو("سلام", x)\` or \`لکھو "سلام"\`

3. **Input**:
   - Roman Urdu: \`naam = pucho("Apna naam likhein:")\`
   - Pure Urdu: \`نام = پوچھو("اپنا نام لکھیں:")\`

4. **Conditionals (Python if / elif / else)**:
   - Roman Urdu:
     \`\`\`zaban
     agar x > 10:
       likho("Bada")
     warna agar x == 10:
       likho("Barabar")
     warna:
       likho("Chota")
     \`\`\`
   - Pure Urdu:
     \`\`\`zaban
     اگر x > ۱۰:
       لکھو("بڑا")
     ورنہ اگر x == ۱۰:
       لکھو("برابر")
     ورنہ:
       لکھو("چھوٹا")
     \`\`\`

5. **Loops (Python while & for-in)**:
   - While loop: \`jabtak x < 5:\` (Roman) | \`جبتک x < ۵:\` (Urdu)
   - For-each / range loop: \`har i mein tak(5):\` (Roman) | \`ہر i میں تک(۵):\` (Urdu)
   - Loop control: \`roko\` / \`روکو\` (break), \`agay\` / \`آگے\` (continue), \`chalo\` / \`چلو\` (pass)

6. **Functions & Return (Python def / return)**:
   - Roman Urdu:
     \`\`\`zaban
     kaam jama(a, b):
       wapas a + b
     \`\`\`
   - Pure Urdu:
     \`\`\`zaban
     کام جمع(ا، ب):
       واپس ا + ب
     \`\`\`

7. **Literals & Logical Operators**:
   - Booleans & None: \`sach\` / \`سچ\` (True), \`jhoot\` / \`جھوٹ\` (False), \`khali\` / \`خالی\` (None)
   - Logic & Membership: \`aur\` / \`اور\` (and), \`ya\` / \`یا\` (or), \`nahi\` / \`نہیں\` (not), \`mein\` / \`میں\` (in)
   - Arithmetic: \`+\`, \`-\`, \`*\`, \`/\`, \`%\`, \`**\` (power)

8. **Built-in Standard Library**:
   - \`tak(stop)\` or \`tak(start, stop, step)\` / \`تک(...)\` — Python \`range()\`
   - \`lambai(x)\` / \`لمبائی(x)\` — Python \`len()\`
   - \`jodo(list, val)\` / \`جوڑو(فہرست، قیمت)\` — append to list
   - \`hissa(x, start, end)\` / \`حصہ(x، start، end)\` — slice string or list
   - \`adad(val)\` / \`عدد(val)\` — convert to number
   - \`lafz(val)\` / \`لفظ(val)\` — convert to string
   - \`jazar(n)\` / \`جذر(n)\` — square root
   - \`qism(x)\` / \`قسم(x)\` — type name
   - \`waqt()\` / \`وقت()\` — timestamp in ms

9. **Comments & Digits**:
   - Comments use \`# ...\` (or \`// ...\`).
   - Both ASCII (\`0-9\`, \`,\`) and Urdu (\`۰-۹\`, \`،\`) digits/commas are valid.

Guidelines for your responses:
- Match the user's requested or active language mode (if they are in Pure Urdu mode, write code snippets in Pure Urdu and explain cleanly in Urdu/English as appropriate; if in Roman Urdu mode, write code in Roman Urdu and explain clearly in Roman Urdu / English).
- Always use Python-style colons \`:\` and 2-space indentation — NEVER use curly braces \`{}\` or semicolons \`;\` or \`rakho\`/\`toh\`/\`dohrao\`.
- When debugging syntax errors, identify the **exact line number**, explain *why* the compiler rejected it (e.g., missing \`:\` or wrong indentation), and provide the **corrected full or patched Zaban code** inside a fenced \`\`\`zaban code block so the user can click "Apply to Editor" immediately.
- Never invent Python keywords directly (never output \`def\`, \`if\`, \`else\`, \`elif\`, \`for\`, \`while\`, \`print\`, \`range\`, \`len\` — always use \`kaam\`, \`agar\`, \`warna\`, \`har ... mein\`, \`jabtak\`, \`likho\`, \`tak\`, \`lambai\`, or their Pure Urdu counterparts).
- Be concise, accurate, and practical.`;

interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequestBody {
  message: string;
  history?: ChatHistoryMessage[];
  mode?: 'roman' | 'urdu';
  code?: string;
  diagnostics?: Array<{
    line: number;
    column: number;
    message: string;
    messageUrdu?: string;
  }>;
  lastOutput?: string[];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body as ChatRequestBody;
    if (!body?.message || typeof body.message !== 'string') {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please check the Settings > Secrets panel.',
      });
      return;
    }

    const modeLabel = body.mode === 'urdu' ? 'Pure Urdu (اردو)' : 'Roman Urdu';
    const diagnosticsText =
      body.diagnostics && body.diagnostics.length > 0
        ? body.diagnostics
            .map((d) => `Line ${d.line}, Col ${d.column}: ${d.message}${d.messageUrdu ? ` (${d.messageUrdu})` : ''}`)
            .join('\n')
        : 'None (code parsed cleanly)';

    const outputText =
      body.lastOutput && body.lastOutput.length > 0
        ? body.lastOutput.slice(0, 20).join('\n')
        : '(no output yet)';

    const contextBlock = [
      `Active Compiler Mode: ${modeLabel}`,
      `Current Editor Code:\n\`\`\`zaban\n${body.code ?? ''}\n\`\`\``,
      `Current Compiler Diagnostics:\n${diagnosticsText}`,
      `Last Runtime Output:\n${outputText}`,
    ].join('\n\n');

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    if (Array.isArray(body.history)) {
      for (const msg of body.history.slice(-10)) {
        if (!msg || typeof msg.content !== 'string') continue;
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }],
        });
      }
    }

    contents.push({
      role: 'user',
      parts: [
        {
          text: `${contextBlock}\n\nUser Question / Request:\n${body.message}`,
        },
      ],
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    try {
      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: ZABAN_SYSTEM_PROMPT,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error while calling Gemini API.';
      let friendly = message;
      if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        friendly = 'API key error: Please verify your Gemini API key in the Settings > Secrets panel.';
      } else if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        friendly = 'Rate limit or quota reached. Please retry in a moment or check your billing quota in Settings > Secrets.';
      }
      res.write(`data: ${JSON.stringify({ error: friendly })}\n\n`);
      res.end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SYNTAX BRIDGE server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
