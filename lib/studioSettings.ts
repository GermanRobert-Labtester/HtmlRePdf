/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { resolveDataDirs } from './linux.ts';

export type RenderEngineDpi = 150 | 300 | 600;
export type RenderWaitStrategy = 'networkidle0' | 'networkidle2' | 'domcontentloaded';
export type RenderFontHinting = 'full-prepress' | 'slight' | 'none';
export type RenderPdfStandard = 'PDF/X-4' | 'PDF/A-3u' | 'PDF/UA-2' | 'Standard';

export type AgentAutoCoercionLevel = 'strict-reject' | 'safe-coerce' | 'aggressive-repair';
export type AgentTokenBudgetCap = 2000 | 4000 | 8000 | 16000;

export type FedoraRetentionQuotaMb = 250 | 500 | 1000 | 2500;
export type FedoraDefaultTunedProfile = 'throughput-performance' | 'latency-performance' | 'balanced';

export interface RenderEngineProfileSettings {
  defaultDpi: RenderEngineDpi;
  waitStrategy: RenderWaitStrategy;
  fontHinting: RenderFontHinting;
  pdfStandardDefault: RenderPdfStandard;
}

export interface AgentGovernancePolicySettings {
  autoCoercionLevel: AgentAutoCoercionLevel;
  defaultTokenBudgetCap: AgentTokenBudgetCap;
  autoSignReceipts: boolean;
  semanticCacheDefault: boolean;
}

export interface FedoraSandboxPolicySettings {
  autoBtrfsReflinkSnapshots: boolean;
  ssrfLoopbackStrictMode: boolean;
  outputRetentionQuotaMb: FedoraRetentionQuotaMb;
  defaultTunedProfile: FedoraDefaultTunedProfile;
}

export interface StudioPhase10Settings {
  renderEngineProfile: RenderEngineProfileSettings;
  agentGovernancePolicy: AgentGovernancePolicySettings;
  fedoraSandboxPolicy: FedoraSandboxPolicySettings;
  updatedAt: string;
}

export const DEFAULT_STUDIO_PHASE10_SETTINGS: StudioPhase10Settings = {
  renderEngineProfile: {
    defaultDpi: 300,
    waitStrategy: 'networkidle0',
    fontHinting: 'full-prepress',
    pdfStandardDefault: 'Standard',
  },
  agentGovernancePolicy: {
    autoCoercionLevel: 'safe-coerce',
    defaultTokenBudgetCap: 8000,
    autoSignReceipts: true,
    semanticCacheDefault: true,
  },
  fedoraSandboxPolicy: {
    autoBtrfsReflinkSnapshots: false,
    ssrfLoopbackStrictMode: true,
    outputRetentionQuotaMb: 500,
    defaultTunedProfile: 'throughput-performance',
  },
  updatedAt: new Date(0).toISOString(),
};

const { projectRoot } = resolveDataDirs();
const STUDIO_DATA_DIR = path.join(projectRoot, '.studio-data');
const STUDIO_SETTINGS_PATH = path.join(STUDIO_DATA_DIR, 'studio-settings.json');

const ALLOWED_DPI: RenderEngineDpi[] = [150, 300, 600];
const ALLOWED_WAIT: RenderWaitStrategy[] = ['networkidle0', 'networkidle2', 'domcontentloaded'];
const ALLOWED_HINTING: RenderFontHinting[] = ['full-prepress', 'slight', 'none'];
const ALLOWED_PDF_STD: RenderPdfStandard[] = ['PDF/X-4', 'PDF/A-3u', 'PDF/UA-2', 'Standard'];
const ALLOWED_COERCION: AgentAutoCoercionLevel[] = ['strict-reject', 'safe-coerce', 'aggressive-repair'];
const ALLOWED_BUDGET: AgentTokenBudgetCap[] = [2000, 4000, 8000, 16000];
const ALLOWED_QUOTA: FedoraRetentionQuotaMb[] = [250, 500, 1000, 2500];
const ALLOWED_TUNED: FedoraDefaultTunedProfile[] = ['throughput-performance', 'latency-performance', 'balanced'];

