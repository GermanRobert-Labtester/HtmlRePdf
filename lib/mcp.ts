/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'node:crypto';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  CallToolResult,
  isInitializeRequest,
} from '@modelcontextprotocol/sdk/types.js';
import { Request, Response } from 'express';
import {
  convert,
  previewHtml,
  listGeneratedPdfs,
  inspectPdfFile,
  mergePdfs,
  splitPdfDocument,
  extractPdfPages,
  reorderPdfPages,
  parsePageRangeExpression,
  ConvertOptions,
} from './converter.ts';
import {
  scanPdfForPii,
  redactPdfPages,
  buildPdfOutlineAndToc,
  inspectPdfOutlineAndHeadings,
  rotateAndOptimizePdf,
  watermarkAndScrubPdf,
  imposeNupPdf,
} from './pdfStudioTools.ts';
import {
  signPdfDocument,
  addAcroFormFieldsToPdf,
  stampQrVerificationSeal,
  verifyPdfQrSeal,
  generateTextRedlineDiff,
  normalizePdfPagesAndBleed,
  startBatchRecipeJob,
  listPipelineRecipes,
} from './pdfStudioAdvanced.ts';
import {
  parseMailMergeDataset,
  runMailMerge,
  extractTablesAndInvoiceData,
  encryptPdfDocument,
  inspectPdfPreflight,
  listPdfAttachments,
  embedFilesInPdf,
  generateBookletCoverPdf,
} from './pdfStudioSuite.ts';
import path from 'node:path';
import fs from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';
import {
  extractBearerFromReq,
  getAgentGovernanceSettings,
  inferRequiredScopeForMcpTool,
  isToolAllowedForKey,
  PublicAgentKey,
  recordAgentActivity,
  verifyAgentToken,
  createSignedDownloadToken,
  dispatchSignedWebhook,
  lookupIdempotentResponse,
  saveIdempotentResponse,
  getAsyncAgentJob,
  summarizePdfForLlmContext,
  applyAgentDocumentDeltaPatch,
  routeAgentIntent,
  validateAndCoerceAgentParams,
  listActiveAgentLocks,
  acquireAgentLock,
  releaseAgentLock,
  listAgentExecutionTraces,
  getAgentExecutionTrace,
  recordAgentExecutionTrace,
  getAgentCircuitBreakerStatus,
  updateAgentCircuitBreakerConfig,
  resetAgentCircuitBreaker,
  executeWithAgentCircuitBreaker,
  generatePdfPagesNdjsonChunks,
  recordAgentToolMetric,
  getAgentTelemetryLeaderboard,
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
} from './agentGovernance.ts';
import { convertMarkdownToPdf } from './markdownEngine.ts';
import {
  unlockPdfDocument,
  convertPdfColorSpace,
  fillAcroFormFields,
  ocrPdfPages,
  packageFacturXInvoice,
  detectBlankAndDuplicatePages,
  removeDetectedPages,
  organizePdfPages,
} from './pdfStudioPhase4.ts';
import {
  tilePosterPdf,
  signCertificatePdf,
  verifyCertificatePdf,
  inspectAccessibilityPdf,
  remediateAccessibilityPdf,
  convertBilingualContractToPdf,
  stampVectorSealPdf,
  inspectPdfLinks,
  updatePdfLinks,
  reflowPdfToHtmlMarkdown,
  extractPdfStructuredJson,
} from './pdfStudioPhase5.ts';
import {
  imposeBookletOrNupPdf,
  scanAndRedactPiiWithCertificate,
  executeMailMergePipeline,
  convertSlideDeckToPdf,
  packagePdfPortfolio,
  stampExhibitTabsPdf,
  designAcroFormFieldsPdf,
  injectClickableTocPdf,
} from './pdfStudioPhase6.ts';
import {
  stampBatesNumberingPdf,
  buildExecutiveCoverAndSlipSheetsPdf,
  normalizePdfPageGeometry,
  generateRedlineComparisonReportPdf,
  assertPdfContract,
  stampGuillochePatternPdf,
  generatePrintChartSvg,
  stampVectorCalloutsPdf,
  stampVectorBorderAndFramePdf,
} from './pdfStudioPhase7.ts';
import {
  stampProvenanceWatermarkPdf,
  prependExecutiveBriefingPdf,
  compileAcademicCitationsPdf,
  writePdfOutlinesAndJumpLinks,
  generateBlueprintGridSvg,
  stampBlueprintGridPdf,
  generateAdvancedPrintChartSvg,
  generateBrandedBadgeSvg,
  stampBrandedBadgePdf,
  auditCmykInkDensity,
  generateVectorDividerSvg,
} from './pdfStudioPhase8.ts';
import {
  stampRfc3161TimestampPdf,
  verifyRfc3161TimestampPdf,
  getRfc3161Ledger,
  typesetMulticolumnMagazinePdf,
  typesetMulticolumnMagazineHtml,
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
} from './pdfStudioPhase9.ts';
import {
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
  generateGeospatialMapGridSvg,
  stampGeospatialMapGridPdf,
} from './pdfStudioPhase10.ts';
import {
  ALL_MCP_TOOL_NAMES,
  exportAgentToolSchemas,
  getCanonicalToolCatalog,
  TOOL_SPEC_OVERRIDES,
  SdkSchemaFormat,
} from './agent-specs.ts';
import {
  getLinuxResourceTelemetry,
  discoverLinuxSystemFonts,
  resolveDataDirs,
  probeLinuxNativePdfCli,
  extractPdfTextFastLinux,
  linearizePdfFastLinux,
  registerCustomLinuxFont,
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
  getFedoraEbpfProfileState,
  profileFedoraEbpfRender,
  manageFedoraJournaldAudit,
  streamFedoraJournaldAudit,
} from './linux.ts';
import { getBrowserPoolMetrics, recycleBrowserPool } from './browser.ts';

export interface AgentChainStepInput {
  tool: string;
  args?: Record<string, any>;
}

export async function executeAgentWorkflowChain(
  steps: AgentChainStepInput[],
  options: {
    webhookUrl?: string;
    initialFileName?: string;
    onProgress?: (ev: {
      event: string;
      chainId: string;
      stepIndex?: number;
      stepCount: number;
      tool?: string;
      fileName?: string;
      result?: any;
    }) => void;
  } = {}
): Promise<{
  chainId: string;
  stepCount: number;
  completedSteps: number;
  finalFileName: string | null;
  downloadUrl: string | null;
  stepResults: Array<{ stepIndex: number; tool: string; fileName?: string; result: any }>;
  steps: Array<{ stepIndex: number; tool: string; fileName?: string; result: any }>;
  finalResult: any;
}> {
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new Error('Provide a non-empty steps array for the workflow chain.');
  }
  const chainId = `chain-${crypto.randomUUID().slice(0, 8)}`;
  let currentFileName: string | null = options.initialFileName || null;
  const stepResults: Array<{ stepIndex: number; tool: string; fileName?: string; result: any }> = [];
  let lastResult: any = null;

  options.onProgress?.({
    event: 'chain.start',
    chainId,
    stepCount: steps.length,
    fileName: currentFileName || undefined,
  });

  for (let i = 0; i < steps.length; i++) {
    const rawStep = steps[i];
    const tool = String(rawStep?.tool || '').trim();
    const sArgs: Record<string, any> = { ...(rawStep?.args || {}) };
    if ((!sArgs.fileName || sArgs.fileName === '$PREV_FILE') && currentFileName) {
      sArgs.fileName = currentFileName;
    }
    if ((!sArgs.existingPdfFileName || sArgs.existingPdfFileName === '$PREV_FILE') && currentFileName) {
      sArgs.existingPdfFileName = currentFileName;
    }

    options.onProgress?.({
      event: 'chain.step.start',
      chainId,
      stepIndex: i + 1,
      stepCount: steps.length,
      tool,
      fileName: sArgs.fileName || currentFileName || undefined,
    });

    let res: any;
    switch (tool) {
      case 'convert_to_pdf':
      case 'convert':
        res = await convert({ html: sArgs.html, url: sArgs.url, filePath: sArgs.filePath }, sArgs, 'convert');
        break;
      case 'convert_markdown':
      case 'convert_markdown_to_pdf':
        res = await convertMarkdownToPdf(sArgs.markdown || '# Document', sArgs);
        break;
      case 'convert_slide_deck_pdf':
        res = await convertSlideDeckToPdf(sArgs as any, sArgs);
        break;
      case 'convert_bilingual_contract':
        res = await convertBilingualContractToPdf(sArgs as any, sArgs);
        break;
      case 'tile_poster_pdf':
        res = await tilePosterPdf(sArgs as any);
        break;
      case 'sign_certificate_pdf':
        res = await signCertificatePdf(sArgs as any);
        break;
      case 'sign_inspect_x509_pdf':
        res = await runX509PdfAction(sArgs as any);
        break;
      case 'compile_contract_clause_matrix_pdf':
        res = await compileContractClauseMatrixPdf(sArgs as any, sArgs as any);
        break;
      case 'compile_scientific_formula_sheet_pdf':
        res = await compileScientificFormulaSheetPdf(sArgs as any, sArgs as any);
        break;
      case 'package_pdfa3_efiling_hybrid_pdf':
        res = await packagePdfA3EFilingHybridPdf(sArgs as any, sArgs as any);
        break;
      case 'typeset_bidirectional_multilingual_pdf':
        res = await typesetMultilingualPdf(sArgs as any, sArgs as any);
        break;
      case 'impose_presentation_speaker_handout_pdf':
        res = await imposePresentationHandoutPdf(sArgs as any, sArgs as any);
        break;
      case 'stamp_geospatial_map_grid_pdf':
        res = sArgs.fileName || sArgs.stampPdf
          ? await stampGeospatialMapGridPdf(sArgs as any, sArgs as any)
          : generateGeospatialMapGridSvg(sArgs as any);
        break;
      case 'bulk_regex_replace_document':
        res = await bulkRegexReplaceDocument(sArgs as any, sArgs as any);
        break;
      case 'extract_pdf_tables_structured':
        res = await extractPdfTablesStructured(sArgs as any);
        break;
      case 'remediate_document_accessibility_tags':
        res = await remediateDocumentAccessibilityTags(sArgs as any);
        break;
      case 'analyze_icc_gamut_warnings':
        res = await analyzeIccGamutWarnings(sArgs as any);
        break;
      case 'verify_pdf_merkle_page_tree':
        res = await verifyPdfMerklePageTree(sArgs as any);
        break;
      case 'verify_certificate_pdf':
        res = await verifyCertificatePdf(sArgs.fileName);
        break;
      case 'remediate_accessibility_pdf':
        res = await remediateAccessibilityPdf(sArgs as any);
        break;
      case 'stamp_vector_seal_pdf':
        res = await stampVectorSealPdf(sArgs as any);
        break;
      case 'update_pdf_links':
        res = await updatePdfLinks(sArgs as any);
        break;
      case 'reflow_pdf_to_html_markdown':
        res = await reflowPdfToHtmlMarkdown(sArgs.fileName);
        break;
      case 'extract_pdf_structured_json':
        res = await extractPdfStructuredJson(sArgs.fileName, sArgs.responseSchema);
        break;
      case 'impose_booklet_nup_pdf':
        res = await imposeBookletOrNupPdf(sArgs as any);
        break;
      case 'scan_and_redact_pii_pdf':
        res = await scanAndRedactPiiWithCertificate(sArgs as any);
        break;
      case 'mail_merge_template_pdf':
        res = await executeMailMergePipeline(sArgs as any);
        break;
      case 'package_pdf_portfolio':
        res = await packagePdfPortfolio(sArgs as any);
        break;
      case 'stamp_exhibit_tabs_pdf':
        res = await stampExhibitTabsPdf(sArgs as any);
        break;
      case 'design_acroform_fields_pdf':
        res = await designAcroFormFieldsPdf(sArgs as any);
        break;
      case 'inject_clickable_toc_pdf':
        res = await injectClickableTocPdf(sArgs as any);
        break;
      case 'apply_qr_seal':
      case 'apply_qr_seal_pdf':
        res = await stampQrVerificationSeal(sArgs.fileName, sArgs as any);
        break;
      case 'watermark_scrub_pdf':
        res = await watermarkAndScrubPdf(sArgs.fileName, sArgs as any);
        break;
      case 'rotate_optimize_pdf':
        res = await rotateAndOptimizePdf(sArgs.fileName, sArgs as any);
        break;
      case 'encrypt_pdf':
        res = await encryptPdfDocument(sArgs.fileName, sArgs as any);
        break;
      case 'unlock_pdf':
        res = await unlockPdfDocument(sArgs.fileName, sArgs.password, sArgs.outputFileName);
        break;
      case 'convert_color_pdf':
        res = await convertPdfColorSpace(sArgs.fileName, sArgs.colorProfile || 'cmyk', sArgs.outputFileName);
        break;
      case 'facturx_invoice_pdf':
      case 'package_facturx_pdf':
        res = await packageFacturXInvoice(sArgs as any);
        break;
      case 'ocr_pdf':
        res = await ocrPdfPages(sArgs.fileName, sArgs);
        break;
      case 'normalize_bleed_pdf':
        res = await normalizePdfPagesAndBleed(sArgs.fileName, sArgs as any);
        break;
      case 'stamp_bates_numbering_pdf':
        res = await stampBatesNumberingPdf({
          ...(sArgs as any),
          fileNames: Array.isArray(sArgs.fileNames) && sArgs.fileNames.length > 0
            ? sArgs.fileNames
            : sArgs.fileName
            ? [sArgs.fileName]
            : [],
        });
        break;
      case 'build_executive_cover_and_slipsheets_pdf':
        res = await buildExecutiveCoverAndSlipSheetsPdf(sArgs as any);
        break;
      case 'normalize_pdf_page_geometry':
        res = await normalizePdfPageGeometry(sArgs as any);
        break;
      case 'generate_redline_comparison_pdf':
        res = await generateRedlineComparisonReportPdf(sArgs as any);
        break;
      case 'assert_pdf_contract':
        res = await assertPdfContract(sArgs as any);
        break;
      case 'stamp_guilloche_security_pattern_pdf':
        res = await stampGuillochePatternPdf(sArgs as any);
        break;
      case 'generate_print_chart_svg':
        res = generatePrintChartSvg(sArgs as any);
        break;
      case 'stamp_vector_callouts_pdf':
        res = await stampVectorCalloutsPdf(sArgs as any);
        break;
      case 'stamp_vector_border_frame_pdf':
        res = await stampVectorBorderAndFramePdf(sArgs as any);
        break;
      case 'stamp_provenance_watermark_pdf':
        res = await stampProvenanceWatermarkPdf(sArgs as any);
        break;
      case 'prepend_executive_briefing_pdf':
        res = await prependExecutiveBriefingPdf(sArgs as any);
        break;
      case 'compile_academic_citations_pdf':
        res = await compileAcademicCitationsPdf(sArgs as any);
        break;
      case 'build_pdf_bookmarks_and_destinations':
        res = await writePdfOutlinesAndJumpLinks(sArgs as any);
        break;
      case 'summarize_pdf_for_llm':
        res = await summarizePdfForLlmContext(sArgs as any);
        break;
      case 'critique_pdf_page_layout_vision':
        res = await critiquePdfPageLayoutVision(sArgs as any);
        break;
      case 'manage_agent_style_memory':
        res = manageAgentStyleMemory(sArgs as any);
        break;
      case 'subscribe_agent_sse_progress':
        res = (sArgs as any)?.action === 'emit_test_stream'
          ? emitSimulatedAgentProgressStream(String((sArgs as any)?.jobName || 'agent-progress-demo'))
          : getAgentSseMultiplexerState();
        break;
      case 'estimate_agent_compute_footprint':
        res = estimateAgentComputeFootprint(sArgs as any);
        break;
      case 'patch_and_render_document':
        res = await applyAgentDocumentDeltaPatch(sArgs as any);
        break;
      case 'generate_advanced_svg_chart':
        res = generateAdvancedPrintChartSvg(sArgs as any);
        break;
      case 'audit_cmyk_ink_density':
        res = auditCmykInkDensity(sArgs as any);
        break;
      case 'stamp_rfc3161_timestamp_pdf':
        res = await stampRfc3161TimestampPdf(sArgs as any);
        break;
      case 'typeset_multicolumn_magazine_pdf':
        res = await typesetMulticolumnMagazinePdf(sArgs as any);
        break;
      case 'compile_calculated_acroform_pdf':
        res = await compileCalculatedAcroFormPdf(sArgs as any);
        break;
      case 'assemble_dataroom_deal_binder_pdf':
        res = await assembleDataRoomDealBinderPdf(sArgs as any);
        break;
      case 'run_vdp_matrix_stream_pdf':
        res = await runVdpMatrixStreamPdf(sArgs as any);
        break;
      case 'generate_vector_halftone_stipple_svg':
        res = sArgs.fileName
          ? await stampVectorHalftoneStipplePdf(sArgs as any)
          : generateVectorHalftoneStippleSvg(sArgs as any);
        break;
      case 'generate_polar_rose_chord_svg':
        res = generatePolarRoseChordSvg(sArgs as any);
        break;
      case 'generate_guilloche_rosette_seal_svg':
        res = sArgs.fileName
          ? await stampGuillocheRosetteSealPdf(sArgs as any)
          : generateGuillocheRosetteSealSvg(sArgs as any);
        break;
      case 'simulate_spot_foil_plates_pdf':
        res = await simulateSpotAndFoilPlatesPdf(sArgs as any);
        break;
      case 'generate_cad_dimension_overlay_svg':
        res = sArgs.fileName
          ? await stampCadDimensionOverlayPdf(sArgs as any)
          : generateCadDimensionOverlaySvg(sArgs as any);
        break;
      default:
        throw new Error(`Unsupported workflow chain tool at step ${i + 1}: "${tool}"`);
    }

    if (res && typeof res.fileName === 'string') {
      currentFileName = res.fileName;
    } else if (res && typeof res.mergedFileName === 'string') {
      currentFileName = res.mergedFileName;
    }
    lastResult = res;
    const stepRecord = {
      stepIndex: i + 1,
      tool,
      fileName: res?.fileName || res?.mergedFileName || currentFileName || undefined,
      result: res,
    };
    stepResults.push(stepRecord);
    options.onProgress?.({
      event: 'chain.step.done',
      chainId,
      stepIndex: i + 1,
      stepCount: steps.length,
      tool,
      fileName: stepRecord.fileName,
      result: res,
    });
  }

  const out = {
    chainId,
    stepCount: steps.length,
    completedSteps: stepResults.length,
    finalFileName: currentFileName,
    downloadUrl: currentFileName ? `/api/download/${currentFileName}` : null,
    stepResults,
    steps: stepResults,
    finalResult: lastResult,
  };

  options.onProgress?.({
    event: 'chain.completed',
    chainId,
    stepCount: steps.length,
    fileName: currentFileName || undefined,
    result: out,
  });

  if (options.webhookUrl) {
    dispatchSignedWebhook(options.webhookUrl, 'agent.workflow_chain.completed', out).catch(() => {});
  }
  return out;
}

