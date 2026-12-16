/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import http from 'node:http';
import type { IncomingMessage } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
  Type,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_ISLAND_IDS = new Set(['studio', 'gallery', 'library', 'signal']);
const VALID_SECTION_IDS = new Set([
  'tentang',
  'teknologi',
  'pendidikan',
  'proyek',
  'sertifikat',
  'kontak',
]);

const GEMINI_KEY = process.env.GEMINI_API_KEY?.trim();
const HAS_VALID_KEY = Boolean(GEMINI_KEY && GEMINI_KEY !== 'MY_GEMINI_API_KEY');

const ai = HAS_VALID_KEY
  ? new GoogleGenAI({
      apiKey: GEMINI_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// Dedicated module-scope Live API client on v1beta (required for BidiGenerateContent)
const liveAi = HAS_VALID_KEY
  ? new GoogleGenAI({
      apiKey: GEMINI_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface PortfolioContextPayload {
  siteTitle?: string;
  ownerName?: string;
  tagline?: string;
  about?: {
    fullName?: string;
    headline?: string;
    bio?: string;
    cvUrl?: string;
    clients?: string[];
    processSteps?: Array<{
      stepNumber?: number;
      title?: string;
      description?: string;
    }>;
    socialLinks?: Record<string, string | undefined>;
  };
  technologies?: Array<{
    name?: string;
    category?: string;
    level?: string;
    summary?: string;
  }>;
  education?: Array<{
    institution?: string;
    degree?: string;
    fieldOfStudy?: string;
    startYear?: string;
    endYear?: string;
    location?: string;
    highlights?: string;
  }>;
  certificates?: Array<{
    title?: string;
    issuer?: string;
    issueDate?: string;
    credentialId?: string;
    category?: string;
  }>;
  projects?: Array<{
    title?: string;
    category?: string;
    year?: number;
    client?: string;
    summary?: string;
    description?: string;
  }>;
  articles?: Array<{
    title?: string;
    summary?: string;
    content?: string;
    tags?: string[];
    readTimeMinutes?: number;
    publishedAt?: string;
  }>;
}

function sanitizeContext(ctx: PortfolioContextPayload | undefined): string {
  if (!ctx || typeof ctx !== 'object') {
    return 'No portfolio context provided.';
  }

  const safeData = {
    siteTitle: String(ctx.siteTitle || 'Ocean Archipelagos').slice(0, 120),
    ownerName: String(ctx.ownerName || 'Portfolio Owner').slice(0, 120),
    tagline: String(ctx.tagline || '').slice(0, 240),
    islands: {
      studio: 'Studio Atoll — About Me, biography, tech stack summary, education, creative process steps, client roster, and CV export.',
      gallery: 'Gallery Arch — Curated creative works, spatial 3D projects, and case studies.',
      library: 'Library Beacon — Technical essays, articles, and design notes.',
      signal: 'Signal Station — Contact form, email, and social channels.',
    },
    classicSections: {
      tentang: 'Tentang / About — Owner biography, headline, creative methodology, and selected clients.',
      teknologi: 'Teknologi / Technologies — Categorized technical stack and engineering tools.',
      pendidikan: 'Pendidikan / Education — Academic degrees, coursework, and specialized residencies.',
      proyek: 'Proyek / Projects — Portfolio case studies and interactive deliverables.',
      sertifikat: 'Sertifikat / Certificates — Verified credentials and cloud/AI/3D certifications.',
      kontak: 'Kontak / Contact — Direct inquiry form, email, and social channels.',
    },
    about: ctx.about
      ? {
          fullName: String(ctx.about.fullName || '').slice(0, 120),
          headline: String(ctx.about.headline || '').slice(0, 300),
          bio: String(ctx.about.bio || '').slice(0, 3000),
          cvUrl: String(ctx.about.cvUrl || '').slice(0, 300),
          clients: Array.isArray(ctx.about.clients)
            ? ctx.about.clients.slice(0, 30).map((c) => String(c).slice(0, 100))
            : [],
          processSteps: Array.isArray(ctx.about.processSteps)
            ? ctx.about.processSteps.slice(0, 12).map((s) => ({
                stepNumber: Number(s.stepNumber) || 0,
                title: String(s.title || '').slice(0, 120),
                description: String(s.description || '').slice(0, 500),
              }))
            : [],
          socialLinks: ctx.about.socialLinks || {},
        }
      : null,
    technologies: Array.isArray(ctx.technologies)
      ? ctx.technologies.slice(0, 40).map((t) => ({
          name: String(t.name || '').slice(0, 100),
          category: String(t.category || '').slice(0, 80),
          level: String(t.level || '').slice(0, 40),
          summary: String(t.summary || '').slice(0, 300),
        }))
      : [],
    education: Array.isArray(ctx.education)
      ? ctx.education.slice(0, 20).map((e) => ({
          institution: String(e.institution || '').slice(0, 160),
          degree: String(e.degree || '').slice(0, 160),
          fieldOfStudy: String(e.fieldOfStudy || '').slice(0, 160),
          years: `${String(e.startYear || '').slice(0, 16)} - ${String(e.endYear || '').slice(0, 24)}`,
          location: String(e.location || '').slice(0, 100),
          highlights: String(e.highlights || '').slice(0, 600),
        }))
      : [],
    certificates: Array.isArray(ctx.certificates)
      ? ctx.certificates.slice(0, 30).map((c) => ({
          title: String(c.title || '').slice(0, 160),
          issuer: String(c.issuer || '').slice(0, 120),
          issueDate: String(c.issueDate || '').slice(0, 40),
          credentialId: String(c.credentialId || '').slice(0, 100),
          category: String(c.category || '').slice(0, 60),
        }))
      : [],
    publishedProjects: Array.isArray(ctx.projects)
      ? ctx.projects.slice(0, 30).map((p) => ({
          title: String(p.title || '').slice(0, 160),
          category: String(p.category || '').slice(0, 80),
          year: Number(p.year) || undefined,
          client: String(p.client || '').slice(0, 120),
          summary: String(p.summary || '').slice(0, 400),
          description: String(p.description || '').slice(0, 1800),
        }))
      : [],
    publishedArticles: Array.isArray(ctx.articles)
      ? ctx.articles.slice(0, 30).map((a) => ({
          title: String(a.title || '').slice(0, 180),
          publishedAt: String(a.publishedAt || '').slice(0, 40),
          readTimeMinutes: Number(a.readTimeMinutes) || 4,
          tags: Array.isArray(a.tags) ? a.tags.slice(0, 10) : [],
          summary: String(a.summary || '').slice(0, 400),
          contentExcerpt: String(a.content || '').slice(0, 1800),
        }))
      : [],
  };

  return JSON.stringify(safeData, null, 2);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  // Upgrade HTTP -> WebSocket strictly for /api/live-translate
  server.on('upgrade', (request: IncomingMessage, socket, head) => {
    try {
      const reqUrl = new URL(
        request.url || '/',
        `http://${request.headers.host || 'localhost'}`
      );
      if (reqUrl.pathname === '/api/live-translate') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  // Live Speech-to-Speech Translation WebSocket Bridge (gemini-4-live-translate)
  wss.on('connection', async (clientWs: WebSocket, request: IncomingMessage) => {
    if (!liveAi) {
      clientWs.send(
        JSON.stringify({
          error: 'Gemini API key is not configured on the server.',
        })
      );
      clientWs.close();
      return;
    }

    const reqUrl = new URL(
      request.url || '/',
      `http://${request.headers.host || 'localhost'}`
    );
    const rawTarget = (reqUrl.searchParams.get('target') || 'en').trim();
    const targetLanguageCode = /^[a-zA-Z0-9-]{2,16}$/.test(rawTarget)
      ? rawTarget
      : 'en';
    const rawVoice = (reqUrl.searchParams.get('voice') || '').trim();
    const voiceName = /^[a-zA-Z0-9_-]{2,40}$/.test(rawVoice) ? rawVoice : '';

    let isClosed = false;
    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    const pendingAudioChunks: string[] = [];

    const closeSafe = () => {
      if (isClosed) return;
      isClosed = true;
      try {
        liveSession?.close();
      } catch {
        // ignore close errors
      }
      if (
        clientWs.readyState === WebSocket.OPEN ||
        clientWs.readyState === WebSocket.CONNECTING
      ) {
        clientWs.close();
      }
    };

    clientWs.on('close', () => {
      closeSafe();
    });

    clientWs.on('message', (rawData) => {
      if (isClosed) return;
      try {
        const parsed = JSON.parse(rawData.toString()) as { audio?: string };
        if (!parsed?.audio || typeof parsed.audio !== 'string') return;
        if (liveSession) {
          liveSession.sendRealtimeInput({
            audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (pendingAudioChunks.length < 25) {
          pendingAudioChunks.push(parsed.audio);
        }
      } catch {
        // ignore malformed frames
      }
    });

    try {
      const configPayload: Record<string, unknown> = {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        translationConfig: {
          targetLanguageCode,
          echoTargetLanguage: false,
        },
      };

      if (voiceName) {
        configPayload.speechConfig = {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        };
      }

      liveSession = await liveAi.live.connect({
        model: 'gemini-4-live-translate',
        config: configPayload,
        callbacks: {
          onopen: () => {
            if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ ready: true, targetLanguageCode }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (isClosed || clientWs.readyState !== WebSocket.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ inputTranscript: content.inputTranscription.text })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ outputTranscript: content.outputTranscription.text })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ turnComplete: true }));
            }
          },
          onerror: (err: unknown) => {
            const msg = err instanceof Error ? err.message : 'Live translation stream error.';
            console.error('Live Translate session error:', msg);
            if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ error: msg }));
            }
          },
          onclose: () => {
            closeSafe();
          },
        },
      });

      if (isClosed) {
        liveSession.close();
        return;
      }

      // Flush buffered audio frames if any arrived while handshake finished
      while (pendingAudioChunks.length > 0 && !isClosed) {
        const chunk = pendingAudioChunks.shift();
        if (chunk) {
          liveSession.sendRealtimeInput({
            audio: { data: chunk, mimeType: 'audio/pcm;rate=16000' },
          });
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to initialize Gemini Live Translation session.';
      console.error('Live Translate connect failed:', msg);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ error: msg }));
      }
      closeSafe();
    }
  });

  // Health route
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', hasGeminiKey: Boolean(ai && liveAi) });
  });

  // Bilingual AI Portfolio Assistant endpoint
  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    if (!ai) {
      res.status(500).json({
        error: 'Gemini API key is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      message?: unknown;
      history?: unknown;
      uiLanguage?: unknown;
      viewMode?: unknown;
      portfolioContext?: PortfolioContextPayload;
    };

    const userMessage = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!userMessage) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }
    if (userMessage.length > 2000) {
      res.status(400).json({ error: 'Message exceeds maximum length of 2000 characters.' });
      return;
    }

    const uiLanguage = body?.uiLanguage === 'en' ? 'en' : 'id';
    const rawHistory = Array.isArray(body?.history) ? body.history.slice(-10) : [];
    const formattedHistory = rawHistory
      .filter(
        (item): item is ChatHistoryTurn =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as ChatHistoryTurn).role === 'user' ||
            (item as ChatHistoryTurn).role === 'assistant') &&
          typeof (item as ChatHistoryTurn).text === 'string'
      )
      .map((item) => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: item.text.slice(0, 1500) }],
      }));

    const contextSnapshot = sanitizeContext(body?.portfolioContext);

    const systemInstruction = `You are the Portfolio Concierge, a warm, knowledgeable bilingual (Indonesian & English) guide for this dual-mode portfolio (Classic 2D Editorial Portfolio and Interactive 3D Ocean Sailing Archipelago).

Current visitor UI language preference: ${uiLanguage === 'id' ? 'Indonesian (Bahasa Indonesia)' : 'English'}.

Rules:
1. Language Mirroring: Reply in the primary language of the visitor's latest message (Indonesian if they write in Indonesian, English if they write in English). If language is ambiguous, use the visitor's current UI language (${uiLanguage}).
2. Grounded Truth: Answer questions accurately using ONLY the live portfolio data provided below (About, Technologies, Education, Projects, Certificates, Journal Articles, Contact). Never fabricate projects, degrees, certificates, metrics, emails, or skills not present in the data.
3. Missing Details: If a visitor asks about something not covered in the portfolio data, state clearly and politely that it is not listed, and invite them to use the Kontak / Signal section to message the owner.
4. Formatting & Conciseness: Keep answers clear, well-structured, and scannable (2-5 short sentences or concise bullet points). Do not wrap JSON or markdown code fences inside the reply text.
5. Navigation Recommendations:
   - Populate "suggestedSections" with 0 to 3 relevant section IDs from ["tentang", "teknologi", "pendidikan", "proyek", "sertifikat", "kontak"] for Classic UI scrolling.
   - Populate "suggestedIslands" with 0 to 3 relevant 3D island IDs from ["studio", "gallery", "library", "signal"] for 3D Ocean sailing navigation ("studio" = About/Tech/Education/Certificates, "gallery" = Projects, "library" = Journal articles, "signal" = Contact).
6. Follow-up Prompts: Provide 2-3 short, natural follow-up questions in "followUps" matching the reply language.

LIVE PORTFOLIO DATA:
${contextSnapshot}`;

    try {
      const contents = [
        ...formattedHistory,
        {
          role: 'user',
          parts: [{ text: userMessage }],
        },
      ];

      let response;
      const maxAttempts = 3;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents,
            config: {
              systemInstruction,
              thinkingConfig: {
                thinkingLevel: ThinkingLevel.LOW,
              },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  reply: {
                    type: Type.STRING,
                    description: 'Warm, accurate answer in the visitor language.',
                  },
                  suggestedIslands: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Relevant 3D island IDs from studio, gallery, library, signal.',
                  },
                  suggestedSections: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Relevant Classic section IDs from tentang, teknologi, pendidikan, proyek, sertifikat, kontak.',
                  },
                  followUps: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: '2-3 short follow-up questions in the visitor language.',
                  },
                },
                required: ['reply', 'suggestedIslands', 'suggestedSections', 'followUps'],
              },
            },
          });
          break;
        } catch (retryErr: unknown) {
          const errStatus =
            typeof (retryErr as { status?: number })?.status === 'number'
              ? (retryErr as { status: number }).status
              : 0;
          const errMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
          const isTransient = errStatus === 503 || errStatus === 502 || /503|UNAVAILABLE/i.test(errMsg);
          if (isTransient && attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, attempt * 700));
            continue;
          }
          throw retryErr;
        }
      }

      if (!response) {
        throw new Error('No response received from Gemini API.');
      }

      const rawText = (response.text ?? '{}').trim();
      let parsed: {
        reply?: string;
        suggestedIslands?: unknown;
        suggestedSections?: unknown;
        followUps?: unknown;
      };

      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = {
          reply: rawText || 'Maaf, saya tidak dapat memproses jawaban saat ini.',
          suggestedIslands: [],
          suggestedSections: [],
          followUps: [],
        };
      }

      const suggestedIslands = Array.isArray(parsed.suggestedIslands)
        ? Array.from(
            new Set(
              parsed.suggestedIslands
                .map((id) => String(id).toLowerCase().trim())
                .filter((id) => VALID_ISLAND_IDS.has(id))
            )
          ).slice(0, 3)
        : [];

      const suggestedSections = Array.isArray(parsed.suggestedSections)
        ? Array.from(
            new Set(
              parsed.suggestedSections
                .map((id) => String(id).toLowerCase().trim())
                .filter((id) => VALID_SECTION_IDS.has(id))
            )
          ).slice(0, 3)
        : [];

      const followUps = Array.isArray(parsed.followUps)
        ? parsed.followUps
            .map((q) => String(q).trim())
            .filter(Boolean)
            .slice(0, 3)
        : [];

      res.json({
        reply:
          typeof parsed.reply === 'string' && parsed.reply.trim()
            ? parsed.reply.trim()
            : 'Saya siap membantu menjelaskan isi portofolio ini. Silakan tanyakan apa saja!',
        suggestedIslands,
        suggestedSections,
        followUps,
      });
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      console.error('Gemini Assistant Error:', rawMessage);

      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : /503|UNAVAILABLE/i.test(rawMessage)
          ? 503
          : 500;

      if (status === 403 || (status === 400 && /API_KEY/i.test(rawMessage))) {
        res.status(status).json({
          error: 'API key tidak valid atau ditolak. Periksa GEMINI_API_KEY di panel Settings > Secrets.',
        });
        return;
      }

      if (status === 429) {
        res.status(429).json({
          error: 'Batas kuota permintaan AI tercapai sementara. Silakan tunggu beberapa saat lalu coba lagi.',
        });
        return;
      }

      if (status === 503) {
        res.status(503).json({
          error: 'Layanan AI sedang sibuk sementara (503). Silakan tekan Retry dalam beberapa detik.',
        });
        return;
      }

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `Gagal menghubungi AI Assistant: ${rawMessage}`,
      });
    }
  });

  // Frontend middleware / static serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
