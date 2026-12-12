import 'dotenv/config';
import dns from 'dns/promises';
import express, { type Request as ExpressRequest, type Response as ExpressResponse } from 'express';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import WebSocket, { WebSocketServer } from 'ws';
import {
  GROQ_SUPPORTED_MODELS,
  LUX_GEMINI_MODEL,
  getAvailableAiModels,
  resolveAiExecutionPlan,
} from './src/utils/aiRouting';
import {
  decodeGatewayPath,
  resolveGatewayTarget,
  rewriteCssUrls,
  rewriteHtmlForGateway,
  rewriteJsForGateway,
  rewriteLocationHeader,
  rewriteSetCookieHeader,
} from './src/utils/gatewayRewriter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const SKIP_REQ_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'transfer-encoding',
  'accept-encoding',
  'origin',
  'referer',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
]);

const STRIP_RES_HEADERS = new Set([
  'content-encoding',
  'content-length',
  'transfer-encoding',
  'connection',
  'keep-alive',
  'x-frame-options',
  'content-security-policy',
  'content-security-policy-report-only',
  'cross-origin-opener-policy',
  'cross-origin-embedder-policy',
  'cross-origin-resource-policy',
  'strict-transport-security',
  'set-cookie',
  'alt-svc',
  'upgrade',
  'http2-settings',
]);

const LUX_INTERNAL_PREFIXES = [
  '/gw',
  '/api/ws',
  '/@vite',
  '/@react-refresh',
  '/@id',
  '/@fs',
  '/src/',
  '/node_modules/',
  '/sw.js',
  '/favicon',
  '/manifest',
];

const GROQ_ALLOWED_MODELS = new Set<string>(GROQ_SUPPORTED_MODELS);

interface ArchiveMovieItem {
  id: string;
  title: string;
  year: string;
  runtime: string;
  genre: string;
  description: string;
  posterUrl: string;
}

