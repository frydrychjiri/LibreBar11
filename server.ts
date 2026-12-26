import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LLU_HEADERS_BASE: Record<string, string> = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
  product: 'llu.android',
  version: '5.2.0',
  'Cache-Control': 'no-cache',
  Pragma: 'no-cache',
  'User-Agent':
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36',
};

const REGION_HOSTS: Record<string, string> = {
  auto: 'https://api.libreview.io',
  eu: 'https://api-eu.libreview.io',
  eu2: 'https://api-eu2.libreview.io',
  de: 'https://api-de.libreview.io',
  us: 'https://api-us.libreview.io',
  ap: 'https://api-ap.libreview.io',
  la: 'https://api-la.libreview.io',
  fr: 'https://api-fr.libreview.io',
  jp: 'https://api-jp.libreview.io',
  ae: 'https://api-ae.libreview.io',
  ca: 'https://api-ca.libreview.io',
};

function resolveBaseUrl(region?: string): string {
  const key = (region || 'auto').toLowerCase().trim();
  if (REGION_HOSTS[key]) {
    return REGION_HOSTS[key];
  }
  if (/^[a-z0-9]{2,4}$/.test(key)) {
    return `https://api-${key}.libreview.io`;
  }
  return REGION_HOSTS.auto;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

interface LluLoginResponse {
  status: number;
  data?: {
    redirect?: boolean;
    region?: string;
    message?: string;
    data?: {
      lockout?: number;
      failures?: number;
    };
    step?: { type?: string };
    user?: {
      id: string;
      firstName?: string;
      lastName?: string;
      email?: string;
    };
    authTicket?: {
      token: string;
      expires: number;
      duration: number;
    };
  };
  error?: { message?: string };
}

interface LluMeasurement {
  FactoryTimestamp?: string;
  Timestamp?: string;
  type?: number;
  ValueInMgPerDl?: number;
  Value?: number;
  TrendArrow?: number;
  TrendMessage?: string | null;
  MeasurementColor?: number;
  GlucoseUnits?: number;
  isHigh?: boolean;
  isLow?: boolean;
}

interface LluConnection {
  id?: string;
  patientId: string;
  firstName?: string;
  lastName?: string;
  targetLow?: number;
  targetHigh?: number;
  sensor?: {
    sn?: string;
    a?: number;
    pt?: number;
  };
  glucoseMeasurement?: LluMeasurement;
  glucoseItem?: LluMeasurement;
}

async function fetchLluJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    signal: init.signal ?? AbortSignal.timeout(20_000),
  });
  const text = await response.text();
  let parsed: T;
  try {
    parsed = JSON.parse(text) as T;
  } catch {
    throw new Error(`LibreLinkUp vrátil neočekávanou odpověď (HTTP ${response.status}).`);
  }
  if (!response.ok && response.status >= 500) {
    throw new Error(`Server LibreLinkUp je dočasně nedostupný (HTTP ${response.status}).`);
  }
  if (response.status === 403) {
    throw new Error('Server LibreLinkUp odmítl požadavek (HTTP 403). Zkontrolujte prosím region nebo verzi API.');
  }
  return parsed;
}