function pickEnum<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export function sanitizeStudioPhase10Settings(
  raw: unknown,
  base: StudioPhase10Settings = DEFAULT_STUDIO_PHASE10_SETTINGS
): StudioPhase10Settings {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, any>) : {};
  const r = src.renderEngineProfile && typeof src.renderEngineProfile === 'object' ? src.renderEngineProfile : {};
  const a = src.agentGovernancePolicy && typeof src.agentGovernancePolicy === 'object' ? src.agentGovernancePolicy : {};
  const f = src.fedoraSandboxPolicy && typeof src.fedoraSandboxPolicy === 'object' ? src.fedoraSandboxPolicy : {};

  return {
    renderEngineProfile: {
      defaultDpi: pickEnum(Number(r.defaultDpi), ALLOWED_DPI, base.renderEngineProfile.defaultDpi),
      waitStrategy: pickEnum(r.waitStrategy, ALLOWED_WAIT, base.renderEngineProfile.waitStrategy),
      fontHinting: pickEnum(r.fontHinting, ALLOWED_HINTING, base.renderEngineProfile.fontHinting),
      pdfStandardDefault: pickEnum(r.pdfStandardDefault, ALLOWED_PDF_STD, base.renderEngineProfile.pdfStandardDefault),
    },
    agentGovernancePolicy: {
      autoCoercionLevel: pickEnum(a.autoCoercionLevel, ALLOWED_COERCION, base.agentGovernancePolicy.autoCoercionLevel),
      defaultTokenBudgetCap: pickEnum(Number(a.defaultTokenBudgetCap), ALLOWED_BUDGET, base.agentGovernancePolicy.defaultTokenBudgetCap),
      autoSignReceipts:
        typeof a.autoSignReceipts === 'boolean' ? a.autoSignReceipts : base.agentGovernancePolicy.autoSignReceipts,
      semanticCacheDefault:
        typeof a.semanticCacheDefault === 'boolean' ? a.semanticCacheDefault : base.agentGovernancePolicy.semanticCacheDefault,
    },
    fedoraSandboxPolicy: {
      autoBtrfsReflinkSnapshots:
        typeof f.autoBtrfsReflinkSnapshots === 'boolean'
          ? f.autoBtrfsReflinkSnapshots
          : base.fedoraSandboxPolicy.autoBtrfsReflinkSnapshots,
      ssrfLoopbackStrictMode:
        typeof f.ssrfLoopbackStrictMode === 'boolean'
          ? f.ssrfLoopbackStrictMode
          : base.fedoraSandboxPolicy.ssrfLoopbackStrictMode,
      outputRetentionQuotaMb: pickEnum(
        Number(f.outputRetentionQuotaMb),
        ALLOWED_QUOTA,
        base.fedoraSandboxPolicy.outputRetentionQuotaMb
      ),
      defaultTunedProfile: pickEnum(
        f.defaultTunedProfile,
        ALLOWED_TUNED,
        base.fedoraSandboxPolicy.defaultTunedProfile
      ),
    },
    updatedAt: typeof src.updatedAt === 'string' && src.updatedAt ? src.updatedAt : new Date().toISOString(),
  };
}

let cachedSettings: StudioPhase10Settings | null = null;

export function getStudioPhase10SettingsSync(): StudioPhase10Settings {
  if (cachedSettings) return cachedSettings;
  try {
    if (fs.existsSync(STUDIO_SETTINGS_PATH)) {
      const raw = JSON.parse(fs.readFileSync(STUDIO_SETTINGS_PATH, 'utf-8'));
      cachedSettings = sanitizeStudioPhase10Settings(raw, DEFAULT_STUDIO_PHASE10_SETTINGS);
      return cachedSettings;
    }
  } catch {
    // ignore corrupt settings file and fall back to defaults
  }
  cachedSettings = sanitizeStudioPhase10Settings(DEFAULT_STUDIO_PHASE10_SETTINGS, DEFAULT_STUDIO_PHASE10_SETTINGS);
  return cachedSettings;
}

export async function loadStudioPhase10SettingsFromDisk(): Promise<StudioPhase10Settings> {
  try {
    const rawText = await fsp.readFile(STUDIO_SETTINGS_PATH, 'utf-8');
    const parsed = JSON.parse(rawText);
    cachedSettings = sanitizeStudioPhase10Settings(parsed, DEFAULT_STUDIO_PHASE10_SETTINGS);
    return cachedSettings;
  } catch {
    cachedSettings = sanitizeStudioPhase10Settings(DEFAULT_STUDIO_PHASE10_SETTINGS, DEFAULT_STUDIO_PHASE10_SETTINGS);
    return cachedSettings;
  }
}

export async function saveStudioPhase10SettingsToDisk(patch: unknown): Promise<StudioPhase10Settings> {
  const current = await loadStudioPhase10SettingsFromDisk();
  const next = sanitizeStudioPhase10Settings(
    {
      ...(patch && typeof patch === 'object' ? (patch as Record<string, unknown>) : {}),
      updatedAt: new Date().toISOString(),
    },
    current
  );
  await fsp.mkdir(STUDIO_DATA_DIR, { recursive: true });
  const tmpPath = `${STUDIO_SETTINGS_PATH}.${crypto.randomUUID().slice(0, 6)}.tmp`;
  await fsp.writeFile(tmpPath, JSON.stringify(next, null, 2), 'utf-8');
  await fsp.rename(tmpPath, STUDIO_SETTINGS_PATH);
  cachedSettings = next;
  return next;
}

export async function resetStudioPhase10SettingsOnDisk(): Promise<StudioPhase10Settings> {
  const next: StudioPhase10Settings = {
    renderEngineProfile: { ...DEFAULT_STUDIO_PHASE10_SETTINGS.renderEngineProfile },
    agentGovernancePolicy: { ...DEFAULT_STUDIO_PHASE10_SETTINGS.agentGovernancePolicy },
    fedoraSandboxPolicy: { ...DEFAULT_STUDIO_PHASE10_SETTINGS.fedoraSandboxPolicy },
    updatedAt: new Date().toISOString(),
  };
  await fsp.mkdir(STUDIO_DATA_DIR, { recursive: true });
  const tmpPath = `${STUDIO_SETTINGS_PATH}.${crypto.randomUUID().slice(0, 6)}.tmp`;
  await fsp.writeFile(tmpPath, JSON.stringify(next, null, 2), 'utf-8');
  await fsp.rename(tmpPath, STUDIO_SETTINGS_PATH);
  cachedSettings = next;
  return next;
}