export async function runLinuxAcceleratorOperation(params: {
  fileName: string;
  operation: 'linearize' | 'extract-text' | 'inspect-info';
  outputFileName?: string;
}) {
  const { outputDir } = resolveDataDirs();
  const safeName = path.basename((params.fileName || '').trim());
  if (!safeName) throw new Error('fileName is required.');
  const fullPath = path.join(outputDir, safeName);
  await fs.access(fullPath).catch(() => {
    throw new Error(`PDF "${safeName}" not found in output directory.`);
  });

  if (params.operation === 'extract-text') {
    const fast = await extractPdfTextFastLinux(fullPath);
    if (fast.engineUsed === 'native-cli' && fast.text.trim()) {
      return { fileName: safeName, operation: 'extract-text', engineUsed: fast.engineUsed, durationMs: fast.durationMs, text: fast.text };
    }
    const jsInfo = await inspectPdfFile(safeName, true);
    const joined = (jsInfo.pageTexts || []).map((p) => p.text).join('\n\n--- Page Break ---\n\n');
    return { fileName: safeName, operation: 'extract-text', engineUsed: 'js-fallback' as const, durationMs: fast.durationMs, text: joined };
  }

  if (params.operation === 'inspect-info') {
    const startMs = Date.now();
    const tools = await probeLinuxNativePdfCli(false);
    const pdfinfo = tools.find((t) => t.name === 'pdfinfo' && t.installed && t.path);
    const info = await inspectPdfFile(safeName, false);
    return {
      fileName: safeName,
      operation: 'inspect-info',
      engineUsed: pdfinfo?.installed ? ('native-cli' as const) : ('js-fallback' as const),
      durationMs: Math.max(1, Date.now() - startMs),
      info,
    };
  }

  const baseSlug = (params.outputFileName || `${safeName.replace(/\.pdf$/i, '')}_linearized`).replace(/[^a-zA-Z0-9_-]+/g, '_');
  const outName = `${baseSlug}_${crypto.randomUUID().slice(0, 6)}.pdf`;
  const outPath = path.join(outputDir, outName);
  const lin = await linearizePdfFastLinux(fullPath, outPath);
  if (lin.engineUsed === 'js-fallback') {
    const bytes = await fs.readFile(fullPath);
    const doc = await PDFDocument.load(bytes);
    const outBytes = await doc.save({ useObjectStreams: true });
    await fs.writeFile(outPath, Buffer.from(outBytes));
  }
  const st = await fs.stat(outPath);
  const info = await inspectPdfFile(outName, false);
  return {
    fileName: outName,
    pdfPath: outPath,
    pages: info.pages,
    fileSize: st.size,
    downloadUrl: `/api/download/${outName}`,
    operation: 'linearize',
    engineUsed: lin.engineUsed,
    binary: lin.binary || null,
    durationMs: lin.durationMs,
  };
}

export interface AgentBatchItemInput {
  id?: string | number;
  tool: string;
  args?: Record<string, any>;
}

export interface AgentBatchRequest {
  requests: AgentBatchItemInput[];
  mode?: 'parallel' | 'sequential';
  continueOnError?: boolean;
  maxConcurrency?: number;
}

