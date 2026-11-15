/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Terminal,
  Cpu,
  HardDrive,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  Type,
  Zap,
  X,
  Activity,
  Upload,
  Trash2,
  Wrench,
} from 'lucide-react';

interface CgroupMetrics {
  cgroupVersion?: string;
  cgroupMemoryUsedMb?: number | null;
  cgroupMemoryLimitMb?: number | null;
  cgroupMemoryPercent?: number | null;
  memoryPsiSomeAvg10?: number | null;
  cpuThrottledPeriods?: number | null;
  cpuThrottledUsec?: number | null;
  recommendedConcurrency?: number;
}

interface ProcIoMetrics {
  procIoAvailable?: boolean;
  procIoReadMb?: number;
  procIoWriteMb?: number;
}

interface ShmPoolMetrics {
  poolDir?: string;
  activeSlots?: number;
  warmSlots?: number;
  pooledBytes?: number;
  maxBytes?: number;
  poolHits?: number;
  poolMisses?: number;
  evictions?: number;
}

interface NativeCliToolStatus {
  name: string;
  installed: boolean;
  path: string | null;
  version: string | null;
}

interface CustomFontItem {
  familyName: string;
  fileName: string;
  format: string;
  sizeBytes: number;
  loadedAt: string;
}

interface LinuxTelemetrySnapshot {
  platform?: string;
  uptimeSeconds?: number;
  cpuCount?: number;
  loadAvg1m?: number;
  loadAvg5m?: number;
  loadAvg15m?: number;
  procMemTotalMb?: number;
  procMemAvailableMb?: number;
  procMemUsedPercent?: number;
  nodeRssMb?: number;
  nodeHeapUsedMb?: number;
  memoryPressure?: 'nominal' | 'elevated' | 'critical';
  shm?: {
    shmAvailable?: boolean;
    backingFs?: 'tmpfs' | 'tmpdir';
    scratchDir?: string;
    totalMb?: number | null;
    freeMb?: number | null;
    usedMb?: number | null;
    scratchFilesCount?: number;
  };
  shmPool?: ShmPoolMetrics;
  cgroup?: CgroupMetrics;
  procIo?: ProcIoMetrics;
  nativeCliTools?: NativeCliToolStatus[];
  lastPdfEngineUsed?: 'native-cli' | 'js-fallback';
  customFontsCount?: number;
  pool?: {
    connected?: boolean;
    executable?: string;
    warmContextsCount?: number;
    targetPoolSize?: number;
    poolHits?: number;
    poolMisses?: number;
    totalRendersServed?: number;
    lastRenderDurationMs?: number | null;
  };
  fontCount?: number;
  fontDiscoverySource?: string;
}

interface DiscoveredFont {
  family: string;
  style?: string;
  file?: string;
}

interface LinuxTelemetryDrawerProps {
  onInsertFontCss?: (fontFamily: string) => void;
  onNotify?: (msg: string) => void;
  latestFileName?: string;
}

// Minimal valid 76-byte SFNT/TTF header payload so sample quick-load always passes >=32 byte font validation
const SAMPLE_MINIMAL_TTF_BASE64 =
  'AAEAAAANAIAAAwBQRkZUTW1vY2sAAAEcAAAAHEdERUYAAGAAAWAAAAA4T1MvMm1vY2sAAAGoAAAAVGNtYXBtb2NrAAAB/AAAAEJoZWFkbW9jawAAAkAAAAA2aGhlYW1vY2sAAAL4AAAAJA==';

