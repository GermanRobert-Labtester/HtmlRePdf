/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import crypto from 'node:crypto';
import multer from 'multer';
import AdmZip from 'adm-zip';
import dotenv from 'dotenv';
import {
  convert,
  listGeneratedPdfs,
  previewHtml,
  extractPdfText,
  inspectPdfFile,
  uploadExistingPdfs,
  mergePdfs,
  MergePdfSource,
  bakePdfAnnotations,
  inspectPdfAnnotations,
  cropPdfPages,
  renameOutputPdf,
  analyzeLayoutOptimizations,
  analyzePdfChapters,
  splitPdfDocument,
  reorderPdfPages,
  extractPdfPages,
  auditDocumentCompliance,
  generatePdfMetadataSidecar,
} from './lib/converter.ts';
import {
  scanPdfForPii,
  redactPdfPages,
  inspectPdfOutlineAndHeadings,
  buildPdfOutlineAndToc,
  rotateAndOptimizePdf,
  inspectPdfPrivacyMetadata,
  watermarkAndScrubPdf,
  imposeNupPdf,
} from './lib/pdfStudioTools.ts';
import {
  signPdfDocument,
  addAcroFormFieldsToPdf,
  stampQrVerificationSeal,
  verifyPdfQrSeal,
  generateTextRedlineDiff,
  normalizePdfPagesAndBleed,
  getHistoryMetaStore,
  toggleHistoryPin,
  updateHistoryTags,
  updateHistoryCollection,
  cleanupFilesInAgentNamespace,
  listPipelineRecipes,
  savePipelineRecipe,
  deletePipelineRecipe,
  startBatchRecipeJob,
  listBackgroundJobs,
  getBackgroundJob,
  cancelBackgroundJob,
  jobEventEmitter,
} from './lib/pdfStudioAdvanced.ts';
import { getBrowser, getBrowserInfo, closeBrowser, getBrowserPoolMetrics, recycleBrowserPool } from './lib/browser.ts';
import {
  handleMcpSseConnection,
  handleMcpPostMessage,
  handleMcpStreamableHttp,
  startStdioMcpServer,
  executeAgentWorkflowChain,
  executeAgentBatch,
  runLinuxAcceleratorOperation,
} from './lib/mcp.ts';
import { optimizePrintCss } from './lib/gemini.ts';
import {
  detectLinuxDistro,
  findSystemChromiumPaths,
  getDistroRemediationCommand,
  getEnvChromiumPath,
  resolveDataDirs,
  discoverLinuxSystemFonts,
  getLinuxResourceTelemetry,
  purgeShmScratch,
  getCgroupAndProcIoMetrics,
  probeLinuxNativePdfCli,
  extractPdfTextFastLinux,
  getLastPdfEngineUsed,
  flushShmBufferPool,
  getShmBufferPoolMetrics,
  registerCustomLinuxFont,
  listCustomLinuxFonts,
  deleteCustomLinuxFont,
  readLinuxPsiMetrics,
  updatePsiGovernorThresholds,
  getLinuxCpuTopologyAndAffinity,
  applyLinuxCpuAffinity,
  getLinuxSchedulerPolicy,
  setLinuxSchedulerPolicy,
  warmTmpfsAssetRing,
  clearTmpfsAssetRing,
  getTmpfsAssetRingMetrics,
  inspectLinuxFileDescriptors,
  reapLinuxStaleHandles,
  inspectPdfImagesFastLinux,
  getActiveChromiumProfile,
  setActiveChromiumProfile,
  getFedoraSystemdScopesState,
  executeInFedoraTransientScope,
  auditFedoraSelinuxContext,
  remediateFedoraSelinuxBooleans,
  inspectFedoraRpmDependencies,
  getFedoraZramTelemetry,
  configureFedoraZramGenerator,
  getFedoraTunedProfile,
  switchFedoraTunedProfile,
  verifyFedoraFapolicydIma,
  getFedoraBtrfsScratchpadState,
  manageFedoraBtrfsReflinkScratch,
  getFedoraFontconfigPipewireState,
  compileFedoraHeadlessFontCache,
  inspectFedoraAuditdAnomalies,
  recordFedoraAuditdScanEvent,
  getFedoraOomdShieldState,
  configureFedoraOomdShield,
  getFedoraCryptoPolicyState,
  enforceFedoraCryptoPolicy,
  inspectFedoraResolvedDns,
  configureFedoraResolvedDns,
  getFedoraPodmanQuadletState,
  generateFedoraPodmanQuadlet,
  inspectFedoraTpm2Attestation,
  generateFedoraTpm2Quote,
  inspectFedoraChronyNts,
  syncFedoraChronyNts,
  getFedoraNftablesState,
  configureFedoraNftablesSandbox,
  evaluateUrlAgainstNftables,
  getFedoraEbpfProfileState,
  profileFedoraEbpfRender,
  getFedoraJournaldAuditState,
  manageFedoraJournaldAudit,
} from './lib/linux.ts';
import {
  loadStudioPhase10SettingsFromDisk,
  saveStudioPhase10SettingsToDisk,
  resetStudioPhase10SettingsOnDisk,
  getStudioPhase10SettingsSync,
  type StudioPhase10Settings,
} from './lib/studioSettings.ts';
import {
  buildAgentCard,
  buildAiPluginManifest,
  buildLlmsTxt,
  buildMcpWellKnown,
  buildOpenApiSpec,
  exportAgentToolSchemas,
  getCanonicalToolCatalog,
  TOOL_SPEC_OVERRIDES,
  SdkSchemaFormat,
} from './lib/agent-specs.ts';
import {
  parseMailMergeDataset,
  runMailMerge,
  extractTablesAndInvoiceData,
  encryptPdfDocument,
  inspectPdfPreflight,
  computeCompressionEstimates,
  listPdfAttachments,
  extractPdfAttachmentBytes,
  embedFilesInPdf,
  calculateBookletCoverSpecs,
  generateBookletCoverPdf,
  PAPER_STOCK_PRESETS,
} from './lib/pdfStudioSuite.ts';
import {
  ALL_AGENT_SCOPES,
  agentActivityEvents,
  agentGovernanceMiddleware,
  clearAgentActivity,
  createAgentKey,
  updateAgentKeyGovernance,
  resetAgentKeyUsage,
  createSignedDownloadToken,
  deleteAgentKey,
  dispatchSignedWebhook,
  exportAgentActivity,
  getPublicGovernanceSettings,
  listAgentActivity,
  listAgentKeys,
  revokeAgentKey,
  updateAgentGovernanceSettings,
  verifySignedDownloadToken,
  enqueueAsyncAgentJob,
  listAsyncAgentJobs,
  getAsyncAgentJob,
  replayAsyncJobWebhook,
  summarizePdfForLlmContext,
  applyAgentDocumentDeltaPatch,
  routeAgentIntent,
  validateAndCoerceAgentParams,
  listActiveAgentLocks,
  acquireAgentLock,
  releaseAgentLock,
  listAgentExecutionTraces,
  getAgentExecutionTrace,
  clearAgentExecutionTraces,
  recordAgentExecutionTrace,
  getAgentCircuitBreakerStatus,
  updateAgentCircuitBreakerConfig,
  resetAgentCircuitBreaker,
  generatePdfPagesNdjsonChunks,
  getAgentTelemetryLeaderboard,
  resetAgentTelemetryLeaderboard,
  runAgentToolDryRunSandbox,
  getAgentSagaHistory,
  executeAgentSagaTransaction,
  projectJsonByPointers,
  lookupOrStoreSemanticCache,
  getSemanticCacheStats,
  compressHtmlAstForAgent,
  estimateAgentComputeFootprint,
  getAgentDlqState,
  manageAgentDeadLetterQueue,
  getAgentWfqSchedulerState,
  scheduleAgentPriorityLaneJob,
  issueAgentToolCallReceipt,
  getAgentReceiptsLedger,
  verifyAgentReceiptChain,
  getRegisteredAgentMacros,
  registerAgentMacro,
  executeAgentRegisteredMacro,
  enforceAgentJsonGrammar,
  critiquePdfPageLayoutVision,
  manageAgentStyleMemory,
  getAgentStyleMemories,
  getAgentSseMultiplexerState,
  emitSimulatedAgentProgressStream,
  attachAgentSseClient,
} from './lib/agentGovernance.ts';
import { renderMarkdownToHtml, convertMarkdownToPdf } from './lib/markdownEngine.ts';
import {
  recordPdfLineage,
  getPdfLineageTree,
  getStorageUsageReport,
  runStorageCleanup,
  unlockPdfDocument,
  convertPdfColorSpace,
  inspectAcroFormWidgets,
  fillAcroFormFields,
  ocrPdfPages,
  renderVisualInvoiceHtml,
  packageFacturXInvoice,
  detectBlankAndDuplicatePages,
  removeDetectedPages,
  organizePdfPages,
} from './lib/pdfStudioPhase4.ts';
import {
  tilePosterPdf,
  signCertificatePdf,
  verifyCertificatePdf,
  inspectAccessibilityPdf,
  remediateAccessibilityPdf,
  compileBilingualContractHtml,
  convertBilingualContractToPdf,
  stampVectorSealPdf,
  inspectPdfLinks,
  updatePdfLinks,
  reflowPdfToHtmlMarkdown,
  extractPdfStructuredJson,
} from './lib/pdfStudioPhase5.ts';
import {
  imposeBookletOrNupPdf,
  scanAndRedactPiiWithCertificate,
  executeMailMergePipeline,
  compileSlideDeckHtml,
  convertSlideDeckToPdf,
  packagePdfPortfolio,
  stampExhibitTabsPdf,
  designAcroFormFieldsPdf,
  injectClickableTocPdf,
  createBatchHistoryZipBuffer,
} from './lib/pdfStudioPhase6.ts';
import {
  stampBatesNumberingPdf,
  buildExecutiveCoverAndSlipSheetsPdf,
  normalizePdfPageGeometry,
  generateRedlineComparisonReportPdf,
  assertPdfContract,
  generateGuillocheSecuritySvg,
  stampGuillochePatternPdf,
  generatePrintChartSvg,
  generateVectorCalloutsSvg,
  stampVectorCalloutsPdf,
  stampVectorBorderAndFramePdf,
  generatePageBorderCssSnippet,
} from './lib/pdfStudioPhase7.ts';
import {
  stampProvenanceWatermarkPdf,
  verifyPdfProvenance,
  analyzeDocumentForBriefing,
  compileExecutiveBriefingHtml,
  prependExecutiveBriefingPdf,
  compileAcademicCitationsHtml,
  compileAcademicCitationsPdf,
  readPdfOutlinesAndCandidates,
  writePdfOutlinesAndJumpLinks,
  generateBlueprintGridSvg,
  stampBlueprintGridPdf,
  generateAdvancedPrintChartSvg,
  generateBrandedBadgeSvg,
  stampBrandedBadgePdf,
  auditCmykInkDensity,
  generateVectorDividerSvg,
} from './lib/pdfStudioPhase8.ts';
import {
  stampRfc3161TimestampPdf,
  verifyRfc3161TimestampPdf,
  getRfc3161Ledger,
  typesetMulticolumnMagazineHtml,
  typesetMulticolumnMagazinePdf,
  compileCalculatedAcroFormPdf,
  evaluateFormLogic,
  assembleDataRoomDealBinderPdf,
  runVdpMatrixStreamPdf,
  previewVdpTemplate,
  generateVectorHalftoneStippleSvg,
  stampVectorHalftoneStipplePdf,
  generatePolarRoseChordSvg,
  generateGuillocheRosetteSealSvg,
  stampGuillocheRosetteSealPdf,
  simulateSpotAndFoilPlatesPdf,
  generateCadDimensionOverlaySvg,
  stampCadDimensionOverlayPdf,
} from './lib/pdfStudioPhase9.ts';
import {
  inspectX509Pdf,
  runX509PdfAction,
  bulkRegexReplaceDocument,
  extractPdfTablesStructured,
  remediateDocumentAccessibilityTags,
  analyzeIccGamutWarnings,
  verifyPdfMerklePageTree,
  compileContractClauseMatrixPdf,
  compileScientificFormulaSheetPdf,
  packagePdfA3EFilingHybridPdf,
  typesetMultilingualPdf,
  imposePresentationHandoutPdf,
  stampGeospatialMapGridPdf,
} from './lib/pdfStudioPhase10.ts';

dotenv.config();

// If --stdio flag is passed on command line, run in MCP stdio mode
if (process.argv.includes('--stdio')) {
  startStdioMcpServer().catch((err) => {
    console.error('Fatal MCP stdio error:', err);
    process.exit(1);
  });
} else {
  startServer().catch((err) => {
    console.error('Fatal server startup error:', err);
    process.exit(1);
  });
}