const FEATURED_PUBLIC_DOMAIN_MOVIES: ArchiveMovieItem[] = [
  {
    id: 'wing_it',
    title: 'Wing It!',
    year: '2023',
    runtime: '6 min',
    genre: 'Animation · Action',
    description: 'High-energy open-source Blender Studio adventure about a resourceful dog and a chaotic rocket.',
    posterUrl: '/api/movies/poster?id=wing_it',
  },
  {
    id: 'charge-blender-open-movie-1608p',
    title: 'Charge',
    year: '2022',
    runtime: '5 min',
    genre: 'Sci-Fi · Action',
    description: 'Modern dystopian action short inside an energy-starved battery factory from Blender Studio.',
    posterUrl: '/api/movies/poster?id=charge-blender-open-movie-1608p',
  },
  {
    id: 'sprite-fright',
    title: 'Sprite Fright',
    year: '2021',
    runtime: '11 min',
    genre: 'Horror · Comedy',
    description: 'An 80s-inspired forest horror comedy following teens who trespass on mystical mushroom sprites.',
    posterUrl: '/api/movies/poster?id=sprite-fright',
  },
  {
    id: 'scp-overlord',
    title: 'SCP: Overlord',
    year: '2020',
    runtime: '35 min',
    genre: 'Tactical Sci-Fi · Horror',
    description: 'Modern tactical horror thriller tracking an elite squad investigating an anomalous rural compound.',
    posterUrl: '/api/movies/poster?id=scp-overlord',
  },
  {
    id: 'spring_blenderopenmovie',
    title: 'Spring',
    year: '2019',
    runtime: '8 min',
    genre: 'Fantasy · Adventure',
    description: 'Atmospheric modern fantasy following a shepherd girl and her dog restoring life to a frozen valley.',
    posterUrl: '/api/movies/poster?id=spring_blenderopenmovie',
  },
  {
    id: 'agent327operationbarbershop',
    title: 'Agent 327: Operation Barbershop',
    year: '2017',
    runtime: '4 min',
    genre: 'Action · Spy',
    description: 'Stylized secret-agent heist inside an Amsterdam barbershop packed with kinetic combat.',
    posterUrl: '/api/movies/poster?id=agent327operationbarbershop',
  },
  {
    id: 'CaminandesLlamigos',
    title: 'Caminandes 3: Llamigos',
    year: '2016',
    runtime: '3 min',
    genre: 'Animation · Comedy',
    description: 'Crisp modern Patagonian comedy starring Koro the llama battling an unlikely winter rival.',
    posterUrl: '/api/movies/poster?id=CaminandesLlamigos',
  },
  {
    id: 'CosmosLaundromatFirstCycle',
    title: 'Cosmos Laundromat',
    year: '2015',
    runtime: '12 min',
    genre: 'Sci-Fi · Surreal',
    description: 'A strange salesman offers a stranded sheep on a desolate island the chance at any life.',
    posterUrl: '/api/movies/poster?id=CosmosLaundromatFirstCycle',
  },
  {
    id: 'Tears-of-Steel',
    title: 'Tears of Steel',
    year: '2012',
    runtime: '12 min',
    genre: 'Sci-Fi · Cyberpunk',
    description: 'Futuristic Amsterdam cyberpunk sci-fi film blending live-action and VFX robots.',
    posterUrl: '/api/movies/poster?id=Tears-of-Steel',
  },
  {
    id: 'Sintel',
    title: 'Sintel',
    year: '2010',
    runtime: '15 min',
    genre: 'Animation · Fantasy',
    description: 'Epic fantasy short following a lone warrior searching across ruins for a young dragon.',
    posterUrl: '/api/movies/poster?id=Sintel',
  },
  {
    id: 'PioneerOneS01E01',
    title: 'Pioneer One',
    year: '2010',
    runtime: '34 min',
    genre: 'Sci-Fi · Mystery',
    description: 'Modern indie sci-fi drama sparked by a mysterious object falling from orbit into Montana.',
    posterUrl: '/api/movies/poster?id=PioneerOneS01E01',
  },
  {
    id: 'no_through_road',
    title: 'No Through Road',
    year: '2008',
    runtime: '9 min',
    genre: 'Found Footage · Horror',
    description: 'Cult modern found-footage horror thriller set on an endless, looping dark country road.',
    posterUrl: '/api/movies/poster?id=no_through_road',
  },
  {
    id: 'BigBuckBunny_328',
    title: 'Big Buck Bunny',
    year: '2008',
    runtime: '10 min',
    genre: 'Animation · Comedy',
    description: 'Bright 3D animated comedy from Blender Institute starring a gentle giant rabbit.',
    posterUrl: '/api/movies/poster?id=BigBuckBunny_328',
  },
  {
    id: 'Night.Of.The.Living.Dead_1080p',
    title: 'Night of the Living Dead',
    year: '1968',
    runtime: '96 min',
    genre: 'Horror · Classic',
    description: 'George A. Romero’s landmark survival horror set inside an isolated farmhouse.',
    posterUrl: '/api/movies/poster?id=Night.Of.The.Living.Dead_1080p',
  },
  {
    id: 'HisGirlFriday',
    title: 'His Girl Friday',
    year: '1940',
    runtime: '92 min',
    genre: 'Comedy · Classic',
    description: 'Howard Hawks’s rapid-fire newsroom comedy starring Cary Grant and Rosalind Russell.',
    posterUrl: '/api/movies/poster?id=HisGirlFriday',
  },
  {
    id: 'The_General_Buster_Keaton',
    title: 'The General',
    year: '1926',
    runtime: '78 min',
    genre: 'Action · Silent',
    description: 'Buster Keaton’s iconic locomotive chase packed with real practical train stunts.',
    posterUrl: '/api/movies/poster?id=The_General_Buster_Keaton',
  },
];

function isPrivateIpAddress(ip: string): boolean {
  const clean = ip.toLowerCase().replace(/^\[|\]$/g, '');
  if (!clean) return true;

  if (clean.startsWith('::ffff:')) {
    return isPrivateIpAddress(clean.slice('::ffff:'.length));
  }

  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
    return false;
  }

  if (net.isIPv6(clean)) {
    if (
      clean === '::' ||
      clean === '::1' ||
      clean.startsWith('fc') ||
      clean.startsWith('fd') ||
      clean.startsWith('fe80')
    ) {
      return true;
    }
    return false;
  }

  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  if (net.isIP(host)) {
    return isPrivateIpAddress(host);
  }

  return false;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are permitted');
  }
  if (isBlockedHostname(parsed.hostname)) {
    throw new Error('Blocked private or local target host');
  }

  if (!net.isIP(parsed.hostname)) {
    const records = await dns.lookup(parsed.hostname, { all: true });
    if (!records.length || records.some((r) => isPrivateIpAddress(r.address))) {
      throw new Error('Target resolved to a restricted network address');
    }
  }

  return parsed;
}

function applyCorsHeaders(res: ExpressResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader(
    'Access-Control-Expose-Headers',
    'X-Lux-Proxy, X-Lux-Final-Url, Content-Type',
  );
}