async function dispatchBatchSubTool(tool: string, a: Record<string, any>): Promise<{ result: any; outputFile?: string }> {
  switch (tool) {
    case 'html_to_pdf':
    case 'print_to_pdf': {
      const mode = tool === 'print_to_pdf' ? 'print' : 'convert';
      const r = await convert({ html: a.html, filePath: a.filePath, url: a.url }, a, mode);
      return { result: r, outputFile: r.fileName };
    }
    case 'convert_markdown': {
      const r = await convertMarkdownToPdf(String(a.markdown || ''), a);
      return { result: r, outputFile: r.fileName };
    }
    case 'list_pdfs':
      return { result: { pdfs: await listGeneratedPdfs() } };
    case 'inspect_pdf':
      return { result: await inspectPdfFile(a.fileName, a.includeText !== false), outputFile: a.fileName };
    case 'preflight_pdf':
      return { result: await inspectPdfPreflight(a.fileName), outputFile: a.fileName };
    case 'extract_pdf_structured_json':
      return { result: await extractPdfStructuredJson(a.fileName, a.responseSchema), outputFile: a.fileName };
    case 'assert_pdf_contract':
      return { result: await assertPdfContract(a as any), outputFile: a.fileName };
    case 'stamp_bates_numbering_pdf': {
      const r = await stampBatesNumberingPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'build_executive_cover_and_slipsheets_pdf': {
      const r = await buildExecutiveCoverAndSlipSheetsPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'normalize_pdf_page_geometry': {
      const r = await normalizePdfPageGeometry(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'generate_redline_comparison_pdf': {
      const r = await generateRedlineComparisonReportPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'stamp_guilloche_security_pattern_pdf': {
      const r = await stampGuillochePatternPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'generate_print_chart_svg':
      return { result: generatePrintChartSvg(a as any) };
    case 'stamp_vector_callouts_pdf': {
      const r = await stampVectorCalloutsPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'stamp_vector_border_frame_pdf': {
      const r = await stampVectorBorderAndFramePdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'run_linux_pdf_accelerator': {
      const r = await runLinuxAcceleratorOperation(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'get_linux_runtime_telemetry':
      return { result: { ...getLinuxResourceTelemetry(), pool: getBrowserPoolMetrics() } };
    case 'discover_linux_system_fonts':
      return { result: await discoverLinuxSystemFonts(Boolean(a.refresh)) };
    case 'export_sdk_tool_schemas':
      return { result: exportAgentToolSchemas((a.format as SdkSchemaFormat) || 'openai', a.category) };
    case 'stamp_provenance_watermark_pdf': {
      const r = await stampProvenanceWatermarkPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'prepend_executive_briefing_pdf': {
      const r = await prependExecutiveBriefingPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'compile_academic_citations_pdf': {
      const r = await compileAcademicCitationsPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'build_pdf_bookmarks_and_destinations': {
      const r = await writePdfOutlinesAndJumpLinks(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'summarize_pdf_for_llm':
      return { result: await summarizePdfForLlmContext(a as any), outputFile: a.fileName };
    case 'audit_cmyk_ink_density':
      return { result: auditCmykInkDensity(a as any) };
    case 'generate_advanced_svg_chart':
      return { result: generateAdvancedPrintChartSvg(a as any) };
    case 'stamp_rfc3161_timestamp_pdf': {
      const r = await stampRfc3161TimestampPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'typeset_multicolumn_magazine_pdf': {
      const r = await typesetMulticolumnMagazinePdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'compile_calculated_acroform_pdf': {
      const r = await compileCalculatedAcroFormPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'assemble_dataroom_deal_binder_pdf': {
      const r = await assembleDataRoomDealBinderPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'run_vdp_matrix_stream_pdf': {
      const r = await runVdpMatrixStreamPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'generate_vector_halftone_stipple_svg': {
      if (a.fileName) {
        const r = await stampVectorHalftoneStipplePdf(a as any);
        return { result: r, outputFile: r.fileName };
      }
      return { result: generateVectorHalftoneStippleSvg(a as any) };
    }
    case 'generate_polar_rose_chord_svg':
      return { result: generatePolarRoseChordSvg(a as any) };
    case 'generate_guilloche_rosette_seal_svg': {
      if (a.fileName) {
        const r = await stampGuillocheRosetteSealPdf(a as any);
        return { result: r, outputFile: r.fileName };
      }
      return { result: generateGuillocheRosetteSealSvg(a as any) };
    }
    case 'simulate_spot_foil_plates_pdf': {
      const r = await simulateSpotAndFoilPlatesPdf(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'generate_cad_dimension_overlay_svg': {
      if (a.fileName) {
        const r = await stampCadDimensionOverlayPdf(a as any);
        return { result: r, outputFile: r.fileName };
      }
      return { result: generateCadDimensionOverlaySvg(a as any) };
    }
    case 'sign_inspect_x509_pdf': {
      const r = await runX509PdfAction(a as any);
      return { result: r, outputFile: r.fileName };
    }
    case 'compile_contract_clause_matrix_pdf': {
      const r = await compileContractClauseMatrixPdf(a as any, a as any);
      return { result: r, outputFile: r.fileName || undefined };
    }
    case 'compile_scientific_formula_sheet_pdf': {
      const r = await compileScientificFormulaSheetPdf(a as any, a as any);
      return { result: r, outputFile: r.fileName || undefined };
    }
    case 'package_pdfa3_efiling_hybrid_pdf': {
      const r = await packagePdfA3EFilingHybridPdf(a as any, a as any);
      return { result: r, outputFile: r.fileName || undefined };
    }
    case 'typeset_bidirectional_multilingual_pdf': {
      const r = await typesetMultilingualPdf(a as any, a as any);
      return { result: r, outputFile: r.fileName || undefined };
    }
    case 'impose_presentation_speaker_handout_pdf': {
      const r = await imposePresentationHandoutPdf(a as any, a as any);
      return { result: r, outputFile: r.fileName || undefined };
    }
    case 'stamp_geospatial_map_grid_pdf': {
      if (a.fileName || a.stampPdf) {
        const r = await stampGeospatialMapGridPdf(a as any, a as any);
        return { result: r, outputFile: r.fileName || undefined };
      }
      return { result: generateGeospatialMapGridSvg(a as any) };
    }
    case 'bulk_regex_replace_document': {
      const r = await bulkRegexReplaceDocument(a as any, a as any);
      return { result: r, outputFile: r.fileName || undefined };
    }
    case 'extract_pdf_tables_structured': {
      const r = await extractPdfTablesStructured(a as any);
      return { result: r, outputFile: undefined };
    }
    case 'remediate_document_accessibility_tags': {
      const r = await remediateDocumentAccessibilityTags(a as any);
      return { result: r, outputFile: r.fileName || undefined };
    }
    case 'analyze_icc_gamut_warnings': {
      const r = await analyzeIccGamutWarnings(a as any);
      return { result: r, outputFile: undefined };
    }
    case 'verify_pdf_merkle_page_tree': {
      const r = await verifyPdfMerklePageTree(a as any);
      return { result: r, outputFile: undefined };
    }
    default: {
      const chainRes = await executeAgentWorkflowChain([{ tool, args: a }]);
      return { result: chainRes.finalResult, outputFile: chainRes.finalFileName || undefined };
    }
  }
}

export async function executeAgentBatch(
  batchReq: AgentBatchRequest,
  authKey?: PublicAgentKey
): Promise<{
  batchId: string;
  mode: 'parallel' | 'sequential';
  totalRequests: number;
  succeededCount: number;
  failedCount: number;
  durationMs: number;
  results: Array<{ id: string | number; tool: string; ok: boolean; status: number; result?: any; error?: string; durationMs: number }>;
}> {
  const startAll = Date.now();
  const requests = Array.isArray(batchReq?.requests) ? batchReq.requests : [];
  if (requests.length === 0) {
    throw new Error('Provide a non-empty "requests" array for /api/agent-batch.');
  }
  const mode = batchReq.mode === 'sequential' ? 'sequential' : 'parallel';
  const continueOnError = batchReq.continueOnError !== false;
  const maxConcurrency = Math.max(1, Math.min(6, Number(batchReq.maxConcurrency) || 3));
  const batchId = `batch-${crypto.randomUUID().slice(0, 8)}`;

  const runSingle = async (item: AgentBatchItemInput, index: number) => {
    const id = item.id ?? index + 1;
    const tool = String(item.tool || '').trim();
    const itemStart = Date.now();
    try {
      if (!tool) throw new Error('Missing tool name in batch item.');
      const requiredScope = inferRequiredScopeForMcpTool(tool);
      if (authKey) {
        const hasScope = authKey.scopes.includes('admin') || authKey.scopes.includes(requiredScope);
        if (!hasScope) {
          throw Object.assign(new Error(`Key "${authKey.label}" lacks scope "${requiredScope}" for "${tool}".`), { statusCode: 403 });
        }
        if (!isToolAllowedForKey(authKey, tool)) {
          throw Object.assign(new Error(`Key "${authKey.label}" is not allowlisted for tool "${tool}".`), { statusCode: 403 });
        }
      }
      const coerced = validateAndCoerceAgentParams(tool, item.args || {}, TOOL_SPEC_OVERRIDES[tool] as any);
      const { result, outputFile } = await executeWithAgentCircuitBreaker(tool, () =>
        dispatchBatchSubTool(tool, coerced.coercedParams)
      );
      const dur = Math.max(1, Date.now() - itemStart);
      recordAgentToolMetric(tool, dur, true, 0).catch(() => {});
      recordAgentActivity({
        transport: 'rest',
        method: 'BATCH',
        routeOrTool: tool,
        keyId: authKey?.id ?? null,
        keyLabel: authKey?.label ?? 'Agent Batch Runner',
        scopes: authKey?.scopes ?? [requiredScope],
        status: 'ok',
        statusCode: 200,
        durationMs: dur,
        outputFile,
        summary: `batch:${batchId} #${id}`,
      }).catch(() => {});
      return { id, tool, ok: true, status: 200, result, durationMs: dur };
    } catch (err: any) {
      const dur = Math.max(1, Date.now() - itemStart);
      const status = Number(err?.statusCode) || 400;
      if (tool) recordAgentToolMetric(tool, dur, false, 0).catch(() => {});
      recordAgentActivity({
        transport: 'rest',
        method: 'BATCH',
        routeOrTool: tool || 'unknown',
        keyId: authKey?.id ?? null,
        keyLabel: authKey?.label ?? 'Agent Batch Runner',
        scopes: authKey?.scopes ?? ['batch'],
        status: status === 403 ? 'denied' : 'error',
        statusCode: status,
        durationMs: dur,
        summary: `batch:${batchId} #${id} ${err?.message || 'Error'}`,
      }).catch(() => {});
      return { id, tool, ok: false, status, error: err?.message || String(err), durationMs: dur };
    }
  };

  const results: Array<{ id: string | number; tool: string; ok: boolean; status: number; result?: any; error?: string; durationMs: number }> = new Array(requests.length);

  if (mode === 'sequential') {
    for (let i = 0; i < requests.length; i++) {
      const r = await runSingle(requests[i], i);
      results[i] = r;
      if (!r.ok && !continueOnError) {
        for (let j = i + 1; j < requests.length; j++) {
          results[j] = {
            id: requests[j].id ?? j + 1,
            tool: requests[j].tool,
            ok: false,
            status: 424,
            error: 'Aborted because an earlier sequential batch step failed.',
            durationMs: 0,
          };
        }
        break;
      }
    }
  } else {
    let cursor = 0;
    const workers = Array.from({ length: Math.min(maxConcurrency, requests.length) }, async () => {
      while (cursor < requests.length) {
        const idx = cursor++;
        results[idx] = await runSingle(requests[idx], idx);
      }
    });
    await Promise.all(workers);
  }

  const succeededCount = results.filter((r) => r?.ok).length;
  const failedCount = results.length - succeededCount;
  return {
    batchId,
    mode,
    totalRequests: results.length,
    succeededCount,
    failedCount,
    durationMs: Math.max(1, Date.now() - startAll),
    results,
  };
}

function buildPdfConversionProperties(modeDescription: string) {
  return {
    html: {
      type: 'string',
      description: `Raw HTML string content to ${modeDescription}.`,
    },
    filePath: {
      type: 'string',
      description: 'Absolute or relative path to a local .html file.',
    },
    url: {
      type: 'string',
      description: `Full HTTP/HTTPS URL of a webpage to ${modeDescription}.`,
    },
    outputFileName: {
      type: 'string',
      description: 'Optional custom output base filename (without .pdf).',
    },
    pageSize: {
      oneOf: [
        {
          type: 'string',
          enum: ['A4', 'A3', 'A5', 'Letter', 'Legal', 'Tabloid', 'Executive'],
        },
        {
          type: 'object',
          properties: {
            width: { type: 'string', description: 'e.g. "210mm" or "8.5in"' },
            height: { type: 'string', description: 'e.g. "297mm" or "11in"' },
          },
          required: ['width', 'height'],
        },
      ],
      default: 'A4',
      description: 'Standard page size name or custom { width, height } dimensions.',
    },
    orientation: {
      type: 'string',
      enum: ['portrait', 'landscape'],
      default: 'portrait',
      description: 'Page orientation.',
    },
    pageRotation: {
      type: 'number',
      enum: [0, 90, 180, 270],
      default: 0,
      description: 'Rotate all pages in the PDF by 0, 90, 180, or 270 degrees.',
    },
    margins: {
      type: 'object',
      properties: {
        top: { type: 'string', default: '10mm' },
        bottom: { type: 'string', default: '10mm' },
        left: { type: 'string', default: '10mm' },
        right: { type: 'string', default: '10mm' },
      },
      description: 'Page margins in mm or inches (e.g. "10mm", "0.5in").',
    },
    scale: {
      type: 'number',
      minimum: 0.1,
      maximum: 2.0,
      default: 1.0,
      description: 'Render scale factor (0.1 to 2.0).',
    },
    background: {
      type: 'boolean',
      default: true,
      description: 'Print background graphics and colors.',
    },
    headerTemplate: {
      type: 'string',
      description: 'HTML template for page headers. Supports Chromium classes and {{pageNumber}}, {{totalPages}}.',
    },
    footerTemplate: {
      type: 'string',
      description: 'HTML template for page footers. Supports Chromium classes and {{pageNumber}}, {{totalPages}}.',
    },
    displayHeaderFooter: {
      type: 'boolean',
      default: false,
      description: 'Whether to display headers and footers.',
    },
    headerFooterRules: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean', default: true },
        suppressFirstPage: { type: 'boolean', default: false },
        suppressLastPage: { type: 'boolean', default: false },
        skipPages: { type: 'string', description: 'Comma-separated pages/ranges to suppress headers/footers on.' },
        oddEvenMirror: { type: 'boolean', default: false },
        evenHeaderTemplate: { type: 'string' },
        evenFooterTemplate: { type: 'string' },
      },
      description: 'Conditional header/footer rules for first/last suppression, odd/even mirroring, and skip ranges.',
    },
    pageRanges: {
      type: 'string',
      description: 'Paper ranges to print, e.g. "1-5", "1, 3, 5". Default is all.',
    },
    pageRangeRules: {
      type: 'array',
      description: 'Per-page override rules (watermark_only, watermark_exclude, landscape, portrait, remove_header, remove_footer, remove_header_footer).',
      items: {
        type: 'object',
        properties: {
          enabled: { type: 'boolean', default: true },
          pages: { type: 'string' },
          action: {
            type: 'string',
            enum: ['watermark_only', 'watermark_exclude', 'landscape', 'portrait', 'remove_header', 'remove_footer', 'remove_header_footer'],
          },
          watermarkText: { type: 'string' },
        },
        required: ['pages', 'action'],
      },
    },
    css: { type: 'string', description: 'Custom CSS injected before PDF capture.' },
    watermark: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean', default: false },
        type: { type: 'string', enum: ['text', 'image'], default: 'text' },
        text: { type: 'string', default: 'CONFIDENTIAL' },
        fontSize: { type: 'number', default: 64 },
        color: { type: 'string', default: '#ef4444' },
        opacity: { type: 'number', minimum: 0.01, maximum: 1.0, default: 0.15 },
        rotation: { type: 'number', default: -45 },
        layout: { type: 'string', enum: ['center', 'tiled', 'absolute'], default: 'center' },
      },
    },
    metadata: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        author: { type: 'string' },
        subject: { type: 'string' },
        keywords: { type: 'string' },
      },
    },
    compression: {
      type: 'string',
      enum: ['high', 'balanced', 'small'],
      default: 'high',
    },
    toc: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean', default: false },
        title: { type: 'string', default: 'Table of Contents' },
        maxLevel: { type: 'number', enum: [1, 2, 3], default: 3 },
      },
    },
    qrCode: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean', default: false },
        content: { type: 'string' },
        sizeMm: { type: 'number', default: 24 },
        position: { type: 'string', enum: ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'custom'], default: 'bottom-right' },
        pages: { type: 'string', enum: ['all', 'first', 'last'], default: 'all' },
      },
    },
    accessibility: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean', default: false },
        highContrast: { type: 'boolean', default: true },
        screenReaderTags: { type: 'boolean', default: true },
        language: { type: 'string', default: 'en-US' },
        displayDocTitle: { type: 'boolean', default: true },
      },
    },
    waitForSelector: { type: 'string' },
    delayMs: { type: 'number' },
    dryRun: { type: 'boolean', default: false, description: 'Validate parameters and estimate output bytes/pages without writing a PDF.' },
    webhookUrl: { type: 'string', description: 'Optional HTTP/HTTPS webhook callback URL signed with X-Studio-Signature.' },
  };
}

export interface McpAuthContext {
  key?: PublicAgentKey;
  rawToken?: string;
}

export function createMcpServer(authCtx: McpAuthContext = {}): Server {
  const server = new Server(
    {
      name: 'html2pdf-studio',
      version: '2.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // 1. Tool Listing (All 38 Studio Tools)
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: [
        {
          name: 'html_to_pdf',
          description: 'Convert an HTML string, local HTML file path, or web URL into a vector PDF with full layout, header/footer rules, TOC, watermark, and compression options.',
          inputSchema: { type: 'object', properties: buildPdfConversionProperties('convert into PDF') },
        },
        {
          name: 'print_to_pdf',
          description: 'Render HTML, local file, or URL emulating browser Print-to-PDF honoring @media print and @page rules.',
          inputSchema: { type: 'object', properties: buildPdfConversionProperties('render with print emulation') },
        },
        {
          name: 'preview_html',
          description: 'Render HTML/URL and capture a high-resolution 2x PNG screenshot plus console errors for visual verification.',
          inputSchema: {
            type: 'object',
            properties: {
              html: { type: 'string' },
              filePath: { type: 'string' },
              url: { type: 'string' },
              emulateMedia: { type: 'string', enum: ['screen', 'print'], default: 'screen' },
              viewportWidth: { type: 'number', default: 1280 },
              viewportHeight: { type: 'number', default: 800 },
              css: { type: 'string' },
            },
          },
        },
        {
          name: 'list_pdfs',
          description: 'List all generated PDFs stored in the output directory with file sizes and download URLs.',
          inputSchema: { type: 'object', properties: {} },
        },
        {
          name: 'inspect_pdf',
          description: 'Inspect a PDF file for per-page dimensions, rotation, metadata, extracted text, and keyword matches.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              includeText: { type: 'boolean', default: true },
              searchQuery: { type: 'string' },
            },
            required: ['fileName'],
          },
        },
        {
          name: 'merge_pdfs',
          description: 'Merge two or more output PDFs into a single PDF document with an optional title cover page.',
          inputSchema: {
            type: 'object',
            properties: {
              fileNames: { type: 'array', items: { type: 'string' }, minItems: 2 },
              outputFileName: { type: 'string' },
              titlePage: { type: 'object' },
            },
            required: ['fileNames'],
          },
        },
        {
          name: 'split_pdf',
          description: 'Split a multi-page PDF into multiple PDF parts by custom page ranges.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              parts: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { name: { type: 'string' }, range: { type: 'string' } },
                  required: ['range'],
                },
              },
            },
            required: ['fileName', 'parts'],
          },
        },
        {
          name: 'extract_pages',
          description: 'Extract specific pages or a range from a PDF into a standalone versioned PDF.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              pageRange: { type: 'string', description: 'e.g. "1-3, 5"' },
              outputFileName: { type: 'string' },
            },
            required: ['fileName', 'pageRange'],
          },
        },
        {
          name: 'reorder_pdf',
          description: 'Reorder pages of an existing PDF given a 1-based sequence array.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              newOrder: { type: 'array', items: { type: 'integer' } },
              outputFileName: { type: 'string' },
            },
            required: ['fileName', 'newOrder'],
          },
        },
        {
          name: 'redact_scan',
          description: 'Scan a PDF for PII patterns (emails, SSNs, phone numbers, credit cards, IPs) returning normalized bounding boxes.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              categories: { type: 'array', items: { type: 'string' } },
              customPattern: { type: 'string' },
            },
            required: ['fileName'],
          },
        },
        {
          name: 'redact_pdf',
          description: 'Apply permanent burn-in black redaction boxes to a PDF.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              boxes: { type: 'array', items: { type: 'object' } },
              permanentBurnIn: { type: 'boolean', default: true },
              outputFileName: { type: 'string' },
            },
            required: ['fileName', 'boxes'],
          },
        },
        {
          name: 'build_outline_toc',
          description: 'Inject PDF sidebar bookmarks (/Outlines) and an optional clickable Table of Contents cover page.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              insertTocPage: { type: 'boolean', default: true },
              tocTitle: { type: 'string', default: 'Table of Contents' },
              nodes: { type: 'array', items: { type: 'object' } },
            },
            required: ['fileName'],
          },
        },
        {
          name: 'rotate_optimize_pdf',
          description: 'Rotate PDF pages (0/90/180/270) and optionally optimize/downsample file size.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              rotateDegrees: { type: 'number', enum: [0, 90, 180, 270] },
              preset: { type: 'string', enum: ['lossless', 'web', 'compact'], default: 'web' },
            },
            required: ['fileName'],
          },
        },
        {
          name: 'watermark_scrub_pdf',
          description: 'Stamp a watermark onto an existing PDF and/or scrub identifying document info/XMP metadata.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              watermark: { type: 'object' },
              scrubAllMetadata: { type: 'boolean', default: false },
            },
            required: ['fileName'],
          },
        },
        {
          name: 'impose_nup_pdf',
          description: 'Create 2-up, 4-up, 6-up grids or saddle-stitch booklet imposition layouts.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              layout: { type: 'string', enum: ['2-up', '4-up', '6-up', 'booklet'], default: '2-up' },
              pageSize: { type: 'string', default: 'A4' },
            },
            required: ['fileName'],
          },
        },
        {
          name: 'sign_pdf',
          description: 'Stamp signature or approval stamp image placements onto specified PDF pages.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              placements: { type: 'array', items: { type: 'object' } },
              outputFileName: { type: 'string' },
            },
            required: ['fileName', 'placements'],
          },
        },
        {
          name: 'acroform_pdf',
          description: 'Insert interactive fillable AcroForm text inputs, checkboxes, dropdowns, or radio fields into a PDF.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              fields: { type: 'array', items: { type: 'object' } },
              outputFileName: { type: 'string' },
            },
            required: ['fileName', 'fields'],
          },
        },
        {
          name: 'qr_seal_pdf',
          description: 'Embed a cryptographic SHA-256 QR verification seal onto a PDF.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              issuer: { type: 'string' },
              position: { type: 'string', enum: ['bottom-right', 'bottom-left', 'top-right', 'top-left'], default: 'bottom-right' },
              pageScope: { type: 'string', enum: ['first', 'last', 'all'], default: 'last' },
            },
            required: ['fileName'],
          },
        },
        {
          name: 'qr_verify_pdf',
          description: 'Verify a sealed PDF against the cryptographic SHA-256 verification registry.',
          inputSchema: {
            type: 'object',
            properties: { fileName: { type: 'string' } },
            required: ['fileName'],
          },
        },
        {
          name: 'redline_diff',
          description: 'Compare two PDF versions with word-level insertions and deletions and generate a redline PDF.',
          inputSchema: {
            type: 'object',
            properties: {
              baselineFileName: { type: 'string' },
              revisedFileName: { type: 'string' },
              outputFileName: { type: 'string' },
            },
            required: ['baselineFileName', 'revisedFileName'],
          },
        },
        {
          name: 'normalize_bleed_pdf',
          description: 'Normalize mixed PDF page sizes to uniform paper dimensions, margins, and optional crop/bleed marks.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              targetSize: { type: 'string', enum: ['A4', 'Letter', 'Legal', 'A3', 'A5'], default: 'A4' },
              bleedMm: { type: 'number', default: 3 },
              drawCropMarks: { type: 'boolean', default: true },
            },
            required: ['fileName'],
          },
        },
        {
          name: 'run_batch_recipe',
          description: 'Queue a multi-step batch pipeline recipe across multiple PDFs in the background.',
          inputSchema: {
            type: 'object',
            properties: {
              recipeId: { type: 'string' },
              recipeName: { type: 'string' },
              targetFiles: { type: 'array', items: { type: 'string' } },
              steps: { type: 'array', items: { type: 'object' } },
            },
            required: ['targetFiles'],
          },
        },
        {
          name: 'mail_merge_pdf',
          description: 'Bind CSV or JSON dataset records to an HTML {{variable}} template to generate a combined PDF or individual record PDFs.',
          inputSchema: {
            type: 'object',
            properties: {
              htmlTemplate: { type: 'string' },
              dataset: { type: 'string', description: 'Raw CSV or JSON array string of records.' },
              records: { type: 'array', items: { type: 'object' } },
              format: { type: 'string', enum: ['auto', 'csv', 'json'], default: 'auto' },
              outputMode: { type: 'string', enum: ['combined', 'individual'], default: 'combined' },
              filenamePattern: { type: 'string', default: '{title}_{record_id}_{date}' },
              title: { type: 'string' },
            },
            required: ['htmlTemplate'],
          },
        },
        {
          name: 'extract_tables_invoice',
          description: 'Extract coordinate-aligned tabular grids (CSV/Markdown/JSON) and invoice summary metadata (total, tax, invoice #, dates) from a PDF.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              pages: { type: 'array', items: { type: 'integer' } },
            },
            required: ['fileName'],
          },
        },
        {
          name: 'encrypt_pdf',
          description: 'Encrypt a PDF with user/owner passwords and enforce printing, copying, modification, and annotation permissions.',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              userPassword: { type: 'string' },
              ownerPassword: { type: 'string' },
              allowPrint: { type: 'boolean', default: true },
              allowCopy: { type: 'boolean', default: false },
              allowModify: { type: 'boolean', default: false },
              allowAnnotations: { type: 'boolean', default: false },
              outputFileName: { type: 'string' },
            },
            required: ['fileName', 'ownerPassword'],
          },
        },
        {
          name: 'preflight_pdf',
          description: 'Run a print preflight check on a PDF inspecting embedded vs unembedded fonts, effective image DPI, bleed/trim boxes, color spaces, and compression savings estimates.',
          inputSchema: {
            type: 'object',
            properties: { fileName: { type: 'string' } },
            required: ['fileName'],
          },
        },
        {
          name: 'list_pdf_attachments',
          description: 'List embedded /EmbeddedFiles attachments bundled inside a PDF.',
          inputSchema: {
            type: 'object',
            properties: { fileName: { type: 'string' } },
            required: ['fileName'],
          },
        },
        {
          name: 'attach_files_pdf',
          description: 'Embed arbitrary files (CSV, JSON, HTML, PNG, TXT as base64) inside a PDF container (/EmbeddedFiles).',
          inputSchema: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              attachments: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    mimeType: { type: 'string' },
                    description: { type: 'string' },
                    base64Content: { type: 'string' },
                  },
                  required: ['name', 'base64Content'],
                },
              },
              outputFileName: { type: 'string' },
            },
            required: ['fileName', 'attachments'],
          },
        },
        {
          name: 'generate_booklet_cover',
          description: 'Compute exact spine width from interior page count & paper stock caliper and generate a print-ready wrap-around cover PDF.',
          inputSchema: {
            type: 'object',
            properties: {
              trimWidthMm: { type: 'number', default: 148 },
              trimHeightMm: { type: 'number', default: 210 },
              pageCount: { type: 'integer', default: 80 },
              paperStockId: { type: 'string', default: '100-uncoated' },
              bleedMm: { type: 'number', default: 3 },
              bindingType: { type: 'string', enum: ['perfect-bound', 'saddle-stitch'], default: 'perfect-bound' },
              title: { type: 'string' },
              subtitle: { type: 'string' },
              author: { type: 'string' },
              spineText: { type: 'string' },
              accentColor: { type: 'string' },
              includeGuides: { type: 'boolean', default: true },
            },
              required: ['trimWidthMm', 'trimHeightMm', 'pageCount'],
            },
          },
          {
            name: 'convert_markdown',
            description: 'Convert Markdown/MDX with YAML frontmatter, GFM tables, Mermaid diagrams, and KaTeX math into a styled PDF.',
            inputSchema: {
              type: 'object',
              properties: {
                markdown: { type: 'string' },
                theme: { type: 'string', enum: ['editorial', 'technical', 'executive'], default: 'technical' },
                pageSize: { type: 'string', default: 'A4' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
                webhookUrl: { type: 'string' },
              },
              required: ['markdown'],
            },
          },
          {
            name: 'unlock_pdf',
            description: 'Decrypt a password-protected PDF using user or owner credentials into an unlocked versioned PDF.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                password: { type: 'string' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName', 'password'],
            },
          },
          {
            name: 'convert_color_pdf',
            description: 'Convert PDF color space to prepress DeviceCMYK or DeviceGray.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                colorProfile: { type: 'string', enum: ['cmyk', 'gray'], default: 'cmyk' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'fill_acroform_pdf',
            description: 'Populate existing fillable AcroForm fields in a PDF and optionally flatten them permanently.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                values: { type: 'object', additionalProperties: true },
                flatten: { type: 'boolean', default: false },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName', 'values'],
            },
          },
          {
            name: 'ocr_pdf',
            description: 'Run local OCR over scanned PDF pages and overlay an invisible searchable vector text layer.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                language: { type: 'string', default: 'eng' },
                pages: { type: 'array', items: { type: 'integer' } },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
                webhookUrl: { type: 'string' },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'facturx_invoice_pdf',
            description: 'Generate an EN16931 / BASIC Factur-X (ZUGFeRD) invoice PDF with embedded factur-x.xml and XMP metadata.',
            inputSchema: {
              type: 'object',
              properties: {
                existingPdfFileName: { type: 'string' },
                invoiceNumber: { type: 'string' },
                issueDate: { type: 'string' },
                dueDate: { type: 'string' },
                currency: { type: 'string', default: 'EUR' },
                profile: { type: 'string', enum: ['EN16931', 'BASIC'], default: 'EN16931' },
                sellerName: { type: 'string' },
                sellerVatId: { type: 'string' },
                sellerAddress: { type: 'string' },
                buyerName: { type: 'string' },
                buyerAddress: { type: 'string' },
                lineItems: { type: 'array', items: { type: 'object' } },
                notes: { type: 'string' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
                webhookUrl: { type: 'string' },
              },
              required: ['invoiceNumber', 'sellerName', 'buyerName', 'lineItems'],
            },
          },
          {
            name: 'detect_clean_pages',
            description: 'Analyze PDF pages for near-blank or duplicate frames and optionally remove selected pages into a clean PDF.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                action: { type: 'string', enum: ['detect', 'clean'], default: 'detect' },
                pagesToRemove: { type: 'array', items: { type: 'integer' } },
                blankInkThresholdPct: { type: 'number', default: 0.35 },
                duplicateSimilarityPct: { type: 'number', default: 97 },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'organize_pdf_pages',
            description: 'Reorder, duplicate, delete, or rotate individual PDF pages in one multi-page operation.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                items: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      sourcePage: { type: 'integer' },
                      rotationDelta: { type: 'number', default: 0 },
                    },
                    required: ['sourcePage'],
                  },
                },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName', 'items'],
            },
          },
          {
            name: 'create_signed_link',
            description: 'Mint a time-limited HMAC-signed output download URL for a generated PDF without exposing Bearer tokens.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                ttlSeconds: { type: 'integer', default: 3600 },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'tile_poster_pdf',
            description: 'Slice a large-format PDF across a 2x2, 3x3, or 4x4 grid of standard A4/Letter/A3 sheets with overlap margins and cut/glue registration marks.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                grid: { type: 'string', enum: ['2x2', '3x3', '4x4'], default: '2x2' },
                targetSheet: { type: 'string', enum: ['A4', 'Letter', 'A3'], default: 'A4' },
                orientation: { type: 'string', enum: ['portrait', 'landscape'], default: 'portrait' },
                overlapMm: { type: 'number', default: 10 },
                includeCutMarks: { type: 'boolean', default: true },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'sign_certificate_pdf',
            description: 'Sign a PDF with an X.509 RSA-SHA256 cryptographic certificate, embed a visible cryptographic seal widget, and attach the verifiable signature bundle.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                signerName: { type: 'string' },
                organization: { type: 'string' },
                email: { type: 'string' },
                reason: { type: 'string' },
                location: { type: 'string' },
                pageNumber: { type: 'integer' },
                position: { type: 'string', enum: ['bottom-right', 'bottom-left', 'top-right', 'top-left'], default: 'bottom-right' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName', 'signerName'],
            },
          },
          {
            name: 'verify_certificate_pdf',
            description: 'Verify an X.509 RSA-SHA256 cryptographic signature seal on a PDF and detect any post-signing tampering.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'remediate_accessibility_pdf',
            description: 'Inspect or remediate PDF accessibility reading order, /Lang, /ViewerPreferences, /MarkInfo, and figure Alt-Text structure metadata.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                action: { type: 'string', enum: ['inspect', 'remediate'], default: 'remediate' },
                title: { type: 'string' },
                language: { type: 'string', default: 'en-US' },
                displayDocTitle: { type: 'boolean', default: true },
                figureAltTexts: { type: 'object', additionalProperties: { type: 'string' } },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'convert_bilingual_contract',
            description: 'Compile and convert a dual-language side-by-side bilingual contract into a synchronized 2-column PDF with clause-aligned page-break guards.',
            inputSchema: {
              type: 'object',
              properties: {
                documentTitle: { type: 'string' },
                subtitle: { type: 'string' },
                leftLanguage: { type: 'string', default: 'English' },
                rightLanguage: { type: 'string', default: 'Deutsch' },
                effectiveDate: { type: 'string' },
                partyA: { type: 'string' },
                partyB: { type: 'string' },
                clauses: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      clauseNumber: { type: 'string' },
                      leftHeading: { type: 'string' },
                      leftBody: { type: 'string' },
                      rightHeading: { type: 'string' },
                      rightBody: { type: 'string' },
                    },
                  },
                },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['documentTitle', 'clauses'],
            },
          },
          {
            name: 'stamp_vector_seal_pdf',
            description: 'Stamp a vector rubber seal (APPROVED, CONFIDENTIAL, RECEIVED, PAID, VOID, FINAL, or CUSTOM) with dynamic variables ({{date}}, {{time}}, {{user}}, {{doc_hash}}) and optional 1D Code128 barcode onto PDF pages.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                stampPreset: { type: 'string', enum: ['APPROVED', 'CONFIDENTIAL', 'RECEIVED', 'PAID', 'VOID', 'FINAL', 'CUSTOM'], default: 'APPROVED' },
                customTitle: { type: 'string' },
                subtitleTemplate: { type: 'string' },
                shape: { type: 'string', enum: ['rounded-rect', 'double-circle', 'banner'], default: 'rounded-rect' },
                color: { type: 'string', enum: ['crimson', 'emerald', 'navy', 'amber', 'slate'], default: 'crimson' },
                pages: { type: 'string', default: 'all' },
                position: { type: 'string', enum: ['top-right', 'top-left', 'bottom-right', 'bottom-left', 'center'], default: 'top-right' },
                rotationDeg: { type: 'number', default: -12 },
                opacity: { type: 'number', default: 0.85 },
                userName: { type: 'string' },
                barcodeValue: { type: 'string' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'update_pdf_links',
            description: 'Inspect external /URI links in a PDF, batch-rewrite URLs or append UTM parameters, and inject clickable rectangle link hotspots onto pages.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                action: { type: 'string', enum: ['inspect', 'update'], default: 'update' },
                findSubstring: { type: 'string' },
                replaceSubstring: { type: 'string' },
                utmSource: { type: 'string' },
                utmMedium: { type: 'string' },
                utmCampaign: { type: 'string' },
                hotspots: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      pageNumber: { type: 'integer' },
                      xNorm: { type: 'number' },
                      yNorm: { type: 'number' },
                      widthNorm: { type: 'number' },
                      heightNorm: { type: 'number' },
                      url: { type: 'string' },
                      label: { type: 'string' },
                    },
                  },
                },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'reflow_pdf_to_html_markdown',
            description: 'Convert an existing PDF back into semantic, reflowed HTML5 and Markdown with reconstructed headings, paragraphs, lists, and tables.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'extract_pdf_structured_json',
            description: 'Extract a deterministic LLM-ready JSON bundle of a PDF including metadata, outline tree, page-by-page text blocks, extracted tables, AcroForm values, links, attachments, and optional schema-guided responseSchema field extraction.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                responseSchema: {
                  type: 'object',
                  description: 'Optional schema definition (e.g. { invoiceNumber: "string", totalAmount: "number", emails: "array" }) to extract targeted structured fields.',
                  additionalProperties: true,
                },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'run_agent_workflow_chain',
            description: 'Execute a sequential multi-step chain of Studio PDF tools in a single atomic call, automatically piping each step output fileName into the next step.',
            inputSchema: {
              type: 'object',
              properties: {
                steps: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      tool: { type: 'string' },
                      args: { type: 'object', additionalProperties: true },
                    },
                    required: ['tool'],
                  },
                },
                webhookUrl: { type: 'string' },
                idempotencyKey: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['steps'],
            },
          },
          {
            name: 'impose_booklet_nup_pdf',
            description: 'Impose a PDF into 2-up, 4-up, or printer saddle-stitch booklet signatures with fold marks and creep margin spacing.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                mode: { type: 'string', enum: ['2-up', '4-up', 'saddle-stitch'], default: '2-up' },
                sheetSize: { type: 'string', enum: ['A4-landscape', 'A3-landscape', 'Letter-landscape', 'A4-portrait', 'Letter-portrait'], default: 'A4-landscape' },
                marginPt: { type: 'number', default: 18 },
                gutterPt: { type: 'number', default: 16 },
                drawFoldMarks: { type: 'boolean', default: true },
                drawPageBorders: { type: 'boolean', default: true },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'scan_and_redact_pii_pdf',
            description: 'Scan a PDF for PII/secrets (emails, phones, credit cards, IBANs, SSNs, API keys), optionally redact them, and append an official Cryptographic Redaction Certificate page.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                categories: { type: 'array', items: { type: 'string', enum: ['email', 'phone', 'credit_card', 'iban', 'ssn', 'api_key'] } },
                operatorName: { type: 'string' },
                redactionReason: { type: 'string' },
                applyRedactions: { type: 'boolean', default: true },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'mail_merge_template_pdf',
            description: 'Merge CSV or JSON datasets into HTML or Markdown {{variable}} templates to produce a combined PDF, individual PDFs, or a .zip bundle.',
            inputSchema: {
              type: 'object',
              properties: {
                templateHtml: { type: 'string' },
                templateMarkdown: { type: 'string' },
                datasetText: { type: 'string' },
                datasetFormat: { type: 'string', enum: ['auto', 'csv', 'json'], default: 'auto' },
                outputMode: { type: 'string', enum: ['combined', 'individual', 'zip'], default: 'combined' },
                filenamePattern: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['datasetText'],
            },
          },
          {
            name: 'convert_slide_deck_pdf',
            description: 'Compile Markdown slides separated by --- into a widescreen 16:9 or 4:3 presentation PDF with themed styling and optional speaker note sheets.',
            inputSchema: {
              type: 'object',
              properties: {
                deckTitle: { type: 'string' },
                markdownSlides: { type: 'string' },
                aspectRatio: { type: 'string', enum: ['16:9', '4:3'], default: '16:9' },
                theme: { type: 'string', enum: ['executive-dark', 'swiss-clean', 'cobalt-keynote', 'paper-editorial'], default: 'executive-dark' },
                showSlideNumbers: { type: 'boolean', default: true },
                showProgressBar: { type: 'boolean', default: true },
                includeSpeakerNotes: { type: 'boolean', default: false },
                footerBrand: { type: 'string' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['markdownSlides'],
            },
          },
          {
            name: 'package_pdf_portfolio',
            description: 'Package multiple PDFs and source attachments into a unified PDF Portfolio container with an Attachment Index Cover Sheet and SHA-256 manifest.',
            inputSchema: {
              type: 'object',
              properties: {
                portfolioTitle: { type: 'string' },
                description: { type: 'string' },
                pdfFileNames: { type: 'array', items: { type: 'string' } },
                extraAttachments: { type: 'array', items: { type: 'object' } },
                includeIndexCover: { type: 'boolean', default: true },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['pdfFileNames'],
            },
          },
          {
            name: 'stamp_exhibit_tabs_pdf',
            description: 'Stamp color-coded legal exhibit right-margin tab dividers and prepend a clickable Court Appendix & Exhibit Index page.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                exhibits: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      label: { type: 'string' },
                      title: { type: 'string' },
                      startPage: { type: 'integer' },
                      endPage: { type: 'integer' },
                      color: { type: 'string' },
                    },
                    required: ['label', 'startPage'],
                  },
                },
                prependExhibitIndex: { type: 'boolean', default: true },
                caseCaption: { type: 'string' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName', 'exhibits'],
            },
          },
          {
            name: 'design_acroform_fields_pdf',
            description: 'Place interactive fillable AcroForm TextFields, CheckBoxes, and Dropdowns at explicit PDF coordinates.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                fields: { type: 'array', items: { type: 'object' } },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName', 'fields'],
            },
          },
          {
            name: 'inject_clickable_toc_pdf',
            description: 'Prepend a formatted clickable Table of Contents page with GoTo link annotations and synchronize /Outlines PDF bookmarks.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                tocTitle: { type: 'string', default: 'Table of Contents' },
                entries: { type: 'array', items: { type: 'object' } },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'get_linux_runtime_telemetry',
            description: 'Inspect Linux /proc/meminfo, /proc/loadavg, /dev/shm tmpfs scratch status, and pre-warmed Chromium pool metrics.',
            inputSchema: { type: 'object', properties: {} },
          },
          {
            name: 'discover_linux_system_fonts',
            description: 'Discover installed Linux system font families via fc-list and /usr/share/fonts.',
            inputSchema: {
              type: 'object',
              properties: {
                refresh: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'stamp_bates_numbering_pdf',
            description: 'Consolidate one or more PDFs and stamp sequential legal discovery Bates numbers (e.g. ACME-000101) with embedded bates-manifest.json.',
            inputSchema: {
              type: 'object',
              properties: {
                fileNames: { type: 'array', items: { type: 'string' } },
                prefix: { type: 'string', default: 'DISC-' },
                suffix: { type: 'string' },
                startNumber: { type: 'integer', default: 1 },
                digits: { type: 'integer', default: 6 },
                position: { type: 'string', enum: ['bottom-right', 'bottom-left', 'top-right', 'top-left'], default: 'bottom-right' },
                confidentialityLabel: { type: 'string' },
                includeDate: { type: 'boolean', default: false },
                colorHex: { type: 'string' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileNames', 'prefix'],
            },
          },
          {
            name: 'build_executive_cover_and_slipsheets_pdf',
            description: 'Prepend a branded Executive Cover Page and insert section slip-sheet divider pages prior to target source pages.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                cover: { type: 'object' },
                slipSheets: { type: 'array', items: { type: 'object' } },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'normalize_pdf_page_geometry',
            description: 'Normalize heterogeneous PDF page sizes to uniform MediaBox/CropBox/BleedBox/TrimBox dimensions with optional crop/trim marks.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                targetSize: { type: 'string', enum: ['A4', 'Letter', 'Legal', 'A3'], default: 'A4' },
                orientation: { type: 'string', enum: ['portrait', 'landscape', 'auto'], default: 'portrait' },
                fitMode: { type: 'string', enum: ['contain', 'cover', 'center-100'], default: 'contain' },
                cropMarginPt: { type: 'object' },
                bleedPt: { type: 'number', default: 8.5 },
                drawTrimBoxMarks: { type: 'boolean', default: true },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'generate_redline_comparison_pdf',
            description: 'Compare baseline and revised PDFs page-by-page and render an Executive Change-Summary & Visual Redline Report PDF.',
            inputSchema: {
              type: 'object',
              properties: {
                baseFileName: { type: 'string' },
                revisedFileName: { type: 'string' },
                reportTitle: { type: 'string' },
                granularity: { type: 'string', enum: ['line', 'word'], default: 'word' },
                includeUnchangedPages: { type: 'boolean', default: false },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['baseFileName', 'revisedFileName'],
            },
          },
          {
            name: 'sign_inspect_x509_pdf',
            description: 'Sign a PDF with a deterministic X.509 certificate seal (visual stamp + /SigFlags digest dictionary) or inspect/verify an existing signature for tampering.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                action: { type: 'string', enum: ['sign', 'inspect', 'verify'], default: 'sign' },
                signerName: { type: 'string' },
                signerEmail: { type: 'string' },
                organization: { type: 'string' },
                keyAlgorithm: { type: 'string', enum: ['RSA-2048', 'ECDSA-P256'], default: 'RSA-2048' },
                reason: { type: 'string' },
                location: { type: 'string' },
                contactInfo: { type: 'string' },
                pageNumber: { type: 'integer' },
                widgetBounds: { type: 'object' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'compile_contract_clause_matrix_pdf',
            description: 'Compile a modular commercial contract with posture-aware risk scoring and an Executive Risk Matrix cover into a print-ready PDF.',
            inputSchema: {
              type: 'object',
              properties: {
                contractTitle: { type: 'string' },
                partyA: { type: 'string' },
                partyB: { type: 'string' },
                effectiveDate: { type: 'string' },
                governingJurisdiction: { type: 'string' },
                selectedClauses: { type: 'array', items: { type: 'object' } },
                includeRiskMatrixCover: { type: 'boolean', default: true },
                outputFileName: { type: 'string' },
                previewOnly: { type: 'boolean', default: false },
                dryRun: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'compile_scientific_formula_sheet_pdf',
            description: 'Compile a multi-column STEM formula sheet (curated equations, CODATA constants table, parametric SVG plot) into a print-ready PDF.',
            inputSchema: {
              type: 'object',
              properties: {
                sheetTitle: { type: 'string' },
                courseCode: { type: 'string' },
                author: { type: 'string' },
                columns: { type: 'integer', enum: [2, 3], default: 2 },
                domains: { type: 'array', items: { type: 'object' } },
                customFormulas: { type: 'array', items: { type: 'object' } },
                plotType: { type: 'string', enum: ['gaussian-distribution', 'damped-oscillator', 'fourier-square-wave', 'vector-field-grid'], default: 'gaussian-distribution' },
                includeConstantsTable: { type: 'boolean', default: true },
                outputFileName: { type: 'string' },
                previewOnly: { type: 'boolean', default: false },
                dryRun: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'package_pdfa3_efiling_hybrid_pdf',
            description: 'Package a PDF/A-3u hybrid archive embedding UBL 2.1 XML and JSON e-filing payloads as associated file streams with XMP conformance metadata.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                documentType: { type: 'string', enum: ['tax-efiling', 'ubl-invoice', 'regulatory-filing', 'customs-manifest'], default: 'ubl-invoice' },
                issuerName: { type: 'string' },
                issuerTaxId: { type: 'string' },
                recipientName: { type: 'string' },
                filingReference: { type: 'string' },
                lineItems: { type: 'array', items: { type: 'object' } },
                currency: { type: 'string' },
                customJsonPayload: { type: 'object' },
                outputFileName: { type: 'string' },
                previewOnly: { type: 'boolean', default: false },
                dryRun: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'typeset_bidirectional_multilingual_pdf',
            description: 'Typeset mixed LTR/RTL (Arabic/Hebrew) and CJK paragraphs with bidi isolation, ruby furigana annotations, parallel bilingual columns, and vertical-rl writing mode into a print-ready PDF.',
            inputSchema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                primaryScript: { type: 'string', enum: ['mixed-bidi', 'arabic-rtl', 'hebrew-rtl', 'japanese-cjk', 'simplified-chinese'], default: 'mixed-bidi' },
                writingMode: { type: 'string', enum: ['horizontal-tb', 'vertical-rl'], default: 'horizontal-tb' },
                blocks: { type: 'array', items: { type: 'object' } },
                enableRubyAnnotations: { type: 'boolean', default: true },
                parallelColumns: { type: 'boolean', default: false },
                outputFileName: { type: 'string' },
                previewOnly: { type: 'boolean', default: false },
                dryRun: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'impose_presentation_speaker_handout_pdf',
            description: 'Impose a slide deck with speaker notes into 3-up ruled audience notes, 2-up speaker script, or 4-up compact grid handout sheets.',
            inputSchema: {
              type: 'object',
              properties: {
                html: { type: 'string' },
                slidesText: { type: 'string' },
                deckTitle: { type: 'string' },
                presenterName: { type: 'string' },
                layoutMode: { type: 'string', enum: ['3-up-ruled-notes', '2-up-speaker-script', '4-up-compact-grid'], default: '3-up-ruled-notes' },
                noteLinesCount: { type: 'number', default: 8 },
                includeActionCheckboxes: { type: 'boolean', default: true },
                outputFileName: { type: 'string' },
                previewOnly: { type: 'boolean', default: false },
                dryRun: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'stamp_geospatial_map_grid_pdf',
            description: 'Generate a cartographic UTM/Lat-Lon graticule sheet with north arrow and graphic scale bar, optionally stamping it onto an existing site-plan PDF.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                datum: { type: 'string', enum: ['WGS84', 'NAD83', 'ETRS89', 'OSGB36'], default: 'WGS84' },
                projection: { type: 'string', enum: ['UTM-Zone-30N', 'Web-Mercator-EPSG3857', 'Geographic-LatLon'], default: 'Geographic-LatLon' },
                scaleRatio: { type: 'string', enum: ['1:500', '1:1000', '1:2500', '1:10000', '1:50000'], default: '1:1000' },
                originLat: { type: 'number' },
                originLon: { type: 'number' },
                magneticDeclinationDeg: { type: 'number', default: 0 },
                gridSpacingMm: { type: 'number', default: 20 },
                siteTitle: { type: 'string' },
                outputFileName: { type: 'string' },
                stampPdf: { type: 'boolean', default: true },
                previewOnly: { type: 'boolean', default: false },
                dryRun: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'bulk_regex_replace_document',
            description: 'Execute ordered multi-rule regex find-and-replace across an HTML document with capture-group substitution, per-rule match counts, before/after snippets, and optional PDF compilation.',
            inputSchema: {
              type: 'object',
              properties: {
                content: { type: 'string' },
                rules: { type: 'array', items: { type: 'object' } },
                preset: { type: 'string', enum: ['redact-emails-phones', 'normalize-dates-iso', 'upgrade-legacy-tags', 'custom'], default: 'custom' },
                renderPdf: { type: 'boolean', default: false },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'extract_pdf_tables_structured',
            description: 'Extract structured tables from HTML markup or PDF page text into JSON records, RFC-4180 CSV, Markdown tables, and numeric column statistics (sum/avg/min/max).',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                html: { type: 'string' },
                outputFormat: { type: 'string', enum: ['all', 'json', 'csv', 'markdown'], default: 'all' },
                detectNumericStats: { type: 'boolean', default: true },
                dryRun: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'remediate_document_accessibility_tags',
            description: 'Auto-remediate HTML for WCAG 2.2 AA & PDF/UA-2: infer img alt text, inject svg ARIA roles, convert headerless table rows to th scope=col, normalize heading hierarchy, ensure html lang + title, with before/after scores and optional tagged PDF compile.',
            inputSchema: {
              type: 'object',
              properties: {
                html: { type: 'string' },
                defaultLanguage: { type: 'string', enum: ['en', 'de', 'fr', 'ja', 'ar'], default: 'en' },
                documentTitle: { type: 'string' },
                autoFixHeadingHierarchy: { type: 'boolean', default: true },
                autoTagTables: { type: 'boolean', default: true },
                renderPdf: { type: 'boolean', default: false },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'analyze_icc_gamut_warnings',
            description: 'Analyze document sRGB colors against a press ICC profile: RGB-to-CMYK with profile ink curves, round-trip Delta-E gamut shift, TAC overflow flags, press-safe hex replacements, and remediated HTML/CSS.',
            inputSchema: {
              type: 'object',
              properties: {
                html: { type: 'string' },
                css: { type: 'string' },
                iccProfile: { type: 'string', enum: ['FOGRA39-Coated', 'SWOP-v2-Coated', 'GRACoL-2013', 'FOGRA29-Uncoated'], default: 'FOGRA39-Coated' },
                maxTacPercent: { type: 'number', default: 300 },
                autoReplaceOutOfGamut: { type: 'boolean', default: true },
                dryRun: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'verify_pdf_merkle_page_tree',
            description: 'Build a per-page SHA-256 Merkle tree for a PDF (or HTML sections): leaf hashes, binary tree levels, master root hex, and single-page sibling inclusion proofs verified without exposing other pages.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                html: { type: 'string' },
                verifyPageNumber: { type: 'number', default: 1 },
                pageNumber: { type: 'number' },
                dryRun: { type: 'boolean', default: false },
              },
            },
          },
          {
            name: 'run_linux_pdf_accelerator',
            description: 'Accelerate PDF linearization, fast text extraction, or inspection using native Linux poppler-utils/qpdf/gs binaries with transparent JS fallback.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                operation: { type: 'string', enum: ['linearize', 'extract-text', 'inspect-info'], default: 'linearize' },
                outputFileName: { type: 'string' },
              },
              required: ['fileName', 'operation'],
            },
          },
          {
            name: 'register_custom_linux_font',
            description: 'Hot-load a base64-encoded .ttf/.otf/.woff2 font into /dev/shm/html2pdf-fonts with fontconfig and inline @font-face support.',
            inputSchema: {
              type: 'object',
              properties: {
                familyName: { type: 'string' },
                fileName: { type: 'string' },
                base64Data: { type: 'string' },
              },
              required: ['familyName', 'fileName', 'base64Data'],
            },
          },
          {
            name: 'execute_agent_batch',
            description: 'Multiplex multiple Studio PDF tool calls in parallel or sequential batch mode with per-item timing and error isolation.',
            inputSchema: {
              type: 'object',
              properties: {
                requests: { type: 'array', items: { type: 'object' } },
                mode: { type: 'string', enum: ['parallel', 'sequential'], default: 'parallel' },
                continueOnError: { type: 'boolean', default: true },
                maxConcurrency: { type: 'integer', default: 3 },
              },
              required: ['requests'],
            },
          },
          {
            name: 'get_async_agent_job_status',
            description: 'Inspect status, completion payload, and signed webhook delivery history for an asynchronous agent job.',
            inputSchema: {
              type: 'object',
              properties: {
                jobId: { type: 'string' },
              },
              required: ['jobId'],
            },
          },
          {
            name: 'export_sdk_tool_schemas',
            description: 'Export Studio tool definitions formatted for OpenAI function calling, Anthropic tool use, Gemini FunctionDeclarations, or MCP.',
            inputSchema: {
              type: 'object',
              properties: {
                format: { type: 'string', enum: ['openai', 'anthropic', 'gemini', 'mcp'], default: 'openai' },
                category: { type: 'string' },
              },
            },
          },
          {
            name: 'assert_pdf_contract',
            description: 'Run deterministic regression assertions (page count, max file size, required/forbidden phrases, regex, zero PII, signature) against a generated PDF.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                minPages: { type: 'integer' },
                maxPages: { type: 'integer' },
                exactPages: { type: 'integer' },
                maxFileSizeKb: { type: 'number' },
                mustContainText: { type: 'array', items: { type: 'string' } },
                mustNotContainText: { type: 'array', items: { type: 'string' } },
                mustMatchRegex: { type: 'array', items: { type: 'string' } },
                requireZeroPii: { type: 'boolean', default: false },
                requireDigitalSignature: { type: 'boolean', default: false },
                requiredMetadataTitle: { type: 'string' },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'stamp_guilloche_security_pattern_pdf',
            description: 'Draw mathematical spirograph/wave-lattice vector guilloche security patterns and microtext directly onto PDF pages.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                style: { type: 'string', enum: ['rosette', 'wave-lattice', 'diploma-seal'], default: 'rosette' },
                primaryColor: { type: 'string', default: '#1D4ED8' },
                secondaryColor: { type: 'string', default: '#0F766E' },
                lineCount: { type: 'integer', default: 28 },
                opacity: { type: 'number', default: 0.28 },
                placement: { type: 'string', enum: ['center-rosette', 'header-footer-band', 'full-page-lattice'], default: 'center-rosette' },
                microtext: { type: 'string' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName'],
            },
          },
          {
            name: 'generate_print_chart_svg',
            description: 'Compile crisp print-safe vector SVG charts (donut, stacked-bar, multi-line, kpi-strip) with tabular labels.',
            inputSchema: {
              type: 'object',
              properties: {
                chartType: { type: 'string', enum: ['donut', 'stacked-bar', 'multi-line', 'kpi-strip'], default: 'donut' },
                title: { type: 'string' },
                subtitle: { type: 'string' },
                palette: { type: 'string', enum: ['executive-blue', 'emerald-slate', 'crimson-editorial', 'monochrome-ink'], default: 'executive-blue' },
                data: { type: 'array', items: { type: 'object' } },
              },
              required: ['chartType', 'title', 'data'],
            },
          },
          {
            name: 'stamp_vector_callouts_pdf',
            description: 'Overlay numbered vector callout badges, leader lines, arrowheads, and optional BOM legend box onto PDF pages.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                callouts: { type: 'array', items: { type: 'object' } },
                appendLegendTable: { type: 'boolean', default: true },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName', 'callouts'],
            },
          },
          {
            name: 'stamp_vector_border_frame_pdf',
            description: 'Stamp vector legal borders, architectural title blocks, ornate certificate corners, or Swiss grid frames onto PDF pages.',
            inputSchema: {
              type: 'object',
              properties: {
                fileName: { type: 'string' },
                frameStyle: { type: 'string', enum: ['double-legal-rule', 'architectural-title-block', 'diploma-ornate-corner', 'swiss-grid-frame'], default: 'double-legal-rule' },
                colorHex: { type: 'string', default: '#0F172A' },
                insetPt: { type: 'number', default: 24 },
                strokeWidthPt: { type: 'number', default: 1.5 },
                titleBlockMeta: { type: 'object' },
                pageRange: { type: 'string' },
                outputFileName: { type: 'string' },
                dryRun: { type: 'boolean', default: false },
              },
              required: ['fileName', 'frameStyle'],
            },
          },
          ...([
            'stamp_provenance_watermark_pdf',
            'prepend_executive_briefing_pdf',
            'compile_academic_citations_pdf',
            'build_pdf_bookmarks_and_destinations',
            'get_linux_psi_pressure',
            'configure_linux_cpu_affinity',
            'configure_linux_process_priority',
            'manage_linux_tmpfs_asset_cache',
            'run_linux_fd_watchdog',
            'inspect_pdf_images_linux',
            'switch_linux_chromium_profile',
            'summarize_pdf_for_llm',
            'patch_and_render_document',
            'route_agent_intent',
            'validate_and_coerce_tool_params',
            'manage_agent_resource_lock',
            'replay_agent_execution_trace',
            'configure_agent_circuit_breaker',
            'stream_pdf_pages_ndjson',
            'get_agent_telemetry_leaderboard',
            'enforce_agent_json_grammar',
            'critique_pdf_page_layout_vision',
            'manage_agent_style_memory',
            'subscribe_agent_sse_progress',
            'generate_blueprint_grid',
            'generate_advanced_svg_chart',
            'generate_branded_verification_badge',
            'audit_cmyk_ink_density',
            'generate_vector_divider_ornament',
          ] as const).map((toolName) => ({
            name: toolName,
            description: TOOL_SPEC_OVERRIDES[toolName]?.description || `HTML2PDF Studio tool: ${toolName}`,
            inputSchema: TOOL_SPEC_OVERRIDES[toolName]?.parameters || { type: 'object', properties: {} },
          })),
        ],
      };
    });

  // 2. Tool Invocation with Governance Auth Check & Activity Logging
  server.setRequestHandler(CallToolRequestSchema, async (request): Promise<CallToolResult> => {
    const { name, arguments: args = {} } = request.params;
    const startMs = Date.now();
    const requiredScope = inferRequiredScopeForMcpTool(name);

    // Check bearer auth if token supplied OR strict mode active
    let activeKey = authCtx.key;
    try {
      const settings = await getAgentGovernanceSettings();
      if (authCtx.rawToken) {
        const check = await verifyAgentToken(authCtx.rawToken, requiredScope, name);
        if (!check.authenticated || !check.authorized) {
          await recordAgentActivity({
            transport: 'mcp',
            method: 'tools/call',
            routeOrTool: name,
            keyId: check.key?.id ?? null,
            keyLabel: check.key?.label ?? 'Invalid MCP Token',
            scopes: check.key?.scopes ?? [],
            status: 'denied',
            statusCode: check.authenticated ? 403 : 401,
            durationMs: Date.now() - startMs,
            summary: check.reason,
          }).catch(() => {});
          return { isError: true, content: [{ type: 'text', text: check.reason || 'Unauthorized MCP token' }] };
        }
        activeKey = check.key;
      } else if (settings.requireKeyForExternalAgents && !activeKey) {
        await recordAgentActivity({
          transport: 'mcp',
          method: 'tools/call',
          routeOrTool: name,
          keyId: null,
          keyLabel: 'Unauthenticated MCP Client',
          scopes: [],
          status: 'denied',
          statusCode: 401,
          durationMs: Date.now() - startMs,
          summary: 'Blocked by Strict Agent Auth Lock (missing Bearer token)',
        }).catch(() => {});
        return {
          isError: true,
          content: [{ type: 'text', text: 'Strict Agent Auth Lock is enabled. Pass an Authorization Bearer key.' }],
        };
      }
    } catch {
      // keep non-fatal if governance store not readable
    }

    const rawArgs = (args || {}) as any;
    const specForCoercion = TOOL_SPEC_OVERRIDES[name];
    const coercedCheck = validateAndCoerceAgentParams(name, rawArgs, specForCoercion as any);
    const a: any = coercedCheck.coercedParams;

    if (typeof a?.idempotencyKey === 'string' && a.idempotencyKey.trim()) {
      const cached = await lookupIdempotentResponse(a.idempotencyKey.trim(), `mcp:${name}`, a);
      if (cached) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { ...cached.responseBody, idempotentReplayed: true, idempotencyKey: a.idempotencyKey.trim() },
                null,
                2
              ),
            },
          ],
        };
      }
    }

    const logSuccess = async (payload: any, outputFile?: string): Promise<CallToolResult> => {
      const dur = Math.max(1, Date.now() - startMs);
      if (typeof a?.idempotencyKey === 'string' && a.idempotencyKey.trim()) {
        saveIdempotentResponse(a.idempotencyKey.trim(), `mcp:${name}`, a, 200, payload).catch(() => {});
      }
      if (a?.webhookUrl && typeof a.webhookUrl === 'string') {
        dispatchSignedWebhook(a.webhookUrl, `mcp.${name}.completed`, {
          tool: name,
          fileName: outputFile,
          result: payload,
        }).catch(() => {});
      }
      await recordAgentActivity({
        transport: 'mcp',
        method: 'tools/call',
        routeOrTool: name,
        keyId: activeKey?.id ?? null,
        keyLabel: activeKey?.label ?? 'MCP Client',
        scopes: activeKey?.scopes ?? [requiredScope],
        status: 'ok',
        statusCode: 200,
        durationMs: dur,
        outputFile,
      }).catch(() => {});
      recordAgentExecutionTrace({
        transport: 'mcp',
        toolOrEndpoint: name,
        args: a,
        coercionsApplied: coercedCheck.transformations.length,
        status: 'ok',
        durationMs: dur,
        outputFile,
        summary: `MCP ${name} succeeded (${coercedCheck.transformations.length} coercions)`,
      }).catch(() => {});
      const tokensSaved =
        name === 'summarize_pdf_for_llm' && typeof payload?.rawChars === 'number'
          ? Math.max(0, Math.round(payload.rawChars / 4) - (payload.estimatedTokens || 0))
          : 0;
      recordAgentToolMetric(name, dur, true, tokensSaved).catch(() => {});
      return {
        content: [{ type: 'text', text: typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2) }],
      };
    };

    try {
      if (a.dryRun === true) {
        const len = String(a.html || a.markdown || '').length;
        const estimatedPages = len > 0 ? Math.max(1, Math.ceil(len / 4200)) : 1;
        const estimatedBytes = len > 0 ? Math.max(12000, Math.round(len * 1.85 + 14000)) : 24576;
        return logSuccess({
          dryRun: true,
          valid: true,
          authorized: true,
          tool: name,
          requiredScope,
          estimatedPages,
          estimatedBytes,
          warnings: [],
        });
      }

      if (name === 'html_to_pdf' || name === 'print_to_pdf') {
        const mode = name === 'print_to_pdf' ? 'print' : 'convert';
        if (!a.html && !a.filePath && !a.url) {
          throw new Error('Validation Error: At least one of "html", "filePath", or "url" must be provided.');
        }
        const options: ConvertOptions = {
          pageSize: a.pageSize || 'A4',
          orientation: a.orientation || 'portrait',
          pageRotation: [0, 90, 180, 270].includes(Number(a.pageRotation)) ? (Number(a.pageRotation) as any) : 0,
          margins: a.margins,
          scale: typeof a.scale === 'number' ? a.scale : 1.0,
          background: a.background !== false,
          displayHeaderFooter: a.displayHeaderFooter,
          headerTemplate: a.headerTemplate,
          footerTemplate: a.footerTemplate,
          headerFooterRules: a.headerFooterRules,
          pageRanges: a.pageRanges,
          pageRangeRules: a.pageRangeRules,
          css: a.css,
          watermark: a.watermark,
          metadata: a.metadata,
          compression: a.compression || 'high',
          toc: a.toc,
          qrCode: a.qrCode,
          accessibility: a.accessibility,
          waitForSelector: a.waitForSelector,
          delayMs: a.delayMs,
          outputFileName: a.outputFileName,
        };
        const result = await convert({ html: a.html, filePath: a.filePath, url: a.url }, options, mode);
        return logSuccess({ status: 'success', mode, ...result }, result.fileName);
      }

      if (name === 'preview_html') {
        if (!a.html && !a.filePath && !a.url) {
          throw new Error('Provide "html", "filePath", or "url" to preview.');
        }
        const preview = await previewHtml(
          { html: a.html, filePath: a.filePath, url: a.url },
          {
            emulateMedia: a.emulateMedia || 'screen',
            viewport: { width: a.viewportWidth || 1280, height: a.viewportHeight || 800 },
            css: a.css,
          }
        );
        await recordAgentActivity({
          transport: 'mcp',
          method: 'tools/call',
          routeOrTool: name,
          keyId: activeKey?.id ?? null,
          keyLabel: activeKey?.label ?? 'MCP Client',
          scopes: activeKey?.scopes ?? ['convert'],
          status: 'ok',
          statusCode: 200,
          durationMs: Date.now() - startMs,
        }).catch(() => {});
        return {
          content: [
            {
              type: 'text',
              text: `Preview captured: "${preview.title}" (${preview.durationMs}ms). Console errors: ${
                preview.consoleErrors.length > 0 ? preview.consoleErrors.join(', ') : 'None'
              }`,
            },
            { type: 'image', data: preview.screenshotBase64, mimeType: 'image/png' },
          ],
        };
      }

      if (name === 'list_pdfs') {
        const pdfs = await listGeneratedPdfs();
        return logSuccess({ count: pdfs.length, pdfs });
      }

      if (name === 'inspect_pdf') {
        const info = await inspectPdfFile(a.fileName, Boolean((a.includeText ?? true) || a.searchQuery));
        let searchMatches: Array<{ pageNumber: number; occurrences: number; snippet: string }> | undefined;
        if (a.searchQuery && typeof a.searchQuery === 'string' && a.searchQuery.trim() && info.pageTexts) {
          const term = a.searchQuery.trim().toLowerCase();
          searchMatches = [];
          for (const pt of info.pageTexts) {
            const lower = pt.text.toLowerCase();
            let pos = 0;
            let count = 0;
            let firstPos = -1;
            while ((pos = lower.indexOf(term, pos)) !== -1) {
              if (firstPos === -1) firstPos = pos;
              count++;
              pos += term.length || 1;
            }
            if (count > 0 && firstPos !== -1) {
              searchMatches.push({
                pageNumber: pt.pageNumber,
                occurrences: count,
                snippet: pt.text.substring(Math.max(0, firstPos - 40), Math.min(pt.text.length, firstPos + term.length + 60)).replace(/\s+/g, ' '),
              });
            }
          }
        }
        return logSuccess({ ...info, searchMatches });
      }

      if (name === 'merge_pdfs') {
        const sources = (a.fileNames || []).map((f: string) => ({ fileName: f }));
        const result = await mergePdfs(sources, { outputFileName: a.outputFileName, titlePage: a.titlePage });
        return logSuccess(result, result.fileName);
      }

      if (name === 'split_pdf') {
        const info = await inspectPdfFile(a.fileName, false);
        const normalizedParts = (Array.isArray(a.parts) ? a.parts : []).map((p: any, idx: number) => ({
          name: p?.name || `part_${idx + 1}`,
          pageNumbers: Array.isArray(p?.pageNumbers)
            ? p.pageNumbers
            : parsePageRangeExpression(String(p?.range || ''), info.pages),
        }));
        const result = await splitPdfDocument(a.fileName, normalizedParts, { createZip: false });
        return logSuccess(result, result.parts?.[0]?.fileName);
      }

      if (name === 'extract_pages') {
        const result = await extractPdfPages(a.fileName, {
          rangeExpression: a.pageRange,
          outputFileName: a.outputFileName,
        });
        return logSuccess(result, result.fileName);
      }

      if (name === 'reorder_pdf') {
        const result = await reorderPdfPages(a.fileName, a.newOrder || [], { outputFileName: a.outputFileName });
        return logSuccess(result, result.fileName);
      }

      if (name === 'redact_scan') {
        const res = await scanPdfForPii(a.fileName, { categories: a.categories, customPattern: a.customPattern });
        return logSuccess(res);
      }

      if (name === 'redact_pdf') {
        const res = await redactPdfPages(a.fileName, {
          boxes: a.boxes || [],
          permanentBurnIn: a.permanentBurnIn !== false,
          outputFileName: a.outputFileName,
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'build_outline_toc') {
        const nodes = Array.isArray(a.nodes) && a.nodes.length > 0
          ? a.nodes
          : (await inspectPdfOutlineAndHeadings(a.fileName)).nodes;
        const res = await buildPdfOutlineAndToc(a.fileName, {
          nodes,
          insertTocPage: a.insertTocPage !== false,
          tocTitle: a.tocTitle || 'Table of Contents',
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'rotate_optimize_pdf') {
        const deg = Number(a.rotateDegrees || 0);
        let rotations: Record<number, number> | undefined;
        if (deg !== 0) {
          const info = await inspectPdfFile(a.fileName, false);
          rotations = {};
          for (let p = 1; p <= info.pages; p++) rotations[p] = deg;
        }
        const rawPreset = a.preset === 'web' ? 'balanced' : a.preset;
        const res = await rotateAndOptimizePdf(a.fileName, {
          rotations,
          preset: rawPreset === 'lossless' || rawPreset === 'compact' ? rawPreset : 'balanced',
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'watermark_scrub_pdf') {
        const res = await watermarkAndScrubPdf(a.fileName, {
          watermark: a.watermark,
          scrubFields: a.scrubAllMetadata
            ? ['title', 'author', 'subject', 'keywords', 'creator', 'producer', 'creationDate', 'modificationDate', 'xmp', 'annotations']
            : undefined,
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'impose_nup_pdf') {
        const layout = String(a.layout || '2-up');
        const res = await imposeNupPdf(a.fileName, {
          layoutMode: layout === 'booklet' ? 'booklet' : 'grid',
          pagesPerSheet: layout === '4-up' ? 4 : layout === '6-up' ? 6 : 2,
          sheetSize: a.pageSize || 'A4',
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'sign_pdf') {
        const res = await signPdfDocument(a.fileName, {
          placements: a.placements || [],
          outputFileName: a.outputFileName,
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'acroform_pdf') {
        const res = await addAcroFormFieldsToPdf(a.fileName, {
          fields: a.fields || [],
          outputFileName: a.outputFileName,
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'qr_seal_pdf') {
        const res = await stampQrVerificationSeal(a.fileName, {
          signerLabel: a.issuer,
          position: a.position || 'bottom-right',
          pageTarget: a.pageScope || 'last',
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'qr_verify_pdf') {
        const res = await verifyPdfQrSeal(a.fileName);
        return logSuccess(res);
      }

      if (name === 'redline_diff') {
        const res = await generateTextRedlineDiff(a.baselineFileName, a.revisedFileName, a.outputFileName);
        return logSuccess(res, res.fileName);
      }

      if (name === 'normalize_bleed_pdf') {
        const res = await normalizePdfPagesAndBleed(a.fileName, {
          targetSize: a.targetSize || 'A4',
          bleedPt: typeof a.bleedMm === 'number' ? a.bleedMm * 2.83465 : 8.5,
          drawTrimMarks: a.drawCropMarks !== false,
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'run_batch_recipe') {
        let steps = a.steps;
        let rName = a.recipeName || 'Agent Batch Pipeline';
        if (a.recipeId && (!Array.isArray(steps) || steps.length === 0)) {
          const all = await listPipelineRecipes();
          const match = all.find((r) => r.id === a.recipeId);
          if (!match) throw new Error(`Recipe "${a.recipeId}" not found.`);
          steps = match.steps;
          rName = match.name;
        }
        const job = startBatchRecipeJob({
          recipeName: rName,
          targetFiles: a.targetFiles || [],
          steps: steps || [],
        });
        return logSuccess(job);
      }

      if (name === 'mail_merge_pdf') {
        const records = Array.isArray(a.records) && a.records.length > 0
          ? a.records
          : parseMailMergeDataset(a.dataset || '', a.format || 'auto');
        const res = await runMailMerge({
          htmlTemplate: a.htmlTemplate,
          records,
          outputMode: a.outputMode === 'individual' ? 'individual' : 'combined',
          filenamePattern: a.filenamePattern,
          title: a.title,
        });
        return logSuccess(res, res.combinedPdf?.fileName || res.generatedFiles[0]?.fileName);
      }

      if (name === 'extract_tables_invoice') {
        const res = await extractTablesAndInvoiceData(a.fileName, a.pages);
        return logSuccess(res);
      }

      if (name === 'encrypt_pdf') {
        const res = await encryptPdfDocument(a.fileName, {
          userPassword: a.userPassword,
          ownerPassword: a.ownerPassword,
          allowPrint: a.allowPrint,
          allowCopy: a.allowCopy,
          allowModify: a.allowModify,
          allowAnnotations: a.allowAnnotations,
          outputFileName: a.outputFileName,
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'preflight_pdf') {
        const res = await inspectPdfPreflight(a.fileName);
        return logSuccess(res);
      }

      if (name === 'list_pdf_attachments') {
        const items = await listPdfAttachments(a.fileName);
        return logSuccess({ fileName: a.fileName, count: items.length, attachments: items });
      }

      if (name === 'attach_files_pdf') {
        const res = await embedFilesInPdf(a.fileName, a.attachments || [], a.outputFileName);
        return logSuccess(res, res.fileName);
      }

      if (name === 'generate_booklet_cover') {
        const res = await generateBookletCoverPdf(a);
        return logSuccess(res, res.pdfResult.fileName);
      }

      if (name === 'convert_markdown') {
        const res = await convertMarkdownToPdf(String(a.markdown || ''), {
          theme: a.theme,
          pageSize: a.pageSize || 'A4',
          outputFileName: a.outputFileName,
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'unlock_pdf') {
        const res = await unlockPdfDocument(a.fileName, String(a.password || ''), a.outputFileName);
        return logSuccess(res, res.fileName);
      }

      if (name === 'convert_color_pdf') {
        const res = await convertPdfColorSpace(a.fileName, a.colorProfile || 'cmyk', a.outputFileName);
        return logSuccess(res, res.fileName);
      }

      if (name === 'fill_acroform_pdf') {
        const res = await fillAcroFormFields(a.fileName, a.values || {}, {
          flatten: Boolean(a.flatten),
          outputFileName: a.outputFileName,
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'ocr_pdf') {
        const res = await ocrPdfPages(a.fileName, {
          language: a.language,
          pages: Array.isArray(a.pages) ? a.pages : undefined,
          outputFileName: a.outputFileName,
        });
        return logSuccess(res, res.fileName);
      }

      if (name === 'facturx_invoice_pdf') {
        const res = await packageFacturXInvoice(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'detect_clean_pages') {
        if (a.action === 'clean') {
          let removeList: number[] = Array.isArray(a.pagesToRemove) ? a.pagesToRemove : [];
          if (removeList.length === 0) {
            const detected = await detectBlankAndDuplicatePages(a.fileName, {
              blankInkThresholdPct: a.blankInkThresholdPct,
              duplicateSimilarityPct: a.duplicateSimilarityPct,
            });
            removeList = [...detected.blankPages, ...detected.duplicatePages];
          }
          const res = await removeDetectedPages(a.fileName, removeList, a.outputFileName);
          return logSuccess(res, res.fileName);
        }
        const detected = await detectBlankAndDuplicatePages(a.fileName, {
          blankInkThresholdPct: a.blankInkThresholdPct,
          duplicateSimilarityPct: a.duplicateSimilarityPct,
        });
        return logSuccess(detected);
      }

      if (name === 'organize_pdf_pages') {
        const res = await organizePdfPages(a.fileName, a.items || [], a.outputFileName);
        return logSuccess(res, res.fileName);
      }

      if (name === 'create_signed_link') {
        const res = await createSignedDownloadToken(a.fileName, a.ttlSeconds);
        return logSuccess(res, res.fileName);
      }

      if (name === 'tile_poster_pdf') {
        const res = await tilePosterPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'sign_certificate_pdf') {
        const res = await signCertificatePdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'verify_certificate_pdf') {
        const res = await verifyCertificatePdf(a.fileName);
        return logSuccess(res, a.fileName);
      }

      if (name === 'sign_inspect_x509_pdf') {
        const res = await runX509PdfAction(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'compile_contract_clause_matrix_pdf') {
        const res = await compileContractClauseMatrixPdf(a, a);
        return logSuccess(res, res.fileName || undefined);
      }

      if (name === 'compile_scientific_formula_sheet_pdf') {
        const res = await compileScientificFormulaSheetPdf(a, a);
        return logSuccess(res, res.fileName || undefined);
      }

      if (name === 'package_pdfa3_efiling_hybrid_pdf') {
        const res = await packagePdfA3EFilingHybridPdf(a, a);
        return logSuccess(res, res.fileName || undefined);
      }

      if (name === 'typeset_bidirectional_multilingual_pdf') {
        const res = await typesetMultilingualPdf(a, a);
        return logSuccess(res, res.fileName || undefined);
      }

      if (name === 'impose_presentation_speaker_handout_pdf') {
        const res = await imposePresentationHandoutPdf(a, a);
        return logSuccess(res, res.fileName || undefined);
      }

      if (name === 'stamp_geospatial_map_grid_pdf') {
        if (a.fileName || a.stampPdf) {
          const res = await stampGeospatialMapGridPdf(a, a);
          return logSuccess(res, res.fileName || undefined);
        }
        return logSuccess(generateGeospatialMapGridSvg(a));
      }

      if (name === 'bulk_regex_replace_document') {
        const res = await bulkRegexReplaceDocument(a, a);
        return logSuccess(res, res.fileName || undefined);
      }

      if (name === 'extract_pdf_tables_structured') {
        const res = await extractPdfTablesStructured(a);
        return logSuccess(res, undefined);
      }

      if (name === 'remediate_document_accessibility_tags') {
        const res = await remediateDocumentAccessibilityTags(a, a);
        return logSuccess(res, res.fileName || undefined);
      }

      if (name === 'analyze_icc_gamut_warnings') {
        const res = await analyzeIccGamutWarnings(a);
        return logSuccess(res, undefined);
      }

      if (name === 'verify_pdf_merkle_page_tree') {
        const res = await verifyPdfMerklePageTree(a);
        return logSuccess(res, undefined);
      }

      if (name === 'remediate_accessibility_pdf') {
        if (a.action === 'inspect') {
          const res = await inspectAccessibilityPdf(a.fileName);
          return logSuccess(res, a.fileName);
        }
        const res = await remediateAccessibilityPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'convert_bilingual_contract') {
        const res = await convertBilingualContractToPdf(a, a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'stamp_vector_seal_pdf') {
        const res = await stampVectorSealPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'update_pdf_links') {
        if (a.action === 'inspect') {
          const res = await inspectPdfLinks(a.fileName);
          return logSuccess(res, a.fileName);
        }
        const res = await updatePdfLinks(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'reflow_pdf_to_html_markdown') {
        const res = await reflowPdfToHtmlMarkdown(a.fileName);
        return logSuccess(res, a.fileName);
      }

      if (name === 'extract_pdf_structured_json') {
        const res = await extractPdfStructuredJson(a.fileName, a.responseSchema);
        return logSuccess(res, a.fileName);
      }

      if (name === 'run_agent_workflow_chain') {
        const res = await executeAgentWorkflowChain(a.steps || [], { webhookUrl: a.webhookUrl });
        return logSuccess(res, res.finalFileName || undefined);
      }

      if (name === 'impose_booklet_nup_pdf') {
        const res = await imposeBookletOrNupPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'scan_and_redact_pii_pdf') {
        const res = await scanAndRedactPiiWithCertificate(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'mail_merge_template_pdf') {
        const res = await executeMailMergePipeline(a);
        return logSuccess(res, res.mergedFileName || res.files?.[0]?.fileName);
      }

      if (name === 'convert_slide_deck_pdf') {
        const res = await convertSlideDeckToPdf(a, a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'package_pdf_portfolio') {
        const res = await packagePdfPortfolio(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'stamp_exhibit_tabs_pdf') {
        const res = await stampExhibitTabsPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'design_acroform_fields_pdf') {
        const res = await designAcroFormFieldsPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'inject_clickable_toc_pdf') {
        const res = await injectClickableTocPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'get_linux_runtime_telemetry') {
        const telemetry = getLinuxResourceTelemetry();
        const pool = getBrowserPoolMetrics();
        return logSuccess({ ...telemetry, pool });
      }

      if (name === 'discover_linux_system_fonts') {
        const fonts = await discoverLinuxSystemFonts(Boolean(a.refresh));
        return logSuccess(fonts);
      }

      if (name === 'stamp_bates_numbering_pdf') {
        const res = await stampBatesNumberingPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'build_executive_cover_and_slipsheets_pdf') {
        const res = await buildExecutiveCoverAndSlipSheetsPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'normalize_pdf_page_geometry') {
        const res = await normalizePdfPageGeometry(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'generate_redline_comparison_pdf') {
        const res = await generateRedlineComparisonReportPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'run_linux_pdf_accelerator') {
        const res = await runLinuxAcceleratorOperation(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'register_custom_linux_font') {
        const res = await registerCustomLinuxFont(a);
        return logSuccess(res);
      }

      if (name === 'execute_agent_batch') {
        const res = await executeAgentBatch(a, activeKey);
        return logSuccess(res);
      }

      if (name === 'get_async_agent_job_status') {
        const job = await getAsyncAgentJob(String(a.jobId || ''));
        if (!job) throw new Error(`Async agent job "${a.jobId}" not found.`);
        return logSuccess(job);
      }

      if (name === 'export_sdk_tool_schemas') {
        const res = exportAgentToolSchemas((a.format as SdkSchemaFormat) || 'openai', a.category, activeKey?.allowedTools);
        return logSuccess(res);
      }

      if (name === 'assert_pdf_contract') {
        const res = await assertPdfContract(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'stamp_guilloche_security_pattern_pdf') {
        const res = await stampGuillochePatternPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'generate_print_chart_svg') {
        const res = generatePrintChartSvg(a);
        return logSuccess(res);
      }

      if (name === 'stamp_vector_callouts_pdf') {
        const res = await stampVectorCalloutsPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'stamp_vector_border_frame_pdf') {
        const res = await stampVectorBorderAndFramePdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'stamp_provenance_watermark_pdf') {
        const res = await stampProvenanceWatermarkPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'prepend_executive_briefing_pdf') {
        const res = await prependExecutiveBriefingPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'compile_academic_citations_pdf') {
        const res = await compileAcademicCitationsPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'build_pdf_bookmarks_and_destinations') {
        const res = await writePdfOutlinesAndJumpLinks(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'get_linux_psi_pressure') {
        if (
          a.cpuSome10Limit !== undefined ||
          a.cpuSomeThreshold !== undefined ||
          a.memorySome10Limit !== undefined ||
          a.memorySomeThreshold !== undefined ||
          a.ioSome10Limit !== undefined ||
          a.ioSomeThreshold !== undefined ||
          a.pauseQueueOnStall !== undefined ||
          a.autoThrottleEnabled !== undefined
        ) {
          const updated = updatePsiGovernorThresholds(a);
          return logSuccess(updated);
        }
        return logSuccess(readLinuxPsiMetrics());
      }

      if (name === 'configure_linux_cpu_affinity') {
        const res = a.coreMask || a.pinnedCores || typeof a.isolateCore0 === 'boolean'
          ? await applyLinuxCpuAffinity(a)
          : await getLinuxCpuTopologyAndAffinity();
        return logSuccess(res);
      }

      if (name === 'configure_linux_process_priority') {
        const res = a.mode || a.preset || a.niceLevel !== undefined || a.niceIncrement !== undefined || a.ioniceClass !== undefined
          ? setLinuxSchedulerPolicy(a)
          : getLinuxSchedulerPolicy();
        return logSuccess(res);
      }

      if (name === 'manage_linux_tmpfs_asset_cache') {
        if (a.action === 'warm') {
          const w = await warmTmpfsAssetRing();
          return logSuccess({ ...w, metrics: getTmpfsAssetRingMetrics() });
        }
        if (a.action === 'clear') {
          const c = await clearTmpfsAssetRing();
          return logSuccess({ ...c, metrics: getTmpfsAssetRingMetrics() });
        }
        return logSuccess(getTmpfsAssetRingMetrics());
      }

      if (name === 'run_linux_fd_watchdog') {
        const res = a.action === 'reap' ? await reapLinuxStaleHandles() : inspectLinuxFileDescriptors();
        return logSuccess(res);
      }

      if (name === 'inspect_pdf_images_linux') {
        const { outputDir } = resolveDataDirs();
        const safe = path.basename(String(a.fileName || '').trim());
        const res = await inspectPdfImagesFastLinux(path.join(outputDir, safe), {
          renderFirstPageThumbnail: Boolean(a.renderFirstPageThumbnail),
        });
        return logSuccess(res, safe);
      }

      if (name === 'switch_linux_chromium_profile') {
        const prof = setActiveChromiumProfile(a.profileId || 'standard-container');
        let recycled: any;
        if (a.recyclePool) {
          recycled = await recycleBrowserPool(true);
        }
        return logSuccess({ profile: prof, recycled });
      }

      if (name === 'summarize_pdf_for_llm') {
        const res = await summarizePdfForLlmContext(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'patch_and_render_document') {
        const res = await applyAgentDocumentDeltaPatch(a);
        return logSuccess(res, res.pdfResult?.fileName);
      }

      if (name === 'route_agent_intent') {
        const res = routeAgentIntent(String(a.goal || ''), getCanonicalToolCatalog(activeKey?.allowedTools), a.maxSteps);
        return logSuccess(res);
      }

      if (name === 'validate_and_coerce_tool_params') {
        const target = String(a.toolName || '');
        const res = validateAndCoerceAgentParams(target, a.params, TOOL_SPEC_OVERRIDES[target] as any);
        return logSuccess(res);
      }

      if (name === 'manage_agent_resource_lock') {
        if (a.action === 'acquire') {
          return logSuccess(acquireAgentLock(a));
        }
        if (a.action === 'release') {
          return logSuccess(releaseAgentLock(a));
        }
        return logSuccess({ locks: listActiveAgentLocks() });
      }

      if (name === 'replay_agent_execution_trace') {
        if (a.action === 'replay' && a.traceId) {
          const trace = await getAgentExecutionTrace(String(a.traceId));
          if (!trace) throw new Error(`Trace "${a.traceId}" not found.`);
          const { result, outputFile } = await dispatchBatchSubTool(trace.toolOrEndpoint, trace.args || {});
          return logSuccess({ replayedTraceId: trace.id, tool: trace.toolOrEndpoint, result }, outputFile);
        }
        return logSuccess({ traces: await listAgentExecutionTraces(a.limit || 25) });
      }

      if (name === 'configure_agent_circuit_breaker') {
        if (a.action === 'reset') return logSuccess(resetAgentCircuitBreaker());
        if (a.action === 'config') return logSuccess(updateAgentCircuitBreakerConfig(a));
        return logSuccess(getAgentCircuitBreakerStatus());
      }

      if (name === 'stream_pdf_pages_ndjson') {
        const res = await generatePdfPagesNdjsonChunks(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'get_agent_telemetry_leaderboard') {
        return logSuccess(await getAgentTelemetryLeaderboard());
      }

      if (name === 'generate_blueprint_grid') {
        if (a.fileName) {
          const res = await stampBlueprintGridPdf(a);
          return logSuccess(res, res.fileName);
        }
        return logSuccess(generateBlueprintGridSvg(a));
      }

      if (name === 'generate_advanced_svg_chart') {
        return logSuccess(generateAdvancedPrintChartSvg(a));
      }

      if (name === 'generate_branded_verification_badge') {
        if (a.fileName) {
          const res = await stampBrandedBadgePdf(a);
          return logSuccess(res, res.fileName);
        }
        return logSuccess(await generateBrandedBadgeSvg(a));
      }

      if (name === 'audit_cmyk_ink_density') {
        return logSuccess(auditCmykInkDensity(a));
      }

      if (name === 'generate_vector_divider_ornament') {
        return logSuccess(generateVectorDividerSvg(a));
      }

      // --- PHASE 9 TOOLS ---

      // Category A: 5 Core PDF & Publishing Features
      if (name === 'stamp_rfc3161_timestamp_pdf') {
        const res = await stampRfc3161TimestampPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'typeset_multicolumn_magazine_pdf') {
        const res = await typesetMulticolumnMagazinePdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'compile_calculated_acroform_pdf') {
        const res = await compileCalculatedAcroFormPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'assemble_dataroom_deal_binder_pdf') {
        const res = await assembleDataRoomDealBinderPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'run_vdp_matrix_stream_pdf') {
        const res = await runVdpMatrixStreamPdf(a);
        return logSuccess(res, res.fileName);
      }

      // Category B: 12 Fedora Linux Optimizations
      if (name === 'run_fedora_transient_cgroup_scope') {
        const res = a.action === 'state' ? getFedoraSystemdScopesState() : await executeInFedoraTransientScope(a);
        return logSuccess(res);
      }

      if (name === 'audit_fedora_selinux_context') {
        const res = a.action === 'remediate' || a.booleans ? await remediateFedoraSelinuxBooleans(a.booleans || {}) : await auditFedoraSelinuxContext();
        return logSuccess(res);
      }

      if (name === 'inspect_fedora_rpm_dependencies') {
        const res = await inspectFedoraRpmDependencies();
        return logSuccess(res);
      }

      if (name === 'get_fedora_zram_telemetry') {
        const res = a.action === 'configure' ? await configureFedoraZramGenerator(a) : await getFedoraZramTelemetry();
        return logSuccess(res);
      }

      if (name === 'switch_fedora_tuned_profile') {
        const res = a.profile ? await switchFedoraTunedProfile(String(a.profile) as any) : await getFedoraTunedProfile();
        return logSuccess(res);
      }

      if (name === 'verify_fedora_fapolicyd_ima') {
        const res = await verifyFedoraFapolicydIma();
        return logSuccess(res);
      }

      if (name === 'manage_fedora_btrfs_reflink_scratch') {
        const res = a.action === 'state' ? getFedoraBtrfsScratchpadState() : await manageFedoraBtrfsReflinkScratch(a);
        return logSuccess(res);
      }

      if (name === 'compile_fedora_headless_font_cache') {
        const res = a.action === 'compile' || a.forceReindex ? await compileFedoraHeadlessFontCache(a) : await getFedoraFontconfigPipewireState();
        return logSuccess(res);
      }

      if (name === 'inspect_fedora_auditd_anomalies') {
        const res = a.action === 'scan' ? await recordFedoraAuditdScanEvent(a) : await inspectFedoraAuditdAnomalies(Number(a.limit) || 20);
        return logSuccess(res);
      }

      if (name === 'configure_fedora_oomd_shield') {
        const res = a.action === 'configure' ? await configureFedoraOomdShield(a) : await getFedoraOomdShieldState();
        return logSuccess(res);
      }

      if (name === 'enforce_fedora_crypto_policy') {
        const res = a.policy ? await enforceFedoraCryptoPolicy(String(a.policy) as any) : await getFedoraCryptoPolicyState();
        return logSuccess(res);
      }

      if (name === 'inspect_fedora_resolved_dns') {
        if (a.action === 'flush_cache') {
          const res = await configureFedoraResolvedDns({ flushCache: true });
          return logSuccess(res);
        }
        if (a.action === 'toggle_offline_pinning') {
          const res = await configureFedoraResolvedDns({
            offlineAssetPinning: typeof a.offlineAssetPinning === 'boolean' ? a.offlineAssetPinning : true,
          });
          return logSuccess(res);
        }
        const res =
          a.action === 'status' || !a.action
            ? await inspectFedoraResolvedDns()
            : await configureFedoraResolvedDns(a);
        return logSuccess(res);
      }

      if (name === 'manage_fedora_podman_quadlet') {
        const res =
          a.action === 'status' || !a.action
            ? await getFedoraPodmanQuadletState()
            : await generateFedoraPodmanQuadlet(a);
        return logSuccess(res);
      }

      if (name === 'inspect_fedora_tpm2_attestation') {
        const res =
          a.action === 'quote'
            ? await generateFedoraTpm2Quote(typeof a.nonce === 'string' ? a.nonce : undefined)
            : await inspectFedoraTpm2Attestation();
        return logSuccess(res);
      }

      if (name === 'inspect_fedora_chrony_nts') {
        const res =
          a.action === 'makestep' || a.upstreamPool
            ? await syncFedoraChronyNts(a)
            : await inspectFedoraChronyNts();
        return logSuccess(res);
      }

      if (name === 'manage_fedora_nftables_sandbox') {
        const res =
          a.action === 'status' || (!a.action && !a.profile && !a.testUrl)
            ? await getFedoraNftablesState()
            : await configureFedoraNftablesSandbox(a);
        return logSuccess(res);
      }

      if (name === 'profile_fedora_ebpf_render') {
        const res =
          a.action === 'status' || (!a.action && !a.sampleComplexity)
            ? getFedoraEbpfProfileState()
            : profileFedoraEbpfRender(a);
        return logSuccess(res);
      }

      if (name === 'stream_fedora_journald_audit') {
        const res =
          a.action === 'stream' || (!a.action && !a.minPriority && !a.limit && !a.rotationCycle && !a.compressAlgo)
            ? streamFedoraJournaldAudit(a)
            : manageFedoraJournaldAudit(a);
        return logSuccess(res);
      }

      // Category C: 9 AI Agent Optimizations
      if (name === 'dry_run_agent_tool_sandbox') {
        const res = await runAgentToolDryRunSandbox({
          toolName: String(a.toolName || ''),
          params: a.params || {},
          preWarmContext: Boolean(a.preWarmContext),
        });
        return logSuccess(res);
      }

      if (name === 'execute_agent_saga_transaction') {
        const res = a.action === 'history' ? { sagas: getAgentSagaHistory() } : await executeAgentSagaTransaction(a);
        return logSuccess(res);
      }

      if (name === 'project_agent_response_fields') {
        const res = projectJsonByPointers(a.payload || {}, a.pointers || []);
        return logSuccess(res);
      }

      if (name === 'lookup_or_store_agent_semantic_cache') {
        if (a.action === 'stats') {
          return logSuccess(getSemanticCacheStats());
        }
        const res = lookupOrStoreSemanticCache({
          action: a.action || 'lookup',
          toolName: String(a.toolName || a.prompt || ''),
          payload: a.payload || a.params,
          resultPayload: a.resultPayload || a.output,
        });
        return logSuccess(res);
      }

      if (name === 'compress_html_ast_for_agent') {
        const res = compressHtmlAstForAgent({
          html: String(a.html || ''),
          mode: a.mode,
          maxTokensBudget: a.maxTokensBudget,
          preserveVariables: a.preserveVariables,
        });
        return logSuccess(res);
      }

      if (name === 'estimate_agent_compute_footprint') {
        const res = estimateAgentComputeFootprint({
          toolNames: a.toolNames,
          pageCount: a.pageCount,
          inputTokens: a.inputTokens,
          outputTokens: a.outputTokens,
          regionGridIntensityGCo2PerKwh: a.regionGridIntensityGCo2PerKwh ?? a.regionGridIntensity,
          enableGreenOptimizations: a.enableGreenOptimizations ?? a.enableGreenOpt,
        });
        return logSuccess(res);
      }

      if (name === 'manage_agent_dead_letter_queue') {
        const res = await manageAgentDeadLetterQueue(a);
        return logSuccess(res);
      }

      if (name === 'schedule_agent_priority_lane_job') {
        const res = a.action === 'state' ? getAgentWfqSchedulerState() : await scheduleAgentPriorityLaneJob(a);
        return logSuccess(res);
      }

      if (name === 'verify_agent_tool_call_receipt') {
        if (a.action === 'verify-chain') {
          return logSuccess(verifyAgentReceiptChain());
        }
        if (a.action === 'ledger') {
          return logSuccess({ receipts: getAgentReceiptsLedger() });
        }
        return logSuccess(verifyAgentReceiptChain());
      }

      if (name === 'execute_agent_registered_macro') {
        if (a.action === 'register') {
          return logSuccess(registerAgentMacro(a));
        }
        if (a.action === 'list') {
          return logSuccess({ macros: getRegisteredAgentMacros() });
        }
        const res = await executeAgentRegisteredMacro(String(a.macroName || ''), a.variables || {});
        return logSuccess(res);
      }

      if (name === 'enforce_agent_json_grammar') {
        const res = await enforceAgentJsonGrammar({
          rawInput: typeof a.rawInput === 'string' || (a.rawInput !== null && typeof a.rawInput === 'object') ? a.rawInput : (a.text ?? a.json ?? ''),
          targetToolName: a.targetToolName,
          customSchema: a.customSchema,
          fillDefaults: a.fillDefaults,
        });
        return logSuccess(res);
      }

      if (name === 'critique_pdf_page_layout_vision') {
        const res = await critiquePdfPageLayoutVision({
          fileName: a.fileName,
          html: a.html,
          pageNumber: a.pageNumber,
          targetDensity: a.targetDensity,
        });
        return logSuccess(res);
      }

      if (name === 'subscribe_agent_sse_progress') {
        if (a.action === 'emit_test_stream') {
          return logSuccess({
            ok: true,
            action: a.action,
            stream: emitSimulatedAgentProgressStream(String(a.jobName || 'agent-progress-demo')),
          });
        }
        return logSuccess({ ok: true, action: 'snapshot', ...getAgentSseMultiplexerState() });
      }

      if (name === 'manage_agent_style_memory') {
        if (a.action === 'list') {
          return logSuccess({ memories: getAgentStyleMemories() });
        }
        const res = manageAgentStyleMemory({
          action: a.action || 'recall',
          query: a.query,
          memoryId: a.memoryId,
          profileName: a.profileName,
          contextTags: a.contextTags,
          brandPrimaryHex: a.brandPrimaryHex,
          brandSecondaryHex: a.brandSecondaryHex,
          fontHeading: a.fontHeading,
          fontBody: a.fontBody,
          preferredPageSize: a.preferredPageSize,
          preferredMarginsMm: a.preferredMarginsMm,
          boilerplateFooter: a.boilerplateFooter,
          topK: a.topK,
        });
        return logSuccess(res);
      }

      // Category D: 5 Graphics & Prepress Enhancements
      if (name === 'generate_vector_halftone_stipple_svg') {
        if (a.fileName) {
          const res = await stampVectorHalftoneStipplePdf(a);
          return logSuccess(res, res.fileName);
        }
        return logSuccess(generateVectorHalftoneStippleSvg(a));
      }

      if (name === 'generate_polar_rose_chord_svg') {
        return logSuccess(generatePolarRoseChordSvg(a));
      }

      if (name === 'generate_guilloche_rosette_seal_svg') {
        if (a.fileName) {
          const res = await stampGuillocheRosetteSealPdf(a);
          return logSuccess(res, res.fileName);
        }
        return logSuccess(generateGuillocheRosetteSealSvg(a));
      }

      if (name === 'simulate_spot_foil_plates_pdf') {
        const res = await simulateSpotAndFoilPlatesPdf(a);
        return logSuccess(res, res.fileName);
      }

      if (name === 'generate_cad_dimension_overlay_svg') {
        if (a.fileName) {
          const res = await stampCadDimensionOverlayPdf(a);
          return logSuccess(res, res.fileName);
        }
        return logSuccess(generateCadDimensionOverlaySvg(a));
      }

      throw new Error(`Unknown tool requested: ${name}`);
    } catch (err: any) {
      const dur = Math.max(1, Date.now() - startMs);
      recordAgentExecutionTrace({
        transport: 'mcp',
        toolOrEndpoint: name,
        args: a,
        coercionsApplied: coercedCheck.transformations.length,
        status: 'error',
        durationMs: dur,
        summary: err?.message || String(err),
      }).catch(() => {});
      recordAgentToolMetric(name, dur, false, 0).catch(() => {});
      await recordAgentActivity({
        transport: 'mcp',
        method: 'tools/call',
        routeOrTool: name,
        keyId: activeKey?.id ?? null,
        keyLabel: activeKey?.label ?? 'MCP Client',
        scopes: activeKey?.scopes ?? [requiredScope],
        status: 'error',
        statusCode: 500,
        durationMs: dur,
        summary: err?.message || String(err),
      }).catch(() => {});
      return {
        isError: true,
        content: [{ type: 'text', text: `Error executing ${name}: ${err.message || String(err)}` }],
      };
    }
  });

  return server;
}

export async function startStdioMcpServer(): Promise<void> {
  const server = createMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`[MCP] Stdio transport active and connected (${ALL_MCP_TOOL_NAMES.length} Studio tools registered).`);
}

const activeSseTransports = new Map<string, SSEServerTransport>();
const activeStreamableTransports = new Map<string, StreamableHTTPServerTransport>();

export async function handleMcpSseConnection(
  req: Request,
  res: Response,
  messageEndpoint = '/mcp/messages'
): Promise<void> {
  const rawToken = extractBearerFromReq(req);
  const authCheck = rawToken ? await verifyAgentToken(rawToken) : undefined;
  const server = createMcpServer({ key: authCheck?.key, rawToken });
  const transport = new SSEServerTransport(messageEndpoint, res);
  const sessionId = transport.sessionId;
  activeSseTransports.set(sessionId, transport);
  req.on('close', () => {
    activeSseTransports.delete(sessionId);
  });
  await server.connect(transport);
}

export async function handleMcpPostMessage(req: Request, res: Response): Promise<void> {
  const sessionId = req.query.sessionId as string;
  if (!sessionId) {
    res.status(400).json({ error: 'Missing sessionId query parameter' });
    return;
  }
  const transport = activeSseTransports.get(sessionId);
  if (!transport) {
    res.status(404).json({ error: `Session not found: ${sessionId}` });
    return;
  }
  await transport.handlePostMessage(req, res);
}

export async function handleMcpStreamableHttp(req: Request, res: Response): Promise<void> {
  const sessionId = req.headers['mcp-session-id'] as string | undefined;
  const rawToken = extractBearerFromReq(req);
  const settings = await getAgentGovernanceSettings();
  let verifiedKey: PublicAgentKey | undefined;

  if (rawToken) {
    const check = await verifyAgentToken(rawToken);
    if (!check.authenticated) {
      res.status(401).json({ jsonrpc: '2.0', error: { code: -32001, message: check.reason || 'Invalid MCP Bearer token' }, id: null });
      return;
    }
    verifiedKey = check.key;
  } else if (settings.requireKeyForExternalAgents && req.headers['x-studio-ui'] !== '1') {
    res.status(401).json({
      jsonrpc: '2.0',
      error: { code: -32001, message: 'Strict Agent Auth Lock enabled: missing Bearer token' },
      id: null,
    });
    return;
  }

  if (req.method === 'GET') {
    if (sessionId && activeStreamableTransports.has(sessionId)) {
      await activeStreamableTransports.get(sessionId)!.handleRequest(req, res);
      return;
    }
    await handleMcpSseConnection(req, res, '/mcp/messages');
    return;
  }

  if (req.method === 'DELETE') {
    if (sessionId && activeStreamableTransports.has(sessionId)) {
      const transport = activeStreamableTransports.get(sessionId)!;
      await transport.handleRequest(req, res);
      activeStreamableTransports.delete(sessionId);
      return;
    }
    res.status(404).json({ error: 'MCP session not found' });
    return;
  }

  if (req.method === 'POST') {
    if (sessionId) {
      const existing = activeStreamableTransports.get(sessionId);
      if (!existing) {
        res.status(404).json({
          jsonrpc: '2.0',
          error: { code: -32001, message: `Unknown MCP session: ${sessionId}` },
          id: null,
        });
        return;
      }
      await existing.handleRequest(req, res, req.body);
      return;
    }

    const body = req.body;
    const isInit = Array.isArray(body) ? body.some((m) => isInitializeRequest(m)) : isInitializeRequest(body);

    if (isInit) {
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => crypto.randomUUID(),
        onsessioninitialized: (sid) => {
          activeStreamableTransports.set(sid, transport);
        },
      });
      transport.onclose = () => {
        if (transport.sessionId) activeStreamableTransports.delete(transport.sessionId);
      };
      const server = createMcpServer({ key: verifiedKey, rawToken });
      await server.connect(transport);
      await transport.handleRequest(req, res, body);
      return;
    }

    const statelessTransport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    const server = createMcpServer({ key: verifiedKey, rawToken });
    res.on('close', () => {
      statelessTransport.close().catch(() => {});
      server.close().catch(() => {});
    });
    await server.connect(statelessTransport);
    await statelessTransport.handleRequest(req, res, body);
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
}