async function loginToLlu(email: string, password: string, region: string) {
  let baseUrl = resolveBaseUrl(region);

  const doLogin = async (host: string) =>
    fetchLluJson<LluLoginResponse>(`${host}/llu/auth/login`, {
      method: 'POST',
      headers: LLU_HEADERS_BASE,
      body: JSON.stringify({ email, password }),
    });

  let loginData = await doLogin(baseUrl);

  for (let hop = 0; hop < 3; hop++) {
    if (loginData.data?.redirect && loginData.data?.region) {
      const nextHost = resolveBaseUrl(loginData.data.region);
      if (nextHost === baseUrl) break;
      baseUrl = nextHost;
      loginData = await doLogin(baseUrl);
    } else {
      break;
    }
  }

  if (loginData.status === 429) {
    const lockoutSec = loginData.data?.data?.lockout ?? 300;
    throw new Error(
      `Účet LibreLinkUp je dočasně uzamčen po opakovaných neúspěšných pokusech. Vyčkejte prosím ${Math.ceil(lockoutSec / 60)} min a zkuste to znovu.`,
    );
  }

  if (loginData.status === 4) {
    const stepType = loginData.data?.step?.type || 'tou';
    if (stepType === 'mfa' || stepType === 'verify') {
      throw new Error(
        'Účet vyžaduje dvoufaktorové ověření (MFA) v mobilní aplikaci LibreLinkUp. Dokončete jej prosím nejprve v telefonu.',
      );
    }
    throw new Error(
      `Účet LibreLinkUp vyžaduje potvrzení podmínek (${stepType}). Otevřete prosím v telefonu aplikaci LibreLinkUp, potvrďte podmínky a zkuste se přihlásit znovu.`,
    );
  }

  if (loginData.status === 2) {
    throw new Error(
      'Neplatný e-mail nebo heslo pro LibreLinkUp. Zkontrolujte také, zda používáte účet z aplikace LibreLinkUp (Sledující), nikoli pouze přímý účet LibreView.',
    );
  }

  if (loginData.status === 920) {
    throw new Error(
      'Služba LibreLinkUp vyžaduje novější verzi klienta (stav 920). Aktualizujte prosím LibreBar11 na nejnovější verzi.',
    );
  }

  if (loginData.status !== 0 || !loginData.data?.authTicket?.token || !loginData.data?.user?.id) {
    const serverMsg = loginData.error?.message || loginData.data?.message;
    throw new Error(
      serverMsg
        ? `Přihlášení do LibreLinkUp selhalo (${loginData.status}): ${serverMsg}`
        : `Přihlášení do LibreLinkUp selhalo (stav ${loginData.status}).`,
    );
  }

  return {
    baseUrl,
    token: loginData.data.authTicket.token,
    expires: loginData.data.authTicket.expires,
    userId: loginData.data.user.id,
    userName: [loginData.data.user.firstName, loginData.data.user.lastName].filter(Boolean).join(' '),
  };
}