function resolvePort(): number {
  const argv = process.argv;
  for (let i = 0; i < argv.length; i++) {
    if ((argv[i] === '--port' || argv[i] === '-p') && argv[i + 1]) {
      const parsed = parseInt(argv[i + 1], 10);
      if (!Number.isNaN(parsed) && parsed > 0) return parsed;
    }
    if (argv[i].startsWith('--port=')) {
      const parsed = parseInt(argv[i].split('=')[1], 10);
      if (!Number.isNaN(parsed) && parsed > 0) return parsed;
    }
  }
  if (process.env.HTML2PDF_PORT) {
    const parsed = parseInt(process.env.HTML2PDF_PORT, 10);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  const envPort = parseInt(process.env.PORT || '3000', 10);
  return Number.isNaN(envPort) ? 3000 : envPort;
}

function getBaseUrl(req: Request, fallbackPort: number): string {
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host');
  if (host) return `${proto}://${host}`;
  return `http://localhost:${fallbackPort}`;
}

async function applyStudioSettingsRuntimeSync(settings: StudioPhase10Settings) {
  const nftables = await configureFedoraNftablesSandbox({
    profile: settings.fedoraSandboxPolicy.ssrfLoopbackStrictMode
      ? 'strict-loopback-only'
      : 'standard-egress-filter',
  });
  const tuned = switchFedoraTunedProfile(settings.fedoraSandboxPolicy.defaultTunedProfile);
  return { nftables, tuned };
}

async function startServer() {
  const app = express();
  const PORT = resolvePort();
  process.env.HTML2PDF_ACTIVE_PORT = String(PORT);
  const isDev = process.env.NODE_ENV !== 'production';

  // Ensure directories exist reliably across any working directory
  const { outputDir, uploadsDir } = resolveDataDirs();
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  // Hydrate persisted Studio Settings & sync Fedora nftables + tuned-adm runtime policies
  const bootStudioSettings = await loadStudioPhase10SettingsFromDisk();
  await applyStudioSettingsRuntimeSync(bootStudioSettings);

  // Middleware (expose Mcp-Session-Id for remote/browser Streamable HTTP MCP clients)
  app.use(
    cors({
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Accept',
        'Mcp-Session-Id',
        'Last-Event-ID',
        'X-API-Key',
        'X-Studio-UI',
        'X-Idempotency-Key',
        'X-Agent-Namespace',
        'X-Skip-If-Unchanged',
        'Prefer',
      ],
      exposedHeaders: [
        'Mcp-Session-Id',
        'Content-Disposition',
        'X-Idempotent-Replayed',
        'X-Content-Hash-Hit',
        'ETag',
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-Quota-Used-Bytes',
        'Retry-After',
      ],
    })
  );
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));
  app.use(agentGovernanceMiddleware);

  // Multer config for file uploads
  const storage = multer.memoryStorage();
  const upload = multer({
    storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  });

  // ---------------- Universal MCP Endpoints (Streamable HTTP + Legacy SSE) ----------------
  app.all('/mcp', async (req: Request, res: Response) => {
    try {
      await handleMcpStreamableHttp(req, res);
    } catch (err: any) {
      console.error('[MCP] /mcp error:', err);
      if (!res.headersSent) {
        res.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: err.message }, id: null });
      }
    }
  });

  app.post('/mcp/messages', async (req: Request, res: Response) => {
    await handleMcpPostMessage(req, res);
  });

  // Standard legacy SSE alias endpoints (/sse + /messages)
  app.get('/sse', async (req: Request, res: Response) => {
    await handleMcpSseConnection(req, res, '/messages');
  });

  app.post('/messages', async (req: Request, res: Response) => {
    await handleMcpPostMessage(req, res);
  });

  // ---------------- Universal AI Agent Discovery & OpenAPI Endpoints ----------------
  app.get(['/openapi.json', '/api/openapi.json'], (req: Request, res: Response) => {
    res.json(buildOpenApiSpec(getBaseUrl(req, PORT)));
  });

  app.get('/llms.txt', (req: Request, res: Response) => {
    res.type('text/plain; charset=utf-8').send(buildLlmsTxt(getBaseUrl(req, PORT), false));
  });

  app.get('/llms-full.txt', (req: Request, res: Response) => {
    res.type('text/plain; charset=utf-8').send(buildLlmsTxt(getBaseUrl(req, PORT), true));
  });

  app.get('/.well-known/mcp.json', (req: Request, res: Response) => {
    res.json(buildMcpWellKnown(getBaseUrl(req, PORT)));
  });

  app.get('/.well-known/agent.json', (req: Request, res: Response) => {
    res.json(buildAgentCard(getBaseUrl(req, PORT)));
  });

  app.get('/.well-known/ai-plugin.json', (req: Request, res: Response) => {
    res.json(buildAiPluginManifest(getBaseUrl(req, PORT)));
  });

  app.get('/api/agent-manifest', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req, PORT);
    res.json({
      mcp: buildMcpWellKnown(baseUrl),
      agentCard: buildAgentCard(baseUrl),
      openApiUrl: `${baseUrl}/openapi.json`,
      llmsTxtUrl: `${baseUrl}/llms.txt`,
    });
  });

  // ---------------- System & Health Endpoints ----------------
  app.get('/api/system/check', (_req: Request, res: Response) => {
    const distro = detectLinuxDistro();
    const browserInfo = getBrowserInfo();
    const envChromium = getEnvChromiumPath();
    const systemChromiums = findSystemChromiumPaths();
    res.json({
      nodeVersion: process.version,
      distro,
      supportedLinuxFamilies: ['fedora', 'debian'],
      envChromium: envChromium || null,
      systemChromiumCandidates: systemChromiums,
      activeBrowser: browserInfo,
      directories: { outputDir, uploadsDir },
      remediationCommand: getDistroRemediationCommand(distro.family),
    });
  });

  // Health check
  app.get('/api/health', async (_req: Request, res: Response) => {
    try {
      const browser = await getBrowser();
      const info = getBrowserInfo();
      res.json({
        status: 'ok',
        browserConnected: browser.isConnected(),
        browserExecutable: info.executable,
        distro: info.distro.distroName,
        linuxFamily: info.distro.family,
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        hasGeminiApiKey: Boolean(process.env.GEMINI_API_KEY),
      });
    } catch (err: any) {
      res.status(500).json({ status: 'error', message: err.message });
    }
  });

  // ---------------- REST API Endpoints ----------------

  // Convert HTML / URL / File to PDF (supports Prefer: respond-async or async: true)
  app.post('/api/convert', async (req: Request, res: Response) => {
    try {
      const { html, url, filePath, options = {}, webhookUrl } = req.body;
      if (!html && !url && !filePath) {
        return res.status(400).json({ error: 'Please provide either "html", "url", or "filePath".' });
      }

      const wantsAsync =
        String(req.headers.prefer || '').toLowerCase().includes('respond-async') ||
        req.body?.async === true;
      if (wantsAsync) {
        const job = await enqueueAsyncAgentJob({
          toolOrEndpoint: '/api/convert',
          payload: { htmlLength: html?.length || 0, url, filePath, options },
          webhookUrl,
          keyId: (req as any).agentKey?.id ?? null,
          executor: async () => {
            const result = await convert({ html, url, filePath }, options, 'convert');
            recordPdfLineage(result.fileName, null, url ? 'url-convert' : 'html-convert').catch(() => {});
            return result;
          },
        });
        return res.status(202).json({
          jobId: job.jobId,
          status: job.status,
          pollUrl: `/api/agent-jobs/${job.jobId}`,
          replayWebhookUrl: `/api/agent-jobs/${job.jobId}/replay-webhook`,
        });
      }

      const result = await convert({ html, url, filePath }, options, 'convert');
      recordPdfLineage(result.fileName, null, url ? 'url-convert' : 'html-convert').catch(() => {});
      if (getStudioPhase10SettingsSync().fedoraSandboxPolicy.autoBtrfsReflinkSnapshots) {
        manageFedoraBtrfsReflinkScratch({ action: 'snapshot', fileName: result.fileName }).catch(() => {});
      }
      if (webhookUrl) {
        dispatchSignedWebhook(webhookUrl, 'convert.completed', { fileName: result.fileName, result }).catch(() => {});
      }
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/convert error:', err);
      const isSsrf = typeof err?.message === 'string' && err.message.startsWith('SSRF Firewall Blocked');
      res.status(isSsrf ? 403 : 500).json({
        error: err.message || 'Conversion failed',
        ...(isSsrf ? { code: 'DROPPED_SSRF' } : {}),
      });
    }
  });

  // Print-to-PDF (emulates browser Print dialog with @media print)
  app.post('/api/print-pdf', async (req: Request, res: Response) => {
    try {
      const { html, url, filePath, options = {}, webhookUrl } = req.body;
      if (!html && !url && !filePath) {
        return res.status(400).json({ error: 'Please provide either "html", "url", or "filePath".' });
      }

      const result = await convert({ html, url, filePath }, options, 'print');
      recordPdfLineage(result.fileName, null, 'print-pdf').catch(() => {});
      if (getStudioPhase10SettingsSync().fedoraSandboxPolicy.autoBtrfsReflinkSnapshots) {
        manageFedoraBtrfsReflinkScratch({ action: 'snapshot', fileName: result.fileName }).catch(() => {});
      }
      if (webhookUrl) {
        dispatchSignedWebhook(webhookUrl, 'print.completed', { fileName: result.fileName, result }).catch(() => {});
      }
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/print-pdf error:', err);
      const isSsrf = typeof err?.message === 'string' && err.message.startsWith('SSRF Firewall Blocked');
      res.status(isSsrf ? 403 : 500).json({
        error: err.message || 'Print to PDF failed',
        ...(isSsrf ? { code: 'DROPPED_SSRF' } : {}),
      });
    }
  });

  // Visual 2x HTML Screenshot Preview (for AI agents & REST automation)
  app.post('/api/preview', async (req: Request, res: Response) => {
    try {
      const { html, url, filePath, emulateMedia = 'screen', viewportWidth = 1280, viewportHeight = 800, css } = req.body;
      if (!html && !url && !filePath) {
        return res.status(400).json({ error: 'Please provide either "html", "url", or "filePath".' });
      }

      const result = await previewHtml(
        { html, url, filePath },
        {
          emulateMedia,
          viewport: { width: Number(viewportWidth) || 1280, height: Number(viewportHeight) || 800 },
          css,
        }
      );
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/preview error:', err);
      const isSsrf = typeof err?.message === 'string' && err.message.startsWith('SSRF Firewall Blocked');
      res.status(isSsrf ? 403 : 500).json({
        error: err.message || 'Preview failed',
        ...(isSsrf ? { code: 'DROPPED_SSRF' } : {}),
      });
    }
  });

  // Upload HTML file or ZIP bundle
  app.post('/api/upload', upload.single('file'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded.' });
      }

      const uploadId = crypto.randomUUID().slice(0, 8);
      const targetDir = path.join(uploadsDir, uploadId);
      await fsPromises.mkdir(targetDir, { recursive: true });

      const originalName = req.file.originalname.toLowerCase();
      let mainHtmlFile = 'index.html';
      let assetCount = 0;

      if (originalName.endsWith('.zip')) {
        // Extract ZIP bundle safely
        const zip = new AdmZip(req.file.buffer);
        zip.extractAllTo(targetDir, true);

        // Find index.html or first .html file
        const findHtmlFiles = (dir: string): string[] => {
          let results: string[] = [];
          const list = fs.readdirSync(dir, { withFileTypes: true });
          for (const item of list) {
            const fullPath = path.join(dir, item.name);
            if (item.isDirectory()) {
              results = results.concat(findHtmlFiles(fullPath));
            } else if (item.name.toLowerCase().endsWith('.html') || item.name.toLowerCase().endsWith('.htm')) {
              results.push(path.relative(targetDir, fullPath));
            } else {
              assetCount++;
            }
          }
          return results;
        };

        const htmlFiles = findHtmlFiles(targetDir);
        if (htmlFiles.length === 0) {
          throw new Error('No .html or .htm file found inside the uploaded ZIP archive.');
        }

        const preferred = htmlFiles.find((f) => path.basename(f).toLowerCase() === 'index.html');
        mainHtmlFile = preferred || htmlFiles[0];
      } else if (originalName.endsWith('.html') || originalName.endsWith('.htm')) {
        // Single HTML file
        const savePath = path.join(targetDir, 'index.html');
        await fsPromises.writeFile(savePath, req.file.buffer);
        mainHtmlFile = 'index.html';
      } else {
        return res.status(400).json({ error: 'Unsupported file type. Please upload a .html, .htm, or .zip archive.' });
      }

      const previewUrl = `/api/preview/${uploadId}/${mainHtmlFile}`;
      const fullDiskPath = path.join(targetDir, mainHtmlFile);

      // Read content for the editor
      const rawHtml = await fsPromises.readFile(fullDiskPath, 'utf-8');

      res.json({
        id: uploadId,
        fileName: req.file.originalname,
        previewUrl,
        fullDiskPath,
        rawHtml,
        mainFile: mainHtmlFile,
        assetCount,
      });
    } catch (err: any) {
      console.error('[API] /api/upload error:', err);
      res.status(500).json({ error: err.message || 'Upload processing failed' });
    }
  });

  // Upload multiple existing PDF files into output storage (for History Drawer & Merge PDFs)
  app.post(
    '/api/upload-pdfs',
    upload.fields([
      { name: 'files', maxCount: 30 },
      { name: 'file', maxCount: 30 },
    ]),
    async (req: Request, res: Response) => {
      try {
        const filesMap = (req.files || {}) as Record<string, Express.Multer.File[]>;
        const uploadedFiles = [...(filesMap.files || []), ...(filesMap.file || [])];
        if (uploadedFiles.length === 0) {
          return res.status(400).json({ error: 'Please select one or more .pdf files to upload.' });
        }

        const payload = uploadedFiles.map((f) => ({
          originalName: f.originalname,
          buffer: f.buffer,
        }));

        const saved = await uploadExistingPdfs(payload);
        res.json({ uploaded: saved, count: saved.length });
      } catch (err: any) {
        console.error('[API] /api/upload-pdfs error:', err);
        res.status(400).json({ error: err.message || 'Failed to upload PDF files' });
      }
    }
  );

  // Merge multiple existing PDFs (from history filenames and/or uploaded buffers) with optional customizable title page
  app.post(
    '/api/merge-pdfs',
    upload.fields([
      { name: 'files', maxCount: 30 },
      { name: 'file', maxCount: 30 },
    ]),
    async (req: Request, res: Response) => {
      try {
        const filesMap = (req.files || {}) as Record<string, Express.Multer.File[]>;
        const multipartFiles = [...(filesMap.files || []), ...(filesMap.file || [])];

        let bodyPayload: any = req.body || {};
        if (typeof bodyPayload.payload === 'string') {
          try {
            bodyPayload = JSON.parse(bodyPayload.payload);
          } catch {
            return res.status(400).json({ error: 'Invalid JSON in "payload" field.' });
          }
        }

        const fileNames: string[] = Array.isArray(bodyPayload.fileNames)
          ? bodyPayload.fileNames.filter((n: unknown): n is string => typeof n === 'string' && n.trim().length > 0)
          : [];

        const sources: MergePdfSource[] = [
          ...fileNames.map((fileName) => ({ fileName })),
          ...multipartFiles.map((f) => ({
            buffer: f.buffer,
            displayName: f.originalname,
          })),
        ];

        if (sources.length < 2) {
          return res.status(400).json({ error: 'Select or upload at least 2 PDF files to merge.' });
        }

        const result = await mergePdfs(sources, {
          titlePage: bodyPayload.titlePage,
          outputFileName: bodyPayload.outputFileName,
          metadata: bodyPayload.metadata,
        });
        recordPdfLineage(result.fileName, fileNames[0] || null, 'merge').catch(() => {});

        res.json(result);
      } catch (err: any) {
        console.error('[API] /api/merge-pdfs error:', err);
        const status = /at least 2|not found|not a valid PDF|Failed to parse/i.test(err?.message || '') ? 400 : 500;
        res.status(status).json({ error: err.message || 'Failed to merge PDFs' });
      }
    }
  );

  // Bake sticky notes, text highlights, and overlay editor layers into a PDF
  app.post('/api/annotate-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, annotations = [], overlays = [], outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const annotsArr = Array.isArray(annotations) ? annotations : [];
      const overlaysArr = Array.isArray(overlays) ? overlays : [];
      if (annotsArr.length === 0 && overlaysArr.length === 0) {
        return res.status(400).json({ error: 'Provide at least one annotation or overlay layer.' });
      }

      const result = await bakePdfAnnotations(fileName, annotsArr, {
        outputFileName,
        overlays: overlaysArr,
      });
      recordPdfLineage(result.fileName, fileName, 'annotate').catch(() => {});
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/annotate-pdf error:', err);
      const msg = err?.message || 'Failed to bake annotations and overlays into PDF';
      const status = /not found/i.test(msg)
        ? 404
        : /required|at least one|invalid|must /i.test(msg)
        ? 400
        : 500;
      res.status(status).json({ error: msg });
    }
  });

  // Crop page margins on one or all pages of an existing generated PDF
  app.post('/api/crop-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, pageNumber, rect, applyToAll = false, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      if (!rect || typeof rect !== 'object') {
        return res.status(400).json({ error: 'Missing required "rect" crop box.' });
      }
      const result = await cropPdfPages(fileName, {
        rect,
        pageNumber,
        applyToAll: Boolean(applyToAll),
        outputFileName,
      });
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/crop-pdf error:', err);
      const msg = err?.message || 'Failed to crop PDF pages';
      const status = /not found/i.test(msg)
        ? 404
        : /required|invalid|must /i.test(msg)
        ? 400
        : 500;
      res.status(status).json({ error: msg });
    }
  });

  // Detect likely chapter/section headings in a PDF
  app.post('/api/detect-chapters', async (req: Request, res: Response) => {
    try {
      const { fileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const chapters = await analyzePdfChapters(fileName);
      res.json({ chapters });
    } catch (err: any) {
      console.error('[API] /api/detect-chapters error:', err);
      const msg = err?.message || 'Failed to detect chapters';
      const status = /not found/i.test(msg) ? 404 : 500;
      res.status(status).json({ error: msg });
    }
  });

  // Split a large PDF into individual files based on custom page ranges or chapter boundaries
  app.post('/api/split-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, parts, baseName, createZip = true } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      if (!Array.isArray(parts) || parts.length === 0) {
        return res.status(400).json({ error: 'Please provide at least one split part definition.' });
      }
      const result = await splitPdfDocument(fileName, parts, {
        baseName,
        createZip: Boolean(createZip),
      });
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/split-pdf error:', err);
      const msg = err?.message || 'Failed to split PDF document';
      const status = /not found/i.test(msg)
        ? 404
        : /required|invalid|at least/i.test(msg)
        ? 400
        : 500;
      res.status(status).json({ error: msg });
    }
  });

  // Re-arrange the order of pages in a generated PDF
  app.post('/api/reorder-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, pageOrder, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      if (!Array.isArray(pageOrder) || pageOrder.length === 0) {
        return res.status(400).json({ error: 'Please provide a non-empty "pageOrder" array of page numbers.' });
      }
      const result = await reorderPdfPages(fileName, pageOrder, {
        outputFileName,
      });
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/reorder-pdf error:', err);
      const msg = err?.message || 'Failed to reorder PDF pages';
      const status = /not found/i.test(msg)
        ? 404
        : /required|invalid|must /i.test(msg)
        ? 400
        : 500;
      res.status(status).json({ error: msg });
    }
  });

  // Extract a range or list of pages into a new standalone PDF
  app.post('/api/extract-pages', async (req: Request, res: Response) => {
    try {
      const { fileName, pageNumbers, rangeExpression, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const hasArray = Array.isArray(pageNumbers) && pageNumbers.length > 0;
      const hasRange = typeof rangeExpression === 'string' && rangeExpression.trim().length > 0;
      if (!hasArray && !hasRange) {
        return res.status(400).json({
          error: 'Please provide either a non-empty "pageNumbers" array or a "rangeExpression" (e.g. "1-3, 5").',
        });
      }
      const result = await extractPdfPages(fileName, {
        pageNumbers: hasArray ? pageNumbers : undefined,
        rangeExpression: hasRange ? rangeExpression : undefined,
        outputFileName,
      });
      recordPdfLineage(result.fileName, fileName, 'extract-pages').catch(() => {});
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/extract-pages error:', err);
      const msg = err?.message || 'Failed to extract PDF pages';
      const status = /not found/i.test(msg)
        ? 404
        : /required|invalid|please select|valid range/i.test(msg)
        ? 400
        : 500;
      res.status(status).json({ error: msg });
    }
  });

  // ── PDF Studio Power-Tools Suite ──────────────────────────────────

  app.post('/api/redact-scan', async (req: Request, res: Response) => {
    try {
      const { fileName, categories, customPattern } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const scan = await scanPdfForPii(fileName, { categories, customPattern });
      res.json(scan);
    } catch (err: any) {
      console.error('[API] /api/redact-scan error:', err);
      const msg = err?.message || 'Failed to scan PDF for PII';
      res.status(/not found/i.test(msg) ? 404 : /required/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/redact-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, boxes, permanentBurnIn, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      if (!Array.isArray(boxes) || boxes.length === 0) {
        return res.status(400).json({ error: 'Please select or draw at least one redaction box.' });
      }
      const result = await redactPdfPages(fileName, {
        boxes,
        permanentBurnIn: permanentBurnIn !== false,
        outputFileName,
      });
      recordPdfLineage(result.fileName, fileName, 'redact').catch(() => {});
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/redact-pdf error:', err);
      const msg = err?.message || 'Failed to apply PDF redaction';
      res.status(/not found/i.test(msg) ? 404 : /required|invalid|least one/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/inspect-outline', async (req: Request, res: Response) => {
    try {
      const { fileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const info = await inspectPdfOutlineAndHeadings(fileName);
      res.json(info);
    } catch (err: any) {
      console.error('[API] /api/inspect-outline error:', err);
      const msg = err?.message || 'Failed to inspect PDF outline';
      res.status(/not found/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  app.post('/api/build-outline-toc', async (req: Request, res: Response) => {
    try {
      const { fileName, nodes, insertTocPage, tocTitle, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      if (!Array.isArray(nodes) || nodes.length === 0) {
        return res.status(400).json({ error: 'Please provide at least one bookmark node.' });
      }
      const result = await buildPdfOutlineAndToc(fileName, {
        nodes,
        insertTocPage: Boolean(insertTocPage),
        tocTitle,
        outputFileName,
      });
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/build-outline-toc error:', err);
      const msg = err?.message || 'Failed to build PDF outline and TOC';
      res.status(/not found/i.test(msg) ? 404 : /required|least one/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/rotate-optimize-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, rotations, preset, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await rotateAndOptimizePdf(fileName, {
        rotations,
        preset,
        outputFileName,
      });
      recordPdfLineage(result.fileName, fileName, 'rotate-optimize').catch(() => {});
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/rotate-optimize-pdf error:', err);
      const msg = err?.message || 'Failed to rotate and optimize PDF';
      res.status(/not found/i.test(msg) ? 404 : /required/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/inspect-privacy-metadata', async (req: Request, res: Response) => {
    try {
      const { fileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const info = await inspectPdfPrivacyMetadata(fileName);
      res.json(info);
    } catch (err: any) {
      console.error('[API] /api/inspect-privacy-metadata error:', err);
      const msg = err?.message || 'Failed to inspect PDF privacy metadata';
      res.status(/not found/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  app.post('/api/watermark-scrub-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, watermark, scrubFields, replacementMetadata, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await watermarkAndScrubPdf(fileName, {
        watermark,
        scrubFields,
        replacementMetadata,
        outputFileName,
      });
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/watermark-scrub-pdf error:', err);
      const msg = err?.message || 'Failed to apply watermark or scrub metadata';
      res.status(/not found/i.test(msg) ? 404 : /required|invalid|enable/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/impose-nup-pdf', async (req: Request, res: Response) => {
    try {
      const {
        fileName,
        pagesPerSheet,
        layoutMode,
        sheetSize,
        orientation,
        gutterPt,
        marginPt,
        drawCutMarks,
        outputFileName,
      } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await imposeNupPdf(fileName, {
        pagesPerSheet,
        layoutMode,
        sheetSize,
        orientation,
        gutterPt,
        marginPt,
        drawCutMarks,
        outputFileName,
      });
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/impose-nup-pdf error:', err);
      const msg = err?.message || 'Failed to impose N-Up PDF sheets';
      res.status(/not found/i.test(msg) ? 404 : /required/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  // ── Advanced Authoring, Verification & Batch Automation Routes ──────

  app.post('/api/sign-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, placements, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await signPdfDocument(fileName, { placements, outputFileName });
      recordPdfLineage(result.fileName, fileName, 'sign').catch(() => {});
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/sign-pdf error:', err);
      const msg = err?.message || 'Failed to apply signature to PDF';
      res.status(/not found/i.test(msg) ? 404 : /required|invalid|least one|must be/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/acroform-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, fields, flattenForm, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await addAcroFormFieldsToPdf(fileName, {
        fields,
        flattenForm: Boolean(flattenForm),
        outputFileName,
      });
      recordPdfLineage(result.fileName, fileName, 'acroform-build').catch(() => {});
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/acroform-pdf error:', err);
      const msg = err?.message || 'Failed to add AcroForm fields';
      res.status(/not found/i.test(msg) ? 404 : /required|invalid|least one/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/qr-seal-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, signerLabel, pageTarget, position, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await stampQrVerificationSeal(fileName, {
        signerLabel,
        pageTarget,
        position,
        outputFileName,
      });
      recordPdfLineage(result.fileName, fileName, 'qr-seal').catch(() => {});
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/qr-seal-pdf error:', err);
      const msg = err?.message || 'Failed to stamp QR verification seal';
      res.status(/not found/i.test(msg) ? 404 : /required/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/qr-verify-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const verification = await verifyPdfQrSeal(fileName);
      res.json(verification);
    } catch (err: any) {
      console.error('[API] /api/qr-verify-pdf error:', err);
      const msg = err?.message || 'Failed to verify PDF checksum seal';
      res.status(/not found/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  app.post('/api/redline-diff', async (req: Request, res: Response) => {
    try {
      const { baselineFileName, revisedFileName, outputFileName } = req.body || {};
      if (!baselineFileName || !revisedFileName) {
        return res.status(400).json({ error: 'Both "baselineFileName" and "revisedFileName" are required.' });
      }
      const result = await generateTextRedlineDiff(baselineFileName, revisedFileName, outputFileName);
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/redline-diff error:', err);
      const msg = err?.message || 'Failed to generate text redline diff';
      res.status(/not found/i.test(msg) ? 404 : /required/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/normalize-bleed-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, targetSize, orientation, marginPt, bleedPt, drawTrimMarks, outputFileName } =
        req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await normalizePdfPagesAndBleed(fileName, {
        targetSize,
        orientation,
        marginPt,
        bleedPt,
        drawTrimMarks,
        outputFileName,
      });
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/normalize-bleed-pdf error:', err);
      const msg = err?.message || 'Failed to normalize PDF margins & bleed';
      res.status(/not found/i.test(msg) ? 404 : /required/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  // ── New Studio Suite Endpoints (7 Features + Compression Estimator) ───────────
  app.post('/api/mail-merge', async (req: Request, res: Response) => {
    try {
      const {
        htmlTemplate,
        dataset,
        records,
        format = 'auto',
        outputMode = 'combined',
        filenamePattern,
        title,
        convertOptions,
        mode = 'convert',
        webhookUrl,
      } = req.body || {};
      const parsedRecords =
        Array.isArray(records) && records.length > 0
          ? records
          : parseMailMergeDataset(String(dataset || ''), format);
      const result = await runMailMerge({
        htmlTemplate,
        records: parsedRecords,
        outputMode: outputMode === 'individual' ? 'individual' : 'combined',
        filenamePattern,
        title,
        convertOptions,
        mode,
      });
      const primaryOut = result.combinedPdf?.fileName || result.generatedFiles[0]?.fileName;
      if (primaryOut) recordPdfLineage(primaryOut, null, 'mail-merge').catch(() => {});
      if (webhookUrl) {
        dispatchSignedWebhook(webhookUrl, 'mail-merge.completed', { fileName: primaryOut, result }).catch(() => {});
      }
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/mail-merge error:', err);
      const msg = err?.message || 'Mail-merge processing failed';
      res.status(/required|at least|empty|JSON|CSV/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/extract-tables', async (req: Request, res: Response) => {
    try {
      const { fileName, pages } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await extractTablesAndInvoiceData(fileName, Array.isArray(pages) ? pages : undefined);
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/extract-tables error:', err);
      const msg = err?.message || 'Table extraction failed';
      res.status(/not found/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  app.post('/api/encrypt-pdf', async (req: Request, res: Response) => {
    try {
      const {
        fileName,
        userPassword,
        ownerPassword,
        allowPrint,
        allowCopy,
        allowModify,
        allowAnnotations,
        outputFileName,
      } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await encryptPdfDocument(fileName, {
        userPassword,
        ownerPassword,
        allowPrint,
        allowCopy,
        allowModify,
        allowAnnotations,
        outputFileName,
      });
      recordPdfLineage(result.fileName, fileName, 'encrypt').catch(() => {});
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/encrypt-pdf error:', err);
      const msg = err?.message || 'Failed to encrypt PDF';
      res.status(/not found/i.test(msg) ? 404 : /required|differ|characters/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/preflight-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const report = await inspectPdfPreflight(fileName);
      res.json(report);
    } catch (err: any) {
      console.error('[API] /api/preflight-pdf error:', err);
      const msg = err?.message || 'Print preflight inspection failed';
      res.status(/not found/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  app.post('/api/estimate-compression', async (req: Request, res: Response) => {
    try {
      const { fileName, htmlBytes = 0, imageCount = 0 } = req.body || {};
      if (fileName && typeof fileName === 'string') {
        const report = await inspectPdfPreflight(fileName);
        return res.json({
          source: 'pdf',
          fileName: report.fileName,
          currentBytes: report.fileSizeBytes,
          estimates: report.compressionEstimates,
        });
      }
      const baseBytes = Math.max(8192, Number(htmlBytes) * 1.65 + Number(imageCount) * 85000);
      const estImgBytes = Number(imageCount) * 70000;
      res.json({
        source: 'html-heuristic',
        currentBytes: Math.round(baseBytes),
        estimates: computeCompressionEstimates(Math.round(baseBytes), estImgBytes),
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to estimate compression' });
    }
  });

  app.get('/api/pdf-attachments/:file', async (req: Request, res: Response) => {
    try {
      const attachments = await listPdfAttachments(req.params.file);
      res.json({ fileName: path.basename(req.params.file), attachments });
    } catch (err: any) {
      const msg = err?.message || 'Failed to list PDF attachments';
      res.status(/not found/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  app.post('/api/pdf-attachments', async (req: Request, res: Response) => {
    try {
      const { fileName, attachments, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await embedFilesInPdf(fileName, attachments, outputFileName);
      recordPdfLineage(result.fileName, fileName, 'attach-files').catch(() => {});
      res.json(result);
    } catch (err: any) {
      const msg = err?.message || 'Failed to embed attachments into PDF';
      res.status(/not found/i.test(msg) ? 404 : /Provide at least/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.get('/api/pdf-attachments/:file/download/:attachmentName', async (req: Request, res: Response) => {
    try {
      const extracted = await extractPdfAttachmentBytes(req.params.file, req.params.attachmentName);
      res.setHeader('Content-Type', extracted.mimeType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${extracted.name}"`);
      res.send(extracted.bytes);
    } catch (err: any) {
      res.status(404).json({ error: err?.message || 'Attachment not found' });
    }
  });

  app.post('/api/booklet-cover', async (req: Request, res: Response) => {
    try {
      const payload = req.body || {};
      const generatePdf = payload.generatePdf !== false;
      if (!generatePdf) {
        return res.json({
          specs: calculateBookletCoverSpecs(payload),
          paperStocks: PAPER_STOCK_PRESETS,
        });
      }
      const out = await generateBookletCoverPdf(payload);
      res.json(out);
    } catch (err: any) {
      console.error('[API] /api/booklet-cover error:', err);
      res.status(500).json({ error: err?.message || 'Failed to generate booklet cover PDF' });
    }
  });

  // ── Scoped Agent Keys, Live SSE Tail, Signed Links & Activity Governance API ──
  app.get('/api/agent-governance/status', async (_req: Request, res: Response) => {
    try {
      const [settings, keys, activity] = await Promise.all([
        getPublicGovernanceSettings(),
        listAgentKeys(),
        listAgentActivity(120),
      ]);
      res.json({
        settings,
        studioAgentPolicy: getStudioPhase10SettingsSync().agentGovernancePolicy,
        keys,
        activity,
        availableScopes: ALL_AGENT_SCOPES,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load agent governance state' });
    }
  });

  app.post('/api/agent-governance/keys', async (req: Request, res: Response) => {
    try {
      const { label, scopes, allowedTools, maxRequestsPerMinute, maxOutputMegabytes, expiresAt } = req.body || {};
      const created = await createAgentKey(label, scopes, allowedTools, {
        maxRequestsPerMinute,
        maxOutputMegabytes,
        expiresAt,
      });
      res.json(created);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to create agent key' });
    }
  });

  app.patch('/api/agent-governance/keys/:id', async (req: Request, res: Response) => {
    try {
      const updated = await updateAgentKeyGovernance(req.params.id, req.body || {});
      res.json({ key: updated, keys: await listAgentKeys() });
    } catch (err: any) {
      const msg = err?.message || 'Failed to update agent key governance';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.post('/api/agent-governance/keys/:id/reset-usage', async (req: Request, res: Response) => {
    try {
      const updated = await resetAgentKeyUsage(req.params.id);
      res.json({ key: updated, keys: await listAgentKeys() });
    } catch (err: any) {
      const msg = err?.message || 'Failed to reset agent key usage';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.delete('/api/agent-governance/keys/:id', async (req: Request, res: Response) => {
    try {
      const mode = req.query.mode === 'delete' ? 'delete' : 'revoke';
      const keys =
        mode === 'delete'
          ? await deleteAgentKey(req.params.id)
          : await revokeAgentKey(req.params.id);
      res.json({ keys });
    } catch (err: any) {
      const msg = err?.message || 'Failed to update agent key';
      res.status(/not found/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  // Clean REST aliases for /api/agent-keys
  app.get('/api/agent-keys', async (_req: Request, res: Response) => {
    try {
      res.json({ keys: await listAgentKeys() });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to list agent keys' });
    }
  });

  app.post('/api/agent-keys', async (req: Request, res: Response) => {
    try {
      const { label, scopes, allowedTools, maxRequestsPerMinute, maxOutputMegabytes, expiresAt } = req.body || {};
      const created = await createAgentKey(label, scopes, allowedTools, {
        maxRequestsPerMinute,
        maxOutputMegabytes,
        expiresAt,
      });
      res.json(created);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to create agent key' });
    }
  });

  app.patch('/api/agent-keys/:id', async (req: Request, res: Response) => {
    try {
      const updated = await updateAgentKeyGovernance(req.params.id, req.body || {});
      res.json({ key: updated, keys: await listAgentKeys() });
    } catch (err: any) {
      const msg = err?.message || 'Failed to update agent key governance';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.post('/api/agent-keys/:id/governance', async (req: Request, res: Response) => {
    try {
      const updated = await updateAgentKeyGovernance(req.params.id, req.body || {});
      res.json({ key: updated, keys: await listAgentKeys() });
    } catch (err: any) {
      const msg = err?.message || 'Failed to update agent key governance';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.post('/api/agent-keys/:id/reset-usage', async (req: Request, res: Response) => {
    try {
      const updated = await resetAgentKeyUsage(req.params.id);
      res.json({ key: updated, keys: await listAgentKeys() });
    } catch (err: any) {
      const msg = err?.message || 'Failed to reset agent key usage';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.patch('/api/agent-governance/settings', async (req: Request, res: Response) => {
    try {
      await updateAgentGovernanceSettings(req.body || {});
      res.json({ settings: await getPublicGovernanceSettings() });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update agent governance settings' });
    }
  });

  app.get('/api/agent-governance/activity', async (req: Request, res: Response) => {
    try {
      const limit = Number(req.query.limit) || 120;
      res.json({ activity: await listAgentActivity(limit) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load activity log' });
    }
  });

  app.get('/api/agent-governance/activity/stream', async (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const recent = await listAgentActivity(25).catch(() => []);
    res.write(`event: snapshot\ndata: ${JSON.stringify(recent)}\n\n`);

    const onActivity = (entry: any) => {
      res.write(`event: activity\ndata: ${JSON.stringify(entry)}\n\n`);
    };
    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 15000);

    agentActivityEvents.on('activity', onActivity);
    req.on('close', () => {
      clearInterval(keepAlive);
      agentActivityEvents.off('activity', onActivity);
    });
  });

  app.get('/api/agent-governance/activity/export', async (req: Request, res: Response) => {
    try {
      const fmt = String(req.query.format || 'jsonl').toLowerCase() === 'csv' ? 'csv' : 'jsonl';
      const exported = await exportAgentActivity(fmt);
      res.setHeader('Content-Type', exported.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="agent-audit.${exported.extension}"`);
      res.send(exported.body);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to export activity log' });
    }
  });

  app.delete('/api/agent-governance/activity', async (_req: Request, res: Response) => {
    try {
      await clearAgentActivity();
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to clear activity log' });
    }
  });

  // Time-limited HMAC signed output download links
  app.post('/api/signed-links', async (req: Request, res: Response) => {
    try {
      const { fileName, ttlSeconds } = req.body || {};
      const linkInfo = await createSignedDownloadToken(fileName, ttlSeconds);
      const baseUrl = getBaseUrl(req, PORT);
      res.json({
        ...linkInfo,
        absoluteUrl: `${baseUrl}${linkInfo.downloadUrl}`,
      });
    } catch (err: any) {
      const msg = err?.message || 'Failed to mint signed download link';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.get('/api/signed-download/:token', async (req: Request, res: Response) => {
    try {
      const verdict = await verifySignedDownloadToken(req.params.token);
      if (!verdict.valid || !verdict.fileName) {
        return res.status(verdict.expired ? 410 : 403).json({ error: verdict.reason || 'Invalid signed link' });
      }
      const filePath = path.join(outputDir, verdict.fileName);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'PDF file no longer exists on disk.' });
      }
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${verdict.fileName}"`);
      fs.createReadStream(filePath).pipe(res);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to serve signed download' });
    }
  });

  // ── Phase 4 Authoring, Prepress, OCR, Compliance & Workspace Storage Endpoints ──
  app.post('/api/render-markdown', (req: Request, res: Response) => {
    try {
      const { markdown = '', theme, title } = req.body || {};
      const rendered = renderMarkdownToHtml(String(markdown), { theme, title });
      res.json(rendered);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to render markdown' });
    }
  });

  app.post('/api/convert-markdown', async (req: Request, res: Response) => {
    try {
      const { markdown = '', theme, options = {}, outputFileName, webhookUrl } = req.body || {};
      if (!String(markdown).trim()) {
        return res.status(400).json({ error: 'Markdown content is required.' });
      }
      const result = await convertMarkdownToPdf(String(markdown), {
        ...options,
        theme: theme || options?.theme,
        outputFileName: outputFileName || options?.outputFileName,
      });
      recordPdfLineage(result.fileName, null, `markdown:${result.theme}`).catch(() => {});
      if (webhookUrl) {
        dispatchSignedWebhook(webhookUrl, 'markdown.completed', { fileName: result.fileName, result }).catch(() => {});
      }
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/convert-markdown error:', err);
      res.status(500).json({ error: err?.message || 'Failed to convert Markdown to PDF' });
    }
  });

  app.post('/api/unlock-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, password = '', outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await unlockPdfDocument(fileName, String(password), outputFileName);
      res.json(result);
    } catch (err: any) {
      const msg = err?.message || 'Failed to unlock PDF';
      res.status(/not found/i.test(msg) ? 404 : /password|decrypt/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/convert-color-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, colorProfile = 'cmyk', outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await convertPdfColorSpace(fileName, colorProfile === 'gray' ? 'gray' : 'cmyk', outputFileName);
      res.json(result);
    } catch (err: any) {
      const msg = err?.message || 'Failed to convert PDF color space';
      res.status(/not found/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  app.get('/api/acroform-values/:file', async (req: Request, res: Response) => {
    try {
      const inspected = await inspectAcroFormWidgets(req.params.file);
      res.json(inspected);
    } catch (err: any) {
      const msg = err?.message || 'Failed to inspect AcroForm widgets';
      res.status(/not found/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  app.post('/api/fill-acroform', async (req: Request, res: Response) => {
    try {
      const { fileName, values = {}, flatten = false, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await fillAcroFormFields(fileName, values, { flatten: Boolean(flatten), outputFileName });
      res.json(result);
    } catch (err: any) {
      const msg = err?.message || 'Failed to fill AcroForm fields';
      res.status(/not found/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  app.post('/api/ocr-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, language = 'eng', pages, outputFileName, webhookUrl } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await ocrPdfPages(fileName, {
        language,
        pages: Array.isArray(pages) ? pages : undefined,
        outputFileName,
      });
      if (webhookUrl) {
        dispatchSignedWebhook(webhookUrl, 'ocr.completed', { fileName: result.fileName, result }).catch(() => {});
      }
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/ocr-pdf error:', err);
      const msg = err?.message || 'Failed to generate OCR text layer';
      res.status(/not found/i.test(msg) ? 404 : /valid page/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/facturx-pdf', async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      if (body.mode === 'preview-html') {
        const html = renderVisualInvoiceHtml(body);
        return res.json({ html });
      }
      const result = await packageFacturXInvoice(body);
      if (body.webhookUrl) {
        dispatchSignedWebhook(body.webhookUrl, 'facturx.completed', { fileName: result.fileName, result }).catch(() => {});
      }
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/facturx-pdf error:', err);
      const msg = err?.message || 'Failed to package Factur-X invoice PDF';
      res.status(/not found/i.test(msg) ? 404 : 500).json({ error: msg });
    }
  });

  app.post('/api/detect-clean-pages', async (req: Request, res: Response) => {
    try {
      const {
        fileName,
        action = 'detect',
        pagesToRemove = [],
        blankInkThresholdPct,
        duplicateSimilarityPct,
        outputFileName,
      } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      if (action === 'clean') {
        const result = await removeDetectedPages(fileName, pagesToRemove, outputFileName);
        return res.json(result);
      }
      const scan = await detectBlankAndDuplicatePages(fileName, {
        blankInkThresholdPct,
        duplicateSimilarityPct,
      });
      res.json(scan);
    } catch (err: any) {
      console.error('[API] /api/detect-clean-pages error:', err);
      const msg = err?.message || 'Failed to analyze/clean pages';
      res.status(/not found/i.test(msg) ? 404 : /Select at least|Cannot delete/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/organize-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, items, outputFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'Missing required "fileName" parameter.' });
      }
      const result = await organizePdfPages(fileName, items, outputFileName);
      res.json(result);
    } catch (err: any) {
      const msg = err?.message || 'Failed to organize PDF pages';
      res.status(/not found/i.test(msg) ? 404 : /Provide at least|Invalid sourcePage/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.get('/api/lineage', async (_req: Request, res: Response) => {
    try {
      res.json(await getPdfLineageTree());
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load PDF lineage tree' });
    }
  });

  app.get('/api/storage-quota', async (req: Request, res: Response) => {
    try {
      const configuredQuota = getStudioPhase10SettingsSync().fedoraSandboxPolicy.outputRetentionQuotaMb;
      const quotaMb = Number(req.query.quotaMb) || configuredQuota || 250;
      res.json(await getStorageUsageReport(quotaMb));
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to compute storage quota' });
    }
  });

  app.post('/api/storage-cleanup', async (req: Request, res: Response) => {
    try {
      const { maxAgeDays, keepNewestUnpinned, dryRun } = req.body || {};
      const out = await runStorageCleanup({
        maxAgeDays: typeof maxAgeDays === 'number' ? maxAgeDays : undefined,
        keepNewestUnpinned: typeof keepNewestUnpinned === 'number' ? keepNewestUnpinned : undefined,
        dryRun: Boolean(dryRun),
      });
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Storage cleanup failed' });
    }
  });

  // ---------------- Phase 5 Core PDF, Authoring & Agent Chaining Routes ----------------

  // 1. PDF Poster & Banner Tiler
  app.post('/api/tile-poster-pdf', async (req: Request, res: Response) => {
    try {
      const out = await tilePosterPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Poster tiling failed' });
    }
  });

  // 2. Digital Certificate (X.509 / RSA-SHA256) Signer & Verifier
  app.post('/api/sign-certificate-pdf', async (req: Request, res: Response) => {
    try {
      const out = await signCertificatePdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Certificate signing failed' });
    }
  });

  app.post('/api/verify-certificate-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName } = req.body || {};
      if (!fileName) return res.status(400).json({ error: 'fileName is required.' });
      const out = await verifyCertificatePdf(fileName);
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Certificate verification failed' });
    }
  });

  // Phase 10 Task A1: X.509 Digital Signature & Certificate Inspector
  app.post('/api/pdf-x509-sign', async (req: Request, res: Response) => {
    try {
      const out = await runX509PdfAction(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'X.509 signing failed' });
    }
  });

  app.post('/api/pdf-x509-inspect', async (req: Request, res: Response) => {
    try {
      const { fileName } = req.body || {};
      if (!fileName) return res.status(400).json({ error: 'fileName is required.' });
      const out = await inspectX509Pdf(fileName);
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'X.509 inspection failed' });
    }
  });

  // Phase 10 Task A2: Contract Clause Library & Risk Matrix
  app.post('/api/contract-clause-matrix', async (req: Request, res: Response) => {
    try {
      const out = await compileContractClauseMatrixPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Contract clause matrix compilation failed' });
    }
  });

  // Phase 10 Task A3: Scientific Formula Sheet Compiler
  app.post('/api/scientific-formula-sheet', async (req: Request, res: Response) => {
    try {
      const out = await compileScientificFormulaSheetPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Scientific formula sheet compilation failed' });
    }
  });

  // Phase 10 Task A4: PDF/A-3u E-Filing Hybrid Packager
  app.post('/api/pdfa3-efiling-package', async (req: Request, res: Response) => {
    try {
      const out = await packagePdfA3EFilingHybridPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'PDF/A-3u e-filing packaging failed' });
    }
  });

  // Phase 10 Task A5: Multilingual RTL/CJK Bi-Directional Typesetter
  app.post('/api/multilingual-typeset-pdf', async (req: Request, res: Response) => {
    try {
      const out = await typesetMultilingualPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Multilingual typesetting failed' });
    }
  });

  // Phase 10 Task A6: Presentation Handout & Speaker Notes Imposition
  app.post('/api/presentation-handout-pdf', async (req: Request, res: Response) => {
    try {
      const out = await imposePresentationHandoutPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Presentation handout imposition failed' });
    }
  });

  // Phase 10 Task A7: Geospatial Map Scale & Coordinate Grid Stamping
  app.post('/api/geospatial-map-grid', async (req: Request, res: Response) => {
    try {
      const out = await stampGeospatialMapGridPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Geospatial map grid stamping failed' });
    }
  });

  // Phase 10 Task D1: Regex Bulk Document Find-and-Replace Studio
  app.post('/api/tools/bulk-regex-replace', async (req: Request, res: Response) => {
    try {
      const out = await bulkRegexReplaceDocument(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Bulk regex replacement failed' });
    }
  });

  // Phase 10 Task D2: PDF Table-to-CSV/JSON Structured Data Extractor
  app.post('/api/tools/extract-pdf-tables', async (req: Request, res: Response) => {
    try {
      const out = await extractPdfTablesStructured(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'PDF table extraction failed' });
    }
  });

  // Phase 10 Task D3: WCAG 2.2 AA & PDF/UA-2 Accessibility Tag Remediator
  app.post('/api/tools/remediate-accessibility', async (req: Request, res: Response) => {
    try {
      const out = await remediateDocumentAccessibilityTags(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Accessibility remediation failed' });
    }
  });

  // Phase 10 Task D4: Print Color-Space & ICC Profile Gamut Warning Analyzer
  app.post('/api/tools/analyze-icc-gamut', async (req: Request, res: Response) => {
    try {
      const out = await analyzeIccGamutWarnings(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'ICC gamut analysis failed' });
    }
  });

  // Phase 10 Task D5: Document Cryptographic Hash & Merkle-Tree Page Verifier
  app.post('/api/tools/pdf-merkle-tree', async (req: Request, res: Response) => {
    try {
      const out = await verifyPdfMerklePageTree(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'PDF Merkle tree verification failed' });
    }
  });

  // 3. Accessibility Reading-Order & Alt-Text Remediator
  app.post('/api/inspect-accessibility-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName } = req.body || {};
      if (!fileName) return res.status(400).json({ error: 'fileName is required.' });
      const out = await inspectAccessibilityPdf(fileName);
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Accessibility inspection failed' });
    }
  });

  app.post('/api/remediate-accessibility-pdf', async (req: Request, res: Response) => {
    try {
      const out = await remediateAccessibilityPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Accessibility remediation failed' });
    }
  });

  // 4. Bilingual Side-by-Side Contract Builder
  app.post('/api/compile-bilingual-html', (req: Request, res: Response) => {
    try {
      const html = compileBilingualContractHtml(req.body || {});
      res.json({ html });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Bilingual compilation failed' });
    }
  });

  app.post('/api/convert-bilingual-pdf', async (req: Request, res: Response) => {
    try {
      const { spec, options = {} } = req.body || {};
      const out = await convertBilingualContractToPdf(spec || req.body, options);
      recordPdfLineage(out.fileName, null, 'bilingual-contract-convert').catch(() => {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Bilingual PDF conversion failed' });
    }
  });

  // 5. Vector Rubber Stamp & Dynamic Seal Studio
  app.post('/api/stamp-vector-seal-pdf', async (req: Request, res: Response) => {
    try {
      const out = await stampVectorSealPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Vector stamp application failed' });
    }
  });

  // 6. PDF Link Checker, URL Rewriter & Hotspot Builder
  app.post('/api/inspect-links-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName } = req.body || {};
      if (!fileName) return res.status(400).json({ error: 'fileName is required.' });
      const out = await inspectPdfLinks(fileName);
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Link inspection failed' });
    }
  });

  app.post('/api/update-links-pdf', async (req: Request, res: Response) => {
    try {
      const out = await updatePdfLinks(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Link update failed' });
    }
  });

  // 7. PDF to Reflowed HTML5 & Markdown Exporter
  app.post('/api/reflow-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName } = req.body || {};
      if (!fileName) return res.status(400).json({ error: 'fileName is required.' });
      const out = await reflowPdfToHtmlMarkdown(fileName);
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'PDF reflow extraction failed' });
    }
  });

  // 8. Structured LLM-Ready PDF JSON Extractor (supports responseSchema filter)
  app.post('/api/extract-structured-json', async (req: Request, res: Response) => {
    try {
      const { fileName, responseSchema } = req.body || {};
      if (!fileName) return res.status(400).json({ error: 'fileName is required.' });
      const out = await extractPdfStructuredJson(fileName, responseSchema);
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Structured JSON extraction failed' });
    }
  });

  // 9. Multi-Tool Atomic Agent Chaining Endpoint (supports JSON, SSE streaming, and Prefer: respond-async)
  app.post('/api/agent-chain', async (req: Request, res: Response) => {
    const wantsSse =
      String(req.headers.accept || '').toLowerCase().includes('text/event-stream') ||
      req.body?.stream === true;
    const wantsAsync =
      !wantsSse &&
      (String(req.headers.prefer || '').toLowerCase().includes('respond-async') || req.body?.async === true);
    const { steps, webhookUrl, initialFileName, fileName } = req.body || {};

    if (wantsAsync) {
      const job = await enqueueAsyncAgentJob({
        toolOrEndpoint: '/api/agent-chain',
        payload: { steps, initialFileName: initialFileName || fileName },
        webhookUrl,
        keyId: (req as any).agentKey?.id ?? null,
        executor: () =>
          executeAgentWorkflowChain(steps || [], {
            initialFileName: initialFileName || fileName,
          }),
      });
      return res.status(202).json({
        jobId: job.jobId,
        status: job.status,
        pollUrl: `/api/agent-jobs/${job.jobId}`,
        replayWebhookUrl: `/api/agent-jobs/${job.jobId}/replay-webhook`,
      });
    }

    if (wantsSse) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();
      const sendEvent = (event: string, data: any) => {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };
      try {
        await executeAgentWorkflowChain(steps || [], {
          webhookUrl,
          initialFileName: initialFileName || fileName,
          onProgress: (ev) => sendEvent(ev.event, ev),
        });
        res.end();
      } catch (err: any) {
        sendEvent('chain.error', { error: err?.message || 'Agent workflow chain failed' });
        res.end();
      }
      return;
    }

    try {
      const out = await executeAgentWorkflowChain(steps || [], {
        webhookUrl,
        initialFileName: initialFileName || fileName,
      });
      res.json(out);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Agent workflow chain failed' });
    }
  });

  // =========================================================================
  // PHASE 6: CORE PDF FEATURES, WORKSPACE COLLECTIONS, LINUX RUNTIME & AGENT OPS
  // =========================================================================

  // P6-1. Booklet & N-Up Print Imposition Studio
  app.post('/api/impose-pdf', async (req: Request, res: Response) => {
    try {
      const result = await imposeBookletOrNupPdf(req.body || {});
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Booklet/N-Up imposition failed' });
    }
  });

  // P6-2. PII & Secret Auto-Scanner with Redaction Certificate PDF
  app.post('/api/scan-redact-pii-pdf', async (req: Request, res: Response) => {
    try {
      const result = await scanAndRedactPiiWithCertificate(req.body || {});
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'PII scan & redaction failed' });
    }
  });

  // P6-3. CSV & JSON Mail-Merge Variable PDF Generator
  app.post('/api/mail-merge-pdf', async (req: Request, res: Response) => {
    try {
      const result = await executeMailMergePipeline(req.body || {});
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Mail-merge pipeline failed' });
    }
  });

  // P6-4. Markdown & HTML Widescreen Slide Deck Studio
  app.post('/api/compile-slides-html', (req: Request, res: Response) => {
    try {
      const compiled = compileSlideDeckHtml(req.body || {});
      res.json(compiled);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Slide deck compilation failed' });
    }
  });

  app.post('/api/convert-slides-pdf', async (req: Request, res: Response) => {
    try {
      const { options = {}, ...spec } = req.body || {};
      const result = await convertSlideDeckToPdf(spec, options);
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Slide deck PDF conversion failed' });
    }
  });

  // P6-5. PDF Portfolio & Multi-File Archive Packager
  app.post('/api/package-portfolio-pdf', async (req: Request, res: Response) => {
    try {
      const result = await packagePdfPortfolio(req.body || {});
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'PDF Portfolio packaging failed' });
    }
  });

  // P6-6. Legal Exhibit & Court Appendix Tab-Divider Stamping Studio
  app.post('/api/stamp-exhibit-tabs-pdf', async (req: Request, res: Response) => {
    try {
      const result = await stampExhibitTabsPdf(req.body || {});
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Exhibit tab stamping failed' });
    }
  });

  // P6-7. Visual AcroForm Fillable Field Designer
  app.post('/api/design-acroform-pdf', async (req: Request, res: Response) => {
    try {
      const result = await designAcroFormFieldsPdf(req.body || {});
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'AcroForm field design failed' });
    }
  });

  // P6-8. Automated Clickable Table of Contents (TOC) Injector
  app.post('/api/inject-toc-pdf', async (req: Request, res: Response) => {
    try {
      const result = await injectClickableTocPdf(req.body || {});
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Clickable TOC injection failed' });
    }
  });

  // Batch Download Selected History PDFs as Single .zip Archive
  app.post('/api/batch-download-zip', async (req: Request, res: Response) => {
    try {
      const { fileNames } = req.body || {};
      const { zipBuffer, zipFileName } = await createBatchHistoryZipBuffer(fileNames || []);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${zipFileName}"`);
      res.send(zipBuffer);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to build batch ZIP archive' });
    }
  });

  // Download generated mail-merge .zip archive from outputDir
  app.get('/api/download-archive/:file', (req: Request, res: Response) => {
    const fileName = path.basename(req.params.file);
    const filePath = path.join(outputDir, fileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Archive file not found.' });
    }
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    fs.createReadStream(filePath).pipe(res);
  });

  // Linux Telemetry, System Fonts & Pool Optimization
  app.get('/api/linux-telemetry', async (_req: Request, res: Response) => {
    try {
      const telemetry = getLinuxResourceTelemetry();
      const pool = getBrowserPoolMetrics();
      const fonts = await discoverLinuxSystemFonts(false);
      const nativeCliTools = await probeLinuxNativePdfCli(false);
      res.json({
        ...telemetry,
        pool,
        fontCount: fonts.fonts.length,
        fontDiscoverySource: fonts.method,
        customFontsCount: listCustomLinuxFonts().length,
        nativeCliTools,
        lastPdfEngineUsed: getLastPdfEngineUsed(),
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to read Linux telemetry' });
    }
  });

  app.get('/api/linux-cgroup-profile', (_req: Request, res: Response) => {
    try {
      const telemetry = getLinuxResourceTelemetry();
      const cgroup = telemetry.cgroup ?? getCgroupAndProcIoMetrics();
      res.json({
        cgroup,
        procIo: {
          available: cgroup.procIoAvailable,
          readMb: cgroup.procIoReadMb,
          writeMb: cgroup.procIoWriteMb,
        },
        memoryPressure: telemetry.memoryPressure,
        shmPool: telemetry.shmPool ?? getShmBufferPoolMetrics(),
        lastPdfEngineUsed: getLastPdfEngineUsed(),
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to read Linux cgroup profile' });
    }
  });

  app.post('/api/linux-accelerate-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, operation = 'linearize', outputFileName, refreshProbe = false } = req.body || {};
      if (refreshProbe) {
        await probeLinuxNativePdfCli(true);
      }
      if (!fileName) {
        const cliTools = await probeLinuxNativePdfCli(Boolean(refreshProbe));
        return res.json({ cliTools, lastPdfEngineUsed: getLastPdfEngineUsed() });
      }
      const out = await runLinuxAcceleratorOperation({
        fileName,
        operation,
        outputFileName,
      });
      res.json(out);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Linux PDF accelerator failed' });
    }
  });

  app.post('/api/linux-shm-pool/flush', async (_req: Request, res: Response) => {
    try {
      const flushed = await flushShmBufferPool();
      res.json({ ...flushed, shmPool: getShmBufferPoolMetrics() });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to flush /dev/shm buffer pool' });
    }
  });

  app.get('/api/linux-fonts', async (req: Request, res: Response) => {
    try {
      const force = req.query.refresh === '1' || req.query.refresh === 'true';
      const fonts = await discoverLinuxSystemFonts(force);
      const customFonts = listCustomLinuxFonts();
      res.json({
        ...fonts,
        customFontsCount: customFonts.length,
        customFonts,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to discover Linux fonts' });
    }
  });

  app.post('/api/linux-fonts/upload', async (req: Request, res: Response) => {
    try {
      const { familyName, fileName, base64Data } = req.body || {};
      const registered = await registerCustomLinuxFont({ familyName, fileName, base64Data });
      res.json({
        font: registered,
        customFontsCount: listCustomLinuxFonts().length,
        customFonts: listCustomLinuxFonts(),
      });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Custom font registration failed' });
    }
  });

  app.get('/api/linux-fonts/custom', (_req: Request, res: Response) => {
    const customFonts = listCustomLinuxFonts();
    res.json({ count: customFonts.length, customFonts });
  });

  app.delete('/api/linux-fonts/custom/:file', async (req: Request, res: Response) => {
    try {
      const removed = await deleteCustomLinuxFont(req.params.file);
      res.json({ removed, customFonts: listCustomLinuxFonts() });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to delete custom font' });
    }
  });

  app.post('/api/linux-optimize', async (req: Request, res: Response) => {
    try {
      const fullRestart = req.body?.fullRestart === true;
      const poolResult = await recycleBrowserPool(fullRestart);
      const shmResult = await purgeShmScratch();
      const bufferPoolFlushed = await flushShmBufferPool();
      const telemetry = getLinuxResourceTelemetry();
      res.json({
        status: 'optimized',
        ...poolResult,
        shmPurged: shmResult,
        bufferPoolFlushed,
        telemetry,
        pool: getBrowserPoolMetrics(),
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Linux runtime optimization failed' });
    }
  });

  // =========================================================================
  // PHASE 7: CORE LEGAL/EXECUTIVE PDF, AGENT GOVERNANCE & VECTOR GRAPHICS
  // =========================================================================

  // A1. Bates Numbering & Legal Discovery Paginator
  app.post('/api/bates-number-pdf', async (req: Request, res: Response) => {
    try {
      const out = await stampBatesNumberingPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Bates numbering failed' });
    }
  });

  // A2. Executive Cover Page & Document Slip-Sheet Studio
  app.post('/api/cover-slipsheet-pdf', async (req: Request, res: Response) => {
    try {
      const out = await buildExecutiveCoverAndSlipSheetsPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Executive cover/slip-sheet composition failed' });
    }
  });

  // A3. PDF Page Geometry Normalizer & Bleed Trimmer
  app.post('/api/normalize-geometry-pdf', async (req: Request, res: Response) => {
    try {
      const out = await normalizePdfPageGeometry(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Page geometry normalization failed' });
    }
  });

  // A4. Document Change-Summary & Visual Redline Report PDF
  app.post('/api/generate-redline-pdf', async (req: Request, res: Response) => {
    try {
      const out = await generateRedlineComparisonReportPdf(req.body || {});
      res.json(out);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Visual redline report generation failed' });
    }
  });

  // E2. JSON-RPC 2.0 Batch Request Multiplexer (supports Prefer: respond-async & JSON-RPC arrays)
  app.post('/api/agent-batch', async (req: Request, res: Response) => {
    try {
      const rawBody = req.body;
      let normalizedPayload: any = rawBody;
      const isJsonRpcArray = Array.isArray(rawBody);

      if (isJsonRpcArray) {
        normalizedPayload = {
          mode: 'parallel',
          requests: rawBody.map((item: any, idx: number) => ({
            id: item?.id ?? idx + 1,
            tool: item?.params?.name || item?.method || '',
            args: item?.params?.arguments || item?.params || {},
          })),
        };
      }

      const wantsAsync =
        String(req.headers.prefer || '').toLowerCase().includes('respond-async') ||
        (!isJsonRpcArray && req.body?.async === true);
      if (wantsAsync) {
        const job = await enqueueAsyncAgentJob({
          toolOrEndpoint: '/api/agent-batch',
          payload: normalizedPayload,
          webhookUrl: !isJsonRpcArray ? req.body?.webhookUrl : undefined,
          keyId: (req as any).agentKey?.id ?? null,
          executor: () => executeAgentBatch(normalizedPayload, (req as any).agentKey),
        });
        return res.status(202).json({
          jobId: job.jobId,
          status: job.status,
          pollUrl: `/api/agent-jobs/${job.jobId}`,
          replayWebhookUrl: `/api/agent-jobs/${job.jobId}/replay-webhook`,
        });
      }

      const out = await executeAgentBatch(normalizedPayload, (req as any).agentKey);
      if (isJsonRpcArray) {
        return res.json(
          out.results.map((r) =>
            r.ok
              ? { jsonrpc: '2.0', id: r.id, result: { content: [{ type: 'text', text: JSON.stringify(r.result) }] } }
              : { jsonrpc: '2.0', id: r.id, error: { code: -32000, message: r.error || 'Batch item failed' } }
          )
        );
      }
      res.json(out);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Agent batch execution failed' });
    }
  });

  // E3. Async Long-Running Agent Job Queue & Signed Webhook Replay
  app.get('/api/agent-jobs', async (req: Request, res: Response) => {
    try {
      const limit = Number(req.query.limit) || 50;
      res.json({ jobs: await listAsyncAgentJobs(limit) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to list async agent jobs' });
    }
  });

  app.get('/api/agent-jobs/:id', async (req: Request, res: Response) => {
    try {
      const job = await getAsyncAgentJob(req.params.id);
      if (!job) return res.status(404).json({ error: `Async agent job "${req.params.id}" not found.` });
      res.json(job);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to inspect async job' });
    }
  });

  app.post('/api/agent-jobs/:id/replay-webhook', async (req: Request, res: Response) => {
    try {
      const out = await replayAsyncJobWebhook(req.params.id, req.body?.webhookUrl);
      res.json(out);
    } catch (err: any) {
      const msg = err?.message || 'Failed to replay webhook';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  // E4. OpenAI, Anthropic, Gemini & MCP SDK Schema Exporter
  app.get('/api/agent-schemas', (req: Request, res: Response) => {
    try {
      const rawFmt = String(req.query.format || 'openai').toLowerCase();
      const format: SdkSchemaFormat =
        rawFmt === 'anthropic' || rawFmt === 'gemini' || rawFmt === 'mcp' ? rawFmt : 'openai';
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const agentKey = (req as any).agentKey;
      res.json(exportAgentToolSchemas(format, category, agentKey?.allowedTools));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to export SDK tool schemas' });
    }
  });

  // E5. Deterministic PDF Contract Assertion Tool
  app.post('/api/assert-pdf-contract', async (req: Request, res: Response) => {
    try {
      const report = await assertPdfContract(req.body || {});
      if (req.body?.strictStatusCode === true && !report.passed) {
        return res.status(422).json(report);
      }
      res.json(report);
    } catch (err: any) {
      const msg = err?.message || 'PDF contract assertion failed';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  // F1-F5. Vector Graphics Work Endpoints
  app.post('/api/graphics/guilloche-svg', (req: Request, res: Response) => {
    try {
      res.json(generateGuillocheSecuritySvg(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Guilloche SVG generation failed' });
    }
  });

  app.post('/api/graphics/stamp-guilloche-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await stampGuillochePatternPdf(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Guilloche PDF stamping failed' });
    }
  });

  app.post('/api/graphics/chart-svg', (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      if (['sankey', 'funnel', 'waterfall'].includes(body.chartType)) {
        return res.json(generateAdvancedPrintChartSvg(body));
      }
      res.json(generatePrintChartSvg(body));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'SVG chart compilation failed' });
    }
  });

  app.post('/api/graphics/stamp-callouts-pdf', async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      if (body.mode === 'svg-only') {
        return res.json({ svg: generateVectorCalloutsSvg(body.callouts || []) });
      }
      res.json(await stampVectorCalloutsPdf(body));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Vector callouts stamping failed' });
    }
  });

  app.post('/api/graphics/stamp-border-pdf', async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      if (body.mode === 'css-only') {
        return res.json({ css: generatePageBorderCssSnippet(body) });
      }
      res.json(await stampVectorBorderAndFramePdf(body));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Vector page border stamping failed' });
    }
  });

  // ---------------- Phase 8 Endpoints (A1-A4, C1-C7, D1-D9, E1-E5) ----------------

  // A1. Provenance Digital Watermark & Steganographic Canary
  app.post('/api/provenance-watermark-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await stampProvenanceWatermarkPdf(req.body || {}));
    } catch (err: any) {
      const msg = err?.message || 'Provenance watermarking failed';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.post('/api/verify-provenance-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, secretKey } = req.body || {};
      if (!fileName) return res.status(400).json({ error: 'fileName is required.' });
      res.json(await verifyPdfProvenance(fileName, secretKey));
    } catch (err: any) {
      const msg = err?.message || 'Provenance verification failed';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  // A2. Automated Executive Briefing & Abstract Generator Page
  app.post('/api/preview-executive-briefing', async (req: Request, res: Response) => {
    try {
      const analysis = await analyzeDocumentForBriefing(req.body || {});
      const html = compileExecutiveBriefingHtml(analysis, req.body?.subtitle);
      res.json({ analysis, html });
    } catch (err: any) {
      const msg = err?.message || 'Briefing preview failed';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.post('/api/prepend-executive-briefing-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await prependExecutiveBriefingPdf(req.body || {}));
    } catch (err: any) {
      const msg = err?.message || 'Prepending executive briefing failed';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  // A3. Academic Citation, Footnote & Bibliography Engine
  app.post('/api/compile-citations', (req: Request, res: Response) => {
    try {
      res.json(compileAcademicCitationsHtml(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Citation compilation failed' });
    }
  });

  app.post('/api/compile-citations-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await compileAcademicCitationsPdf(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Academic citations PDF failed' });
    }
  });

  // A4. Interactive PDF Bookmarks & Named Destinations
  app.get('/api/pdf-bookmarks/:file', async (req: Request, res: Response) => {
    try {
      res.json(await readPdfOutlinesAndCandidates(req.params.file));
    } catch (err: any) {
      const msg = err?.message || 'Failed to inspect PDF outlines';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.post('/api/build-pdf-bookmarks', async (req: Request, res: Response) => {
    try {
      res.json(await writePdfOutlinesAndJumpLinks(req.body || {}));
    } catch (err: any) {
      const msg = err?.message || 'Building PDF bookmarks failed';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  // C1-C7. Linux Kernel Optimizations & Watchdog Controls
  app.get(['/api/linux-psi-governor', '/api/linux-psi-pressure'], (_req: Request, res: Response) => {
    res.json(readLinuxPsiMetrics());
  });

  app.post('/api/linux-psi-governor/config', (req: Request, res: Response) => {
    try {
      res.json(updatePsiGovernorThresholds(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to update PSI governor' });
    }
  });

  app.get('/api/linux-cpu-affinity', async (_req: Request, res: Response) => {
    try {
      res.json(await getLinuxCpuTopologyAndAffinity());
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to inspect CPU affinity' });
    }
  });

  app.post('/api/linux-cpu-affinity', async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const hasConfig = Boolean(body.coreMask || (Array.isArray(body.pinnedCores) && body.pinnedCores.length > 0) || typeof body.isolateCore0 === 'boolean');
      res.json(hasConfig ? await applyLinuxCpuAffinity(body) : await getLinuxCpuTopologyAndAffinity());
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to configure CPU affinity' });
    }
  });

  app.get('/api/linux-scheduler-policy', (_req: Request, res: Response) => {
    res.json(getLinuxSchedulerPolicy());
  });

  app.post('/api/linux-scheduler-policy', (req: Request, res: Response) => {
    try {
      res.json(setLinuxSchedulerPolicy(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to configure scheduler policy' });
    }
  });

  app.get('/api/linux-asset-ring', (_req: Request, res: Response) => {
    res.json(getTmpfsAssetRingMetrics());
  });

  app.post('/api/linux-asset-ring/warm', async (_req: Request, res: Response) => {
    const out = await warmTmpfsAssetRing();
    res.json({ ...out, metrics: getTmpfsAssetRingMetrics() });
  });

  app.post('/api/linux-asset-ring/clear', async (_req: Request, res: Response) => {
    const out = await clearTmpfsAssetRing();
    res.json({ ...out, metrics: getTmpfsAssetRingMetrics() });
  });

  app.get('/api/linux-fd-watchdog', (_req: Request, res: Response) => {
    res.json(inspectLinuxFileDescriptors());
  });

  app.post('/api/linux-fd-watchdog/reap', async (_req: Request, res: Response) => {
    try {
      res.json(await reapLinuxStaleHandles());
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'FD watchdog reap failed' });
    }
  });

  app.post('/api/linux-inspect-pdf-images', async (req: Request, res: Response) => {
    try {
      const safeName = path.basename(String(req.body?.fileName || '').trim());
      if (!safeName) return res.status(400).json({ error: 'fileName is required.' });
      const fullPath = path.join(outputDir, safeName);
      if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'PDF file not found.' });
      const out = await inspectPdfImagesFastLinux(fullPath, {
        renderFirstPageThumbnail: Boolean(req.body?.renderFirstPageThumbnail),
      });
      res.json(out);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'PDF image inspection failed' });
    }
  });

  app.get('/api/linux-chromium-profile', (_req: Request, res: Response) => {
    res.json(getActiveChromiumProfile());
  });

  app.post('/api/linux-chromium-profile', async (req: Request, res: Response) => {
    try {
      const { profileId, recyclePool } = req.body || {};
      const profile = setActiveChromiumProfile(profileId || 'standard-container');
      let recycled: any;
      if (recyclePool) {
        recycled = await recycleBrowserPool(true);
      }
      res.json({ profile, recycled });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to switch Chromium profile' });
    }
  });

  // D1-D9. AI Agent Access & Working Optimizations
  app.post('/api/agent-summarize-pdf-context', async (req: Request, res: Response) => {
    try {
      res.json(await summarizePdfForLlmContext(req.body || {}));
    } catch (err: any) {
      const msg = err?.message || 'Context summarization failed';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  const handleDeltaPatch = async (req: Request, res: Response) => {
    try {
      const ifMatch =
        (typeof req.headers['if-match'] === 'string' && req.headers['if-match']) ||
        req.body?.ifMatch;
      const out = await applyAgentDocumentDeltaPatch({ ...(req.body || {}), ifMatch });
      res.setHeader('ETag', `"${out.etag}"`);
      res.json(out);
    } catch (err: any) {
      const status = Number(err?.statusCode) || 400;
      res.status(status).json({ error: err?.message || 'Document delta-patch failed' });
    }
  };
  app.post('/api/agent-document-patch', handleDeltaPatch);
  app.patch('/api/agent-document-patch', handleDeltaPatch);

  app.post(['/api/agent-route-intent', '/api/agent-route'], (req: Request, res: Response) => {
    try {
      const { goal, naturalQuery, query, maxSteps } = req.body || {};
      const intentGoal = String(goal || naturalQuery || query || '');
      const catalog = getCanonicalToolCatalog((req as any).agentKey?.allowedTools);
      res.json(routeAgentIntent(intentGoal, catalog, maxSteps));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Intent routing failed' });
    }
  });

  app.post('/api/agent-validate-params', (req: Request, res: Response) => {
    try {
      const { toolName, params } = req.body || {};
      if (!toolName) return res.status(400).json({ error: 'toolName is required.' });
      res.json(validateAndCoerceAgentParams(String(toolName), params, TOOL_SPEC_OVERRIDES[String(toolName)] as any));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Parameter coercion failed' });
    }
  });

  app.get('/api/agent-locks', (_req: Request, res: Response) => {
    res.json({ locks: listActiveAgentLocks() });
  });

  app.post('/api/agent-locks/acquire', (req: Request, res: Response) => {
    try {
      res.json(acquireAgentLock(req.body || {}));
    } catch (err: any) {
      res.status(Number(err?.statusCode) || 400).json({
        error: err?.message || 'Lock acquire failed',
        code: err?.code,
        existingLock: err?.existingLock,
      });
    }
  });

  app.post('/api/agent-locks/release', (req: Request, res: Response) => {
    try {
      res.json(releaseAgentLock(req.body || {}));
    } catch (err: any) {
      res.status(Number(err?.statusCode) || 400).json({ error: err?.message || 'Lock release failed' });
    }
  });

  app.get('/api/agent-traces', async (req: Request, res: Response) => {
    const limit = Number(req.query.limit) || 40;
    res.json({ traces: await listAgentExecutionTraces(limit) });
  });

  app.post('/api/agent-traces/:id/replay', async (req: Request, res: Response) => {
    try {
      const trace = await getAgentExecutionTrace(req.params.id);
      if (!trace) return res.status(404).json({ error: `Trace "${req.params.id}" not found.` });
      const t0 = Date.now();
      const batchOut = await executeAgentBatch(
        { requests: [{ id: 1, tool: trace.toolOrEndpoint, args: trace.args || {} }] },
        (req as any).agentKey
      );
      const item = batchOut.results[0];
      recordAgentExecutionTrace({
        transport: 'rest',
        toolOrEndpoint: trace.toolOrEndpoint,
        args: trace.args || {},
        coercionsApplied: 0,
        status: item?.ok ? 'ok' : 'error',
        durationMs: Date.now() - t0,
        summary: `Replayed from ${trace.id}`,
      }).catch(() => {});
      res.json({ replayedFrom: trace.id, ...batchOut });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Trace replay failed' });
    }
  });

  app.delete('/api/agent-traces', async (_req: Request, res: Response) => {
    await clearAgentExecutionTraces();
    res.json({ ok: true });
  });

  app.get('/api/agent-circuit-breaker', (_req: Request, res: Response) => {
    res.json(getAgentCircuitBreakerStatus());
  });

  app.post('/api/agent-circuit-breaker/config', (req: Request, res: Response) => {
    res.json(updateAgentCircuitBreakerConfig(req.body || {}));
  });

  app.post('/api/agent-circuit-breaker/reset', (_req: Request, res: Response) => {
    res.json(resetAgentCircuitBreaker());
  });

  app.post('/api/agent-stream-pdf-ndjson', async (req: Request, res: Response) => {
    try {
      const { fileName, maxCharsPerPage, format = 'json' } = req.body || {};
      const out = await generatePdfPagesNdjsonChunks({ fileName, maxCharsPerPage });
      if (format === 'ndjson' || String(req.headers.accept || '').includes('x-ndjson')) {
        res.setHeader('Content-Type', 'application/x-ndjson');
        return res.send(out.ndjson + '\n');
      }
      res.json(out);
    } catch (err: any) {
      const msg = err?.message || 'NDJSON page extraction failed';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.get('/api/agent-leaderboard', async (_req: Request, res: Response) => {
    res.json(await getAgentTelemetryLeaderboard());
  });

  app.post('/api/agent-leaderboard/reset', async (_req: Request, res: Response) => {
    res.json(await resetAgentTelemetryLeaderboard());
  });

  // E1-E5. Phase 8 Vector Graphics, Badges, CMYK TAC Audit & Ornaments
  app.post(['/api/graphics/blueprint-grid-svg', '/api/blueprint-grid'], (req: Request, res: Response) => {
    try {
      res.json(generateBlueprintGridSvg(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Blueprint grid generation failed' });
    }
  });

  app.post('/api/graphics/stamp-blueprint-grid-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await stampBlueprintGridPdf(req.body || {}));
    } catch (err: any) {
      const msg = err?.message || 'Stamping blueprint grid failed';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.post('/api/graphics/advanced-chart-svg', (req: Request, res: Response) => {
    try {
      res.json(generateAdvancedPrintChartSvg(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Advanced chart compilation failed' });
    }
  });

  app.post('/api/graphics/branded-badge-svg', async (req: Request, res: Response) => {
    try {
      res.json(await generateBrandedBadgeSvg(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Branded badge SVG generation failed' });
    }
  });

  app.post('/api/graphics/stamp-branded-badge-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await stampBrandedBadgePdf(req.body || {}));
    } catch (err: any) {
      const msg = err?.message || 'Stamping branded badge failed';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.post(['/api/graphics/audit-cmyk-ink-density', '/api/cmyk-ink-density'], (req: Request, res: Response) => {
    try {
      res.json(auditCmykInkDensity(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'CMYK TAC audit failed' });
    }
  });

  app.post('/api/graphics/vector-divider-svg', (req: Request, res: Response) => {
    try {
      res.json(generateVectorDividerSvg(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Vector divider generation failed' });
    }
  });

  // ==========================================
  // PHASE 9 REST ENDPOINTS
  // ==========================================

  // Category A: Core PDF & Publishing Features
  app.post('/api/rfc3161-timestamp-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await stampRfc3161TimestampPdf(req.body || {}));
    } catch (err: any) {
      const msg = err?.message || 'RFC-3161 timestamping failed';
      res.status(/not found/i.test(msg) ? 404 : 400).json({ error: msg });
    }
  });

  app.post('/api/verify-rfc3161-timestamp', async (req: Request, res: Response) => {
    try {
      res.json(await verifyRfc3161TimestampPdf(String(req.body?.fileName || '')));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Verification failed' });
    }
  });

  app.get('/api/rfc3161-audit-trail', (_req: Request, res: Response) => {
    res.json({ ledger: getRfc3161Ledger() });
  });

  app.post('/api/typeset-magazine-html', (req: Request, res: Response) => {
    try {
      res.json(typesetMulticolumnMagazineHtml(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Magazine typesetting HTML failed' });
    }
  });

  app.post('/api/typeset-magazine-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await typesetMulticolumnMagazinePdf(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Magazine PDF typesetting failed' });
    }
  });

  app.post('/api/evaluate-form-logic', (req: Request, res: Response) => {
    try {
      res.json(evaluateFormLogic(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Form logic evaluation failed' });
    }
  });

  app.post('/api/compile-calculated-form-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await compileCalculatedAcroFormPdf(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Calculated AcroForm compilation failed' });
    }
  });

  app.post('/api/assemble-deal-binder-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await assembleDataRoomDealBinderPdf(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Deal binder assembly failed' });
    }
  });

  app.post('/api/vdp-matrix-preview', async (req: Request, res: Response) => {
    try {
      const b = req.body || {};
      const html = await previewVdpTemplate(
        String(b.template || ''),
        b.record || { id: 'REC-001', name: 'Sample User' },
        Number(b.recordIndex || 0)
      );
      res.json({ html });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'VDP preview generation failed' });
    }
  });

  app.post('/api/vdp-matrix-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await runVdpMatrixStreamPdf(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'VDP matrix stream failed' });
    }
  });

  // Category B: 12 Fedora Linux Subsystems
  app.get('/api/fedora/systemd-scopes', (_req: Request, res: Response) => {
    res.json(getFedoraSystemdScopesState());
  });

  app.post('/api/fedora/systemd-scopes/run', async (req: Request, res: Response) => {
    try {
      res.json(await executeInFedoraTransientScope(req.body || {}));
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Transient scope execution failed' });
    }
  });

  app.get('/api/fedora/selinux-audit', async (_req: Request, res: Response) => {
    res.json(await auditFedoraSelinuxContext());
  });

  app.post('/api/fedora/selinux-audit/remediate', async (req: Request, res: Response) => {
    try {
      res.json(await remediateFedoraSelinuxBooleans(req.body?.booleans || {}));
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'SELinux boolean remediation failed' });
    }
  });

  app.get('/api/fedora/rpm-dependencies', async (_req: Request, res: Response) => {
    res.json(await inspectFedoraRpmDependencies());
  });

  app.get('/api/fedora/zram-telemetry', async (_req: Request, res: Response) => {
    res.json(await getFedoraZramTelemetry());
  });

  app.post('/api/fedora/zram-telemetry/config', async (req: Request, res: Response) => {
    try {
      res.json(await configureFedoraZramGenerator(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Zram configuration failed' });
    }
  });

  app.get('/api/fedora/tuned-profile', async (_req: Request, res: Response) => {
    res.json(await getFedoraTunedProfile());
  });

  app.post('/api/fedora/tuned-profile', async (req: Request, res: Response) => {
    try {
      res.json(await switchFedoraTunedProfile(String(req.body?.profile || 'throughput-performance') as any));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Tuned profile switch failed' });
    }
  });

  app.get('/api/fedora/fapolicyd-ima', async (_req: Request, res: Response) => {
    res.json(await verifyFedoraFapolicydIma());
  });

  app.get('/api/fedora/btrfs-scratchpad', (_req: Request, res: Response) => {
    res.json(getFedoraBtrfsScratchpadState());
  });

  app.post('/api/fedora/btrfs-scratchpad/clone', async (req: Request, res: Response) => {
    try {
      res.json(await manageFedoraBtrfsReflinkScratch(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Btrfs reflink operation failed' });
    }
  });

  app.get('/api/fedora/fontconfig-pipewire', (_req: Request, res: Response) => {
    res.json(getFedoraFontconfigPipewireState());
  });

  app.post('/api/fedora/fontconfig-pipewire/compile', async (req: Request, res: Response) => {
    try {
      res.json(await compileFedoraHeadlessFontCache(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Fontconfig compile failed' });
    }
  });

  app.get('/api/fedora/auditd-anomalies', async (req: Request, res: Response) => {
    res.json(await inspectFedoraAuditdAnomalies(Number(req.query.limit) || 25));
  });

  app.post('/api/fedora/auditd-anomalies/scan', async (req: Request, res: Response) => {
    try {
      res.json(await recordFedoraAuditdScanEvent(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Auditd scan recording failed' });
    }
  });

  app.get('/api/fedora/oomd-shield', (_req: Request, res: Response) => {
    res.json(getFedoraOomdShieldState());
  });

  app.post('/api/fedora/oomd-shield/config', async (req: Request, res: Response) => {
    try {
      res.json(await configureFedoraOomdShield(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'OOMD shield config failed' });
    }
  });

  app.get('/api/fedora/crypto-policy', (_req: Request, res: Response) => {
    res.json(getFedoraCryptoPolicyState());
  });

  app.post('/api/fedora/crypto-policy', async (req: Request, res: Response) => {
    try {
      res.json(await enforceFedoraCryptoPolicy(String(req.body?.policy || 'DEFAULT') as any));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Crypto-policy enforcement failed' });
    }
  });

  app.get('/api/fedora/resolved-dns', async (_req: Request, res: Response) => {
    res.json(await inspectFedoraResolvedDns());
  });

  app.post('/api/fedora/resolved-dns', async (req: Request, res: Response) => {
    try {
      res.json(await configureFedoraResolvedDns(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Resolved-DNS configuration failed' });
    }
  });

  app.get('/api/fedora/podman-quadlet', async (_req: Request, res: Response) => {
    res.json(await getFedoraPodmanQuadletState());
  });

  app.post('/api/fedora/podman-quadlet', async (req: Request, res: Response) => {
    try {
      res.json(await generateFedoraPodmanQuadlet(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Podman Quadlet generation failed' });
    }
  });

  app.get('/api/fedora/tpm2-attestation', async (_req: Request, res: Response) => {
    res.json(await inspectFedoraTpm2Attestation());
  });

  app.post('/api/fedora/tpm2-attestation/quote', async (req: Request, res: Response) => {
    try {
      res.json(await generateFedoraTpm2Quote(req.body?.nonce));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'TPM2 quote generation failed' });
    }
  });

  app.get('/api/fedora/chrony-nts', async (_req: Request, res: Response) => {
    res.json(await inspectFedoraChronyNts());
  });

  app.post('/api/fedora/chrony-nts/sync', async (req: Request, res: Response) => {
    try {
      res.json(await syncFedoraChronyNts(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Chrony NTS sync failed' });
    }
  });

  app.get('/api/fedora/nftables-sandbox', (_req: Request, res: Response) => {
    res.json(getFedoraNftablesState());
  });

  app.post('/api/fedora/nftables-sandbox', async (req: Request, res: Response) => {
    try {
      if (typeof req.body?.testUrl === 'string' && req.body.profile === undefined) {
        const probe = evaluateUrlAgainstNftables(req.body.testUrl);
        res.json({ ...getFedoraNftablesState(), testVerdict: probe.verdict, testReason: probe.reason });
        return;
      }
      res.json(await configureFedoraNftablesSandbox(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'nftables sandbox configuration failed' });
    }
  });

  app.get('/api/fedora/ebpf-profiler', (_req: Request, res: Response) => {
    res.json(getFedoraEbpfProfileState());
  });

  app.post('/api/fedora/ebpf-profiler/run', async (req: Request, res: Response) => {
    try {
      res.json(profileFedoraEbpfRender(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'eBPF render profiling failed' });
    }
  });

  app.get('/api/fedora/journald-audit', (_req: Request, res: Response) => {
    res.json(getFedoraJournaldAuditState());
  });

  app.post('/api/fedora/journald-audit', async (req: Request, res: Response) => {
    try {
      res.json(manageFedoraJournaldAudit(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'journald audit management failed' });
    }
  });

  // Category C: 9 AI Agent Optimizations
  app.post('/api/agent-dry-run', async (req: Request, res: Response) => {
    try {
      res.json(await runAgentToolDryRunSandbox({
        toolName: String(req.body?.toolName || ''),
        params: req.body?.params || {},
        preWarmContext: Boolean(req.body?.preWarmContext),
      }));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Dry-run failed' });
    }
  });

  app.post('/api/agent-saga/execute', async (req: Request, res: Response) => {
    try {
      res.json(await executeAgentSagaTransaction(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Saga execution failed' });
    }
  });

  app.get('/api/agent-saga/history', (_req: Request, res: Response) => {
    res.json({ sagas: getAgentSagaHistory() });
  });

  app.post('/api/agent-project-fields', (req: Request, res: Response) => {
    try {
      res.json(projectJsonByPointers(req.body?.payload || {}, req.body?.pointers || []));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Field projection failed' });
    }
  });

  app.get('/api/agent-semantic-cache', (_req: Request, res: Response) => {
    res.json(getSemanticCacheStats());
  });

  app.post('/api/agent-semantic-cache/lookup', (req: Request, res: Response) => {
    try {
      res.json(lookupOrStoreSemanticCache({
        action: req.body?.action || 'lookup',
        toolName: String(req.body?.toolName || req.body?.prompt || ''),
        payload: req.body?.payload || req.body?.params,
        resultPayload: req.body?.resultPayload || req.body?.output,
      }));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Cache lookup failed' });
    }
  });

  app.post('/api/agent-compress-context', (req: Request, res: Response) => {
    try {
      const defaultBudget = getStudioPhase10SettingsSync().agentGovernancePolicy.defaultTokenBudgetCap;
      res.json(compressHtmlAstForAgent({
        html: String(req.body?.html || ''),
        mode: req.body?.mode,
        maxTokensBudget: req.body?.maxTokensBudget ?? defaultBudget,
        preserveVariables: req.body?.preserveVariables,
      }));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'AST compression failed' });
    }
  });

  // Phase 10 Task E4: Studio Settings Persistence & Runtime Sync API
  app.get('/api/studio-settings', async (_req: Request, res: Response) => {
    try {
      const settings = await loadStudioPhase10SettingsFromDisk();
      const quota = await getStorageUsageReport(settings.fedoraSandboxPolicy.outputRetentionQuotaMb);
      res.json({
        settings,
        nftables: getFedoraNftablesState(),
        tuned: getFedoraTunedProfile(),
        storageQuota: quota,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load studio settings' });
    }
  });

  app.post('/api/studio-settings', async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const settings = body.reset === true
        ? await resetStudioPhase10SettingsOnDisk()
        : await saveStudioPhase10SettingsToDisk(body.settings ?? body);
      const { nftables, tuned } = await applyStudioSettingsRuntimeSync(settings);
      const storageQuota = await getStorageUsageReport(settings.fedoraSandboxPolicy.outputRetentionQuotaMb);
      res.json({
        settings,
        nftables,
        tuned,
        storageQuota,
      });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to save studio settings' });
    }
  });

  app.post('/api/studio-settings/reset', async (_req: Request, res: Response) => {
    try {
      const settings = await resetStudioPhase10SettingsOnDisk();
      const { nftables, tuned } = await applyStudioSettingsRuntimeSync(settings);
      const storageQuota = await getStorageUsageReport(settings.fedoraSandboxPolicy.outputRetentionQuotaMb);
      res.json({
        settings,
        nftables,
        tuned,
        storageQuota,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to reset studio settings' });
    }
  });

  app.post('/api/agent-compute-footprint', (req: Request, res: Response) => {
    try {
      res.json(estimateAgentComputeFootprint({
        toolNames: req.body?.toolNames,
        pageCount: req.body?.pageCount,
        inputTokens: req.body?.inputTokens,
        outputTokens: req.body?.outputTokens,
        regionGridIntensityGCo2PerKwh: req.body?.regionGridIntensityGCo2PerKwh ?? req.body?.regionGridIntensity,
        enableGreenOptimizations: req.body?.enableGreenOptimizations ?? req.body?.enableGreenOpt,
      }));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Compute footprint estimation failed' });
    }
  });

  app.get('/api/agent-dlq', (_req: Request, res: Response) => {
    res.json(getAgentDlqState());
  });

  app.post('/api/agent-dlq', async (req: Request, res: Response) => {
    try {
      res.json(await manageAgentDeadLetterQueue(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'DLQ operation failed' });
    }
  });

  app.get('/api/agent-wfq-scheduler', (_req: Request, res: Response) => {
    res.json(getAgentWfqSchedulerState());
  });

  app.post('/api/agent-wfq-scheduler/enqueue', async (req: Request, res: Response) => {
    try {
      res.json(await scheduleAgentPriorityLaneJob(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Scheduler enqueue failed' });
    }
  });

  app.get('/api/agent-receipts', (_req: Request, res: Response) => {
    res.json({ receipts: getAgentReceiptsLedger() });
  });

  app.post('/api/agent-receipts/verify', (_req: Request, res: Response) => {
    res.json(verifyAgentReceiptChain());
  });

  app.get('/api/agent-macros', (_req: Request, res: Response) => {
    res.json({ macros: getRegisteredAgentMacros() });
  });

  app.post('/api/agent-macros/register', (req: Request, res: Response) => {
    try {
      res.json(registerAgentMacro(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Macro registration failed' });
    }
  });

  app.post('/api/agent-macros/execute', async (req: Request, res: Response) => {
    try {
      res.json(await executeAgentRegisteredMacro(String(req.body?.macroName || ''), req.body?.variables || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Macro execution failed' });
    }
  });

  app.post('/api/agent-grammar-enforce', async (req: Request, res: Response) => {
    try {
      res.json(await enforceAgentJsonGrammar({
        rawInput: req.body?.rawInput ?? req.body?.raw ?? '',
        targetToolName: req.body?.targetToolName,
        customSchema: req.body?.customSchema,
        fillDefaults: req.body?.fillDefaults,
      }));
    } catch (err: any) {
      res.status(200).json({
        valid: false,
        repairedJson: {},
        repairsApplied: [`Grammar enforcement failed: ${err?.message || 'unknown error'}`],
        missingFieldsFilled: [],
        typeCoercionsCount: 0,
        targetToolName: req.body?.targetToolName || null,
        schemaHash: 'none',
      });
    }
  });

  app.post('/api/agent-vision-critique', async (req: Request, res: Response) => {
    try {
      res.json(await critiquePdfPageLayoutVision({
        fileName: req.body?.fileName,
        html: req.body?.html,
        pageNumber: req.body?.pageNumber,
        targetDensity: req.body?.targetDensity,
      }));
    } catch (err: any) {
      const msg = err?.message || 'Vision layout critique failed';
      const status = /was not found/i.test(msg) ? 404 : 400;
      res.status(status).json({ error: msg });
    }
  });

  app.get('/api/agent-style-memory', (_req: Request, res: Response) => {
    res.json({ memories: getAgentStyleMemories(), totalMemories: getAgentStyleMemories().length });
  });

  app.post('/api/agent-style-memory', (req: Request, res: Response) => {
    try {
      res.json(manageAgentStyleMemory(req.body || { action: 'list' }));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Style memory operation failed' });
    }
  });

  app.get('/api/agent-sse-progress', (req: Request, res: Response) => {
    const wantsStream =
      String((req.query as any)?.stream || '') === '1' ||
      String(req.headers.accept || '').includes('text/event-stream');
    if (!wantsStream) {
      res.json(getAgentSseMultiplexerState());
      return;
    }
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`event: snapshot\ndata: ${JSON.stringify(getAgentSseMultiplexerState())}\n\n`);
    const detach = attachAgentSseClient((event) => {
      res.write(`id: ${event.eventId}\nevent: agent_progress\ndata: ${JSON.stringify(event)}\n\n`);
    });
    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 15000);
    req.on('close', () => {
      clearInterval(keepAlive);
      detach();
    });
  });

  app.post('/api/agent-sse-progress/emit', (req: Request, res: Response) => {
    try {
      const stream = emitSimulatedAgentProgressStream(String(req.body?.jobName || 'agent-progress-demo'));
      res.json({ ok: true, stream, state: getAgentSseMultiplexerState() });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'SSE progress emit failed' });
    }
  });

  // Category D: 5 Graphics & Prepress Enhancements
  app.post('/api/graphics/halftone-stipple-svg', (req: Request, res: Response) => {
    try {
      res.json(generateVectorHalftoneStippleSvg(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Halftone generation failed' });
    }
  });

  app.post('/api/graphics/stamp-halftone-stipple-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await stampVectorHalftoneStipplePdf(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Stamping halftone failed' });
    }
  });

  app.post('/api/graphics/polar-chord-svg', (req: Request, res: Response) => {
    try {
      res.json(generatePolarRoseChordSvg(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Polar chord generation failed' });
    }
  });

  app.post('/api/graphics/guilloche-rosette-svg', (req: Request, res: Response) => {
    try {
      res.json(generateGuillocheRosetteSealSvg(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Guilloche rosette generation failed' });
    }
  });

  app.post('/api/graphics/stamp-guilloche-rosette-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await stampGuillocheRosetteSealPdf(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Stamping rosette failed' });
    }
  });

  app.post('/api/graphics/simulate-spot-foil-plates', async (req: Request, res: Response) => {
    try {
      res.json(await simulateSpotAndFoilPlatesPdf(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Spot/foil simulation failed' });
    }
  });

  app.post('/api/graphics/cad-dimension-svg', (req: Request, res: Response) => {
    try {
      res.json(generateCadDimensionOverlaySvg(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'CAD dimension generation failed' });
    }
  });

  app.post('/api/graphics/stamp-cad-dimension-pdf', async (req: Request, res: Response) => {
    try {
      res.json(await stampCadDimensionOverlayPdf(req.body || {}));
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Stamping CAD dimensions failed' });
    }
  });

  // Agent Sandbox Namespace Cleanup
  app.post('/api/agent-namespace/cleanup', async (req: Request, res: Response) => {
    try {
      const ns =
        (typeof req.body?.namespace === 'string' && req.body.namespace.trim()) ||
        (typeof req.headers['x-agent-namespace'] === 'string' && req.headers['x-agent-namespace'].trim()) ||
        '';
      if (!ns) {
        return res.status(400).json({ error: 'Provide namespace in body or X-Agent-Namespace header.' });
      }
      const summary = await cleanupFilesInAgentNamespace(ns);
      res.json(summary);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Namespace cleanup failed' });
    }
  });

  // History Pinning, Collections & Tags Metadata
  app.get('/api/history-meta', async (_req: Request, res: Response) => {
    try {
      res.json(await getHistoryMetaStore());
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load history metadata' });
    }
  });

  app.post('/api/history-meta/pin', async (req: Request, res: Response) => {
    try {
      const { fileName } = req.body || {};
      if (!fileName) return res.status(400).json({ error: 'fileName is required.' });
      res.json(await toggleHistoryPin(fileName));
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to toggle pin' });
    }
  });

  app.post('/api/history-meta/tags', async (req: Request, res: Response) => {
    try {
      const { fileName, tags } = req.body || {};
      if (!fileName) return res.status(400).json({ error: 'fileName is required.' });
      res.json(await updateHistoryTags(fileName, Array.isArray(tags) ? tags : []));
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update tags' });
    }
  });

  app.post('/api/history-meta/collection', async (req: Request, res: Response) => {
    try {
      const { fileName, collection } = req.body || {};
      if (!fileName) return res.status(400).json({ error: 'fileName is required.' });
      res.json(await updateHistoryCollection(fileName, collection));
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update collection' });
    }
  });

  // Pipeline Recipes CRUD
  app.get('/api/recipes', async (_req: Request, res: Response) => {
    try {
      res.json(await listPipelineRecipes());
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load pipeline recipes' });
    }
  });

  app.post('/api/recipes', async (req: Request, res: Response) => {
    try {
      const saved = await savePipelineRecipe(req.body || {});
      res.json(saved);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to save recipe' });
    }
  });

  app.delete('/api/recipes/:id', async (req: Request, res: Response) => {
    try {
      const remaining = await deletePipelineRecipe(req.params.id);
      res.json(remaining);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to delete recipe' });
    }
  });

  // Background Job Queue & SSE Streaming
  app.get('/api/jobs', (_req: Request, res: Response) => {
    res.json(listBackgroundJobs());
  });

  app.post('/api/jobs/run-recipe', (req: Request, res: Response) => {
    try {
      const { recipeName, targetFiles, steps, webhookUrl } = req.body || {};
      const job = startBatchRecipeJob({ recipeName, targetFiles, steps });
      if (webhookUrl) {
        const listener = (updated: any) => {
          if (updated.status === 'completed' || updated.status === 'failed' || updated.status === 'cancelled') {
            jobEventEmitter.off(`job:${job.jobId}`, listener);
            dispatchSignedWebhook(webhookUrl, `job.${updated.status}`, { job: updated }).catch(() => {});
          }
        };
        jobEventEmitter.on(`job:${job.jobId}`, listener);
      }
      res.json(job);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to start batch pipeline job' });
    }
  });

  app.get('/api/jobs/:id', (req: Request, res: Response) => {
    const job = getBackgroundJob(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    res.json(job);
  });

  app.post('/api/jobs/:id/cancel', (req: Request, res: Response) => {
    const job = cancelBackgroundJob(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    res.json(job);
  });

  app.get('/api/jobs/:id/events', (req: Request, res: Response) => {
    const jobId = req.params.id;
    const job = getBackgroundJob(jobId);
    if (!job) return res.status(404).json({ error: 'Job not found.' });

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const send = (payload: any) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    send(job);

    const listener = (updated: any) => {
      send(updated);
      if (updated.status === 'completed' || updated.status === 'failed' || updated.status === 'cancelled') {
        cleanup();
        res.end();
      }
    };

    const cleanup = () => {
      jobEventEmitter.off(`job:${jobId}`, listener);
    };

    jobEventEmitter.on(`job:${jobId}`, listener);
    req.on('close', cleanup);
  });

  // Rename an existing generated PDF file safely inside outputDir
  app.post('/api/rename-pdf', async (req: Request, res: Response) => {
    try {
      const { fileName, newFileName } = req.body || {};
      if (!fileName || typeof fileName !== 'string' || !newFileName || typeof newFileName !== 'string') {
        return res.status(400).json({ error: 'Both "fileName" and "newFileName" are required.' });
      }
      const renamed = await renameOutputPdf(fileName, newFileName);
      res.json(renamed);
    } catch (err: any) {
      console.error('[API] /api/rename-pdf error:', err);
      const msg = err?.message || 'Failed to rename PDF';
      const status = /not found/i.test(msg) ? 404 : /Invalid/i.test(msg) ? 400 : 500;
      res.status(status).json({ error: msg });
    }
  });

  // Analyze rendered HTML & PDF preview to suggest one-click layout optimizations
  app.post('/api/analyze-layout', async (req: Request, res: Response) => {
    try {
      const { html, url, filePath, options = {}, fileName } = req.body || {};
      if (!html && !url && !filePath && !fileName) {
        return res.status(400).json({ error: 'Provide html, url, filePath, or fileName to analyze layout.' });
      }
      const analysis = await analyzeLayoutOptimizations({ html, url, filePath }, options, fileName);
      res.json(analysis);
    } catch (err: any) {
      console.error('[API] /api/analyze-layout error:', err);
      res.status(500).json({ error: err?.message || 'Layout analysis failed' });
    }
  });

  // Audit rendered document structure, headings, alt-tags, and reading order against WCAG standards
  app.post('/api/audit-compliance', async (req: Request, res: Response) => {
    try {
      const { html, url, filePath, options = {}, fileName } = req.body || {};
      if (!html && !url && !filePath && !fileName) {
        return res.status(400).json({ error: 'Provide html, url, filePath, or fileName to perform compliance audit.' });
      }
      const audit = await auditDocumentCompliance({ html, url, filePath }, options, fileName);
      res.json(audit);
    } catch (err: any) {
      console.error('[API] /api/audit-compliance error:', err);
      res.status(500).json({ error: err?.message || 'Compliance audit failed' });
    }
  });

  // Export PDF metadata structure (headings, bookmarks, alt-tags, WCAG findings) as sidecar JSON or XML
  app.post('/api/export-metadata-sidecar', async (req: Request, res: Response) => {
    try {
      const { html, url, filePath, options = {}, fileName } = req.body || {};
      if (!html && !url && !filePath && !fileName) {
        return res.status(400).json({
          error: 'Provide html, url, filePath, or fileName to export metadata sidecar.',
        });
      }
      const sidecar = await generatePdfMetadataSidecar({ html, url, filePath }, options, fileName);
      const baseSlug = (fileName || 'document').replace(/\.pdf$/i, '');
      res.json({
        ...sidecar,
        jsonFileName: `${baseSlug}.sidecar.json`,
        xmlFileName: `${baseSlug}.sidecar.xml`,
        csvFileName: `${baseSlug}.sidecar.csv`,
      });
    } catch (err: any) {
      console.error('[API] /api/export-metadata-sidecar error:', err);
      res.status(500).json({ error: err?.message || 'Sidecar metadata export failed' });
    }
  });

  // Read embedded PDF annotations from a generated PDF
  app.get('/api/pdf-annotations/:file', async (req: Request, res: Response) => {
    try {
      const fileName = path.basename(req.params.file);
      const filePath = path.join(outputDir, fileName);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'PDF file not found.' });
      }

      const annotations = await inspectPdfAnnotations(fileName);
      res.json({ fileName, count: annotations.length, annotations });
    } catch (err: any) {
      console.error('[API] /api/pdf-annotations error:', err);
      res.status(500).json({ error: err.message || 'Failed to inspect PDF annotations' });
    }
  });

  // Serve uploaded HTML & relative assets for sandboxed live iframe preview
  app.use('/api/preview/:id', (req: Request, res: Response, next: NextFunction) => {
    const uploadId = req.params.id;
    const targetDir = path.join(uploadsDir, uploadId);

    if (!fs.existsSync(targetDir)) {
      return res.status(404).send('Preview upload session not found');
    }

    // Set permissive CORS and sandboxing headers so assets load in iframe safely
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');

    // Use express.static on the upload directory
    express.static(targetDir, { index: 'index.html' })(req, res, next);
  });

  // Download generated PDF as attachment
  app.get('/api/download/:file', (req: Request, res: Response) => {
    const fileName = path.basename(req.params.file);
    const filePath = path.join(outputDir, fileName);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'PDF file not found or expired.' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    fs.createReadStream(filePath).pipe(res);
  });

  // Inline view of generated PDF (for embedded PDF viewer)
  app.get('/api/output/:file', (req: Request, res: Response) => {
    const fileName = path.basename(req.params.file);
    const filePath = path.join(outputDir, fileName);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'PDF file not found.' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    fs.createReadStream(filePath).pipe(res);
  });

  // Inspect generated PDF metadata & per-page size/rotation metrics
  app.get('/api/pdf-info/:file', async (req: Request, res: Response) => {
    try {
      const fileName = path.basename(req.params.file);
      const filePath = path.join(outputDir, fileName);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'PDF file not found.' });
      }

      const includeText = req.query.includeText === 'true' || req.query.includeText === '1';
      const info = await inspectPdfFile(fileName, includeText);
      res.json(info);
    } catch (err: any) {
      console.error('[API] /api/pdf-info error:', err);
      res.status(500).json({ error: err.message || 'Failed to inspect PDF info' });
    }
  });

  // Extract searchable text per page from generated PDF (with native pdftotext acceleration + engineUsed telemetry)
  app.get('/api/pdf-text/:file', async (req: Request, res: Response) => {
    try {
      const fileName = path.basename(req.params.file);
      const filePath = path.join(outputDir, fileName);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'PDF file not found.' });
      }

      const fast = await extractPdfTextFastLinux(filePath);
      if (fast.engineUsed === 'native-cli' && fast.text.trim()) {
        const rawPages = fast.text.split('\f').filter((s, i, arr) => i < arr.length - 1 || s.trim().length > 0);
        const pageTexts = rawPages.map((text, idx) => ({ pageNumber: idx + 1, text: text.trim() }));
        return res.json({ fileName, pageTexts, engineUsed: 'native-cli', durationMs: fast.durationMs });
      }

      const pageTexts = await extractPdfText(fileName);
      res.json({ fileName, pageTexts, engineUsed: 'js-fallback' });
    } catch (err: any) {
      console.error('[API] /api/pdf-text error:', err);
      res.status(500).json({ error: err.message || 'Failed to extract PDF text' });
    }
  });

  // List all generated PDFs (with collection, tags, and optional X-Agent-Namespace filter)
  app.get('/api/list', async (req: Request, res: Response) => {
    try {
      const [list, meta] = await Promise.all([listGeneratedPdfs(), getHistoryMetaStore()]);
      const nsFilter =
        (typeof req.query.namespace === 'string' && req.query.namespace.trim()) ||
        (typeof req.headers['x-agent-namespace'] === 'string' && req.headers['x-agent-namespace'].trim()) ||
        '';
      const enriched = list.map((item) => ({
        ...item,
        collection: meta.collectionsByFile?.[item.fileName] || null,
        agentNamespace: meta.agentNamespacesByFile?.[item.fileName] || null,
        tags: meta.tagsByFile?.[item.fileName] || [],
        pinned: meta.pinnedFiles.includes(item.fileName),
      }));
      if (nsFilter) {
        res.json(enriched.filter((item) => item.agentNamespace === nsFilter));
      } else {
        res.json(enriched);
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Optimize CSS for print using Gemini AI
  app.post('/api/ai/optimize-css', async (req: Request, res: Response) => {
    try {
      const { html } = req.body;
      if (!html) {
        return res.status(400).json({ error: 'HTML string required for CSS optimization.' });
      }

      const result = await optimizePrintCss(html);
      res.json(result);
    } catch (err: any) {
      console.error('[API] /api/ai/optimize-css error:', err);
      res.status(500).json({ error: err.message || 'AI optimization failed' });
    }
  });

  // ---------------- UI & Vite Dev Server / Static Files ----------------
  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('[Server] Vite middleware mounted in dev mode.');
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    const distro = detectLinuxDistro();
    console.log(`=================================================`);
    console.log(`🚀 HTML2PDF Studio live at: http://localhost:${PORT}`);
    console.log(`🤖 MCP Streamable HTTP/SSE: http://localhost:${PORT}/mcp`);
    console.log(`📄 OpenAPI 3.1 & llms.txt:  http://localhost:${PORT}/openapi.json | /llms.txt`);
    console.log(`📑 REST API ready at:       http://localhost:${PORT}/api/convert`);
    console.log(`🐧 Runtime OS:              ${distro.distroName} (${distro.family}/${distro.arch})`);
    console.log(`=================================================`);
  });

  // Graceful shutdown
  const shutdown = async () => {
    console.log('[Server] Gracefully shutting down...');
    await closeBrowser();
    server.close(() => {
      console.log('[Server] HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