function buildForwardHeaders(
  req: ExpressRequest,
  targetUrl: URL,
  defaultAccept = '*/*',
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(req.headers)) {
    const lower = key.toLowerCase();
    if (SKIP_REQ_HEADERS.has(lower) || lower.startsWith('sec-fetch-')) continue;
    if (typeof value === 'string') {
      out[key] = value;
    } else if (Array.isArray(value) && value.length > 0) {
      out[key] = value.join(', ');
    }
  }

  out['User-Agent'] = BROWSER_USER_AGENT;
  out['Referer'] = `${targetUrl.origin}/`;

  const method = req.method.toUpperCase();
  if (req.headers.origin || (method !== 'GET' && method !== 'HEAD')) {
    out['Origin'] = targetUrl.origin;
  }

  if (!out['Accept'] && !out['accept']) {
    out['Accept'] = defaultAccept;
  }
  if (!out['Accept-Language'] && !out['accept-language']) {
    out['Accept-Language'] = 'en-US,en;q=0.9';
  }
  return out;
}

async function fetchWithSafeRedirects(
  initialUrl: string,
  options?: {
    method?: string;
    headers?: Record<string, string>;
    body?: Buffer;
    timeoutMs?: number;
    includeOrigin?: boolean;
  },
): Promise<{ response: Response; finalUrl: string }> {
  const method = (options?.method || 'GET').toUpperCase();
  const timeoutMs = options?.timeoutMs ?? 25000;
  let currentUrl = (await assertSafeExternalUrl(initialUrl)).toString();
  const maxRedirects = 6;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const targetObj = new URL(currentUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const hasBody =
        method !== 'GET' &&
        method !== 'HEAD' &&
        options?.body &&
        options.body.length > 0;

      const reqHeaders: Record<string, string> = {
        ...(options?.headers ?? {}),
        'User-Agent': BROWSER_USER_AGENT,
        Referer: `${targetObj.origin}/`,
      };
      if (options?.includeOrigin || (method !== 'GET' && method !== 'HEAD')) {
        reqHeaders['Origin'] = targetObj.origin;
      }

      const upstream = await fetch(currentUrl, {
        method,
        redirect: 'manual',
        signal: controller.signal,
        headers: reqHeaders,
        body: hasBody ? new Uint8Array(options!.body!) : undefined,
      });

      const isRedirect =
        upstream.status === 301 ||
        upstream.status === 302 ||
        upstream.status === 303 ||
        upstream.status === 307 ||
        upstream.status === 308;

      if (isRedirect && (method === 'GET' || method === 'HEAD')) {
        const location = upstream.headers.get('location');
        if (!location) {
          return { response: upstream, finalUrl: currentUrl };
        }
        const resolvedRedirect = new URL(location, currentUrl).toString();
        currentUrl = (await assertSafeExternalUrl(resolvedRedirect)).toString();
        continue;
      }

      return { response: upstream, finalUrl: currentUrl };
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error('Too many upstream redirects');
}

function sendProxyError(res: ExpressResponse, err: unknown): void {
  const message = err instanceof Error ? err.message : 'Upstream fetch error';
  const status =
    message.includes('Blocked') || message.includes('restricted')
      ? 403
      : message.includes('Invalid') || message.includes('Only http')
        ? 400
        : 502;
  applyCorsHeaders(res);
  res.status(status).json({ error: message });
}

function sanitizeWsCloseCode(code?: number): number | undefined {
  if (typeof code !== 'number') return undefined;
  if (code === 1000 || (code >= 3000 && code <= 4999)) return code;
  if (code >= 1001 && code <= 1014 && code !== 1005 && code !== 1006) return code;
  return 1000;
}

function isGatewayScriptContentType(contentType: string): boolean {
  return (
    contentType.includes('javascript') ||
    contentType.includes('ecmascript') ||
    contentType.includes('application/x-javascript')
  );
}

async function handleGatewayProxyRequest(
  req: ExpressRequest,
  res: ExpressResponse,
  targetUrlRaw: string,
): Promise<void> {
  applyCorsHeaders(res);
  try {
    const parsedTarget = await assertSafeExternalUrl(targetUrlRaw);
    const reqBody = Buffer.isBuffer(req.body) ? req.body : undefined;
    const { response: upstream, finalUrl } = await fetchWithSafeRedirects(targetUrlRaw, {
      method: req.method,
      headers: buildForwardHeaders(req, parsedTarget),
      body: reqBody,
      timeoutMs: 25000,
      includeOrigin: Boolean(req.headers.origin),
    });

    upstream.headers.forEach((val, key) => {
      const lower = key.toLowerCase();
      if (STRIP_RES_HEADERS.has(lower)) return;
      if (lower === 'location') {
        res.setHeader('Location', rewriteLocationHeader(val, finalUrl));
        return;
      }
      res.setHeader(key, val);
    });

    const setCookies =
      typeof upstream.headers.getSetCookie === 'function'
        ? upstream.headers.getSetCookie()
        : [];
    for (const c of setCookies) {
      res.append('Set-Cookie', rewriteSetCookieHeader(c));
    }

    res.setHeader('X-Lux-Proxy', '1');
    res.setHeader('X-Lux-Final-Url', finalUrl);
    res.setHeader('Cache-Control', 'no-store');

    if (upstream.status === 204 || upstream.status === 304 || req.method === 'HEAD') {
      res.status(upstream.status).end();
      return;
    }

    const contentType = (upstream.headers.get('content-type') || '').toLowerCase();

    if (
      contentType.includes('text/html') ||
      contentType.includes('application/xhtml+xml')
    ) {
      const rawHtml = await upstream.text();
      const rewrittenHtml = rewriteHtmlForGateway(rawHtml, finalUrl);
      res.status(upstream.status);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(rewrittenHtml);
      return;
    }

    if (contentType.includes('text/css')) {
      const rawCss = await upstream.text();
      const rewrittenCss = rewriteCssUrls(rawCss, finalUrl);
      res.status(upstream.status);
      res.setHeader('Content-Type', 'text/css; charset=utf-8');
      res.send(rewrittenCss);
      return;
    }

    if (isGatewayScriptContentType(contentType)) {
      const rawJs = await upstream.text();
      const rewrittenJs = rewriteJsForGateway(rawJs);
      res.status(upstream.status);
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.send(rewrittenJs);
      return;
    }

    if (contentType.includes('application/json') && finalUrl.includes('importmap')) {
      const rawJson = await upstream.text();
      try {
        const parsed = JSON.parse(rawJson) as {
          imports?: Record<string, string>;
          scopes?: Record<string, Record<string, string>>;
        };
        if (parsed && typeof parsed === 'object') {
          if (parsed.imports && typeof parsed.imports === 'object') {
            for (const [k, v] of Object.entries(parsed.imports)) {
              if (typeof v === 'string') {
                parsed.imports[k] = resolveGatewayTarget(v, finalUrl) || v;
              }
            }
          }
          if (parsed.scopes && typeof parsed.scopes === 'object') {
            for (const scopeMap of Object.values(parsed.scopes)) {
              if (scopeMap && typeof scopeMap === 'object') {
                for (const [k, v] of Object.entries(scopeMap)) {
                  if (typeof v === 'string') {
                    scopeMap[k] = resolveGatewayTarget(v, finalUrl) || v;
                  }
                }
              }
            }
          }
          res.status(upstream.status);
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.send(JSON.stringify(parsed));
          return;
        }
      } catch {
        // fall through to raw buffer
      }
      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.send(rawJson);
      return;
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.status(upstream.status).send(buffer);
  } catch (err) {
    sendProxyError(res, err);
  }
}

function isInternalLuxPath(pathname: string): boolean {
  if (pathname === '/' || pathname === '/index.html') return true;
  return LUX_INTERNAL_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  const rawBodyMiddleware = express.raw({ type: '*/*', limit: '25mb' });
  const jsonMiddleware = express.json({ limit: '1mb' });

  app.get('/api/health', (_req, res) => {
    applyCorsHeaders(res);
    res.json({ ok: true, service: 'lux-unblocker-proxy', gateway: true, websocket: true });
  });

  // Upstream latency & reachability probe for multi-endpoint health indicator
  app.get('/api/proxy/probe', async (_req, res) => {
    applyCorsHeaders(res);
    const started = Date.now();
    try {
      const { response } = await fetchWithSafeRedirects('https://www.google.com/generate_204', {
        timeoutMs: 1800,
      });
      const latencyMs = Date.now() - started;
      res.json({
        ok: response.ok || response.status === 204,
        status: response.status,
        latencyMs,
        service: 'lux-builtin-relay',
        gateway: true,
        websocket: true,
      });
    } catch {
      try {
        const { response } = await fetchWithSafeRedirects('https://example.com/', {
          timeoutMs: 1800,
        });
        const latencyMs = Date.now() - started;
        res.json({
          ok: response.ok,
          status: response.status,
          latencyMs,
          service: 'lux-builtin-relay',
          gateway: true,
          websocket: true,
        });
      } catch (err) {
        const latencyMs = Date.now() - started;
        res.status(502).json({
          ok: false,
          status: 502,
          latencyMs,
          error: err instanceof Error ? err.message : 'Probe failed',
        });
      }
    }
  });

  // Server-side AI Assistant (/api/ai/*) supporting Gemini (@google/genai) + Groq with seamless failover
  app.get('/api/ai/status', (_req, res) => {
    const groqKey = (process.env.GROQ_API_KEY || '').trim();
    const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
    const hasGroq = Boolean(groqKey);
    const hasGemini = Boolean(geminiKey);
    const available = getAvailableAiModels(hasGemini, hasGroq);
    res.json({
      configured: hasGemini || hasGroq,
      provider: hasGemini && hasGroq ? 'hybrid' : hasGemini ? 'gemini' : 'groq',
      providers: { gemini: hasGemini, groq: hasGroq },
      defaultModel: hasGemini ? LUX_GEMINI_MODEL : 'llama-3.3-70b-versatile',
      models: available,
    });
  });

  app.post('/api/ai/chat', jsonMiddleware, async (req, res) => {
    const groqKey = (process.env.GROQ_API_KEY || '').trim();
    const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
    const hasGroq = Boolean(groqKey);
    const hasGemini = Boolean(geminiKey);

    if (!hasGemini && !hasGroq) {
      res.status(503).json({
        ok: false,
        configured: false,
        error: 'No server AI provider key is configured yet.',
      });
      return;
    }

    const body = req.body as {
      model?: unknown;
      messages?: unknown;
    } | null;

    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ ok: false, error: 'Provide at least one chat message.' });
      return;
    }

    const requestedModel = typeof body.model === 'string' ? body.model.trim() : '';
    const sanitizedMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
    for (const entry of body.messages.slice(-16)) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as { role?: unknown; content?: unknown };
      const role = item.role === 'assistant' ? 'assistant' : item.role === 'user' ? 'user' : null;
      const content = typeof item.content === 'string' ? item.content.trim().slice(0, 6000) : '';
      if (role && content) {
        sanitizedMessages.push({ role, content });
      }
    }

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ ok: false, error: 'Message content cannot be empty.' });
      return;
    }

    const systemPrompt =
      'You are Lux AI, a crisp, helpful assistant inside Lux Unblocker. Give accurate, clear, well-structured answers without filler.';

    const callGroq = async (groqModel: string): Promise<{ reply: string; model: string }> => {
      const safeModel = GROQ_ALLOWED_MODELS.has(groqModel) ? groqModel : 'llama-3.3-70b-versatile';
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      try {
        const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: safeModel,
            temperature: 0.65,
            max_tokens: 1400,
            messages: [
              { role: 'system', content: systemPrompt },
              ...sanitizedMessages,
            ],
          }),
        });
        const data = (await upstream.json().catch(() => null)) as {
          choices?: Array<{ message?: { content?: string } }>;
          error?: { message?: string };
        } | null;
        if (!upstream.ok || !data) {
          throw new Error(data?.error?.message || `Groq API returned HTTP ${upstream.status}`);
        }
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (!reply) {
          throw new Error('Empty response from Groq.');
        }
        return { reply, model: safeModel };
      } finally {
        clearTimeout(timer);
      }
    };

    const callGemini = async (geminiModel?: string): Promise<{ reply: string; model: string }> => {
      const targetModel =
        geminiModel === 'gemini-4-hydrogen' ? 'gemini-4-hydrogen' : LUX_GEMINI_MODEL;
      const ai = new GoogleGenAI({
        apiKey: geminiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      const contents = sanitizedMessages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
      const response = await ai.models.generateContent({
        model: targetModel,
        contents,
        config:
          targetModel === 'gemini-4-hydrogen'
            ? {
                systemInstruction: systemPrompt,
                thinkingConfig: {
                  thinkingLevel: ThinkingLevel.LOW,
                },
              }
            : {
                systemInstruction: systemPrompt,
              },
      });
      const reply = response.text?.trim();
      if (!reply) {
        throw new Error('Empty response from Gemini.');
      }
      return { reply, model: targetModel };
    };

    const plan = resolveAiExecutionPlan(requestedModel, hasGemini, hasGroq);

    try {
      if (plan.primaryProvider === 'gemini') {
        const result = await callGemini(plan.primaryModel);
        res.json({ ok: true, configured: true, ...result });
        return;
      }

      try {
        const result = await callGroq(plan.primaryModel);
        res.json({ ok: true, configured: true, ...result });
        return;
      } catch (groqErr) {
        const msg = groqErr instanceof Error ? groqErr.message.toLowerCase() : '';
        const isAuthErr = msg.includes('invalid api key') || msg.includes('401') || msg.includes('unauthorized');
        if (!isAuthErr && plan.fallbackGroqModel) {
          try {
            const retryResult = await callGroq(plan.fallbackGroqModel);
            res.json({ ok: true, configured: true, ...retryResult });
            return;
          } catch {
            // continue to Gemini fallback if available
          }
        }
        if (plan.fallbackToGemini) {
          const geminiResult = await callGemini(LUX_GEMINI_MODEL);
          res.json({ ok: true, configured: true, ...geminiResult });
          return;
        }
        throw groqErr;
      }
    } catch (err) {
      res.status(502).json({
        ok: false,
        configured: true,
        error: err instanceof Error ? err.message : 'AI request failed.',
      });
    }
  });

  // Legal Free Cinema Catalog & Stream Resolver (Internet Archive)
  app.get('/api/movies/catalog', async (req, res) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    if (!rawQ) {
      res.json({ ok: true, source: 'featured', items: FEATURED_PUBLIC_DOMAIN_MOVIES });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const cleanTerm = rawQ.replace(/[^a-zA-Z0-9\s\-_]/g, ' ').trim();
      if (!cleanTerm) {
        res.json({ ok: true, source: 'featured', items: FEATURED_PUBLIC_DOMAIN_MOVIES });
        return;
      }

      const searchQuery = `(${cleanTerm}) AND (collection:opensource_movies OR collection:feature_films OR collection:blenderfoundation OR collection:short_films) AND mediatype:movies`;
      const apiUrl = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(
        searchQuery,
      )}&fl[]=identifier,title,year,description,subject&sort[]=downloads+desc&rows=24&page=1&output=json`;

      const upstream = await fetch(apiUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': BROWSER_USER_AGENT },
      });
      if (!upstream.ok) {
        throw new Error(`Archive HTTP ${upstream.status}`);
      }

      const data = (await upstream.json()) as {
        response?: {
          docs?: Array<{
            identifier?: string;
            title?: string;
            year?: string | number;
            description?: string | string[];
            subject?: string | string[];
          }>;
        };
      };

      const docs = data.response?.docs ?? [];
      const items: ArchiveMovieItem[] = docs
        .filter((d) => typeof d.identifier === 'string' && /^[a-zA-Z0-9._-]+$/.test(d.identifier))
        .map((d) => {
          const id = d.identifier as string;
          const descRaw = Array.isArray(d.description) ? d.description[0] : d.description;
          const cleanDesc = String(descRaw || 'Public domain archive feature film.')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 180);
          const subj = Array.isArray(d.subject) ? d.subject[0] : d.subject;
          return {
            id,
            title: String(d.title || id).trim(),
            year: d.year ? String(d.year) : 'Classic',
            runtime: 'Full Film',
            genre: subj ? String(subj).split(';')[0].trim().slice(0, 28) : 'Public Domain',
            description: cleanDesc,
            posterUrl: `/api/movies/poster?id=${encodeURIComponent(id)}`,
          };
        });

      res.json({ ok: true, source: 'archive', items });
    } catch {
      const lowered = rawQ.toLowerCase();
      const filtered = FEATURED_PUBLIC_DOMAIN_MOVIES.filter(
        (m) =>
          m.title.toLowerCase().includes(lowered) ||
          m.genre.toLowerCase().includes(lowered),
      );
      res.json({ ok: true, source: 'featured-fallback', items: filtered });
    } finally {
      clearTimeout(timer);
    }
  });

  app.get('/api/movies/stream', async (req, res) => {
    const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!id || !/^[a-zA-Z0-9._-]+$/.test(id)) {
      res.status(400).json({ ok: false, error: 'Invalid movie identifier' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const metaUrl = `https://archive.org/metadata/${encodeURIComponent(id)}`;
      const upstream = await fetch(metaUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': BROWSER_USER_AGENT },
      });
      if (!upstream.ok) {
        throw new Error(`Metadata HTTP ${upstream.status}`);
      }

      const data = (await upstream.json()) as {
        metadata?: {
          title?: string;
          description?: string | string[];
          year?: string | number;
          runtime?: string;
        };
        files?: Array<{ name?: string; format?: string; size?: string }>;
      };

      const files = data.files ?? [];
      const mp4Candidate =
        files.find((f) => f.name && /\.mp4$/i.test(f.name) && f.format === 'MPEG4') ||
        files.find((f) => f.name && /\.mp4$/i.test(f.name)) ||
        files.find((f) => f.name && /\.(webm|ogv)$/i.test(f.name));

      const videoUrl = mp4Candidate?.name
        ? `/gw/https/archive.org/download/${encodeURIComponent(id)}/${mp4Candidate.name
            .split('/')
            .map(encodeURIComponent)
            .join('/')}`
        : '';

      const descRaw = Array.isArray(data.metadata?.description)
        ? data.metadata?.description[0]
        : data.metadata?.description;

      res.json({
        ok: true,
        id,
        title: String(data.metadata?.title || id),
        year: data.metadata?.year ? String(data.metadata.year) : '',
        runtime: data.metadata?.runtime ? String(data.metadata.runtime) : '',
        description: String(descRaw || '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 320),
        videoUrl,
        embedUrl: `/gw/https/archive.org/embed/${encodeURIComponent(id)}`,
        posterUrl: `/api/movies/poster?id=${encodeURIComponent(id)}`,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to resolve stream',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  app.get('/api/movies/poster', async (req, res) => {
    const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!id || !/^[a-zA-Z0-9._-]+$/.test(id)) {
      res.status(400).end();
      return;
    }

    const featured = FEATURED_PUBLIC_DOMAIN_MOVIES.find((m) => m.id === id);
    const escapeXml = (s: string) =>
      s.replace(/[<>&"']/g, (ch) =>
        ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[ch] || ''),
      );

    const renderObsidianPoster = () => {
      const title = escapeXml((featured?.title || id.replace(/[_-]+/g, ' ')).slice(0, 34));
      const meta = escapeXml(
        featured ? `${featured.year} · ${featured.genre}` : 'PUBLIC DOMAIN ARCHIVE',
      );
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400">
  <rect width="640" height="400" fill="#090A0D"/>
  <rect x="20" y="20" width="600" height="360" rx="8" fill="#0D0F14" stroke="#FFFFFF" stroke-opacity="0.08"/>
  <line x1="48" y1="68" x2="112" y2="68" stroke="#FFFFFF" stroke-opacity="0.22"/>
  <text x="48" y="286" fill="#F4F4F6" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="600" letter-spacing="-0.02em">${title}</text>
  <text x="48" y="318" fill="#787882" font-family="ui-monospace, monospace" font-size="14" letter-spacing="0.08em">${meta}</text>
</svg>`;
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.status(200).send(svg);
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const upstream = await fetch(`https://archive.org/services/img/${encodeURIComponent(id)}`, {
        signal: controller.signal,
        headers: { 'User-Agent': BROWSER_USER_AGENT },
      });
      const ct = (upstream.headers.get('content-type') || '').toLowerCase();
      if (
        !upstream.ok ||
        upstream.url.includes('notfound') ||
        !ct.startsWith('image/')
      ) {
        renderObsidianPoster();
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length < 1200) {
        renderObsidianPoster();
        return;
      }
      res.setHeader('Content-Type', ct);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.status(200).send(buf);
    } catch {
      renderObsidianPoster();
    } finally {
      clearTimeout(timer);
    }
  });

  // CORS Preflights for /api/proxy and /gw/*
  app.options(['/api/proxy', '/gw', '/gw/*'], (_req, res) => {
    applyCorsHeaders(res);
    res.status(204).end();
  });

  // Built-in CORS & HTML Proxy Relay endpoint
  app.all('/api/proxy', rawBodyMiddleware, async (req, res) => {
    applyCorsHeaders(res);
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Missing url query parameter' });
      return;
    }

    try {
      const parsedInitial = await assertSafeExternalUrl(rawUrl);
      const reqBody = Buffer.isBuffer(req.body) ? req.body : undefined;
      const { response: upstream, finalUrl } = await fetchWithSafeRedirects(rawUrl, {
        method: req.method,
        headers: buildForwardHeaders(
          req,
          parsedInitial,
          'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        ),
        body: reqBody,
        timeoutMs: 20000,
      });

      const contentType =
        upstream.headers.get('content-type') || 'text/html; charset=utf-8';
      const buffer = Buffer.from(await upstream.arrayBuffer());

      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('X-Lux-Proxy', '1');
      res.setHeader('X-Lux-Final-Url', finalUrl);
      res.setHeader('Cache-Control', 'no-store');
      res.send(buffer);
    } catch (err) {
      sendProxyError(res, err);
    }
  });

  // Full Same-Origin Reverse Proxy Gateway (/gw/<scheme>/<host>/<path>)
  app.use('/gw', rawBodyMiddleware, async (req, res) => {
    let targetUrlRaw = decodeGatewayPath(req.originalUrl);
    if (!targetUrlRaw) {
      applyCorsHeaders(res);
      res.status(400).json({ error: 'Malformed gateway target path' });
      return;
    }

    // Re-anchor leaked localhost gateway targets using Referer's upstream origin
    try {
      const parsedTarget = new URL(targetUrlRaw);
      if (parsedTarget.hostname === 'localhost' || parsedTarget.hostname === '127.0.0.1') {
        const referer = req.get('referer') || '';
        const refMatch = referer.match(/\/gw\/(https?)\/([^/?#]+)/i);
        if (refMatch) {
          targetUrlRaw = `${refMatch[1].toLowerCase()}://${refMatch[2]}${parsedTarget.pathname}${parsedTarget.search}${parsedTarget.hash}`;
        }
      }
    } catch {
      // ignore
    }

    await handleGatewayProxyRequest(req, res, targetUrlRaw);
  });

  // Catch unrewritten root-relative requests originating from a /gw/ iframe (e.g., /cdn-cgi/, /404, dynamic import())
  app.use(rawBodyMiddleware, async (req, res, next) => {
    if (isInternalLuxPath(req.path)) {
      next();
      return;
    }

    const referer = req.get('referer') || '';
    const refMatch = referer.match(/\/gw\/(https?)\/([^/?#]+)/i);
    if (!refMatch) {
      next();
      return;
    }

    const scheme = refMatch[1].toLowerCase();
    const host = refMatch[2];
    const dest = (req.get('sec-fetch-dest') || '').toLowerCase();
    const accept = (req.get('accept') || '').toLowerCase();

    if (
      req.method === 'GET' &&
      (dest === 'iframe' || dest === 'document' || accept.includes('text/html'))
    ) {
      res.redirect(307, `/gw/${scheme}/${host}${req.originalUrl}`);
      return;
    }

    const targetUrl = `${scheme}://${host}${req.originalUrl}`;
    await handleGatewayProxyRequest(req, res, targetUrl);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lux Unblocker server listening on http://0.0.0.0:${PORT}`);
  });

  // WebSocket reverse tunnel for Discord Gateway and real-time sites (/api/ws?url=wss://...)
  const wss = new WebSocketServer({ noServer: true });
  httpServer.on('upgrade', async (req, socket, head) => {
    try {
      const parsedReqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
      if (parsedReqUrl.pathname !== '/api/ws') {
        socket.destroy();
        return;
      }

      const rawWsTarget = parsedReqUrl.searchParams.get('url')?.trim() || '';
      if (!/^wss?:\/\//i.test(rawWsTarget)) {
        socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
        socket.destroy();
        return;
      }

      const httpEquivalent = rawWsTarget.replace(/^ws/i, 'http');
      const safeTarget = await assertSafeExternalUrl(httpEquivalent);

      const rawOriginParam = parsedReqUrl.searchParams.get('origin')?.trim() || '';
      let upstreamOrigin = safeTarget.origin;
      if (rawOriginParam) {
        try {
          const parsedOrigin = new URL(rawOriginParam);
          if (parsedOrigin.protocol === 'http:' || parsedOrigin.protocol === 'https:') {
            upstreamOrigin = parsedOrigin.origin;
          }
        } catch {
          // keep safeTarget.origin
        }
      }

      const protocolHeader = req.headers['sec-websocket-protocol'];
      const subprotocols =
        typeof protocolHeader === 'string' && protocolHeader.trim()
          ? protocolHeader.split(',').map((s) => s.trim()).filter(Boolean)
          : undefined;

      const upstreamWs = new WebSocket(rawWsTarget, subprotocols, {
        headers: {
          Origin: upstreamOrigin,
          'User-Agent': BROWSER_USER_AGENT,
        },
        handshakeTimeout: 10000,
      });

      let upgraded = false;

      upstreamWs.once('open', () => {
        upgraded = true;
        wss.handleUpgrade(req, socket, head, (clientWs) => {
          clientWs.on('message', (data, isBinary) => {
            if (upstreamWs.readyState === WebSocket.OPEN) {
              upstreamWs.send(data, { binary: isBinary });
            }
          });

          upstreamWs.on('message', (data, isBinary) => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(data, { binary: isBinary });
            }
          });

          clientWs.on('close', (code, reason) => {
            if (
              upstreamWs.readyState === WebSocket.OPEN ||
              upstreamWs.readyState === WebSocket.CONNECTING
            ) {
              upstreamWs.close(sanitizeWsCloseCode(code), reason.toString());
            }
          });

          upstreamWs.on('close', (code, reason) => {
            if (
              clientWs.readyState === WebSocket.OPEN ||
              clientWs.readyState === WebSocket.CONNECTING
            ) {
              clientWs.close(sanitizeWsCloseCode(code), reason.toString());
            }
          });

          clientWs.on('error', () => {
            upstreamWs.terminate();
          });

          upstreamWs.on('error', () => {
            clientWs.terminate();
          });
        });
      });

      upstreamWs.once('unexpected-response', () => {
        if (!upgraded && !socket.destroyed) {
          socket.write('HTTP/1.1 502 Bad Gateway\r\n\r\n');
          socket.destroy();
        }
      });

      upstreamWs.once('error', () => {
        if (!upgraded && !socket.destroyed) {
          socket.write('HTTP/1.1 502 Bad Gateway\r\n\r\n');
          socket.destroy();
        }
      });
    } catch {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