async function fetchPatientGraph(baseUrl: string, token: string, userId: string, patientId?: string) {
  const accountIdHash = sha256Hex(userId);
  const authHeaders: Record<string, string> = {
    ...LLU_HEADERS_BASE,
    Authorization: `Bearer ${token}`,
    'Account-Id': accountIdHash,
  };

  const connectionsRes = await fetchLluJson<{
    status: number;
    data?: LluConnection[];
    error?: { message?: string };
  }>(`${baseUrl}/llu/connections`, {
    method: 'GET',
    headers: authHeaders,
  });

  if (connectionsRes.status === 920) {
    throw new Error(
      'Služba LibreLinkUp vyžaduje novější verzi klienta (stav 920). Aktualizujte prosím LibreBar11 na nejnovější verzi.',
    );
  }

  if (connectionsRes.status !== 0) {
    throw new Error(
      connectionsRes.error?.message ||
        `Nepodařilo se načíst sdílené senzory (stav ${connectionsRes.status}).`,
    );
  }

  if (!Array.isArray(connectionsRes.data) || connectionsRes.data.length === 0) {
    throw new Error(
      'Přihlášení proběhlo, ale na tomto účtu LibreLinkUp není sdílen žádný senzor. V mobilní aplikaci FreeStyle LibreLink v menu "Sdílení / Propojené aplikace → LibreLinkUp" přidejte tento e-mail jako sledující osobu.',
    );
  }

  const selected =
    (patientId && connectionsRes.data.find((c) => c.patientId === patientId)) || connectionsRes.data[0];

  const graphRes = await fetchLluJson<{
    status: number;
    data?: {
      connection?: LluConnection;
      graphData?: LluMeasurement[];
    };
    error?: { message?: string };
  }>(`${baseUrl}/llu/connections/${encodeURIComponent(selected.patientId)}/graph`, {
    method: 'GET',
    headers: authHeaders,
  });

  if (graphRes.status === 920) {
    throw new Error(
      'Služba LibreLinkUp vyžaduje novější verzi klienta (stav 920). Aktualizujte prosím LibreBar11 na nejnovější verzi.',
    );
  }

  if (graphRes.status !== 0) {
    throw new Error(
      graphRes.error?.message ||
        `Nepodařilo se načíst graf glykémie (stav ${graphRes.status}).`,
    );
  }

  const activeConnection = graphRes.data?.connection || selected;
  const current = activeConnection.glucoseMeasurement || activeConnection.glucoseItem || selected.glucoseMeasurement;
  const history = Array.isArray(graphRes.data?.graphData) ? graphRes.data.graphData : [];

  return {
    connections: connectionsRes.data.map((c) => ({
      patientId: c.patientId,
      name: [c.firstName, c.lastName].filter(Boolean).join(' ') || 'Sledovaný pacient',
    })),
    patientId: activeConnection.patientId,
    patientName: [activeConnection.firstName, activeConnection.lastName].filter(Boolean).join(' ') || 'Senzor Libre 2+',
    sensor: activeConnection.sensor || null,
    targetLowMgDl: activeConnection.targetLow || 70,
    targetHighMgDl: activeConnection.targetHigh || 180,
    current,
    history,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.post('/api/llu/connect', async (req: Request, res: Response) => {
    try {
      const { email, password, region } = req.body as {
        email?: unknown;
        password?: unknown;
        region?: unknown;
      };

      if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        email.trim().length === 0 ||
        email.trim().length > 254 ||
        password.length === 0 ||
        password.length > 512
      ) {
        res.status(400).json({ error: 'Zadejte prosím platný e-mail a heslo k účtu LibreLinkUp.' });
        return;
      }

      const safeRegion = typeof region === 'string' && region.trim() ? region.trim() : 'eu';
      const auth = await loginToLlu(email.trim(), password, safeRegion);
      const payload = await fetchPatientGraph(auth.baseUrl, auth.token, auth.userId);

      res.json({
        session: {
          baseUrl: auth.baseUrl,
          token: auth.token,
          userId: auth.userId,
          expires: auth.expires,
          userName: auth.userName,
        },
        ...payload,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nepodařilo se připojit k LibreLinkUp.';
      res.status(401).json({ error: message });
    }
  });

  app.post('/api/llu/refresh', async (req: Request, res: Response) => {
    try {
      const { baseUrl, token, userId, patientId } = req.body as {
        baseUrl?: unknown;
        token?: unknown;
        userId?: unknown;
        patientId?: unknown;
      };

      if (
        typeof baseUrl !== 'string' ||
        typeof token !== 'string' ||
        typeof userId !== 'string' ||
        !baseUrl ||
        !token ||
        !userId ||
        token.length > 4096 ||
        userId.length > 128
      ) {
        res.status(400).json({ error: 'Chybí aktivní relace LibreLinkUp.' });
        return;
      }

      if (!/^https:\/\/api(?:-[a-z0-9]{2,4})?\.libreview\.io$/.test(baseUrl)) {
        res.status(400).json({ error: 'Neplatná adresa regionálního serveru LibreView.' });
        return;
      }

      if (patientId !== undefined && (typeof patientId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(patientId))) {
        res.status(400).json({ error: 'Neplatný identifikátor sledovaného senzoru.' });
        return;
      }

      const payload = await fetchPatientGraph(baseUrl, token, userId, patientId);
      res.json(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Obnovení dat z LibreLinkUp selhalo.';
      res.status(401).json({ error: message });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`LibreBar11 server běží na http://0.0.0.0:${port}`);
  });
}

startServer();