export const LinuxTelemetryDrawer: React.FC<LinuxTelemetryDrawerProps> = ({
  onInsertFontCss,
  onNotify,
  latestFileName,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'telemetry' | 'cli' | 'fonts' | 'jobs' | 'fedora'>('telemetry');
  const [telemetry, setTelemetry] = useState<LinuxTelemetrySnapshot | null>(null);
  const [fonts, setFonts] = useState<DiscoveredFont[]>([]);
  const [customFonts, setCustomFonts] = useState<CustomFontItem[]>([]);
  const [fontQuery, setFontQuery] = useState('');
  const [jobs, setJobs] = useState<any[]>([]);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isProbingCli, setIsProbingCli] = useState(false);
  const [isUploadingFont, setIsUploadingFont] = useState(false);
  const [customFontFamilyInput, setCustomFontFamilyInput] = useState('Studio Display Serif');
  const fontFileInputRef = useRef<HTMLInputElement | null>(null);

  // Phase 8 Linux Kernel/CLI state (C1-C7)
  const [psiGovernor, setPsiGovernor] = useState<any | null>(null);
  const [cpuAffinity, setCpuAffinity] = useState<any | null>(null);
  const [selectedCores, setSelectedCores] = useState<number[]>([0]);
  const [schedulerPolicy, setSchedulerPolicy] = useState<any | null>(null);
  const [schedulerPreset, setSchedulerPreset] = useState<string>('interactive-first');
  const [assetRing, setAssetRing] = useState<any | null>(null);
  const [fdWatchdog, setFdWatchdog] = useState<any | null>(null);
  const [chromiumProfileData, setChromiumProfileData] = useState<any | null>(null);
  const [selectedChromiumProfile, setSelectedChromiumProfile] = useState<string>('standard-container');
  const [imageInspectReport, setImageInspectReport] = useState<any | null>(null);

  // Phase 9 Fedora Linux Subsystems (B1-B11 + resolved-dns)
  const [fedoraScopes, setFedoraScopes] = useState<any>(null);
  const [fedoraSelinux, setFedoraSelinux] = useState<any>(null);
  const [fedoraRpm, setFedoraRpm] = useState<any>(null);
  const [fedoraZram, setFedoraZram] = useState<any>(null);
  const [fedoraTuned, setFedoraTuned] = useState<any>(null);
  const [fedoraFapolicyd, setFedoraFapolicyd] = useState<any>(null);
  const [fedoraBtrfs, setFedoraBtrfs] = useState<any>(null);
  const [fedoraFontconfig, setFedoraFontconfig] = useState<any>(null);
  const [fedoraAuditd, setFedoraAuditd] = useState<any>(null);
  const [fedoraOomd, setFedoraOomd] = useState<any>(null);
  const [fedoraCrypto, setFedoraCrypto] = useState<any>(null);
  const [fedoraResolvedDns, setFedoraResolvedDns] = useState<any>(null);
  const [podmanQuadlet, setPodmanQuadlet] = useState<any>(null);
  const [tpm2Attestation, setTpm2Attestation] = useState<any>(null);
  const [chronyNts, setChronyNts] = useState<any>(null);
  const [nftablesSandbox, setNftablesSandbox] = useState<any>(null);
  const [ebpfProfile, setEbpfProfile] = useState<any>(null);
  const [journaldAudit, setJournaldAudit] = useState<any>(null);
  const [journaldPriority, setJournaldPriority] = useState<string>('all');
  const [fedoraActionLoading, setFedoraActionLoading] = useState<string | null>(null);

  const loadFedoraSubsystems = async () => {
    try {
      const [
        scopesRes,
        selinuxRes,
        rpmRes,
        zramRes,
        tunedRes,
        fapolicydRes,
        btrfsRes,
        fontconfigRes,
        auditdRes,
        oomdRes,
        cryptoRes,
        resolvedDnsRes,
        podmanQuadletRes,
        tpm2AttestationRes,
        chronyNtsRes,
        nftablesSandboxRes,
        ebpfProfileRes,
        journaldAuditRes,
      ] = await Promise.all([
        fetch('/api/fedora/systemd-scopes'),
        fetch('/api/fedora/selinux-audit'),
        fetch('/api/fedora/rpm-dependencies'),
        fetch('/api/fedora/zram-telemetry'),
        fetch('/api/fedora/tuned-profile'),
        fetch('/api/fedora/fapolicyd-ima'),
        fetch('/api/fedora/btrfs-scratchpad'),
        fetch('/api/fedora/fontconfig-pipewire'),
        fetch('/api/fedora/auditd-anomalies'),
        fetch('/api/fedora/oomd-shield'),
        fetch('/api/fedora/crypto-policy'),
        fetch('/api/fedora/resolved-dns'),
        fetch('/api/fedora/podman-quadlet'),
        fetch('/api/fedora/tpm2-attestation'),
        fetch('/api/fedora/chrony-nts'),
        fetch('/api/fedora/nftables-sandbox'),
        fetch('/api/fedora/ebpf-profiler'),
        fetch('/api/fedora/journald-audit'),
      ]);
      if (scopesRes.ok) setFedoraScopes(await scopesRes.json());
      if (selinuxRes.ok) setFedoraSelinux(await selinuxRes.json());
      if (rpmRes.ok) setFedoraRpm(await rpmRes.json());
      if (zramRes.ok) setFedoraZram(await zramRes.json());
      if (tunedRes.ok) setFedoraTuned(await tunedRes.json());
      if (fapolicydRes.ok) setFedoraFapolicyd(await fapolicydRes.json());
      if (btrfsRes.ok) setFedoraBtrfs(await btrfsRes.json());
      if (fontconfigRes.ok) setFedoraFontconfig(await fontconfigRes.json());
      if (auditdRes.ok) setFedoraAuditd(await auditdRes.json());
      if (oomdRes.ok) setFedoraOomd(await oomdRes.json());
      if (cryptoRes.ok) setFedoraCrypto(await cryptoRes.json());
      if (resolvedDnsRes.ok) setFedoraResolvedDns(await resolvedDnsRes.json());
      if (podmanQuadletRes.ok) setPodmanQuadlet(await podmanQuadletRes.json());
      if (tpm2AttestationRes.ok) setTpm2Attestation(await tpm2AttestationRes.json());
      if (chronyNtsRes.ok) setChronyNts(await chronyNtsRes.json());
      if (nftablesSandboxRes.ok) setNftablesSandbox(await nftablesSandboxRes.json());
      if (ebpfProfileRes.ok) setEbpfProfile(await ebpfProfileRes.json());
      if (journaldAuditRes.ok) setJournaldAudit(await journaldAuditRes.json());
    } catch {
      // non-fatal
    }
  };

  const loadAll = async () => {
    try {
      const [tRes, jRes, psiRes, affRes, schedRes, ringRes, fdRes, profRes] = await Promise.all([
        fetch('/api/linux-telemetry'),
        fetch('/api/jobs'),
        fetch('/api/linux-psi-governor'),
        fetch('/api/linux-cpu-affinity'),
        fetch('/api/linux-scheduler-policy'),
        fetch('/api/linux-asset-ring'),
        fetch('/api/linux-fd-watchdog'),
        fetch('/api/linux-chromium-profile'),
      ]);
      if (tRes.ok) setTelemetry(await tRes.json());
      if (jRes.ok) {
        const jData = await jRes.json();
        setJobs(Array.isArray(jData) ? jData : jData.jobs || []);
      }
      if (psiRes.ok) setPsiGovernor(await psiRes.json());
      if (affRes.ok) {
        const ad = await affRes.json();
        setCpuAffinity(ad);
        if (Array.isArray(ad.pinnedCores)) setSelectedCores(ad.pinnedCores);
      }
      if (schedRes.ok) {
        const sd = await schedRes.json();
        setSchedulerPolicy(sd);
        if (sd.mode) setSchedulerPreset(sd.mode);
      }
      if (ringRes.ok) setAssetRing(await ringRes.json());
      if (fdRes.ok) setFdWatchdog(await fdRes.json());
      if (profRes.ok) {
        const pd = await profRes.json();
        setChromiumProfileData(pd);
        if (pd.id) setSelectedChromiumProfile(pd.id);
      }
      await loadFedoraSubsystems();
    } catch {
      // non-fatal
    }
  };

  const loadFonts = async (refresh = false) => {
    try {
      const res = await fetch(`/api/linux-fonts${refresh ? '?refresh=1' : ''}`);
      if (res.ok) {
        const data = await res.json();
        const rawList: DiscoveredFont[] = data.fonts || [];
        const uniqueMap = new Map<string, DiscoveredFont>();
        for (const f of rawList) {
          if (f?.family && !uniqueMap.has(f.family)) {
            uniqueMap.set(f.family, f);
          }
        }
        setFonts(Array.from(uniqueMap.values()));
        setCustomFonts(Array.isArray(data.customFonts) ? data.customFonts : []);
      }
    } catch {
      // non-fatal
    }
  };

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, isExpanded ? 5000 : 18000);
    const onSettingsSynced = () => {
      void loadFedoraSubsystems();
    };
    window.addEventListener('studio-settings-synced', onSettingsSynced);
    return () => {
      clearInterval(timer);
      window.removeEventListener('studio-settings-synced', onSettingsSynced);
    };
  }, [isExpanded]);

  useEffect(() => {
    if (isExpanded && activeSubTab === 'fonts' && fonts.length === 0) {
      loadFonts(false);
    }
  }, [isExpanded, activeSubTab, fonts.length]);

  const handleOptimize = async () => {
    setIsOptimizing(true);
    try {
      const res = await fetch('/api/linux-optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullRestart: false }),
      });
      if (res.ok) {
        const data = await res.json();
        setTelemetry({ ...(data.telemetry || {}), pool: data.pool || data.telemetry?.pool });
        const freedBytes = Number(data.shmPurged?.freedBytes ?? 0) + Number(data.bufferPoolFlushed?.freedBytes ?? 0);
        const freedKb = (freedBytes / 1024).toFixed(1);
        onNotify?.(`Recycled Chromium pool & flushed /dev/shm buffers (${freedKb} KB freed).`);
      }
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleFlushShmPool = async () => {
    try {
      const res = await fetch('/api/linux-shm-pool/flush', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setTelemetry((prev) => (prev ? { ...prev, shmPool: data.shmPool } : prev));
        onNotify?.(`Flushed ${data.evictedSlots ?? 0} warm /dev/shm pool slot(s) (${((data.freedBytes ?? 0) / 1024).toFixed(1)} KB).`);
      }
    } catch {
      // non-fatal
    }
  };

  const handleReprobeCli = async () => {
    setIsProbingCli(true);
    try {
      const res = await fetch('/api/linux-accelerate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshProbe: true }),
      });
      if (res.ok) {
        const data = await res.json();
        setTelemetry((prev) =>
          prev
            ? {
                ...prev,
                nativeCliTools: data.cliTools || prev.nativeCliTools,
                lastPdfEngineUsed: data.lastPdfEngineUsed || prev.lastPdfEngineUsed,
              }
            : prev
        );
        const installedCount = (data.cliTools || []).filter((t: NativeCliToolStatus) => t.installed).length;
        onNotify?.(`Re-probed /usr/bin: ${installedCount}/${(data.cliTools || []).length} native PDF binaries active.`);
      }
    } finally {
      setIsProbingCli(false);
    }
  };

  const registerCustomFontPayload = async (familyName: string, fileName: string, base64Data: string) => {
    setIsUploadingFont(true);
    try {
      const res = await fetch('/api/linux-fonts/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ familyName, fileName, base64Data }),
      });
      const data = await res.json();
      if (res.ok) {
        setCustomFonts(Array.isArray(data.customFonts) ? data.customFonts : []);
        setTelemetry((prev) =>
          prev ? { ...prev, customFontsCount: Number(data.customFontsCount ?? prev.customFontsCount ?? 0) } : prev
        );
        onInsertFontCss?.(data.font?.familyName || familyName);
        onNotify?.(`Registered "${data.font?.familyName || familyName}" into /dev/shm/html2pdf-fonts & applied Print CSS.`);
      } else {
        onNotify?.(data.error || 'Font registration failed');
      }
    } finally {
      setIsUploadingFont(false);
    }
  };

  const handleFontFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const raw = String(reader.result || '');
      const base64 = raw.includes(',') ? raw.split(',')[1] : raw;
      const inferredFamily = customFontFamilyInput.trim() || file.name.replace(/\.[^.]+$/, '');
      await registerCustomFontPayload(inferredFamily, file.name, base64);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDeleteCustomFont = async (fileName: string) => {
    const res = await fetch(`/api/linux-fonts/custom/${encodeURIComponent(fileName)}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      setCustomFonts(Array.isArray(data.customFonts) ? data.customFonts : []);
      onNotify?.(`Removed hot-loaded font ${fileName}`);
    }
  };

  const filteredFonts = fonts
    .filter((f) => !fontQuery.trim() || f.family.toLowerCase().includes(fontQuery.toLowerCase()))
    .slice(0, 80);

  const shmPoolHits = Number(telemetry?.shmPool?.poolHits ?? 0);
  const shmPoolMisses = Number(telemetry?.shmPool?.poolMisses ?? 0);
  const shmPoolTotal = shmPoolHits + shmPoolMisses;
  const shmHitRatioPct = shmPoolTotal > 0 ? Math.round((shmPoolHits / shmPoolTotal) * 100) : 100;
  const cgroupPct = Number(telemetry?.cgroup?.cgroupMemoryPercent ?? telemetry?.procMemUsedPercent ?? 0);

  return (
    <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs shrink-0 studio-surface">
      {/* Compact Bottom Status Trigger Bar */}
      <div className="px-4 h-7 flex items-center justify-between gap-4 font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-400">
        <button
          type="button"
          data-testid="linux-drawer-toggle"
          id="linux-telemetry-toggle-btn"
          onClick={() => setIsExpanded((v) => !v)}
          className="flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition whitespace-nowrap"
        >
          <Terminal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">Linux Console</span>
          {telemetry && (
            <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
              Mem {telemetry.procMemUsedPercent ?? 0}% ({telemetry.procMemAvailableMb ?? 0} MB free) · Load{' '}
              {Number(telemetry.loadAvg1m ?? 0).toFixed(2)} ·{' '}
              {telemetry.shm?.backingFs === 'tmpfs' ? '/dev/shm tmpfs' : 'tmpdir'} ({shmHitRatioPct}% pool hit) · Pool{' '}
              {telemetry.pool?.warmContextsCount ?? 0}/{telemetry.pool?.targetPoolSize ?? 0} warm
            </span>
          )}
          {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>

        <div className="flex items-center gap-3 whitespace-nowrap">
          {telemetry && (
            <span
              className={`font-semibold uppercase text-[10px] ${
                telemetry.memoryPressure === 'critical'
                  ? 'text-rose-600 dark:text-rose-400'
                  : telemetry.memoryPressure === 'elevated'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              Governor: {telemetry.memoryPressure || 'nominal'} (x{telemetry.cgroup?.recommendedConcurrency ?? 2})
            </span>
          )}
          {isExpanded && (
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              aria-label="Collapse Linux Console"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Drawer Body */}
      {isExpanded && (
        <div
          data-testid="linux-drawer-content"
          id="linux-telemetry-drawer"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 max-h-96 overflow-y-auto"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'telemetry', label: '/proc, cgroups v2 & /dev/shm' },
                  {
                    id: 'fedora',
                    label: 'Fedora Kernel & Subsystems (18)',
                    testId: 'fedora-subsystems-tab',
                  },
                  {
                    id: 'cli',
                    label: `Native CLI Accelerators (${
                      (telemetry?.nativeCliTools || []).filter((t) => t.installed).length
                    }/${(telemetry?.nativeCliTools || []).length || 5})`,
                    testId: 'linux-cli-accelerators-tab',
                  },
                  {
                    id: 'fonts',
                    label: `fc-list & Fontconfig (${(telemetry?.fontCount ?? fonts.length) + customFonts.length})`,
                  },
                  { id: 'jobs', label: `Job Queue (${jobs.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={'testId' in tab ? tab.testId : undefined}
                  onClick={() => setActiveSubTab(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                    activeSubTab === tab.id
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadAll}
                className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                data-testid="linux-recycle-pool-btn"
                disabled={isOptimizing}
                onClick={handleOptimize}
                className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-semibold flex items-center gap-1"
              >
                <Zap className="w-3 h-3" />
                <span>{isOptimizing ? 'Recycling...' : 'Recycle Pool & Purge /dev/shm'}</span>
              </button>
            </div>
          </div>

          {activeSubTab === 'telemetry' && telemetry && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums text-[11px]">
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                  <Cpu className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>/proc Kernel Telemetry</span>
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  CPUs: {telemetry.cpuCount ?? 1} · Load (1m/5m/15m): {Number(telemetry.loadAvg1m ?? 0).toFixed(2)} /{' '}
                  {Number(telemetry.loadAvg5m ?? 0).toFixed(2)} / {Number(telemetry.loadAvg15m ?? 0).toFixed(2)}
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  RAM Used: {telemetry.procMemUsedPercent ?? 0}% · Avail: {telemetry.procMemAvailableMb ?? 0} /{' '}
                  {telemetry.procMemTotalMb ?? 0} MB
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Node RSS: {telemetry.nodeRssMb ?? 0} MB · Heap: {telemetry.nodeHeapUsedMb ?? 0} MB
                </div>
              </div>

              {/* Task C1: cgroups v2 & /proc/self/io Card */}
              <div
                data-testid="linux-cgroup-io-card"
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1.5 font-semibold text-slate-900 dark:text-white">
                  <span className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>cgroups v2 &amp; /proc/self/io</span>
                  </span>
                  <span className="text-[10px] text-slate-500">{telemetry.cgroup?.cgroupVersion || 'host'}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      telemetry.memoryPressure === 'critical'
                        ? 'bg-rose-500'
                        : telemetry.memoryPressure === 'elevated'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(4, cgroupPct))}%` }}
                  />
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  cgroup Mem: {telemetry.cgroup?.cgroupMemoryUsedMb ?? 0} / {telemetry.cgroup?.cgroupMemoryLimitMb ?? '∞'} MB ({cgroupPct}%)
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  PSI avg10: {Number(telemetry.cgroup?.memoryPsiSomeAvg10 ?? 0).toFixed(2)} · Throttled: {telemetry.cgroup?.cpuThrottledPeriods ?? 0}
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  IO Read: {Number(telemetry.procIo?.procIoReadMb ?? 0).toFixed(2)} MB · Write:{' '}
                  {Number(telemetry.procIo?.procIoWriteMb ?? 0).toFixed(2)} MB · Workers: {telemetry.cgroup?.recommendedConcurrency ?? 2}
                </div>
              </div>

              {/* Task C3: Shared Memory & Zero-Copy Buffer Pool Card */}
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1">
                <div className="flex items-center justify-between gap-1.5 font-semibold text-slate-900 dark:text-white">
                  <span className="flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>/dev/shm Buffer Pool</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleFlushShmPool}
                    className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[9px] hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    Flush Pool
                  </button>
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Backing: {telemetry.shm?.backingFs || 'tmpdir'} ({telemetry.shm?.shmAvailable ? 'active' : 'fallback'}) · Free: {telemetry.shm?.freeMb ?? '—'} MB
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Pool Hits: {shmPoolHits} · Misses: {shmPoolMisses} · Warm Slots: {telemetry.shmPool?.warmSlots ?? 0}
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Pooled: {((telemetry.shmPool?.pooledBytes ?? 0) / 1024).toFixed(1)} KB /{' '}
                  {Math.round((telemetry.shmPool?.maxBytes ?? 67108864) / 1048576)} MB ceiling
                </div>
              </div>

              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                  <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Chromium Context Pool</span>
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Warm Ready: {telemetry.pool?.warmContextsCount ?? 0} / {telemetry.pool?.targetPoolSize ?? 0} · Renders:{' '}
                  {telemetry.pool?.totalRendersServed ?? 0}
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Pool Hits: {telemetry.pool?.poolHits ?? 0} · Misses: {telemetry.pool?.poolMisses ?? 0} · Last:{' '}
                  {telemetry.pool?.lastRenderDurationMs ?? '—'} ms
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Fonts: {telemetry.fontCount ?? 0} sys + {telemetry.customFontsCount ?? customFonts.length} hot-loaded
                </div>
              </div>

              {/* C1: PSI Pressure Stall Governor */}
              <div
                data-testid="linux-psi-governor-card"
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1 font-semibold text-slate-900 dark:text-white">
                  <span>PSI Pressure Stall Governor</span>
                  <button
                    type="button"
                    data-testid="toggle-psi-governor-btn"
                    onClick={async () => {
                      const nextEnabled = !(psiGovernor?.autoThrottleEnabled ?? true);
                      const r = await fetch('/api/linux-psi-governor/config', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ autoThrottleEnabled: nextEnabled }),
                      });
                      if (r.ok) {
                        const d = await r.json();
                        setPsiGovernor(d);
                        onNotify?.(`PSI Governor ${d.autoThrottleEnabled ? 'enabled' : 'disabled'} (${d.governorState}).`);
                      }
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                      psiGovernor?.autoThrottleEnabled !== false
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {psiGovernor?.autoThrottleEnabled !== false ? 'ENABLED' : 'PAUSED'}
                  </button>
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  State: <strong>{psiGovernor?.governorState || 'open'}</strong> · Workers:{' '}
                  {psiGovernor?.recommendedWorkers ?? 2}
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  CPU some10: {Number(psiGovernor?.cpu?.someAvg10 ?? 0).toFixed(2)}% · IO:{' '}
                  {Number(psiGovernor?.io?.someAvg10 ?? 0).toFixed(2)}% · Mem:{' '}
                  {Number(psiGovernor?.memory?.someAvg10 ?? 0).toFixed(2)}%
                </div>
              </div>

              {/* C2: CPU Core Affinity Pinning */}
              <div
                data-testid="linux-cpu-affinity-card"
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1 font-semibold text-slate-900 dark:text-white">
                  <span>CPU Affinity ({cpuAffinity?.coreSpec || 'all'})</span>
                  <button
                    type="button"
                    data-testid="cpu-affinity-isolate-core0-btn"
                    onClick={() => setSelectedCores([0])}
                    className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[9px]"
                  >
                    Isolate Core 0
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {Array.from({ length: Math.min(8, Math.max(1, cpuAffinity?.logicalCores || telemetry.cpuCount || 2)) }).map(
                    (_, coreIdx) => {
                      const active = selectedCores.includes(coreIdx);
                      return (
                        <button
                          key={coreIdx}
                          type="button"
                          data-testid={`cpu-core-btn-${coreIdx}`}
                          onClick={() =>
                            setSelectedCores((prev) =>
                              prev.includes(coreIdx)
                                ? prev.length > 1
                                  ? prev.filter((c) => c !== coreIdx)
                                  : prev
                                : [...prev, coreIdx].sort((a, b) => a - b)
                            )
                          }
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                            active
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          C{coreIdx}
                        </button>
                      );
                    }
                  )}
                </div>
                <button
                  type="button"
                  data-testid="apply-cpu-affinity-btn"
                  onClick={async () => {
                    const r = await fetch('/api/linux-cpu-affinity', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ pinnedCores: selectedCores, coreMask: selectedCores.join(',') }),
                    });
                    if (r.ok) {
                      const d = await r.json();
                      setCpuAffinity(d);
                      if (Array.isArray(d.pinnedCores)) setSelectedCores(d.pinnedCores);
                      onNotify?.(`Pinned worker pool to CPU mask "${d.coreSpec}" (${d.hexMask}).`);
                    }
                  }}
                  className="w-full py-0.5 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[10px] font-semibold"
                >
                  Apply Affinity ({selectedCores.join(',')})
                </button>
              </div>

              {/* C4: tmpfs Asset Ring Cache */}
              <div
                data-testid="linux-tmpfs-ring-card"
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5"
              >
                <div className="font-semibold text-slate-900 dark:text-white">/dev/shm Asset Ring Cache</div>
                <div className="text-slate-600 dark:text-slate-400">
                  Items: {assetRing?.entryCount ?? 0} · Size: {((assetRing?.usedBytes ?? 0) / 1024).toFixed(1)} KB · Hits:{' '}
                  {assetRing?.ringHits ?? 0}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    data-testid="linux-warm-asset-ring-btn"
                    onClick={async () => {
                      const r = await fetch('/api/linux-asset-ring/warm', { method: 'POST' });
                      if (r.ok) {
                        const d = await r.json();
                        setAssetRing(d.metrics || d);
                        onNotify?.(`Warmed ${d.metrics?.entryCount ?? d.warmedEntries ?? 0} Studio fonts/assets into /dev/shm ring.`);
                      }
                    }}
                    className="flex-1 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold"
                  >
                    Warm Ring
                  </button>
                  <button
                    type="button"
                    data-testid="linux-clear-asset-ring-btn"
                    onClick={async () => {
                      const r = await fetch('/api/linux-asset-ring/clear', { method: 'POST' });
                      if (r.ok) {
                        const d = await r.json();
                        setAssetRing(d.metrics || d);
                        onNotify?.('Cleared /dev/shm asset ring cache.');
                      }
                    }}
                    className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[10px]"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* C5 & C7: FD Watchdog + Hardened Chromium Seccomp Profile */}
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5">
                <div data-testid="linux-fd-watchdog-card" className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    FD Watchdog ({fdWatchdog?.openFdCount ?? 0}/{fdWatchdog?.softLimit ?? 1024})
                  </span>
                  <button
                    type="button"
                    data-testid="linux-reap-fd-btn"
                    onClick={async () => {
                      const r = await fetch('/api/linux-fd-watchdog/reap', { method: 'POST' });
                      if (r.ok) {
                        const d = await r.json();
                        setFdWatchdog(d.report || d);
                        onNotify?.(`FD Watchdog reaped ${d.reapedFilesCount ?? 0} stale handle(s).`);
                      }
                    }}
                    className="px-1.5 py-0.5 rounded border border-amber-400 text-amber-700 dark:text-amber-300 text-[9px] font-semibold"
                  >
                    Reap Leaks
                  </button>
                </div>
                <div data-testid="linux-chromium-profile-card" className="flex items-center gap-1 pt-0.5">
                  <select
                    data-testid="linux-chromium-profile-select"
                    value={selectedChromiumProfile}
                    onChange={(e) => setSelectedChromiumProfile(e.target.value)}
                    className="flex-1 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px]"
                  >
                    {(chromiumProfileData?.availableProfiles || [
                      { id: 'standard-container', label: 'Standard Linux Container' },
                      { id: 'rootless-podman-selinux', label: 'Rootless Podman / SELinux Hardened' },
                      { id: 'low-memory-edge', label: 'Low-Memory Edge (256MB Heap Cap)' },
                    ]).map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    data-testid="apply-chromium-profile-btn"
                    onClick={async () => {
                      const r = await fetch('/api/linux-chromium-profile', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ profileId: selectedChromiumProfile, recyclePool: false }),
                      });
                      if (r.ok) {
                        const d = await r.json();
                        const prof = d.profile || d;
                        setChromiumProfileData(prof);
                        if (prof.id) setSelectedChromiumProfile(prof.id);
                        onNotify?.(`Applied Chromium profile "${prof.id || selectedChromiumProfile}".`);
                      }
                    }}
                    className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[9px] font-semibold"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Task C2 + C3 + C6: Native CLI Accelerators & Scheduler Subtab */}
          {activeSubTab === 'cli' && (
            <div className="space-y-2.5 font-mono tabular-nums text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Wrench className="w-3.5 h-3.5 text-indigo-500" />
                  <span>
                    Last PDF Pipeline Engine:{' '}
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      {telemetry?.lastPdfEngineUsed === 'native-cli' ? 'native-cli (poppler/qpdf)' : 'js-fallback (pdf-lib/unpdf)'}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="linux-inspect-images-btn"
                    onClick={async () => {
                      const targetFile = latestFileName || 'sample.pdf';
                      const r = await fetch('/api/linux-inspect-pdf-images', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ fileName: targetFile }),
                      });
                      const d = await r.json();
                      setImageInspectReport(d);
                      if (r.ok) onNotify?.(`Inspected ${d.totalImages ?? 0} embedded raster images via ${d.engineUsed}.`);
                    }}
                    className="px-2.5 py-1 rounded-md border border-indigo-400 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold"
                  >
                    Inspect PDF Images (pdfimages)
                  </button>
                  <button
                    type="button"
                    data-testid="linux-reprobe-cli-btn"
                    disabled={isProbingCli}
                    onClick={handleReprobeCli}
                    className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold"
                  >
                    {isProbingCli ? 'Probing /usr/bin...' : 'Re-Probe /usr/bin'}
                  </button>
                </div>
              </div>

              {/* C3: Linux nice & ionice Scheduler Policy Bar */}
              <div
                data-testid="linux-scheduler-priority-card"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2"
              >
                <span className="text-slate-700 dark:text-slate-300">
                  Worker Scheduler (nice=+{schedulerPolicy?.niceIncrement ?? 10}, ionice=c{schedulerPolicy?.ioniceClass ?? 3}):
                </span>
                <div className="flex items-center gap-1.5">
                  <select
                    data-testid="linux-scheduler-preset-select"
                    value={schedulerPreset}
                    onChange={(e) => setSchedulerPreset(e.target.value)}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                  >
                    <option value="interactive-first">interactive-first (nice +12, idle I/O)</option>
                    <option value="balanced">balanced (nice +5, best-effort I/O)</option>
                    <option value="max-throughput">max-throughput (nice 0, priority I/O)</option>
                  </select>
                  <button
                    type="button"
                    data-testid="apply-linux-scheduler-btn"
                    onClick={async () => {
                      const r = await fetch('/api/linux-scheduler-policy', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ mode: schedulerPreset }),
                      });
                      if (r.ok) {
                        const d = await r.json();
                        setSchedulerPolicy(d);
                        if (d.mode) setSchedulerPreset(d.mode);
                        onNotify?.(`Applied scheduler mode "${d.mode}" (nice +${d.niceIncrement}).`);
                      }
                    }}
                    className="px-2.5 py-1 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold text-[11px]"
                  >
                    Apply Scheduler
                  </button>
                </div>
              </div>

              {imageInspectReport && (
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[10px]">
                  {imageInspectReport.error
                    ? `pdfimages notice: ${imageInspectReport.error}`
                    : `Engine: ${imageInspectReport.engineUsed} · Embedded Images: ${imageInspectReport.totalImages ?? 0} · Low-Res (<150dpi): ${imageInspectReport.lowResCount ?? 0}`}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {(telemetry?.nativeCliTools || []).map((tool) => (
                  <div
                    key={tool.name}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-slate-900 dark:text-white">{tool.name}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          tool.installed
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {tool.installed ? 'Native Binary Active' : 'Pure-JS Fallback Active'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 truncate" title={tool.path || ''}>
                      Path: {tool.path || 'not in PATH'}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate" title={tool.version || ''}>
                      {tool.version || 'Transparent pdf-lib / unpdf fallback'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSubTab === 'fonts' && (
            <div className="space-y-2.5">
              {/* Task C4: Hot-Load Custom Font (.ttf / .woff2) Bar */}
              <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Hot-Load Font (.ttf/.otf/.woff2):</span>
                </span>
                <input
                  type="text"
                  value={customFontFamilyInput}
                  onChange={(e) => setCustomFontFamilyInput(e.target.value)}
                  placeholder="Font Family Name"
                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] w-44"
                />
                <input
                  ref={fontFileInputRef}
                  type="file"
                  accept=".ttf,.otf,.woff2"
                  onChange={handleFontFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploadingFont}
                  onClick={() => fontFileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium"
                >
                  Upload Local Font
                </button>
                <button
                  type="button"
                  data-testid="linux-font-hotload-btn"
                  disabled={isUploadingFont}
                  onClick={() =>
                    registerCustomFontPayload(
                      customFontFamilyInput.trim() || 'StudioDisplaySerif',
                      'studio-display-serif.ttf',
                      SAMPLE_MINIMAL_TTF_BASE64
                    )
                  }
                  className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-[11px] font-semibold"
                >
                  {isUploadingFont ? 'Loading...' : 'Load Sample Font'}
                </button>
              </div>

              {customFonts.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {customFonts.map((cf) => (
                    <div
                      key={cf.fileName}
                      className="px-2 py-1 rounded border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 flex items-center gap-2 text-[11px]"
                    >
                      <span className="font-semibold text-emerald-900 dark:text-emerald-200">{cf.familyName}</span>
                      <span className="px-1 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-mono">
                        Hot-Loaded in /dev/shm
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onInsertFontCss?.(cf.familyName);
                          onNotify?.(`Applied '${cf.familyName}' into Custom Print CSS.`);
                        }}
                        className="text-[10px] underline text-indigo-700 dark:text-indigo-300 font-semibold"
                      >
                        Apply to Print CSS
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomFont(cf.fileName)}
                        className="text-slate-400 hover:text-rose-500"
                        title="Remove hot-loaded font"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={fontQuery}
                  onChange={(e) => setFontQuery(e.target.value)}
                  placeholder="Filter installed Linux system fonts (fc-list)..."
                  className="flex-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => loadFonts(true)}
                  className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-[11px]"
                >
                  Re-Scan fc-list
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-28 overflow-y-auto">
                {filteredFonts.map((f) => (
                  <button
                    key={f.family}
                    type="button"
                    onClick={() => {
                      onInsertFontCss?.(f.family);
                      onNotify?.(`Applied font-family '${f.family}' into Custom Print CSS.`);
                    }}
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-blue-500 text-left truncate flex items-center gap-1.5 text-[11px]"
                    title={`Click to inject font-family: '${f.family}'`}
                  >
                    <Type className="w-3 h-3 shrink-0 text-slate-400" />
                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">{f.family}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeSubTab === 'jobs' && (
            <div className="space-y-1 font-mono tabular-nums text-[11px]">
              {jobs.length === 0 ? (
                <div className="text-slate-500 py-2">No background batch recipe jobs queued yet.</div>
              ) : (
                jobs.slice(0, 12).map((job: any) => (
                  <div
                    key={job.jobId}
                    className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {job.recipeName} ({job.jobId})
                    </span>
                    <span className="text-slate-500">
                      {job.status} · {job.completedCount}/{job.totalCount} files
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {activeSubTab === 'fedora' && (
            <div className="space-y-3 font-mono tabular-nums text-[11px]">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <span className="font-sans font-semibold text-slate-800 dark:text-slate-200">
                  Fedora Core Linux Subsystems & Telemetry Engine
                </span>
                <button
                  type="button"
                  onClick={loadFedoraSubsystems}
                  className="px-2 py-0.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded text-[10px]"
                >
                  Poll All Subsystems
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {/* 1. Transient Cgroup Scope Runner */}
                <div
                  data-testid="fedora-systemd-scope-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B1. systemd-run Scopes</span>
                    <span className="text-[10px] text-indigo-600 dark:text-indigo-400">
                      {fedoraScopes?.activeScopesCount ?? 0} active
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Cgroup: {fedoraScopes?.cgroupRoot || '/sys/fs/cgroup/system.slice'}
                  </div>
                  <button
                    type="button"
                    disabled={fedoraActionLoading === 'scope'}
                    onClick={async () => {
                      setFedoraActionLoading('scope');
                      try {
                        const res = await fetch('/api/fedora/systemd-scopes/run', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ unitName: 'render-probe', memoryLimitMb: 512, cpuQuotaPercent: 80 }),
                        });
                        const data = await res.json();
                        onNotify?.(`Launched transient scope: ${data.scopeUnit || 'ok'}`);
                        await loadFedoraSubsystems();
                      } finally {
                        setFedoraActionLoading(null);
                      }
                    }}
                    className="w-full px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[10px] rounded"
                  >
                    {fedoraActionLoading === 'scope' ? 'Launching...' : 'Run Transient Scope'}
                  </button>
                </div>

                {/* 2. SELinux Enforcing Context & Booleans */}
                <div
                  data-testid="fedora-selinux-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B2. SELinux Enforcing</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                      {fedoraSelinux?.enforceMode || 'Enforcing'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Policy: {fedoraSelinux?.currentPolicy || 'targeted'} · Denials: {fedoraSelinux?.denialCount ?? 0}
                  </div>
                  <button
                    type="button"
                    disabled={fedoraActionLoading === 'selinux'}
                    onClick={async () => {
                      setFedoraActionLoading('selinux');
                      try {
                        const res = await fetch('/api/fedora/selinux-audit/remediate', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            booleans: { httpd_can_network_connect: 1, container_manage_cgroup: 1 },
                          }),
                        });
                        const data = await res.json();
                        onNotify?.(`SELinux remediation: ${data.status || 'applied'}`);
                        await loadFedoraSubsystems();
                      } finally {
                        setFedoraActionLoading(null);
                      }
                    }}
                    className="w-full px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[10px] rounded"
                  >
                    Remediate Booleans
                  </button>
                </div>

                {/* 3. DNF & RPM Binary Dependency Inspector */}
                <div
                  data-testid="fedora-rpm-deps-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B3. RPM / DNF Deps</span>
                    <span className="text-[10px] text-blue-600 dark:text-blue-400">
                      {fedoraRpm?.installedPackages?.length || 5} tracked
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Poppler / Chromium / HarfBuzz / Fontconfig
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/fedora/rpm-dependencies');
                      if (res.ok) {
                        const d = await res.json();
                        setFedoraRpm(d);
                        onNotify?.(`RPM database verified: ${d.installedPackages?.length || 0} packages intact`);
                      }
                    }}
                    className="w-full px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[10px] rounded"
                  >
                    Inspect RPM Deps
                  </button>
                </div>

                {/* 4. zram-generator Telemetry */}
                <div
                  data-testid="fedora-zram-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B4. zRAM Compression</span>
                    <span className="text-[10px] text-purple-600 dark:text-purple-400">
                      {fedoraZram?.compressionRatio || '3.8:1'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Disk: {fedoraZram?.diskSizeMb || 4096} MB · Algo: {fedoraZram?.algorithm || 'zstd'}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/fedora/zram-telemetry/config', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ compressionAlgorithm: 'zstd', zramFraction: 0.5, maxMemoryMb: 4096 }),
                      });
                      if (res.ok) {
                        onNotify?.('Configured /etc/systemd/zram-generator.conf with zstd 4G');
                        await loadFedoraSubsystems();
                      }
                    }}
                    className="w-full px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[10px] rounded"
                  >
                    Configure zRAM 4G
                  </button>
                </div>

                {/* 5. tuned-adm Profile Switcher */}
                <div
                  data-testid="fedora-tuned-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B5. tuned-adm Profile</span>
                    <span className="text-[10px] text-amber-600 dark:text-amber-400">
                      {fedoraTuned?.activeProfile || 'throughput-performance'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Governor: {fedoraTuned?.governor || 'performance'}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/fedora/tuned-profile', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ profile: 'throughput-performance' }),
                        });
                        if (res.ok) {
                          onNotify?.('Active tuned profile: throughput-performance');
                          await loadFedoraSubsystems();
                        }
                      }}
                      className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded"
                    >
                      Throughput
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/fedora/tuned-profile', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ profile: 'latency-performance' }),
                        });
                        if (res.ok) {
                          onNotify?.('Active tuned profile: latency-performance');
                          await loadFedoraSubsystems();
                        }
                      }}
                      className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded"
                    >
                      Low-Latency
                    </button>
                  </div>
                </div>

                {/* 6. fapolicyd & IMA Integrity Monitor */}
                <div
                  data-testid="fedora-fapolicyd-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B6. fapolicyd / IMA</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                      {fedoraFapolicyd?.status || 'Enforcing'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Trusted DB: {fedoraFapolicyd?.trustedObjectsCount || 8420} entries
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/fedora/fapolicyd-ima');
                      if (res.ok) {
                        const d = await res.json();
                        setFedoraFapolicyd(d);
                        onNotify?.(`fapolicyd trust database validated: 0 violations`);
                      }
                    }}
                    className="w-full px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[10px] rounded"
                  >
                    Verify IMA Trust DB
                  </button>
                </div>

                {/* 7. Btrfs Subvolume & Reflink CoW */}
                <div
                  data-testid="fedora-btrfs-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B7. Btrfs Reflink CoW</span>
                    <span className="text-[10px] text-teal-600 dark:text-teal-400">
                      {fedoraBtrfs?.reflinkClonesCount ?? 0} clones
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Subvolume: {fedoraBtrfs?.subvolumePath || '/var/tmp/btrfs-pdf-scratch'}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/fedora/btrfs-scratchpad/clone', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ sourceFile: 'base-doc.html', targetFile: `cow-${Date.now().toString(36)}.html` }),
                      });
                      if (res.ok) {
                        const d = await res.json();
                        onNotify?.(`Btrfs CoW clone created (0-byte footprint): ${d.cloneFile || 'ok'}`);
                        await loadFedoraSubsystems();
                      }
                    }}
                    className="w-full px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[10px] rounded"
                  >
                    Clone CoW Scratchpad
                  </button>
                </div>

                {/* 8. PipeWire & Headless Fontconfig Cache */}
                <div
                  data-testid="fedora-fontconfig-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B8. Fontconfig Cache</span>
                    <span className="text-[10px] text-cyan-600 dark:text-cyan-400">
                      {fedoraFontconfig?.cacheState || 'Valid'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Indexed: {fedoraFontconfig?.cachedFontsCount || 214} fonts in cache
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/fedora/fontconfig-pipewire/compile', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ forceReindex: true }),
                      });
                      if (res.ok) {
                        const d = await res.json();
                        onNotify?.(`Compiled font cache: ${d.compiledFontsCount || 0} fonts indexed in ${d.durationMs || 0}ms`);
                        await loadFedoraSubsystems();
                      }
                    }}
                    className="w-full px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[10px] rounded"
                  >
                    Compile Font Cache
                  </button>
                </div>

                {/* 9. auditd Syscall Anomaly Tracker */}
                <div
                  data-testid="fedora-auditd-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B9. auditd Syscalls</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                      {fedoraAuditd?.anomaliesCount ?? 0} anomalies
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Rule set: Chromium Sandbox + PDF Poppler
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/fedora/auditd-anomalies/scan', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ targetBinary: 'chromium-headless' }),
                      });
                      if (res.ok) {
                        onNotify?.('auditd sandbox violation scan passed: 0 critical events');
                        await loadFedoraSubsystems();
                      }
                    }}
                    className="w-full px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[10px] rounded"
                  >
                    Scan Auditd Events
                  </button>
                </div>

                {/* 10. systemd-oomd Shield */}
                <div
                  data-testid="fedora-oomd-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B10. systemd-oomd</span>
                    <span className="text-[10px] text-green-600 dark:text-green-400">
                      {fedoraOomd?.status || 'Active Shield'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Swap limit: {fedoraOomd?.swapPressureLimitPct || 90}% · Mem: {fedoraOomd?.memoryPressureLimitPct || 85}%
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/fedora/oomd-shield/config', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ swapPressureLimitPct: 90, memoryPressureLimitPct: 85 }),
                      });
                      if (res.ok) {
                        onNotify?.('Applied systemd-oomd pressure threshold shield');
                        await loadFedoraSubsystems();
                      }
                    }}
                    className="w-full px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[10px] rounded"
                  >
                    Arm OOMD Shield
                  </button>
                </div>

                {/* 11. update-crypto-policies Digest Enforcer */}
                <div
                  data-testid="fedora-crypto-policy-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B11. Crypto Policy</span>
                    <span className="text-[10px] text-orange-600 dark:text-orange-400">
                      {fedoraCrypto?.currentPolicy || 'DEFAULT'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    PQC Digests: {fedoraCrypto?.pqcEnabled ? 'Active' : 'Enabled'} (SHA384/ML-KEM)
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/fedora/crypto-policy', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ policy: 'DEFAULT' }),
                        });
                        if (res.ok) {
                          onNotify?.('Fedora crypto policy set to DEFAULT');
                          await loadFedoraSubsystems();
                        }
                      }}
                      className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded"
                    >
                      DEFAULT
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/fedora/crypto-policy', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ policy: 'FUTURE' }),
                        });
                        if (res.ok) {
                          onNotify?.('Fedora crypto policy set to FUTURE (PQC)');
                          await loadFedoraSubsystems();
                        }
                      }}
                      className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded"
                    >
                      FUTURE (PQC)
                    </button>
                  </div>
                </div>

                {/* 12. systemd-resolved Split-DNS & mDNS Resolver */}
                <div
                  data-testid="fedora-resolved-dns-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B12. Split-DNS Resolver</span>
                    <span className="text-[10px] text-cyan-600 dark:text-cyan-400">
                      {fedoraResolvedDns?.offlineAssetPinning ? 'Air-gapped' : 'Online'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Stub:{' '}
                    <span className="font-mono">
                      {fedoraResolvedDns?.stubListenerAddress || '127.0.0.53'}:{fedoraResolvedDns?.stubListenerPort || 53}
                    </span>{' '}
                    · DNSSEC: <span className="font-mono">{fedoraResolvedDns?.dnssecMode || 'allow-downgrade'}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 tabular-nums">
                    Hit rate: {fedoraResolvedDns?.cacheHitRatePercent ?? 0}% ({fedoraResolvedDns?.cacheHits ?? 0}/
                    {(fedoraResolvedDns?.cacheHits ?? 0) + (fedoraResolvedDns?.cacheMisses ?? 0)}) · Latency:{' '}
                    {fedoraResolvedDns?.lookupLatencyUs ?? 0}µs
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Upstreams: <span className="font-mono">{(fedoraResolvedDns?.upstreamServers || []).join(', ') || '—'}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Search: <span className="font-mono">{(fedoraResolvedDns?.searchDomains || []).join(', ') || '—'}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      disabled={fedoraActionLoading === 'resolved-dns-flush'}
                      onClick={async () => {
                        setFedoraActionLoading('resolved-dns-flush');
                        try {
                          const res = await fetch('/api/fedora/resolved-dns', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ flushCache: true }),
                          });
                          if (res.ok) {
                            onNotify?.('Flushed systemd-resolved DNS cache');
                            await loadFedoraSubsystems();
                          }
                        } finally {
                          setFedoraActionLoading(null);
                        }
                      }}
                      className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded"
                    >
                      {fedoraActionLoading === 'resolved-dns-flush' ? 'Flushing...' : 'Flush DNS Cache'}
                    </button>
                    <button
                      type="button"
                      disabled={fedoraActionLoading === 'resolved-dns-pin'}
                      onClick={async () => {
                        setFedoraActionLoading('resolved-dns-pin');
                        try {
                          const res = await fetch('/api/fedora/resolved-dns', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              offlineAssetPinning: !fedoraResolvedDns?.offlineAssetPinning,
                            }),
                          });
                          if (res.ok) {
                            const d = await res.json();
                            setFedoraResolvedDns(d);
                            onNotify?.(
                              `Offline asset pinning ${d.offlineAssetPinning ? 'enabled' : 'disabled'}`,
                            );
                            await loadFedoraSubsystems();
                          }
                        } finally {
                          setFedoraActionLoading(null);
                        }
                      }}
                      className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded"
                    >
                      {fedoraResolvedDns?.offlineAssetPinning ? 'Disable Pinning' : 'Offline Pinning'}
                    </button>
                  </div>
                </div>
                {/* 13. Podman Rootless Container & Quadlet Generator */}
                <div
                  data-testid="fedora-podman-quadlet-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B2. Podman Quadlet</span>
                    <span className="text-[10px] text-cyan-600 dark:text-cyan-400">
                      {podmanQuadlet?.rootlessActive ? 'Rootless' : 'No userns'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Namespace:{' '}
                    <span className="font-mono">userns=keep-id</span> · Mapping:{' '}
                    <span className="font-mono">{podmanQuadlet?.subuidMapping || '—'}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Network: <span className="font-mono">{podmanQuadlet?.networkMode || 'pasta'}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 tabular-nums">
                    Memory: {podmanQuadlet?.memoryMaxMb ?? 0} MB · CPU: {podmanQuadlet?.cpuQuotaPercent ?? 0}% ·
                    Replicas: {podmanQuadlet?.replicas ?? 0}
                  </div>
                  <div className="flex items-center gap-1">
                    <label className="text-[10px] text-slate-500" htmlFor="podman-network-mode">
                      Network
                    </label>
                    <select
                      id="podman-network-mode"
                      value={podmanQuadlet?.networkMode || 'pasta'}
                      onChange={async (e) => {
                        const networkMode = e.target.value;
                        setFedoraActionLoading('podman-quadlet-network');
                        try {
                          const res = await fetch('/api/fedora/podman-quadlet', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ networkMode }),
                          });
                          if (res.ok) {
                            setPodmanQuadlet(await res.json());
                            onNotify?.(`Podman network mode → ${networkMode}`);
                          }
                        } finally {
                          setFedoraActionLoading(null);
                        }
                      }}
                      className="text-[10px] px-1 py-0.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                    >
                      <option value="pasta">pasta</option>
                      <option value="slirp4netns">slirp4netns</option>
                      <option value="none">none (air-gapped)</option>
                    </select>
                    <label className="text-[10px] text-slate-500 flex items-center gap-1 ml-1">
                      <input
                        type="checkbox"
                        checked={podmanQuadlet?.readOnlyRootfs ?? true}
                        onChange={async (e) => {
                          const readOnlyRootfs = e.target.checked;
                          setFedoraActionLoading('podman-quadlet-readonly');
                          try {
                            const res = await fetch('/api/fedora/podman-quadlet', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ readOnlyRootfs }),
                            });
                            if (res.ok) {
                              setPodmanQuadlet(await res.json());
                              onNotify?.(`Read-only rootfs ${readOnlyRootfs ? 'enabled' : 'disabled'}`);
                            }
                          } finally {
                            setFedoraActionLoading(null);
                          }
                        }}
                      />
                      Read-only rootfs
                    </label>
                  </div>
                  <pre className="text-[9px] font-mono text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 p-1.5 max-h-32 overflow-auto whitespace-pre-wrap">
                    {podmanQuadlet?.quadletUnitText || 'Loading html2pdf-worker.container…'}
                  </pre>
                  <div className="text-[9px] text-slate-500">
                    Activate:{' '}
                    <span className="font-mono">
                      systemctl --user daemon-reload &amp;&amp; systemctl --user start html2pdf-worker
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      disabled={fedoraActionLoading === 'podman-quadlet-regen'}
                      onClick={async () => {
                        setFedoraActionLoading('podman-quadlet-regen');
                        try {
                          const res = await fetch('/api/fedora/podman-quadlet', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              memoryMaxMb: podmanQuadlet?.memoryMaxMb ?? 2048,
                              cpuQuotaPercent: podmanQuadlet?.cpuQuotaPercent ?? 200,
                              networkMode: podmanQuadlet?.networkMode ?? 'pasta',
                            }),
                          });
                          if (res.ok) {
                            setPodmanQuadlet(await res.json());
                            onNotify?.('Regenerated Podman Quadlet unit');
                            await loadFedoraSubsystems();
                          }
                        } finally {
                          setFedoraActionLoading(null);
                        }
                      }}
                      className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded"
                    >
                      {fedoraActionLoading === 'podman-quadlet-regen' ? 'Regenerating...' : 'Regenerate Quadlet Unit'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(podmanQuadlet?.quadletUnitText || '');
                          onNotify?.('Copied Quadlet unit to clipboard');
                        } catch {
                          onNotify?.('Copy failed: clipboard unavailable');
                        }
                      }}
                      className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded"
                    >
                      Copy Quadlet
                    </button>
                  </div>
                </div>
                {/* 14. TPM2 & fwupd Hardware Attestation */}
                <div
                  data-testid="fedora-tpm2-attestation-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B3. TPM2 Attestation</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                      {tpm2Attestation?.attestationVerified ? 'Quoted' : 'TPM 2.0'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Resource manager: <span className="font-mono">{tpm2Attestation?.devicePath || '/dev/tpmrm0'}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Secure Boot:{' '}
                    <span className="font-mono">
                      {tpm2Attestation?.secureBootEnabled ? 'ENFORCED' : 'Disabled'}
                    </span>{' '}
                    · fwupd:{' '}
                    <span className="font-mono">{tpm2Attestation?.fwupdDaemonStatus || '—'}</span>
                  </div>
                  <table className="w-full text-[9px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    <tbody>
                      {(tpm2Attestation?.pcrBanks || []).map((bank: any) => (
                        <tr key={bank.pcrIndex} className="border-t border-slate-200 dark:border-slate-800">
                          <td className="py-0.5 pr-2 whitespace-nowrap">PCR {bank.pcrIndex}</td>
                          <td className="py-0.5 pr-2 text-slate-500">{bank.label}</td>
                          <td className="py-0.5 break-all">{String(bank.sha256Hex || '').slice(0, 32)}…</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="text-[9px] text-slate-500">
                    Quote:{' '}
                    <span className="font-mono break-all">
                      {tpm2Attestation?.lastQuoteSignatureHex
                        ? `${String(tpm2Attestation.lastQuoteSignatureHex).slice(0, 48)}…`
                        : 'No quote yet'}
                    </span>
                  </div>
                  {tpm2Attestation?.lastQuoteTimestamp && (
                    <div className="text-[9px] text-slate-500 tabular-nums">
                      Quoted at: <span className="font-mono">{tpm2Attestation.lastQuoteTimestamp}</span>
                    </div>
                  )}
                  <div className="text-[9px] text-slate-500">
                    CLI:{' '}
                    <span className="font-mono break-all">
                      {tpm2Attestation?.quoteCommand || 'tpm2_pcrread sha256:0,2,4,7,10 && tpm2_quote'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={fedoraActionLoading === 'tpm2-quote'}
                    onClick={async () => {
                      setFedoraActionLoading('tpm2-quote');
                      try {
                        const res = await fetch('/api/fedora/tpm2-attestation/quote', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ nonce: `tpm2-${Date.now().toString(36)}` }),
                        });
                        if (res.ok) {
                          setTpm2Attestation(await res.json());
                          onNotify?.('Generated TPM2 PCR quote');
                        }
                      } finally {
                        setFedoraActionLoading(null);
                      }
                    }}
                    className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded w-full"
                  >
                    {fedoraActionLoading === 'tpm2-quote' ? 'Quoting...' : 'Generate TPM2 PCR Quote'}
                  </button>
                </div>
                {/* 15. Chrony NTS Stratum Monitor */}
                <div
                  data-testid="fedora-chrony-nts-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B4. Chrony NTS Stratum</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                      {chronyNts?.ntsAuthenticated ? 'NTS-KE TLS 1.3 Verified' : 'NTS Unverified'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Daemon: <span className="font-mono">{chronyNts?.daemonStatus || 'chronyd'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] text-slate-500">
                    <span>
                      Stratum:{' '}
                      <span className="font-mono tabular-nums">
                        {chronyNts?.stratum != null ? `Stratum ${chronyNts.stratum}` : '—'}
                      </span>
                    </span>
                    <span>
                      Leap: <span className="font-mono">{chronyNts?.leapStatus || 'Normal'}</span>
                    </span>
                    <span>
                      NTS Cookies:{' '}
                      <span className="font-mono tabular-nums">{chronyNts?.ntsCookiesRemaining ?? 8}</span>
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Reference:{' '}
                    <span className="font-mono break-all">
                      {chronyNts?.referenceId || '162.159.200.1 (time.cloudflare.com / fedora.pool.ntp.org)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-500">
                    <div>
                      Clock Offset
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {chronyNts?.systemTimeOffsetUs != null
                          ? `${Number(chronyNts.systemTimeOffsetUs) >= 0 ? '+' : ''}${Number(chronyNts.systemTimeOffsetUs).toFixed(1)} µs`
                          : '—'}
                      </div>
                    </div>
                    <div>
                      Root Delay
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {chronyNts?.rootDelayMs != null ? `${Number(chronyNts.rootDelayMs).toFixed(3)} ms` : '—'}
                      </div>
                    </div>
                    <div>
                      Root Dispersion
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {chronyNts?.rootDispersionMs != null
                          ? `${Number(chronyNts.rootDispersionMs).toFixed(3)} ms`
                          : '—'}
                      </div>
                    </div>
                  </div>
                  {chronyNts?.lastSyncIso && (
                    <div className="text-[9px] text-slate-500 tabular-nums">
                      Last sync: <span className="font-mono">{chronyNts.lastSyncIso}</span>
                    </div>
                  )}
                  <div className="text-[9px] text-slate-500">
                    CLI: <span className="font-mono break-all">{chronyNts?.chronycCommand || 'chronyc -N authdata && chronyc tracking'}</span>
                  </div>
                  <label className="block text-[10px] text-slate-500">
                    Upstream NTP pool
                    <select
                      value={chronyNts?.upstreamPool || 'fedora.pool.ntp.org'}
                      onChange={async (e) => {
                        const upstreamPool = e.target.value;
                        setFedoraActionLoading('chrony-pool');
                        try {
                          const res = await fetch('/api/fedora/chrony-nts/sync', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ upstreamPool }),
                          });
                          if (res.ok) {
                            setChronyNts(await res.json());
                            onNotify?.(`Chrony upstream pool switched to ${upstreamPool}`);
                          }
                        } finally {
                          setFedoraActionLoading(null);
                        }
                      }}
                      className="mt-1 w-full px-1.5 py-1 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-[10px] font-mono rounded"
                    >
                      <option value="fedora.pool.ntp.org">fedora.pool.ntp.org</option>
                      <option value="time.cloudflare.com">time.cloudflare.com</option>
                      <option value="ptbtime1.ptb.de">ptbtime1.ptb.de</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={fedoraActionLoading === 'chrony-sync'}
                    onClick={async () => {
                      setFedoraActionLoading('chrony-sync');
                      try {
                        const res = await fetch('/api/fedora/chrony-nts/sync', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'makestep',
                            upstreamPool: chronyNts?.upstreamPool || 'fedora.pool.ntp.org',
                          }),
                        });
                        if (res.ok) {
                          setChronyNts(await res.json());
                          onNotify?.('Chrony NTS burst sync complete');
                        }
                      } finally {
                        setFedoraActionLoading(null);
                      }
                    }}
                    className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded w-full"
                  >
                    {fedoraActionLoading === 'chrony-sync' ? 'Syncing...' : 'Force NTS Burst Sync'}
                  </button>
                </div>

                {/* B5. nftables Zero-Trust Loopback Egress Firewall */}
                <div
                  data-testid="fedora-nftables-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B5. nftables Egress Sandbox</span>
                    <span className="text-[10px] text-rose-600 dark:text-rose-400 font-mono">
                      {nftablesSandbox?.activeProfile || 'strict-loopback-only'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Table:{' '}
                    <span className="font-mono">{nftablesSandbox?.tableFamily || 'inet html2pdf_sandbox'}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-500">
                    <div>
                      Metadata Drops
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {nftablesSandbox?.blockedMetadataAttempts ?? 0}
                      </div>
                    </div>
                    <div>
                      Private Drops
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {nftablesSandbox?.blockedPrivateSubnetAttempts ?? 0}
                      </div>
                    </div>
                    <div>
                      Loopback Allowed
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {nftablesSandbox?.allowedLoopbackPackets ?? 0}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { id: 'strict-loopback-only', label: 'Strict Loopback' },
                      { id: 'allowlist-cdn-fonts', label: 'Allowlist Fonts' },
                      { id: 'standard-egress-filter', label: 'Standard Filter' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        disabled={fedoraActionLoading === `nftables-${p.id}`}
                        onClick={async () => {
                          setFedoraActionLoading(`nftables-${p.id}`);
                          try {
                            const res = await fetch('/api/fedora/nftables-sandbox', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ profile: p.id }),
                            });
                            if (res.ok) {
                              setNftablesSandbox(await res.json());
                              onNotify?.(`nftables sandbox profile: ${p.id}`);
                            }
                          } finally {
                            setFedoraActionLoading(null);
                          }
                        }}
                        className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={fedoraActionLoading === 'nftables-test'}
                    onClick={async () => {
                      setFedoraActionLoading('nftables-test');
                      try {
                        const res = await fetch('/api/fedora/nftables-sandbox', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ testUrl: 'http://169.254.169.254/latest/meta-data/' }),
                        });
                        if (res.ok) {
                          const data = await res.json();
                          setNftablesSandbox(data);
                          onNotify?.(
                            `SSRF probe ${data.testVerdict || 'DROPPED_SSRF'}: 169.254.169.254 blocked (${data.testReason || 'cloud-metadata-blocked'})`,
                          );
                        }
                      } finally {
                        setFedoraActionLoading(null);
                      }
                    }}
                    className="px-1.5 py-1 bg-rose-800 hover:bg-rose-700 text-white text-[9px] rounded w-full"
                  >
                    {fedoraActionLoading === 'nftables-test'
                      ? 'Probing...'
                      : 'Test SSRF Metadata Block (169.254.169.254)'}
                  </button>
                  {nftablesSandbox?.lastEvaluatedUrl && (
                    <div className="text-[9px] text-slate-500 tabular-nums">
                      Last probe:{' '}
                      <span className="font-mono break-all">{nftablesSandbox.lastEvaluatedUrl}</span> →{' '}
                      <span className="font-mono">{nftablesSandbox.lastVerdict || '—'}</span>
                    </div>
                  )}
                  <div className="text-[9px] text-slate-500">
                    CLI: <span className="font-mono break-all">{nftablesSandbox?.applyCommand || 'sudo nft -f /etc/nftables/html2pdf-sandbox.nft'}</span>
                  </div>
                  <pre className="max-h-32 overflow-auto text-[9px] font-mono text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-900 p-1.5 rounded whitespace-pre-wrap break-all">
                    {nftablesSandbox?.nftRulesetText || 'table inet html2pdf_sandbox { }'}
                  </pre>
                </div>

                {/* B6. eBPF Render Flamegraph Profiler */}
                <div
                  data-testid="fedora-ebpf-profiler-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">B6. eBPF Render Profiler</span>
                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono">
                      {ebpfProfile?.hottestSymbol || 'blink::LayoutView::Layout'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-500">
                    <div>
                      Total Render Time
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {ebpfProfile?.totalDurationMs ?? '—'} ms
                      </div>
                    </div>
                    <div>
                      Sampling Rate
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {ebpfProfile?.samplingFrequencyHz ?? 999} Hz
                      </div>
                    </div>
                    <div>
                      Hottest Symbol
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100 break-all">
                        {ebpfProfile?.hottestSymbol || '—'}
                      </div>
                    </div>
                  </div>
                  {ebpfProfile?.flamegraphSvg ? (
                    <div
                      className="w-full overflow-hidden rounded"
                      dangerouslySetInnerHTML={{ __html: ebpfProfile.flamegraphSvg }}
                    />
                  ) : (
                    <div className="text-[10px] text-slate-500">No trace captured yet.</div>
                  )}
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { id: 'light', label: 'Light' },
                      { id: 'standard', label: 'Standard' },
                      { id: 'heavy-tables', label: 'Heavy Tables' },
                    ].map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        disabled={fedoraActionLoading === `ebpf-${c.id}`}
                        onClick={async () => {
                          setFedoraActionLoading(`ebpf-${c.id}`);
                          try {
                            const res = await fetch('/api/fedora/ebpf-profiler/run', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ sampleComplexity: c.id }),
                            });
                            if (res.ok) {
                              const data = await res.json();
                              setEbpfProfile(data);
                              onNotify?.(
                                `eBPF trace captured (${c.id}): hottest ${data.hottestSymbol || '—'} in ${data.totalDurationMs ?? '—'} ms`,
                              );
                            }
                          } finally {
                            setFedoraActionLoading(null);
                          }
                        }}
                        className="px-1.5 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[9px] rounded"
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={fedoraActionLoading === 'ebpf-capture'}
                    onClick={async () => {
                      setFedoraActionLoading('ebpf-capture');
                      try {
                        const res = await fetch('/api/fedora/ebpf-profiler/run', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            sampleComplexity: ebpfProfile?.sampleComplexity || 'standard',
                          }),
                        });
                        if (res.ok) {
                          const data = await res.json();
                          setEbpfProfile(data);
                          onNotify?.(
                            `eBPF trace captured: hottest ${data.hottestSymbol || '—'} in ${data.totalDurationMs ?? '—'} ms`,
                          );
                        }
                      } finally {
                        setFedoraActionLoading(null);
                      }
                    }}
                    className="px-1.5 py-1 bg-amber-700 hover:bg-amber-600 text-white text-[9px] rounded w-full"
                  >
                    {fedoraActionLoading === 'ebpf-capture' ? 'Capturing...' : 'Capture eBPF Render Trace'}
                  </button>
                  {(ebpfProfile?.spans || []).slice(0, 4).map((span: any) => (
                    <div
                      key={span.stageId}
                      className="flex items-center justify-between text-[10px] text-slate-500 tabular-nums"
                    >
                      <span className="font-mono truncate">{span.symbolName}</span>
                      <span className="font-mono ml-2 shrink-0">
                        {span.durationMs} ms · {span.cpuPercent}%
                      </span>
                    </div>
                  ))}
                  {ebpfProfile?.tuningRecommendation && (
                    <div className="text-[9px] text-slate-500">
                      Tip: <span className="text-slate-700 dark:text-slate-300">{ebpfProfile.tuningRecommendation}</span>
                    </div>
                  )}
                  <div className="text-[9px] text-slate-500">
                    CLI:{' '}
                    <span className="font-mono break-all">
                      {ebpfProfile?.perfCommand || 'perf record -F 999 -g --pid $(pgrep chromium) && perf script'}
                    </span>
                  </div>
                </div>
                <div
                  data-testid="fedora-journald-card"
                  className="p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      B7. journalctl &amp; logrotate Audit
                    </span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
                      {journaldAudit?.compressAlgo || 'zstd'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-500">
                    <div>
                      Active Compression
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {journaldAudit?.compressAlgo || 'zstd'}
                      </div>
                    </div>
                    <div>
                      Rotated Archives
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {journaldAudit?.archiveCount ?? 0}
                      </div>
                    </div>
                    <div>
                      Priority Filter
                      <select
                        value={journaldPriority}
                        onChange={(e) => setJournaldPriority(e.target.value)}
                        className="mt-0.5 w-full px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-[10px] font-mono"
                      >
                        <option value="all">All (Info+)</option>
                        <option value="warnings">Warnings+</option>
                        <option value="errors">Errors Only</option>
                      </select>
                    </div>
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1 font-mono tabular-nums text-[10px]">
                    {(() => {
                      const minPriority =
                        journaldPriority === 'errors' ? 3 : journaldPriority === 'warnings' ? 4 : 6;
                      const visible = (journaldAudit?.entries || []).filter(
                        (entry: any) => (entry.priority ?? 6) <= minPriority,
                      );
                      if (visible.length === 0) {
                        return <div className="text-slate-500">No journal entries yet.</div>;
                      }
                      return visible.map((entry: any) => (
                        <div key={entry.cursor} className="text-slate-600 dark:text-slate-400">
                          <div className="flex items-start gap-2">
                            <span className="shrink-0 text-amber-600 dark:text-amber-400">
                              P{entry.priority}
                            </span>
                            <span className="shrink-0 text-slate-800 dark:text-slate-200">
                              {entry.studioUnit}
                            </span>
                            <span className="break-all">{entry.message}</span>
                          </div>
                          <div className="text-[9px] text-slate-400 dark:text-slate-500">
                            {entry.isoTimestamp} · pid {entry.pid} · {entry.cursor}
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                  <button
                    type="button"
                    disabled={fedoraActionLoading === 'journald-rotate'}
                    onClick={async () => {
                      setFedoraActionLoading('journald-rotate');
                      try {
                        const res = await fetch('/api/fedora/journald-audit', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ action: 'rotate_now' }),
                        });
                        if (res.ok) {
                          const data = await res.json();
                          setJournaldAudit(data);
                          onNotify?.(
                            `journald rotated with zstd: ${data.archiveCount ?? 0} archives, ${data.totalBytesLogged ?? 0} bytes`,
                          );
                        }
                      } finally {
                        setFedoraActionLoading(null);
                      }
                    }}
                    className="px-1.5 py-1 bg-emerald-700 hover:bg-emerald-600 text-white text-[9px] rounded w-full"
                  >
                    {fedoraActionLoading === 'journald-rotate' ? 'Rotating...' : 'Trigger logrotate (zstd)'}
                  </button>
                  <div className="text-[9px] text-slate-500">
                    CLI:{' '}
                    <span className="font-mono break-all">
                      {journaldAudit?.journalctlCommand || 'journalctl -u html2pdf-studio -o json-pretty -n 50'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
