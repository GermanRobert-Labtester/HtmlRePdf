/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Bot,
  X,
  Copy,
  Check,
  KeyRound,
  Activity,
  ShieldCheck,
  ShieldAlert,
  Plus,
  Trash2,
  Ban,
  RefreshCw,
  Server,
  Wrench,
  Radio,
  Download,
  Link2,
} from 'lucide-react';

type AgentScope = 'convert' | 'inspect' | 'security' | 'batch' | 'admin';

interface PublicAgentKey {
  id: string;
  label: string;
  prefix: string;
  scopes: AgentScope[];
  allowedTools?: string[];
  createdAt: string;
  lastUsedAt?: string;
  revoked: boolean;
  callCount: number;
  maxRequestsPerMinute?: number | null;
  maxOutputMegabytes?: number | null;
  usedOutputBytes?: number;
  expiresAt?: string | null;
}

interface AsyncAgentJobItem {
  jobId: string;
  toolOrEndpoint: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  createdAt: string;
  completedAt?: string;
  durationMs?: number;
  error?: string;
  webhookUrl?: string;
  webhookDeliveries?: Array<{ attemptedAt: string; statusCode?: number; ok: boolean; error?: string }>;
}

interface AgentActivityEntry {
  id: string;
  timestamp: string;
  transport: 'rest' | 'mcp';
  method: string;
  routeOrTool: string;
  keyId: string | null;
  keyLabel: string;
  scopes: AgentScope[];
  status: 'ok' | 'error' | 'denied';
  statusCode: number;
  durationMs: number;
  outputFile?: string;
  summary?: string;
}

interface AgentGovernanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify?: (msg: string) => void;
  latestFileName?: string;
}

const STUDIO_MCP_TOOLS: Array<{ name: string; cat: string; desc: string }> = [
  { name: 'html_to_pdf', cat: 'Render', desc: 'HTML/URL/File -> Vector PDF with rules, TOC, watermark & compression' },
  { name: 'print_to_pdf', cat: 'Render', desc: 'Emulate browser Print dialog honoring @media print & @page rules' },
  { name: 'preview_html', cat: 'Render', desc: 'Capture 2x PNG visual screenshot + console diagnostics' },
  { name: 'generate_booklet_cover', cat: 'Print', desc: 'Calculate exact spine mm & render wrap-around cover PDF' },
  { name: 'normalize_bleed_pdf', cat: 'Print', desc: 'Unify paper dimensions, margins & crop/bleed marks' },
  { name: 'impose_nup_pdf', cat: 'Print', desc: '2-up/4-up/6-up print grids or saddle-stitch booklet imposition' },
  { name: 'preflight_pdf', cat: 'Inspect', desc: 'Audit font embedding, image DPI, bleed boxes & compression savings' },
  { name: 'inspect_pdf', cat: 'Inspect', desc: 'Per-page dimensions, rotation, metadata, extracted text & search' },
  { name: 'list_pdfs', cat: 'Inspect', desc: 'List output directory PDFs with sizes & download URLs' },
  { name: 'extract_tables_invoice', cat: 'Data', desc: 'Coordinate-aligned table grids (CSV/Markdown) & invoice fields' },
  { name: 'mail_merge_pdf', cat: 'Data', desc: 'Bind CSV/JSON dataset records to HTML templates into PDFs' },
  { name: 'encrypt_pdf', cat: 'Security', desc: '128-bit user/owner password protection & reader permissions' },
  { name: 'sign_pdf', cat: 'Security', desc: 'Place drawn/stamped signature images onto PDF pages' },
  { name: 'acroform_pdf', cat: 'Forms', desc: 'Insert fillable AcroForm inputs, checkboxes, dropdowns & radios' },
  { name: 'qr_seal_pdf', cat: 'Security', desc: 'Embed cryptographic SHA-256 QR verification seal' },
  { name: 'qr_verify_pdf', cat: 'Security', desc: 'Verify sealed PDF integrity against SHA-256 checksum registry' },
  { name: 'redact_scan', cat: 'Security', desc: 'Auto-scan PII patterns returning normalized coordinate boxes' },
  { name: 'redact_pdf', cat: 'Security', desc: 'Burn permanent redaction boxes onto PDF pages' },
  { name: 'watermark_scrub_pdf', cat: 'Security', desc: 'Stamp diagonal/tiled watermarks & scrub document metadata' },
  { name: 'list_pdf_attachments', cat: 'Container', desc: 'Inspect embedded /EmbeddedFiles inside a PDF' },
  { name: 'attach_files_pdf', cat: 'Container', desc: 'Bundle CSV/JSON/HTML/asset files inside a PDF container' },
  { name: 'merge_pdfs', cat: 'Assembly', desc: 'Merge multiple PDFs with customizable executive cover page' },
  { name: 'split_pdf', cat: 'Assembly', desc: 'Split multi-page PDFs by custom range sets' },
  { name: 'extract_pages', cat: 'Assembly', desc: 'Extract specific pages into a standalone PDF' },
  { name: 'reorder_pdf', cat: 'Assembly', desc: 'Reorder PDF pages cleanly' },
  { name: 'build_outline_toc', cat: 'Assembly', desc: 'Inject sidebar /Outlines bookmarks & clickable TOC cover page' },
  { name: 'rotate_optimize_pdf', cat: 'Assembly', desc: 'Rotate pages 0/90/180/270° & optimize media streams' },
  { name: 'redline_diff', cat: 'Compare', desc: 'Word-level insertions/deletions diff highlighting across 2 PDFs' },
  { name: 'run_batch_recipe', cat: 'Batch', desc: 'Queue async multi-step automation recipes across PDFs' },
  { name: 'convert_markdown', cat: 'Render', desc: 'Markdown/MDX + YAML frontmatter + Mermaid + KaTeX -> PDF' },
  { name: 'unlock_pdf', cat: 'Security', desc: 'Decrypt password-locked PDF using user or owner password' },
  { name: 'convert_color_pdf', cat: 'Print', desc: 'Convert PDF color space to DeviceCMYK or DeviceGray' },
  { name: 'fill_acroform_pdf', cat: 'Forms', desc: 'Populate fillable AcroForm inputs and optionally flatten PDF' },
  { name: 'ocr_pdf', cat: 'Data', desc: 'Overlay invisible searchable vector OCR text layer onto scans' },
  { name: 'facturx_invoice_pdf', cat: 'Data', desc: 'Package EN16931 / BASIC Factur-X e-invoice with factur-x.xml' },
  { name: 'detect_clean_pages', cat: 'Assembly', desc: 'Detect & prune near-blank or visually duplicate pages' },
  { name: 'organize_pdf_pages', cat: 'Assembly', desc: 'Reorder, duplicate, delete, or rotate multi-page PDF sequence' },
  { name: 'create_signed_link', cat: 'Security', desc: 'Mint time-limited HMAC-signed output PDF download link' },
  { name: 'tile_poster_pdf', cat: 'Print', desc: 'Split page into 2x2/3x3/4x4 wall poster sheets with overlap & assembly map' },
  { name: 'sign_certificate_pdf', cat: 'Security', desc: 'Apply RSA-SHA256 / X.509 digital certificate seal & visual signature' },
  { name: 'verify_certificate_pdf', cat: 'Security', desc: 'Verify RSA-SHA256 / X.509 cryptographic signature & content hash' },
  { name: 'remediate_accessibility_pdf', cat: 'Compliance', desc: 'Remediate PDF/UA /Lang, /Title, /MarkInfo, figure alt-texts & reading order' },
  { name: 'convert_bilingual_contract', cat: 'Render', desc: 'Compile & render synchronized side-by-side dual-language contract PDF' },
  { name: 'stamp_vector_seal_pdf', cat: 'Security', desc: 'Stamp vector rubber seals with dynamic variables & 1D Code128 barcode' },
  { name: 'update_pdf_links', cat: 'Assembly', desc: 'Batch rewrite PDF URI links, append UTM params & add clickable hotspots' },
  { name: 'reflow_pdf_to_html_markdown', cat: 'Data', desc: 'Convert fixed-layout PDF back into semantic HTML5 & clean Markdown' },
  { name: 'extract_pdf_structured_json', cat: 'Data', desc: 'Extract unified LLM-ready JSON + optional schema-guided responseSchema filter' },
  { name: 'run_agent_workflow_chain', cat: 'Batch', desc: 'Execute atomic multi-step tool pipeline with automatic $PREV_FILE piping' },
  { name: 'impose_booklet_nup_pdf', cat: 'Print', desc: 'Impose PDF into 2-up, 4-up, or saddle-stitch booklet signatures' },
  { name: 'scan_and_redact_pii_pdf', cat: 'Security', desc: 'Auto-scan & redact PII/secrets + append Cryptographic Redaction Certificate' },
  { name: 'mail_merge_template_pdf', cat: 'Data', desc: 'CSV/JSON mail-merge into combined, individual, or .zip PDF bundles' },
  { name: 'convert_slide_deck_pdf', cat: 'Render', desc: 'Compile --- Markdown slides into 16:9 or 4:3 themed presentation PDF' },
  { name: 'package_pdf_portfolio', cat: 'Container', desc: 'Bundle PDFs & source assets into a PDF Portfolio with SHA-256 index cover' },
  { name: 'stamp_exhibit_tabs_pdf', cat: 'Assembly', desc: 'Stamp color-coded legal exhibit margin tabs & clickable Court Appendix Index' },
  { name: 'design_acroform_fields_pdf', cat: 'Forms', desc: 'Place fillable AcroForm TextFields, CheckBoxes, and Dropdowns visually' },
  { name: 'inject_clickable_toc_pdf', cat: 'Assembly', desc: 'Prepend clickable Table of Contents page + synchronized /Outlines' },
  { name: 'get_linux_runtime_telemetry', cat: 'Linux', desc: 'Inspect /proc/meminfo, /proc/loadavg, cgroups v2, /dev/shm pool & Chromium pool' },
  { name: 'discover_linux_system_fonts', cat: 'Linux', desc: 'List installed Linux system font families via fc-list & /usr/share/fonts' },
  { name: 'stamp_bates_numbering_pdf', cat: 'Legal', desc: 'Sequential multi-PDF Bates numbering stamp with embedded JSON/CSV manifest' },
  { name: 'build_executive_cover_and_slipsheets_pdf', cat: 'Assembly', desc: 'Prepend executive cover page & insert section divider slip-sheets' },
  { name: 'normalize_pdf_page_geometry', cat: 'Print', desc: 'Normalize mixed PDF pages to A4/Letter/Legal/A3 with crop & bleed boxes' },
  { name: 'generate_redline_comparison_pdf', cat: 'Compare', desc: 'Generate visual page-by-page diff & redline audit report PDF' },
  { name: 'run_linux_pdf_accelerator', cat: 'Linux', desc: 'Run poppler/qpdf/gs native CLI PDF acceleration or pure-JS fallback' },
  { name: 'register_custom_linux_font', cat: 'Linux', desc: 'Hot-load custom .ttf/.otf/.woff2 font into /dev/shm & fontconfig' },
  { name: 'execute_agent_batch', cat: 'Batch', desc: 'Execute parallel or sequential multi-tool batch multiplexer' },
  { name: 'get_async_agent_job_status', cat: 'Batch', desc: 'Poll background async agent job status & signed webhook deliveries' },
  { name: 'export_sdk_tool_schemas', cat: 'Inspect', desc: 'Export OpenAI, Anthropic, Gemini or MCP tool schemas as JSON' },
  { name: 'assert_pdf_contract', cat: 'Compare', desc: 'Evaluate deterministic page, text, regex, PII & signature PDF assertions' },
  { name: 'stamp_guilloche_security_pattern_pdf', cat: 'Security', desc: 'Stamp mathematical vector guilloche security rosettes & microtext' },
  { name: 'generate_print_chart_svg', cat: 'Render', desc: 'Compile donut, stacked-bar, multi-line & KPI strip print-safe SVG charts' },
  { name: 'stamp_vector_callouts_pdf', cat: 'Assembly', desc: 'Overlay vector leader-line callout pins & BOM index onto PDF pages' },
  { name: 'stamp_vector_border_frame_pdf', cat: 'Print', desc: 'Draw vector legal rules, engineering title blocks & certificate frames' },
  { name: 'stamp_provenance_watermark_pdf', cat: 'Security', desc: 'Stamp HMAC-SHA256 provenance watermark, canary & micro-dots' },
  { name: 'prepend_executive_briefing_pdf', cat: 'Assembly', desc: 'Synthesize and prepend executive briefing abstract page' },
  { name: 'compile_academic_citations_pdf', cat: 'Render', desc: 'Compile IEEE/APA/Bluebook citations, footnotes & bibliography PDF' },
  { name: 'build_pdf_bookmarks_and_destinations', cat: 'Assembly', desc: 'Inject hierarchical /Outlines tree & named destinations' },
  { name: 'get_linux_psi_pressure', cat: 'Linux', desc: 'Inspect Linux PSI /proc/pressure CPU/IO/Memory stall metrics' },
  { name: 'configure_linux_cpu_affinity', cat: 'Linux', desc: 'Configure Linux worker CPU core pinning mask (taskset)' },
  { name: 'configure_linux_process_priority', cat: 'Linux', desc: 'Set Linux nice CPU priority and ionice I/O scheduling class' },
  { name: 'manage_linux_tmpfs_asset_cache', cat: 'Linux', desc: 'Warm, inspect, or clear ephemeral /dev/shm asset ring cache' },
  { name: 'run_linux_fd_watchdog', cat: 'Linux', desc: 'Monitor /proc/self/fd descriptors and reap stale temp handles' },
  { name: 'inspect_pdf_images_linux', cat: 'Linux', desc: 'Inspect embedded PDF raster images natively via Poppler pdfimages' },
  { name: 'switch_linux_chromium_profile', cat: 'Linux', desc: 'Switch hardened Seccomp / Chromium headless flag profiles' },
  { name: 'summarize_pdf_for_llm', cat: 'Data', desc: 'Token-budgeted extractive PDF context summarizer for LLMs' },
  { name: 'patch_and_render_document', cat: 'Render', desc: 'Apply incremental HTML/CSS delta patches with optimistic ETags' },
  { name: 'route_agent_intent', cat: 'Inspect', desc: 'Semantic natural-language goal router to optimal MCP tools' },
  { name: 'validate_and_coerce_tool_params', cat: 'Inspect', desc: 'Pre-flight schema validator & auto-coercer for agent args' },
  { name: 'manage_agent_resource_lock', cat: 'Batch', desc: 'Acquire, renew, or release multi-agent TTL resource lease locks' },
  { name: 'replay_agent_execution_trace', cat: 'Batch', desc: 'Replay deterministic recorded flight-recorder execution traces' },
  { name: 'configure_agent_circuit_breaker', cat: 'Batch', desc: 'Configure self-healing retry & circuit-breaker thresholds' },
  { name: 'stream_pdf_pages_ndjson', cat: 'Data', desc: 'Stream memory-safe NDJSON per-page text/metrics chunks' },
  { name: 'get_agent_telemetry_leaderboard', cat: 'Inspect', desc: 'Inspect per-agent latency, token savings & success leaderboard' },
  { name: 'generate_blueprint_grid', cat: 'Print', desc: 'Generate 30-deg isometric/blueprint SVG grids or PDF underlays' },
  { name: 'generate_advanced_svg_chart', cat: 'Render', desc: 'Compile Sankey, Funnel, Waterfall, Donut, Bar & KPI SVG charts' },
  { name: 'generate_branded_verification_badge', cat: 'Security', desc: 'Generate branded QR / ECC-200 DataMatrix verification seals' },
  { name: 'audit_cmyk_ink_density', cat: 'Print', desc: 'Audit document colors for CMYK Total Area Coverage (TAC%)' },
  { name: 'generate_vector_divider_ornament', cat: 'Render', desc: 'Compile parametric diamond, hairline, fleuron & ribbon SVG rules' },
  // Phase 9: Core PDF & Publishing Features (A1-A5)
  { name: 'stamp_rfc3161_timestamp_pdf', cat: 'Security', desc: 'Embed cryptographic RFC-3161 audit trail and Merkle timestamp seal' },
  { name: 'typeset_multicolumn_magazine_pdf', cat: 'Render', desc: 'Automated 2/3/4 column magazine & newspaper typesetter with drop caps' },
  { name: 'compile_calculated_acroform_pdf', cat: 'Forms', desc: 'Compile dynamic computed AcroForm formulas and validation rules' },
  { name: 'assemble_dataroom_deal_binder_pdf', cat: 'Assembly', desc: 'Assemble M&A deal binder with dynamic index, slipsheets and Bates stamps' },
  { name: 'run_vdp_matrix_stream_pdf', cat: 'Data', desc: 'Variable Data Publishing batch matrix streamer with template substitution' },

  // Phase 9: Fedora Linux Optimizations (B1-B11)
  { name: 'run_fedora_transient_cgroup_scope', cat: 'Linux', desc: 'Run compute-heavy tasks in isolated systemd transient cgroup scopes' },
  { name: 'audit_fedora_selinux_context', cat: 'Linux', desc: 'Audit and remediate SELinux contexts, booleans, and denial logs' },
  { name: 'inspect_fedora_rpm_dependencies', cat: 'Linux', desc: 'Inspect system RPM and DNF native binary packages and dependencies' },
  { name: 'get_fedora_zram_telemetry', cat: 'Linux', desc: 'Inspect zram-generator swap compression telemetry and algorithms' },
  { name: 'switch_fedora_tuned_profile', cat: 'Linux', desc: 'Query and switch tuned-adm system performance profiles' },
  { name: 'verify_fedora_fapolicyd_ima', cat: 'Linux', desc: 'Verify file access policies and IMA integrity measurement trust database' },
  { name: 'manage_fedora_btrfs_reflink_scratch', cat: 'Linux', desc: 'Manage Btrfs copy-on-write subvolumes and instantaneous reflink clones' },
  { name: 'compile_fedora_headless_font_cache', cat: 'Linux', desc: 'Compile headless Fontconfig cache and verify PipeWire audio state' },
  { name: 'inspect_fedora_auditd_anomalies', cat: 'Linux', desc: 'Track auditd syscall logs and sandbox security violation events' },
  { name: 'configure_fedora_oomd_shield', cat: 'Linux', desc: 'Configure systemd-oomd and earlyoom memory pressure shields' },
  { name: 'enforce_fedora_crypto_policy', cat: 'Linux', desc: 'Enforce system cryptographic policies and post-quantum digests' },

  // Phase 9: AI Agent Working Optimizations (C1-C9)
  { name: 'dry_run_agent_tool_sandbox', cat: 'Inspect', desc: 'Speculatively simulate tool execution without mutating disk or state' },
  { name: 'execute_agent_saga_transaction', cat: 'Batch', desc: 'Execute multi-step compensating saga transactions with rollback safety' },
  { name: 'project_agent_response_fields', cat: 'Inspect', desc: 'Project partial JSON response fields using RFC-6901 pointers' },
  { name: 'lookup_or_store_agent_semantic_cache', cat: 'Data', desc: 'Query or store semantic tool call cache using 64-bit SimHash dedup' },
  { name: 'compress_html_ast_for_agent', cat: 'Data', desc: 'Compress HTML AST and prune decorative noise to minimize prompt tokens' },
  { name: 'manage_agent_dead_letter_queue', cat: 'Batch', desc: 'Inspect dead-letter queue and execute self-healing retry repair workers' },
  { name: 'schedule_agent_priority_lane_job', cat: 'Batch', desc: 'Schedule priority-lane jobs using Weighted Fair Queuing (WFQ)' },
  { name: 'verify_agent_tool_call_receipt', cat: 'Security', desc: 'Verify cryptographic tool call non-repudiation receipts and hash chain' },
  { name: 'execute_agent_registered_macro', cat: 'Batch', desc: 'Register and execute reusable agent tool macros and workflows' },

  // Phase 9: Vector Graphics & Prepress Enhancements (D1-D5)
  { name: 'generate_vector_halftone_stipple_svg', cat: 'Render', desc: 'Generate vector halftone stipple patterns and stamp onto PDF' },
  { name: 'generate_polar_rose_chord_svg', cat: 'Render', desc: 'Compile SVG polar rose, Nightingale coxcomb and chord diagrams' },
  { name: 'generate_guilloche_rosette_seal_svg', cat: 'Security', desc: 'Generate parametric guilloche rosette seals and security borders' },
  { name: 'simulate_spot_foil_plates_pdf', cat: 'Print', desc: 'Simulate prepress Pantone spot-color and metallic foil separation plates' },
  { name: 'generate_cad_dimension_overlay_svg', cat: 'Render', desc: 'Generate vector CAD leader arrows, dimension lines and callout overlays' },
];

const SCOPE_OPTIONS: Array<{ id: AgentScope; label: string; desc: string }> = [
  { id: 'convert', label: 'convert', desc: 'HTML/URL rendering, covers, assembly' },
  { id: 'inspect', label: 'inspect', desc: 'Preflight, table extraction, diffs, text' },
  { id: 'security', label: 'security', desc: 'Encrypt, redact, sign, QR seal, attach' },
  { id: 'batch', label: 'batch', desc: 'Mail-merge, merge/split, background jobs' },
  { id: 'admin', label: 'admin', desc: 'Full unrestricted studio tool access' },
];

export const AgentGovernanceModal: React.FC<AgentGovernanceModalProps> = ({
  isOpen,
  onClose,
  onNotify,
  latestFileName,
}) => {
  const [activeTab, setActiveTab] = useState<'connect' | 'governance' | 'playground'>('connect');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toolFilter, setToolFilter] = useState<string>('');

  // Governance state
  const [keys, setKeys] = useState<PublicAgentKey[]>([]);
  const [activity, setActivity] = useState<AgentActivityEntry[]>([]);
  const [asyncJobs, setAsyncJobs] = useState<AsyncAgentJobItem[]>([]);
  const [strictAuthLock, setStrictAuthLock] = useState<boolean>(false);
  const [studioAgentPolicy, setStudioAgentPolicy] = useState<{
    autoCoercionLevel: string;
    defaultTokenBudgetCap: number;
    autoSignReceipts: boolean;
    semanticCacheDefault: boolean;
  } | null>(null);
  const [newKeyLabel, setNewKeyLabel] = useState<string>('Claude Desktop Agent');
  const [selectedScopes, setSelectedScopes] = useState<AgentScope[]>(['convert', 'inspect', 'batch']);
  const [toolAllowlistPreset, setToolAllowlistPreset] = useState<string>('*');
  const [newKeyRpm, setNewKeyRpm] = useState<string>('60');
  const [newKeyQuotaMb, setNewKeyQuotaMb] = useState<string>('250');
  const [newKeyExpiry, setNewKeyExpiry] = useState<string>('');
  const [revealedToken, setRevealedToken] = useState<string | null>(null);
  const [isLoadingGov, setIsLoadingGov] = useState<boolean>(false);

  // SDK Schema Exporter (E4)
  const [schemaFormat, setSchemaFormat] = useState<'openai' | 'anthropic' | 'gemini'>('openai');
  const [schemaCategory, setSchemaCategory] = useState<string>('');
  const [schemaExportJson, setSchemaExportJson] = useState<string>('');
  const [schemaExportCount, setSchemaExportCount] = useState<number>(STUDIO_MCP_TOOLS.length);

  // Live SSE Tail & Signed Links
  const [sseLive, setSseLive] = useState<boolean>(true);
  const [sseConnected, setSseConnected] = useState<boolean>(false);
  const [shareFileName, setShareFileName] = useState<string>('');
  const [shareTtlSeconds, setShareTtlSeconds] = useState<number>(3600);
  const [mintedShareUrl, setMintedShareUrl] = useState<{ url: string; expiresAt: string } | null>(null);

  // Interactive Playground & Agent Ops state
  const [pgAction, setPgAction] = useState<'extract-json' | 'agent-chain' | 'stamp-seal' | 'reflow' | 'assert-contract'>('agent-chain');
  const [pgBatchMode, setPgBatchMode] = useState<boolean>(false);
  const [pgBatchJson, setPgBatchJson] = useState<string>(
    JSON.stringify(
      {
        mode: 'parallel',
        maxConcurrency: 3,
        requests: [
          { id: 'r1', tool: 'list_pdfs', args: {} },
          { id: 'r2', tool: 'generate_print_chart_svg', args: { chartType: 'kpi-strip', title: 'Agent Batch KPI' } },
          { id: 'r3', tool: 'get_linux_runtime_telemetry', args: {} },
        ],
      },
      null,
      2
    )
  );
  const [pgBatchResults, setPgBatchResults] = useState<Array<{ id: any; tool: string; ok: boolean; status: number; durationMs: number; error?: string }>>([]);
  const [pgDryRun, setPgDryRun] = useState<boolean>(false);
  const [pgAsync202, setPgAsync202] = useState<boolean>(false);
  const [pgSseStream, setPgSseStream] = useState<boolean>(true);
  const [pgSkipUnchanged, setPgSkipUnchanged] = useState<boolean>(false);
  const [pgNamespace, setPgNamespace] = useState<string>('ci-sandbox-01');
  const [pgResponseSchema, setPgResponseSchema] = useState<string>(
    '{\n  "invoiceNumber": "string",\n  "totalAmount": "number",\n  "emails": "array"\n}'
  );
  const [pgIdempotencyKey, setPgIdempotencyKey] = useState<string>('idem-demo-001');
  const [pgRunning, setPgRunning] = useState<boolean>(false);
  const [pgResponse, setPgResponse] = useState<string>('');
  const [pgSnippetLang, setPgSnippetLang] = useState<'curl' | 'python' | 'ts' | 'bash-cli' | 'gh-actions'>('curl');

  // Phase 8 D1-D9 Agent Optimizations State
  const [agentLocks, setAgentLocks] = useState<Array<{ resource: string; agentId: string; leaseToken: string; expiresAt: string }>>([]);
  const [lockResource, setLockResource] = useState<string>('report.pdf');
  const [lockAgentId, setLockAgentId] = useState<string>('agent-worker-alpha');
  const [lockTtl, setLockTtl] = useState<number>(120);
  const [agentTraces, setAgentTraces] = useState<Array<{ id: string; timestamp: string; transport: string; toolOrEndpoint: string; status: string; durationMs: number; coercionsApplied: number; summary: string }>>([]);
  const [circuitBreaker, setCircuitBreaker] = useState<{ state: string; failureThreshold: number; cooldownSeconds: number; maxRetries: number; consecutiveFailures: number; totalTrips: number; totalRetries: number } | null>(null);
  const [cbThreshold, setCbThreshold] = useState<number>(3);
  const [cbCooldown, setCbCooldown] = useState<number>(20);
  const [cbMaxRetries, setCbMaxRetries] = useState<number>(1);
  const [leaderboard, setLeaderboard] = useState<{ totalCalls: number; totalTokensSaved: number; totalEstimatedCostUsd: number; tools: Array<{ tool: string; calls: number; successes: number; avgLatencyMs: number; p95LatencyMs: number; totalTokensSaved: number; estimatedCostUsd: number }> } | null>(null);

  const [sumMaxTokens, setSumMaxTokens] = useState<number>(1200);
  const [sumFocus, setSumFocus] = useState<string>('');
  const [sumOutput, setSumOutput] = useState<string>('');
  const [deltaDocId, setDeltaDocId] = useState<string>('agent-draft-01');
  const [deltaEtag, setDeltaEtag] = useState<string>('');
  const [deltaPatchText, setDeltaPatchText] = useState<string>('<p>Appended executive milestone via delta-patch API.</p>');
  const [deltaOutput, setDeltaOutput] = useState<string>('');
  const [intentGoal, setIntentGoal] = useState<string>('redact ssn and stamp provenance watermark');
  const [intentOutput, setIntentOutput] = useState<any | null>(null);
  const [coerceTool, setCoerceTool] = useState<string>('html_to_pdf');
  const [coerceParamsRaw, setCoerceParamsRaw] = useState<string>('{"html":"<h1>Coerced</h1>","scale":"1.25","printBackground":"true","pageSize":"a4"}');
  const [coerceOutput, setCoerceOutput] = useState<any | null>(null);
  const [ndjsonOutput, setNdjsonOutput] = useState<string>('');

  // Phase 9 C1-C9 Agent Governance State
  const [dryRunTool, setDryRunTool] = useState<string>('stamp_rfc3161_timestamp_pdf');
  const [dryRunParams, setDryRunParams] = useState<string>('{"fileName":"report.pdf","authorityName":"Fedora TSA"}');
  const [dryRunResult, setDryRunResult] = useState<any | null>(null);

  const [sagaSteps, setSagaSteps] = useState<string>(
    JSON.stringify([
      { name: 'step1', tool: 'typeset_multicolumn_magazine_pdf', params: { title: 'Saga Mag', columns: 3 }, compensateTool: 'list_pdfs' },
      { name: 'step2', tool: 'stamp_rfc3161_timestamp_pdf', params: { fileName: 'output.pdf' }, compensateTool: 'list_pdfs' }
    ], null, 2)
  );
  const [sagaResult, setSagaResult] = useState<any | null>(null);

  const [projectorPayload, setProjectorPayload] = useState<string>('{"document":{"meta":{"title":"Sample"},"pages":[{"num":1,"text":"First"}]}}');
  const [projectorPointers, setProjectorPointers] = useState<string>('/document/meta/title, /document/pages/0/text');
  const [projectorResult, setProjectorResult] = useState<any | null>(null);

  const [cachePrompt, setCachePrompt] = useState<string>('Summarize Q4 executive revenue and risk');
  const [cacheResult, setCacheResult] = useState<any | null>(null);
  const [cacheStats, setCacheStats] = useState<any | null>(null);

  const [astHtmlInput, setAstHtmlInput] = useState<string>('<div class="header" style="color:red"><h1 id="t1">Title</h1><p class="body">Text content to preserve</p><span class="deco ornament">***</span></div>');
  const [astPruningLevel, setAstPruningLevel] = useState<'minimal' | 'aggressive' | 'extreme'>('aggressive');
  const [astCompressResult, setAstCompressResult] = useState<any | null>(null);

  const [footprintPages, setFootprintPages] = useState<number>(5);
  const [footprintTokens, setFootprintTokens] = useState<number>(2400);
  const [footprintOutputTokens, setFootprintOutputTokens] = useState<number>(850);
  const [footprintGreenOpt, setFootprintGreenOpt] = useState<boolean>(true);
  const [footprintResult, setFootprintResult] = useState<any | null>(null);

  const [dlqItems, setDlqItems] = useState<any[]>([]);
  const [dlqStats, setDlqStats] = useState<any | null>(null);

  const [wfqPriority, setWfqPriority] = useState<'critical' | 'interactive' | 'background'>('interactive');
  const [wfqTool, setWfqTool] = useState<string>('html_to_pdf');
  const [wfqQueueState, setWfqQueueState] = useState<any | null>(null);

  const [receiptsLedger, setReceiptsLedger] = useState<any[]>([]);
  const [receiptChainStatus, setReceiptChainStatus] = useState<any | null>(null);

  const [macroList, setMacroList] = useState<any[]>([]);
  const [selectedMacroName, setSelectedMacroName] = useState<string>('fast-executive-briefing');
  const [macroExecResult, setMacroExecResult] = useState<any | null>(null);

  const [grammarRawInput, setGrammarRawInput] = useState<string>('```json\n{ "fileName": "report", "startNumber": "100", "background": "true", }\n```');
  const [grammarToolTarget, setGrammarToolTarget] = useState<string>('stamp_bates_numbering_pdf');
  const [grammarResult, setGrammarResult] = useState<any | null>(null);
  const [grammarRunning, setGrammarRunning] = useState<boolean>(false);
  const [grammarError, setGrammarError] = useState<string | null>(null);

  const [visionCritiqueTarget, setVisionCritiqueTarget] = useState<string>('');
  const [visionDensityMode, setVisionDensityMode] = useState<string>('balanced-corporate');
  const [visionCritiqueResult, setVisionCritiqueResult] = useState<any | null>(null);
  const [visionCritiqueRunning, setVisionCritiqueRunning] = useState<boolean>(false);
  const [visionCritiqueError, setVisionCritiqueError] = useState<string | null>(null);

  const [styleMemories, setStyleMemories] = useState<any[]>([]);
  const [styleSearchQuery, setStyleSearchQuery] = useState<string>('board financial report style');
  const [newStyleName, setNewStyleName] = useState<string>('');
  const [newStyleColor, setNewStyleColor] = useState<string>('#0f2a44');
  const [newStyleHeading, setNewStyleHeading] = useState<string>('Georgia, serif');
  const [newStylePageSize, setNewStylePageSize] = useState<string>('A4');
  const [recalledMemory, setRecalledMemory] = useState<any | null>(null);
  const [styleRunning, setStyleRunning] = useState<boolean>(false);
  const [styleError, setStyleError] = useState<string | null>(null);

  const [sseMultiplexerState, setSseMultiplexerState] = useState<any | null>(null);
  const [isEmittingSse, setIsEmittingSse] = useState<boolean>(false);

  const loadGovernance = async () => {
    setIsLoadingGov(true);
    try {
      const [govRes, jobsRes, locksRes, tracesRes, cbRes, lbRes, scRes, dlqRes, wfqRes, rcpRes, macRes, styRes, sseRes] = await Promise.all([
        fetch('/api/agent-governance/status', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-jobs', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-locks', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-traces', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-circuit-breaker', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-leaderboard', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-semantic-cache', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-dlq', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-wfq-scheduler', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-receipts', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-macros', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-style-memory', { headers: { 'X-Studio-UI': '1' } }),
        fetch('/api/agent-sse-progress', { headers: { 'X-Studio-UI': '1' } }),
      ]);
      if (scRes.ok) setCacheStats(await scRes.json());
      if (dlqRes.ok) {
        const d = await dlqRes.json();
        setDlqStats(d);
        setDlqItems(Array.isArray(d.deadLetterItems) ? d.deadLetterItems : []);
      }
      if (wfqRes.ok) setWfqQueueState(await wfqRes.json());
      if (rcpRes.ok) {
        const r = await rcpRes.json();
        const receiptsList = Array.isArray(r.receipts)
          ? r.receipts
          : Array.isArray(r.receipts?.receipts)
          ? r.receipts.receipts
          : [];
        setReceiptsLedger(receiptsList);
      }
      if (macRes.ok) {
        const m = await macRes.json();
        setMacroList(Array.isArray(m.macros) ? m.macros : Array.isArray(m.macros?.macros) ? m.macros.macros : []);
      }
      if (styRes.ok) {
        const s = await styRes.json();
        setStyleMemories(Array.isArray(s.memories) ? s.memories : Array.isArray(s.memories?.memories) ? s.memories.memories : []);
      }
      if (sseRes.ok) {
        setSseMultiplexerState(await sseRes.json());
      }
      if (govRes.ok) {
        const data = await govRes.json();
        setKeys(data.keys || []);
        setActivity(data.activity || []);
        setStrictAuthLock(Boolean(data.settings?.requireKeyForExternalAgents));
        if (data.studioAgentPolicy) setStudioAgentPolicy(data.studioAgentPolicy);
      }
      if (jobsRes.ok) {
        const jd = await jobsRes.json();
        setAsyncJobs(Array.isArray(jd.jobs) ? jd.jobs : []);
      }
      if (locksRes.ok) {
        const ld = await locksRes.json();
        setAgentLocks(Array.isArray(ld.locks) ? ld.locks : []);
      }
      if (tracesRes.ok) {
        const td = await tracesRes.json();
        setAgentTraces(Array.isArray(td.traces) ? td.traces : []);
      }
      if (cbRes.ok) {
        const cd = await cbRes.json();
        setCircuitBreaker(cd);
        setCbThreshold(Number(cd.failureThreshold ?? 3));
        setCbCooldown(Number(cd.cooldownSeconds ?? 20));
        setCbMaxRetries(Number(cd.maxRetries ?? 1));
      }
      if (lbRes.ok) {
        setLeaderboard(await lbRes.json());
      }
    } finally {
      setIsLoadingGov(false);
    }
  };

  const loadSdkSchemas = async (fmt: 'openai' | 'anthropic' | 'gemini', cat: string) => {
    try {
      const params = new URLSearchParams({ format: fmt });
      if (cat.trim()) params.set('category', cat.trim());
      const res = await fetch(`/api/agent-schemas?${params.toString()}`, { headers: { 'X-Studio-UI': '1' } });
      if (res.ok) {
        const data = await res.json();
        setSchemaExportCount(Number(data.count ?? STUDIO_MCP_TOOLS.length));
        setSchemaExportJson(JSON.stringify(data, null, 2));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadGovernance();
      loadSdkSchemas(schemaFormat, schemaCategory);
      setRevealedToken(null);
      setMintedShareUrl(null);
      if (latestFileName) setShareFileName(latestFileName);
    }
  }, [isOpen, latestFileName]);

  const runFootprintEstimate = async (pages: number, inTokens: number, outTokens: number, green: boolean) => {
    try {
      const res = await fetch('/api/agent-compute-footprint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({
          toolNames: ['html_to_pdf'],
          pageCount: pages,
          inputTokens: inTokens,
          outputTokens: outTokens,
          regionGridIntensityGCo2PerKwh: 285,
          enableGreenOptimizations: green,
        }),
      });
      if (res.ok) setFootprintResult(await res.json());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (isOpen && !footprintResult) {
      runFootprintEstimate(5, 2400, 850, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeTab === 'connect') {
      loadSdkSchemas(schemaFormat, schemaCategory);
    }
  }, [isOpen, activeTab, schemaFormat, schemaCategory]);

  // Poll async jobs while any queued/running jobs exist
  useEffect(() => {
    if (!isOpen) return;
    const hasPending = asyncJobs.some((j) => j.status === 'queued' || j.status === 'running');
    if (!hasPending) return;
    const t = setInterval(async () => {
      try {
        const r = await fetch('/api/agent-jobs', { headers: { 'X-Studio-UI': '1' } });
        if (r.ok) {
          const jd = await r.json();
          setAsyncJobs(Array.isArray(jd.jobs) ? jd.jobs : []);
        }
      } catch {
        // ignore
      }
    }, 1500);
    return () => clearInterval(t);
  }, [isOpen, asyncJobs]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'governance' || !sseLive) {
      setSseConnected(false);
      return;
    }
    const es = new EventSource('/api/agent-governance/activity/stream');
    es.onopen = () => setSseConnected(true);
    es.addEventListener('snapshot', (ev) => {
      try {
        const items = JSON.parse((ev as MessageEvent).data) as AgentActivityEntry[];
        if (Array.isArray(items) && items.length > 0) {
          setActivity(items);
        }
      } catch {
        // ignore
      }
    });
    es.addEventListener('activity', (ev) => {
      try {
        const item = JSON.parse((ev as MessageEvent).data) as AgentActivityEntry;
        if (item && item.id) {
          setActivity((prev) => [item, ...prev.filter((x) => x.id !== item.id)].slice(0, 150));
        }
      } catch {
        // ignore
      }
    });
    es.onerror = () => setSseConnected(false);
    return () => {
      es.close();
      setSseConnected(false);
    };
  }, [isOpen, activeTab, sseLive]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const appOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const stdioSnippet = JSON.stringify(
    {
      mcpServers: {
        'html2pdf-studio': {
          command: 'npx',
          args: ['-y', 'tsx', 'bin/mcp-stdio.ts'],
        },
      },
    },
    null,
    2
  );
  const httpMcpSnippet = JSON.stringify(
    {
      mcpServers: {
        'html2pdf-studio': {
          type: 'streamable-http',
          url: `${appOrigin}/mcp`,
          headers: revealedToken ? { Authorization: `Bearer ${revealedToken}` } : undefined,
        },
      },
    },
    null,
    2
  );

  const handleCopy = async (val: string, id: string) => {
    await navigator.clipboard.writeText(val);
    setCopiedId(id);
    onNotify?.('Copied snippet to clipboard');
    setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 1800);
  };

  const handleCreateKey = async () => {
    if (selectedScopes.length === 0) return;
    const allowedTools =
      toolAllowlistPreset === '*'
        ? ['*']
        : toolAllowlistPreset
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    const rpmNum = Number(newKeyRpm);
    const quotaMbNum = Number(newKeyQuotaMb);
    const res = await fetch('/api/agent-keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
      body: JSON.stringify({
        label: newKeyLabel,
        scopes: selectedScopes,
        allowedTools,
        maxRequestsPerMinute: Number.isFinite(rpmNum) && rpmNum > 0 ? rpmNum : null,
        maxOutputMegabytes: Number.isFinite(quotaMbNum) && quotaMbNum > 0 ? quotaMbNum : null,
        expiresAt: newKeyExpiry.trim() ? new Date(newKeyExpiry).toISOString() : null,
      }),
    });
    const data = await res.json();
    if (res.ok && data.plaintextToken) {
      setRevealedToken(data.plaintextToken);
      setKeys((prev) => [data.key, ...prev]);
      onNotify?.(`Scoped key "${data.key.label}" created`);
    }
  };

  const handleResetKeyUsage = async (id: string) => {
    const res = await fetch(`/api/agent-keys/${encodeURIComponent(id)}/reset-usage`, {
      method: 'POST',
      headers: { 'X-Studio-UI': '1' },
    });
    if (res.ok) {
      const data = await res.json();
      setKeys((prev) => prev.map((k) => (k.id === id ? data.key : k)));
      onNotify?.('Reset agent key byte quota usage to 0 MB');
    }
  };

  const handleReplayWebhook = async (jobId: string) => {
    const res = await fetch(`/api/agent-jobs/${encodeURIComponent(jobId)}/replay-webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (res.ok) {
      loadGovernance();
      onNotify?.(`Replayed webhook for ${jobId}`);
    } else {
      onNotify?.(data.error || 'Webhook replay failed');
    }
  };

  const handleRevokeKey = async (id: string, mode: 'revoke' | 'delete' = 'revoke') => {
    const res = await fetch(`/api/agent-governance/keys/${encodeURIComponent(id)}?mode=${mode}`, {
      method: 'DELETE',
      headers: { 'X-Studio-UI': '1' },
    });
    const data = await res.json();
    if (res.ok) setKeys(data.keys || []);
  };

  const handleToggleStrictLock = async () => {
    const nextVal = !strictAuthLock;
    const res = await fetch('/api/agent-governance/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
      body: JSON.stringify({ requireKeyForExternalAgents: nextVal }),
    });
    if (res.ok) {
      setStrictAuthLock(nextVal);
      onNotify?.(
        nextVal
          ? 'Strict Agent Auth Lock enabled for external API/MCP calls'
          : 'External Agent Auth set to Optional mode'
      );
    }
  };

  const handleClearActivity = async () => {
    await fetch('/api/agent-governance/activity', {
      method: 'DELETE',
      headers: { 'X-Studio-UI': '1' },
    });
    setActivity([]);
  };

  const handleMintSignedLink = async () => {
    if (!shareFileName.trim()) return;
    const res = await fetch('/api/signed-links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
      body: JSON.stringify({ fileName: shareFileName.trim(), ttlSeconds: shareTtlSeconds }),
    });
    const data = await res.json();
    if (res.ok && data.absoluteUrl) {
      setMintedShareUrl({ url: data.absoluteUrl, expiresAt: data.expiresAt });
      onNotify?.(`Minted ephemeral signed download link for ${data.fileName}`);
    } else {
      onNotify?.(data.error || 'Could not mint signed download link');
    }
  };

  const filteredTools = STUDIO_MCP_TOOLS.filter(
    (t) =>
      !toolFilter.trim() ||
      t.name.toLowerCase().includes(toolFilter.toLowerCase()) ||
      t.cat.toLowerCase().includes(toolFilter.toLowerCase()) ||
      t.desc.toLowerCase().includes(toolFilter.toLowerCase())
  );

  return (
    <div
      data-testid="agent-governance-modal"
      onClick={onClose}
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-600/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-200 dark:border-indigo-500/30">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                AI Agents, MCP Suite ({STUDIO_MCP_TOOLS.length} Tools) &amp; Key Governance
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Full Studio MCP + OpenAPI 3.1 parity, batch multiplexing, async jobs, SDK schemas &amp; per-key RPM/quota governance
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Nav Tabs */}
        <div className="px-6 pt-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between">
          <div className="flex gap-2">
            <button
              type="button"
              data-testid="agent-tab-connect"
              onClick={() => setActiveTab('connect')}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition flex items-center gap-1.5 ${
                activeTab === 'connect'
                  ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Discovery &amp; {STUDIO_MCP_TOOLS.length} MCP Tools</span>
            </button>
            <button
              type="button"
              data-testid="agent-tab-governance"
              onClick={() => {
                setActiveTab('governance');
                loadGovernance();
              }}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition flex items-center gap-1.5 ${
                activeTab === 'governance'
                  ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Scoped Keys &amp; Live Activity ({activity.length})</span>
            </button>
            <button
              type="button"
              data-testid="agent-tab-playground"
              onClick={() => setActiveTab('playground')}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition flex items-center gap-1.5 ${
                activeTab === 'playground'
                  ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Interactive Playground &amp; Chaining</span>
            </button>
          </div>
          <div className="text-[11px] font-mono text-slate-500 pb-2">
            {strictAuthLock ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Auth: Strict Bearer Required</span>
            ) : (
              <span>Auth: Open / Optional Key</span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
          {activeTab === 'connect' ? (
            <>
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-1.5">
                  1. Agent Discovery, OpenAPI 3.1 &amp; LLM Specs:
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {[
                    { label: 'Streamable HTTP MCP', url: `${appOrigin}/mcp`, key: 'mcp-stream' },
                    { label: 'Legacy HTTP+SSE MCP', url: `${appOrigin}/sse`, key: 'mcp-sse' },
                    { label: 'OpenAPI 3.1 Full Schema', url: `${appOrigin}/openapi.json`, key: 'openapi' },
                    { label: 'llms.txt (Agent Context)', url: `${appOrigin}/llms.txt`, key: 'llms' },
                    { label: 'MCP Well-Known Manifest', url: `${appOrigin}/.well-known/mcp.json`, key: 'wk-mcp' },
                    { label: 'A2A Agent Card', url: `${appOrigin}/.well-known/agent.json`, key: 'wk-agent' },
                  ].map((ep) => (
                    <div
                      key={ep.key}
                      className="bg-slate-50 dark:bg-slate-950 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{ep.label}</div>
                        <div className="font-mono text-[11px] text-indigo-700 dark:text-indigo-300 truncate">{ep.url}</div>
                      </div>
                      <button
                        onClick={() => handleCopy(ep.url, ep.key)}
                        className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0"
                      >
                        {copiedId === ep.key ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-1">
                    2a. Streamable HTTP MCP Client Config:
                  </span>
                  <div className="relative">
                    <pre className="bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800 font-mono text-[10px] text-slate-800 dark:text-slate-300 overflow-x-auto">
                      {httpMcpSnippet}
                    </pre>
                    <button
                      onClick={() => handleCopy(httpMcpSnippet, 'http-mcp')}
                      className="absolute top-2 right-2 px-2 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-[10px] flex items-center gap-1"
                    >
                      {copiedId === 'http-mcp' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-1">
                    2b. Local Stdio MCP Config:
                  </span>
                  <div className="relative">
                    <pre className="bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800 font-mono text-[10px] text-slate-800 dark:text-slate-300 overflow-x-auto">
                      {stdioSnippet}
                    </pre>
                    <button
                      onClick={() => handleCopy(stdioSnippet, 'stdio-mcp')}
                      className="absolute top-2 right-2 px-2 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-[10px] flex items-center gap-1"
                    >
                      {copiedId === 'stdio-mcp' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Searchable Full MCP Catalog */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    3. Registered MCP Tools ({STUDIO_MCP_TOOLS.length} Studio Capabilities):
                  </span>
                  <input
                    type="text"
                    value={toolFilter}
                    onChange={(e) => setToolFilter(e.target.value)}
                    placeholder="Filter tools (e.g. encrypt, merge, preflight)..."
                    className="w-64 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                  {filteredTools.map((t) => (
                    <div
                      key={t.name}
                      className="p-2.5 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono font-bold text-[11px] text-indigo-700 dark:text-indigo-300 truncate">
                          {t.name}
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {t.cat}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                        {t.desc}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Task E4: SDK Schema Exporter (OpenAI / Anthropic / Gemini) */}
              <div
                data-testid="agent-schema-exporter-panel"
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      SDK Schema Exporter (OpenAI / Anthropic / Gemini)
                    </span>
                    <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-[10px] font-bold">
                      {schemaExportCount} Tools
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="schema-format-openai"
                      onClick={() => setSchemaFormat('openai')}
                      className={`px-2 py-1 rounded text-[10px] font-semibold ${
                        schemaFormat === 'openai'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      OpenAI Tools
                    </button>
                    <button
                      type="button"
                      data-testid="schema-format-anthropic"
                      onClick={() => setSchemaFormat('anthropic')}
                      className={`px-2 py-1 rounded text-[10px] font-semibold ${
                        schemaFormat === 'anthropic'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      Anthropic input_schema
                    </button>
                    <button
                      type="button"
                      data-testid="schema-format-gemini"
                      onClick={() => setSchemaFormat('gemini')}
                      className={`px-2 py-1 rounded text-[10px] font-semibold ${
                        schemaFormat === 'gemini'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      Gemini FunctionDeclarations
                    </button>
                    <select
                      value={schemaCategory}
                      onChange={(e) => setSchemaCategory(e.target.value)}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px]"
                    >
                      <option value="">All Categories</option>
                      <option value="Core Convert">Core Convert</option>
                      <option value="Legal & Discovery">Legal &amp; Discovery</option>
                      <option value="Graphics & Prepress">Graphics &amp; Prepress</option>
                      <option value="Security & Signing">Security &amp; Signing</option>
                      <option value="Linux Runtime">Linux Runtime</option>
                      <option value="Extraction & QA">Extraction &amp; QA</option>
                    </select>
                  </div>
                </div>
                <div className="relative">
                  <pre className="p-2.5 rounded-lg bg-slate-900 text-slate-100 font-mono text-[10px] max-h-36 overflow-auto">
                    {schemaExportJson || 'Loading SDK tool schemas...'}
                  </pre>
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(schemaExportJson, 'sdk-schema-json')}
                      className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-slate-200 text-[10px] flex items-center gap-1"
                    >
                      {copiedId === 'sdk-schema-json' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>Copy JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob([schemaExportJson], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `html2pdf-${schemaFormat}-tools.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-slate-200 text-[10px] flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download .json</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Linux Runtime Self-Check: <code className="font-mono">npm run doctor</code></span>
                </span>
                <button
                  onClick={() => handleCopy('npm run doctor', 'doc-cmd')}
                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] flex items-center gap-1"
                >
                  {copiedId === 'doc-cmd' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  <span>Copy</span>
                </button>
              </div>
            </>
          ) : activeTab === 'governance' ? (
            /* Scoped Keys & Live Activity Log */
            <div className="space-y-4">
              {/* Auth Policy Switch */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {strictAuthLock ? (
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  )}
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      External Agent Authentication Policy
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      {strictAuthLock
                        ? 'Strict Lock ON — External REST & MCP calls require an active scoped Bearer key (browser UI stays unlocked).'
                        : 'Optional Mode — External agents work without tokens, while Bearer tokens enforce their granted scopes.'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="toggle-strict-agent-auth"
                  onClick={handleToggleStrictLock}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    strictAuthLock
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {strictAuthLock ? 'Strict Lock: ON' : 'Enable Strict Lock'}
                </button>
              </div>

              {studioAgentPolicy && (
                <div
                  data-testid="agent-governance-studio-policy"
                  className="p-3 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                >
                  <span className="font-semibold text-indigo-800 dark:text-indigo-200">
                    Studio Settings Agent Policy
                  </span>
                  <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    <span>Coercion: <strong>{studioAgentPolicy.autoCoercionLevel}</strong></span>
                    <span>Budget Cap: <strong>{studioAgentPolicy.defaultTokenBudgetCap.toLocaleString()}</strong> tok</span>
                    <span>Auto-Sign: <strong>{studioAgentPolicy.autoSignReceipts ? 'ON' : 'OFF'}</strong></span>
                    <span>SimHash Cache: <strong>{studioAgentPolicy.semanticCacheDefault ? 'ON' : 'OFF'}</strong></span>
                  </div>
                </div>
              )}

              {/* Create Scoped Agent Key */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 space-y-3">
                <div className="font-semibold text-slate-900 dark:text-white">Mint Scoped Agent Bearer Key</div>
                <div className="flex flex-wrap gap-2">
                  <input
                    data-testid="agent-key-label-input"
                    type="text"
                    value={newKeyLabel}
                    onChange={(e) => setNewKeyLabel(e.target.value)}
                    placeholder="Key label (e.g. Billing CI Worker)"
                    className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <button
                    type="button"
                    data-testid="agent-create-key-btn"
                    disabled={selectedScopes.length === 0}
                    onClick={handleCreateKey}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Key</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    {SCOPE_OPTIONS.map((sc) => {
                      const checked = selectedScopes.includes(sc.id);
                      return (
                        <label
                          key={sc.id}
                          className={`px-2.5 py-1 rounded-md border text-[11px] flex items-center gap-1.5 cursor-pointer ${
                            checked
                              ? 'bg-indigo-50 dark:bg-indigo-500/20 border-indigo-400 dark:border-indigo-500/40 text-indigo-800 dark:text-indigo-200'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                          title={sc.desc}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedScopes((p) => [...p, sc.id]);
                              else setSelectedScopes((p) => p.filter((x) => x !== sc.id));
                            }}
                            className="rounded accent-indigo-600"
                          />
                          <span className="font-mono font-semibold">{sc.label}</span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-slate-500">Per-Tool Allowlist:</span>
                    <select
                      data-testid="agent-key-tool-allowlist-select"
                      value={toolAllowlistPreset}
                      onChange={(e) => setToolAllowlistPreset(e.target.value)}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
                    >
                      <option value="*">All Tools in Granted Scopes (*)</option>
                      <option value="html_to_pdf,convert_markdown,convert_bilingual_contract">
                        Authoring Only (html_to_pdf, convert_markdown, bilingual)
                      </option>
                      <option value="inspect_pdf,extract_pdf_structured_json,preflight_pdf,reflow_pdf_to_html_markdown">
                        Read &amp; Extract Only (inspect, structured_json, reflow)
                      </option>
                      <option value="sign_certificate_pdf,verify_certificate_pdf,stamp_vector_seal_pdf">
                        Signing &amp; Seals Only (X.509 sign/verify, vector_stamp)
                      </option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      Max Requests/Min (RPM)
                    </label>
                    <input
                      data-testid="agent-key-rpm-input"
                      type="number"
                      min={1}
                      value={newKeyRpm}
                      onChange={(e) => setNewKeyRpm(e.target.value)}
                      placeholder="60"
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      Max Output Quota (MB)
                    </label>
                    <input
                      data-testid="agent-key-quota-mb-input"
                      type="number"
                      min={1}
                      value={newKeyQuotaMb}
                      onChange={(e) => setNewKeyQuotaMb(e.target.value)}
                      placeholder="250"
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      Expiry Date/Time (Optional)
                    </label>
                    <input
                      data-testid="agent-key-expiry-input"
                      type="datetime-local"
                      value={newKeyExpiry}
                      onChange={(e) => setNewKeyExpiry(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>
                </div>

                {revealedToken && (
                  <div
                    data-testid="agent-revealed-token-box"
                    className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-500/40 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                        Copy Bearer Token Now (Shown Once):
                      </div>
                      <code className="font-mono text-[11px] text-emerald-900 dark:text-emerald-100 break-all">
                        {revealedToken}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(revealedToken, 'revealed-tok')}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold shrink-0 flex items-center gap-1"
                    >
                      {copiedId === 'revealed-tok' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>Copy Token</span>
                    </button>
                  </div>
                )}

                {/* Issued Keys List */}
                <div className="space-y-1.5 pt-1">
                  {keys.length === 0 ? (
                    <div className="text-[11px] text-slate-500 text-center py-2">
                      No scoped keys issued yet.
                    </div>
                  ) : (
                    keys.map((k) => {
                      const usedMb = ((Number(k.usedOutputBytes) || 0) / 1048576).toFixed(2);
                      const isExpired = Boolean(k.expiresAt && new Date(k.expiresAt).getTime() <= Date.now());
                      return (
                        <div
                          key={k.id}
                          className={`px-3 py-2 rounded-lg border flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums ${
                            k.revoked || isExpired
                              ? 'bg-slate-100 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-70'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="min-w-0 font-sans">
                            <div className="font-semibold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-2">
                              <span>{k.label}</span>
                              <code className="text-[10px] font-mono text-slate-500">{k.prefix}</code>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                                  k.revoked
                                    ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                    : isExpired
                                    ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                    : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                }`}
                              >
                                {k.revoked ? 'REVOKED' : isExpired ? 'EXPIRED' : 'ACTIVE'}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono tabular-nums mt-0.5">
                              Scopes: {k.scopes.join(', ')} · Tools:{' '}
                              {k.allowedTools && !k.allowedTools.includes('*') ? k.allowedTools.join(', ') : '*'} · Calls:{' '}
                              {k.callCount} · RPM: {k.maxRequestsPerMinute ?? '∞'} · Quota: {usedMb} MB /{' '}
                              {k.maxOutputMegabytes ?? '∞'} MB
                              {k.expiresAt ? ` · Exp: ${new Date(k.expiresAt).toLocaleDateString()}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleResetKeyUsage(k.id)}
                              className="px-2 py-1 rounded text-[10px] font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800"
                            >
                              Reset Usage
                            </button>
                            {!k.revoked && (
                              <button
                                type="button"
                                onClick={() => handleRevokeKey(k.id, 'revoke')}
                                className="px-2 py-1 rounded text-[10px] font-medium border border-amber-300 dark:border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/15 flex items-center gap-1"
                              >
                                <Ban className="w-3 h-3" />
                                <span>Revoke</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRevokeKey(k.id, 'delete')}
                              className="p-1 text-slate-400 hover:text-rose-500"
                              title="Delete key record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Task E3: Async Jobs & Webhooks Panel */}
              <div
                data-testid="agent-async-jobs-panel"
                className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Async Jobs &amp; Signed Webhooks ({asyncJobs.length})
                  </span>
                  <button
                    type="button"
                    onClick={loadGovernance}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px]"
                  >
                    Poll Jobs
                  </button>
                </div>
                <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums text-[11px]">
                  {asyncJobs.length === 0 ? (
                    <div className="p-3 text-center text-slate-500 font-sans">
                      No async 202 agent jobs queued yet. Enable &quot;Async (202 Accepted)&quot; in Playground to dispatch one.
                    </div>
                  ) : (
                    asyncJobs.slice(0, 10).map((job) => (
                      <div key={job.jobId} className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 dark:text-slate-100">{job.jobId}</span>{' '}
                          <span className="text-slate-500">· {job.toolOrEndpoint}</span>{' '}
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              job.status === 'completed'
                                ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : job.status === 'failed'
                                ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {job.status}
                          </span>
                          {job.durationMs ? <span className="text-slate-400"> · {job.durationMs}ms</span> : null}
                          {job.webhookDeliveries && job.webhookDeliveries.length > 0 ? (
                            <span className="text-slate-400"> · {job.webhookDeliveries.length} webhook(s)</span>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          data-testid={`replay-webhook-btn-${job.jobId}`}
                          onClick={() => handleReplayWebhook(job.jobId)}
                          className="px-2 py-0.5 rounded border border-indigo-300 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 text-[10px]"
                        >
                          Replay Webhook
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Time-Limited Signed Output Link Minter */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                  <Link2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Time-Limited Signed Output Download Link</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    data-testid="signed-link-filename-input"
                    value={shareFileName}
                    onChange={(e) => setShareFileName(e.target.value)}
                    placeholder="Output PDF filename (e.g. report.pdf)"
                    className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                  />
                  <select
                    value={shareTtlSeconds}
                    onChange={(e) => setShareTtlSeconds(Number(e.target.value))}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                  >
                    <option value={900}>15 minutes</option>
                    <option value={3600}>1 hour</option>
                    <option value={86400}>24 hours</option>
                    <option value={604800}>7 days</option>
                  </select>
                  <button
                    type="button"
                    data-testid="mint-signed-link-btn"
                    disabled={!shareFileName.trim()}
                    onClick={handleMintSignedLink}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold text-[11px] disabled:opacity-40"
                  >
                    Mint Signed URL
                  </button>
                </div>
                {mintedShareUrl && (
                  <div
                    data-testid="minted-signed-link-box"
                    className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 font-mono text-[10px] truncate text-indigo-700 dark:text-indigo-300">
                      {mintedShareUrl.url}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(mintedShareUrl.url, 'signed-url')}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[10px] shrink-0"
                    >
                      {copiedId === 'signed-url' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
              </div>

              {/* Live Activity Log with SSE Tail & Export */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Live API &amp; MCP Execution Activity ({activity.length})</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="toggle-sse-tail-btn"
                      onClick={() => setSseLive((v) => !v)}
                      className={`px-2 py-1 rounded border text-[10px] font-mono flex items-center gap-1 ${
                        sseLive
                          ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Radio className={`w-3 h-3 ${sseConnected ? 'animate-pulse' : ''}`} />
                      <span>{sseLive ? (sseConnected ? 'SSE Live' : 'SSE Connecting') : 'SSE Paused'}</span>
                    </button>
                    <a
                      href="/api/agent-governance/activity/export?format=jsonl"
                      download="agent-audit.jsonl"
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] flex items-center gap-1 text-slate-700 dark:text-slate-200"
                    >
                      <Download className="w-3 h-3" />
                      <span>JSONL</span>
                    </a>
                    <a
                      href="/api/agent-governance/activity/export?format=csv"
                      download="agent-audit.csv"
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] flex items-center gap-1 text-slate-700 dark:text-slate-200"
                    >
                      <Download className="w-3 h-3" />
                      <span>CSV</span>
                    </a>
                    <button
                      type="button"
                      onClick={loadGovernance}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 ${isLoadingGov ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>
                    {activity.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearActivity}
                        className="px-2 py-1 rounded border border-rose-300 dark:border-rose-500/40 text-rose-600 dark:text-rose-400 text-[10px]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-[11px] font-mono tabular-nums">
                  {activity.length === 0 ? (
                    <div className="p-4 text-center text-slate-500 font-sans">
                      No API or MCP activity recorded yet.
                    </div>
                  ) : (
                    activity.map((entry) => (
                      <div key={entry.id} className="px-3.5 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                entry.transport === 'mcp'
                                  ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {entry.transport}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {entry.method} {entry.routeOrTool}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                            Actor: {entry.keyLabel}
                            {entry.outputFile ? ` · Output: ${entry.outputFile}` : ''}
                            {entry.summary ? ` · ${entry.summary}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] text-slate-500">{entry.durationMs}ms</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              entry.status === 'ok'
                                ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : entry.status === 'denied'
                                ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {entry.statusCode}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* D5 Multi-Agent Lease Locks + D7 Circuit Breaker */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div
                  data-testid="agent-locks-panel"
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">
                      Multi-Agent Resource Lease Locks ({agentLocks.length})
                    </span>
                    <button
                      type="button"
                      onClick={loadGovernance}
                      className="text-[10px] px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700"
                    >
                      Refresh
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      data-testid="agent-lock-resource-input"
                      value={lockResource}
                      onChange={(e) => setLockResource(e.target.value)}
                      placeholder="Resource (report.pdf)"
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
                    />
                    <input
                      type="text"
                      data-testid="agent-lock-agent-input"
                      value={lockAgentId}
                      onChange={(e) => setLockAgentId(e.target.value)}
                      placeholder="Agent ID"
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
                    />
                    <button
                      type="button"
                      data-testid="acquire-agent-lock-btn"
                      onClick={async () => {
                        const r = await fetch('/api/agent-locks/acquire', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({ resource: lockResource, agentId: lockAgentId, ttlSeconds: lockTtl }),
                        });
                        const d = await r.json();
                        if (r.ok) {
                          loadGovernance();
                          onNotify?.(`Acquired lease lock on ${lockResource}`);
                        } else {
                          onNotify?.(d.error || 'Lock conflict');
                        }
                      }}
                      className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[10px]"
                    >
                      Acquire Lock ({lockTtl}s)
                    </button>
                  </div>
                  <div className="max-h-28 overflow-y-auto space-y-1 font-mono text-[10px]">
                    {agentLocks.length === 0 ? (
                      <div className="text-slate-500 font-sans py-1">No active multi-agent resource leases.</div>
                    ) : (
                      agentLocks.map((lk) => (
                        <div
                          key={lk.resource}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2"
                        >
                          <span className="truncate">
                            {lk.resource} · <span className="text-indigo-600 dark:text-indigo-300">{lk.agentId}</span>
                          </span>
                          <button
                            type="button"
                            data-testid={`release-agent-lock-btn-${lk.resource}`}
                            onClick={async () => {
                              await fetch('/api/agent-locks/release', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                                body: JSON.stringify({ resource: lk.resource, leaseToken: lk.leaseToken, force: true }),
                              });
                              loadGovernance();
                            }}
                            className="px-1.5 py-0.5 rounded border border-rose-300 text-rose-600 shrink-0"
                          >
                            Release
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div
                  data-testid="agent-circuit-breaker-card"
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">
                      Circuit Breaker &amp; Retry Policy
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                        circuitBreaker?.state === 'open'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {circuitBreaker?.state || 'closed'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                    <div>
                      <span className="block text-slate-500">Fail Threshold</span>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={cbThreshold}
                        onChange={(e) => setCbThreshold(Number(e.target.value))}
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <span className="block text-slate-500">Cooldown (s)</span>
                      <input
                        type="number"
                        min={5}
                        max={300}
                        value={cbCooldown}
                        onChange={(e) => setCbCooldown(Number(e.target.value))}
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <span className="block text-slate-500">Max Retries</span>
                      <input
                        type="number"
                        min={0}
                        max={3}
                        value={cbMaxRetries}
                        onChange={(e) => setCbMaxRetries(Number(e.target.value))}
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="font-mono text-slate-500">
                      Trips: {circuitBreaker?.totalTrips ?? 0} · Retries: {circuitBreaker?.totalRetries ?? 0}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="reset-circuit-breaker-btn"
                        onClick={async () => {
                          const r = await fetch('/api/agent-circuit-breaker/reset', {
                            method: 'POST',
                            headers: { 'X-Studio-UI': '1' },
                          });
                          if (r.ok) {
                            setCircuitBreaker(await r.json());
                            onNotify?.('Circuit breaker reset to CLOSED');
                          }
                        }}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        data-testid="save-circuit-breaker-btn"
                        onClick={async () => {
                          const r = await fetch('/api/agent-circuit-breaker/config', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                            body: JSON.stringify({
                              failureThreshold: cbThreshold,
                              cooldownSeconds: cbCooldown,
                              maxRetries: cbMaxRetries,
                            }),
                          });
                          if (r.ok) {
                            setCircuitBreaker(await r.json());
                            onNotify?.('Circuit breaker thresholds saved');
                          }
                        }}
                        className="px-2.5 py-1 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold"
                      >
                        Save Policy
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* D6 Deterministic Flight Recorder & D9 Leaderboard */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div
                  data-testid="agent-flight-recorder-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      Flight Recorder Traces &amp; Replay ({agentTraces.length})
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/agent-traces', { method: 'DELETE', headers: { 'X-Studio-UI': '1' } });
                        setAgentTraces([]);
                      }}
                      className="text-[10px] text-rose-600"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[10px]">
                    {agentTraces.slice(0, 10).map((tr) => (
                      <div key={tr.id} className="px-3 py-1.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                            {tr.toolOrEndpoint} · {tr.durationMs}ms
                          </div>
                          <div className="text-slate-500 truncate">{tr.summary}</div>
                        </div>
                        <button
                          type="button"
                          data-testid={`replay-trace-btn-${tr.id}`}
                          onClick={async () => {
                            const r = await fetch(`/api/agent-traces/${encodeURIComponent(tr.id)}/replay`, {
                              method: 'POST',
                              headers: { 'X-Studio-UI': '1' },
                            });
                            if (r.ok) {
                              loadGovernance();
                              onNotify?.(`Replayed trace ${tr.id}`);
                            }
                          }}
                          className="px-2 py-0.5 rounded border border-indigo-300 dark:border-indigo-600 text-indigo-700 dark:text-indigo-300 shrink-0"
                        >
                          Replay
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  data-testid="agent-leaderboard-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      Latency &amp; Token Savings Leaderboard
                    </span>
                    <button
                      type="button"
                      data-testid="reset-leaderboard-btn"
                      onClick={async () => {
                        await fetch('/api/agent-leaderboard/reset', { method: 'POST', headers: { 'X-Studio-UI': '1' } });
                        loadGovernance();
                      }}
                      className="text-[10px] text-slate-500 hover:text-rose-600"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="p-2.5 space-y-1.5 font-mono text-[10px]">
                    {leaderboard && (
                      <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 pb-1 border-b border-slate-100 dark:border-slate-800">
                        <span>Calls: {leaderboard.totalCalls}</span>
                        <span>Tokens Saved: {leaderboard.totalTokensSaved.toLocaleString()}</span>
                        <span>Est Cost: ${leaderboard.totalEstimatedCostUsd}</span>
                      </div>
                    )}
                    <div className="max-h-28 overflow-y-auto space-y-1">
                      {(leaderboard?.tools || []).slice(0, 6).map((tl) => (
                        <div key={tl.tool} className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold text-indigo-700 dark:text-indigo-300">{tl.tool}</span>
                          <span className="text-slate-500 shrink-0">
                            {tl.calls}× · {tl.avgLatencyMs}ms avg · p95 {tl.p95LatencyMs}ms
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* --- PHASE 9 AGENT OPTIMIZATIONS PANELS (C1-C9) --- */}

                {/* C1. Speculative Dry-Run Sandbox */}
                <div
                  data-testid="agent-dry-run-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C1. Speculative Pre-Warming &amp; Dry-Run Sandbox
                    </span>
                    <span className="text-[10px] text-indigo-600 font-mono">Simulated Execution</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={dryRunTool}
                      onChange={(e) => setDryRunTool(e.target.value)}
                      placeholder="Tool name (e.g. stamp_rfc3161_timestamp_pdf)"
                      className="px-2.5 py-1 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={dryRunParams}
                      onChange={(e) => setDryRunParams(e.target.value)}
                      placeholder="JSON params"
                      className="px-2.5 py-1 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        let parsed = {};
                        try { parsed = JSON.parse(dryRunParams); } catch { parsed = {}; }
                        const res = await fetch('/api/agent-dry-run', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({ toolName: dryRunTool, params: parsed }),
                        });
                        const data = await res.json();
                        setDryRunResult(data);
                        onNotify?.(`Dry-run simulation completed for ${dryRunTool}`);
                      } catch (err: any) {
                        onNotify?.(err.message || 'Dry-run failed');
                      }
                    }}
                    className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[11px] font-semibold"
                  >
                    Run Dry-Run Simulation
                  </button>
                  {dryRunResult && (
                    <pre className="p-2 bg-slate-950 text-emerald-400 rounded text-[10px] overflow-x-auto max-h-24">
                      {JSON.stringify(dryRunResult, null, 2)}
                    </pre>
                  )}
                </div>

                {/* C2. Multi-Step Saga Compensating Rollback Engine */}
                <div
                  data-testid="agent-saga-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C2. Multi-Step Saga Compensating Rollback Engine
                    </span>
                    <span className="text-[10px] text-teal-600 font-mono">Atomicity &amp; Undo</span>
                  </div>
                  <textarea
                    rows={3}
                    value={sagaSteps}
                    onChange={(e) => setSagaSteps(e.target.value)}
                    className="w-full p-2 text-[10px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const parsed = JSON.parse(sagaSteps);
                        const res = await fetch('/api/agent-saga/execute', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({ steps: parsed }),
                        });
                        const data = await res.json();
                        setSagaResult(data);
                        onNotify?.(`Saga transaction: ${data.status} (${data.completedSteps || 0} steps)`);
                      } catch (err: any) {
                        onNotify?.(err.message || 'Saga execution failed');
                      }
                    }}
                    className="px-3 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded text-[11px] font-semibold"
                  >
                    Execute Saga Transaction
                  </button>
                  {sagaResult && (
                    <pre className="p-2 bg-slate-950 text-teal-400 rounded text-[10px] overflow-x-auto max-h-24">
                      {JSON.stringify(sagaResult, null, 2)}
                    </pre>
                  )}
                </div>

                {/* C3. JSON-Pointer Partial Response Field Projector */}
                <div
                  data-testid="agent-field-projector-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C3. RFC-6901 JSON-Pointer Field Projector
                    </span>
                    <span className="text-[10px] text-cyan-600 font-mono">Token Optimization</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={projectorPayload}
                      onChange={(e) => setProjectorPayload(e.target.value)}
                      placeholder="JSON payload"
                      className="px-2.5 py-1 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={projectorPointers}
                      onChange={(e) => setProjectorPointers(e.target.value)}
                      placeholder="RFC-6901 pointers (comma-separated)"
                      className="px-2.5 py-1 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        let parsed = {};
                        try { parsed = JSON.parse(projectorPayload); } catch { parsed = {}; }
                        const ptrs = projectorPointers.split(',').map((p) => p.trim()).filter(Boolean);
                        const res = await fetch('/api/agent-project-fields', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({ payload: parsed, pointers: ptrs }),
                        });
                        const data = await res.json();
                        setProjectorResult(data);
                        onNotify?.(`Projected ${ptrs.length} fields cleanly`);
                      } catch (err: any) {
                        onNotify?.(err.message || 'Projection failed');
                      }
                    }}
                    className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-[11px] font-semibold"
                  >
                    Project Response Fields
                  </button>
                  {projectorResult && (
                    <pre className="p-2 bg-slate-950 text-cyan-400 rounded text-[10px] overflow-x-auto max-h-24">
                      {JSON.stringify(projectorResult, null, 2)}
                    </pre>
                  )}
                </div>

                {/* C4. Semantic Output Cache with Fuzzy SimHash Dedup */}
                <div
                  data-testid="agent-semantic-cache-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C4. Semantic Output Cache (64-Bit SimHash)
                    </span>
                    <span className="text-[10px] text-amber-600 font-mono">
                      Hits: {cacheStats?.cacheHits ?? 0} · Tokens Saved: {cacheStats?.tokensSavedTotal ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={cachePrompt}
                      onChange={(e) => setCachePrompt(e.target.value)}
                      placeholder="Prompt text or tool call"
                      className="flex-1 px-2.5 py-1 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/agent-semantic-cache/lookup', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({ prompt: cachePrompt }),
                        });
                        const data = await res.json();
                        setCacheResult(data);
                        onNotify?.(`Cache lookup: ${data.hit ? 'HIT' : 'MISS'} (SimHash: ${data.simHash || 'n/a'})`);
                        const sRes = await fetch('/api/agent-semantic-cache', { headers: { 'X-Studio-UI': '1' } });
                        if (sRes.ok) setCacheStats(await sRes.json());
                      }}
                      className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded text-[11px] font-semibold shrink-0"
                    >
                      Lookup / Store Cache
                    </button>
                  </div>
                  {cacheResult && (
                    <pre className="p-2 bg-slate-950 text-amber-400 rounded text-[10px] overflow-x-auto max-h-24">
                      {JSON.stringify(cacheResult, null, 2)}
                    </pre>
                  )}
                </div>

                {/* C5. Context-Window Compression & AST Pruning API */}
                <div
                  data-testid="agent-ast-compressor-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C5. Context-Window Compression &amp; HTML AST Pruning
                    </span>
                    <span className="text-[10px] text-emerald-600 font-mono">AST Pruning</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={astHtmlInput}
                      onChange={(e) => setAstHtmlInput(e.target.value)}
                      placeholder="Raw HTML snippet"
                      className="md:col-span-3 px-2.5 py-1 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <select
                      value={astPruningLevel}
                      onChange={(e) => setAstPruningLevel(e.target.value as any)}
                      className="px-2 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="minimal">Minimal</option>
                      <option value="aggressive">Aggressive</option>
                      <option value="extreme">Extreme</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/agent-compress-context', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                        body: JSON.stringify({ html: astHtmlInput, pruningLevel: astPruningLevel }),
                      });
                      const data = await res.json();
                      setAstCompressResult(data);
                      onNotify?.(`AST compressed: ${data.tokensSaved || 0} tokens pruned (${data.reductionPercent || 0}% reduction)`);
                    }}
                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-semibold"
                  >
                    Compress HTML AST
                  </button>
                  {astCompressResult && (
                    <pre className="p-2 bg-slate-950 text-emerald-400 rounded text-[10px] overflow-x-auto max-h-24">
                      {JSON.stringify(astCompressResult, null, 2)}
                    </pre>
                  )}
                </div>

                {/* C5b. Compute & Carbon Footprint Estimator */}
                <div
                  data-testid="agent-compute-footprint-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C5b. Compute &amp; Carbon Footprint Estimator
                    </span>
                    <span className="text-[10px] text-teal-600 font-mono">Cost &amp; CO2e</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <label className="text-[11px] text-slate-600 dark:text-slate-400">
                      Page Count
                      <input
                        type="number"
                        min={1}
                        value={footprintPages}
                        onChange={(e) => setFootprintPages(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                        className="mt-0.5 w-full px-2.5 py-1 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                    <label className="text-[11px] text-slate-600 dark:text-slate-400">
                      Input Tokens
                      <input
                        type="number"
                        min={0}
                        value={footprintTokens}
                        onChange={(e) => setFootprintTokens(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                        className="mt-0.5 w-full px-2.5 py-1 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                    <label className="text-[11px] text-slate-600 dark:text-slate-400">
                      Output Tokens
                      <input
                        type="number"
                        min={0}
                        value={footprintOutputTokens}
                        onChange={(e) => setFootprintOutputTokens(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                        className="mt-0.5 w-full px-2.5 py-1 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                    <input
                      type="checkbox"
                      checked={footprintGreenOpt}
                      onChange={(e) => setFootprintGreenOpt(e.target.checked)}
                    />
                    Apply Green Cache + AST Pruning
                  </label>
                  <button
                    type="button"
                    data-testid="agent-footprint-calc-btn"
                    onClick={async () => {
                      await runFootprintEstimate(footprintPages, footprintTokens, footprintOutputTokens, footprintGreenOpt);
                      onNotify?.('Footprint estimated');
                    }}
                    className="px-3 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded text-[11px] font-semibold"
                  >
                    Calculate Compute &amp; Carbon Footprint
                  </button>
                  {footprintResult && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-center">
                        <div className="rounded border border-slate-200 dark:border-slate-800 p-1.5">
                          <div className="text-[10px] text-slate-500">CPU Time</div>
                          <div className="text-[12px] font-mono tabular-nums">{footprintResult.cpuTimeMs} ms</div>
                        </div>
                        <div className="rounded border border-slate-200 dark:border-slate-800 p-1.5">
                          <div className="text-[10px] text-slate-500">Energy</div>
                          <div className="text-[12px] font-mono tabular-nums">{footprintResult.estimatedEnergyMilliWattHours} mWh</div>
                        </div>
                        <div className="rounded border border-slate-200 dark:border-slate-800 p-1.5">
                          <div className="text-[10px] text-slate-500">Carbon</div>
                          <div className="text-[12px] font-mono tabular-nums">{footprintResult.carbonMgCo2e} mgCO2e</div>
                        </div>
                        <div className="rounded border border-slate-200 dark:border-slate-800 p-1.5">
                          <div className="text-[10px] text-slate-500">Token Cost</div>
                          <div className="text-[12px] font-mono tabular-nums">${footprintResult.estimatedTokenCostUsd}</div>
                        </div>
                        <div className="rounded border border-slate-200 dark:border-slate-800 p-1.5">
                          <div className="text-[10px] text-slate-500">Green Savings</div>
                          <div className="text-[12px] font-mono tabular-nums">{footprintResult.carbonSavedPercent}%</div>
                        </div>
                      </div>
                      {Array.isArray(footprintResult.greenRecommendations) && footprintResult.greenRecommendations.length > 0 && (
                        <ul className="list-disc pl-5 text-[11px] text-slate-600 dark:text-slate-400 space-y-0.5">
                          {footprintResult.greenRecommendations.map((rec: string, i: number) => (
                            <li key={i}>{rec}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                {/* C6. Dead-Letter Queue (DLQ) & Autonomous Self-Repair */}
                <div
                  data-testid="agent-dlq-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C6. Dead-Letter Queue (DLQ) &amp; Autonomous Self-Repair
                    </span>
                    <span className="text-[10px] text-rose-600 font-mono">
                      Queue Depth: {dlqStats?.totalFailedJobs ?? dlqItems.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/agent-dlq/repair-replay', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                        });
                        const data = await res.json();
                        onNotify?.(`DLQ self-repair worker executed: ${data.repairedCount || 0} jobs repaired`);
                        const dRes = await fetch('/api/agent-dlq', { headers: { 'X-Studio-UI': '1' } });
                        if (dRes.ok) {
                          const dd = await dRes.json();
                          setDlqStats(dd);
                          setDlqItems(dd.deadLetterItems || []);
                        }
                      }}
                      className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded text-[11px] font-semibold"
                    >
                      Trigger Autonomous Self-Repair Worker
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/agent-dlq/inject-test', { method: 'POST', headers: { 'X-Studio-UI': '1' } });
                        const dRes = await fetch('/api/agent-dlq', { headers: { 'X-Studio-UI': '1' } });
                        if (dRes.ok) {
                          const dd = await dRes.json();
                          setDlqStats(dd);
                          setDlqItems(dd.deadLetterItems || []);
                        }
                        onNotify?.('Injected test failed job into DLQ');
                      }}
                      className="px-2 py-1 border border-slate-300 dark:border-slate-700 text-[11px] rounded"
                    >
                      Inject Test Failure
                    </button>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    {dlqItems.length === 0 ? 'No failed jobs in DLQ. System operating normally.' : `${dlqItems.length} jobs awaiting repair.`}
                  </div>
                </div>

                {/* C7. Priority Lane & Weighted Fair Queuing (WFQ) */}
                <div
                  data-testid="agent-wfq-scheduler-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C7. Priority Lane &amp; Weighted Fair Queuing (WFQ) Scheduler
                    </span>
                    <span className="text-[10px] text-indigo-600 font-mono">
                      Weight: {wfqPriority === 'critical' ? '10×' : wfqPriority === 'interactive' ? '4×' : '1×'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <select
                      value={wfqPriority}
                      onChange={(e) => setWfqPriority(e.target.value as any)}
                      className="px-2.5 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    >
                      <option value="critical">Critical Lane (Weight 10)</option>
                      <option value="interactive">Interactive Lane (Weight 4)</option>
                      <option value="background">Background Lane (Weight 1)</option>
                    </select>
                    <input
                      type="text"
                      value={wfqTool}
                      onChange={(e) => setWfqTool(e.target.value)}
                      placeholder="Tool name"
                      className="px-2.5 py-1 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/agent-wfq-scheduler/enqueue', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({ priority: wfqPriority, tool: wfqTool, args: {} }),
                        });
                        const data = await res.json();
                        setWfqQueueState(data);
                        onNotify?.(`Enqueued job into ${wfqPriority} lane (Job #${data.jobId || 'ok'})`);
                      }}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[11px] font-semibold"
                    >
                      Enqueue Priority Job
                    </button>
                  </div>
                </div>

                {/* C8. Cryptographic Tool-Call Receipt & Non-Repudiation */}
                <div
                  data-testid="agent-receipts-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C8. Cryptographic Tool-Call Receipt &amp; Non-Repudiation Log
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/agent-receipts/verify', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                        });
                        const data = await res.json();
                        setReceiptChainStatus(data);
                        onNotify?.(`Hash chain verification: ${data.valid ? 'VALID' : 'INVALID'}`);
                      }}
                      className="px-2 py-0.5 border border-slate-300 dark:border-slate-700 text-[10px] rounded"
                    >
                      Verify Merkle Hash Chain
                    </button>
                  </div>
                  {receiptChainStatus && (
                    <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                      Receipt chain integrity: {receiptChainStatus.valid ? '100% Intact' : 'Broken'} ({receiptsLedger.length} receipts verified)
                    </div>
                  )}
                  <div className="max-h-24 overflow-y-auto space-y-1 font-mono text-[10px]">
                    {receiptsLedger.slice(0, 4).map((rcp: any) => (
                      <div key={rcp.receiptId} className="flex items-center justify-between p-1 bg-slate-100 dark:bg-slate-950 rounded">
                        <span className="truncate">{rcp.toolName} ({rcp.receiptId})</span>
                        <span className="text-slate-500 truncate max-w-[120px]">{rcp.merkleRoot || rcp.responseHash}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* C9. Dynamic Prompt-Template & Macro Registry */}
                <div
                  data-testid="agent-macro-registry-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C9. Dynamic Prompt-Template &amp; Macro Registry
                    </span>
                    <span className="text-[10px] text-purple-600 font-mono">
                      {macroList.length || 3} Macros Registered
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedMacroName}
                      onChange={(e) => setSelectedMacroName(e.target.value)}
                      className="flex-1 px-2.5 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    >
                      <option value="fast-executive-briefing">fast-executive-briefing</option>
                      <option value="legal-redaction-dealbinder">legal-redaction-dealbinder</option>
                      <option value="magazine-typeset-rfc3161">magazine-typeset-rfc3161</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/agent-macros/execute', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({ macroName: selectedMacroName, variables: { title: 'Executive Run' } }),
                        });
                        const data = await res.json();
                        setMacroExecResult(data);
                        onNotify?.(`Executed macro "${selectedMacroName}" successfully`);
                      }}
                      className="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded text-[11px] font-semibold"
                    >
                      Execute Macro Workflow
                    </button>
                  </div>
                  {macroExecResult && (
                    <pre className="p-2 bg-slate-950 text-purple-400 rounded text-[10px] overflow-x-auto max-h-24">
                      {JSON.stringify(macroExecResult, null, 2)}
                    </pre>
                  )}
                </div>

                {/* C1. JSON-Schema Strict Output Grammar Enforcer */}
                <div
                  data-testid="agent-grammar-enforcer-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C1. Grammar Enforcer &amp; Malformed JSON Repair
                    </span>
                    <span className="text-[10px] text-indigo-600 font-mono">
                      {grammarResult ? `${grammarResult.repairsApplied?.length || 0} repairs / ${grammarResult.typeCoercionsCount || 0} coercions` : 'Strict Schema Grammar'}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={grammarRawInput}
                    onChange={(e) => setGrammarRawInput(e.target.value)}
                    spellCheck={false}
                    className="w-full p-2 text-[10px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <div className="flex items-center gap-2">
                    <select
                      value={grammarToolTarget}
                      onChange={(e) => setGrammarToolTarget(e.target.value)}
                      className="flex-1 px-2.5 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    >
                      <option value="stamp_bates_numbering_pdf">stamp_bates_numbering_pdf</option>
                      <option value="convert_markdown">convert_markdown</option>
                      <option value="html_to_pdf">html_to_pdf</option>
                      <option value="build_executive_cover_and_slipsheets_pdf">build_executive_cover_and_slipsheets_pdf</option>
                    </select>
                    <button
                      type="button"
                      data-testid="agent-grammar-enforce-btn"
                      disabled={grammarRunning}
                      onClick={async () => {
                        setGrammarRunning(true);
                        setGrammarError(null);
                        try {
                          const res = await fetch('/api/agent-grammar-enforce', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                            body: JSON.stringify({ rawInput: grammarRawInput, targetToolName: grammarToolTarget }),
                          });
                          const data = await res.json();
                          setGrammarResult(data);
                          onNotify?.(`Grammar enforcement ${data.valid ? 'succeeded' : 'completed with warnings'} (${data.repairsApplied?.length || 0} repairs)`);
                        } catch (err: any) {
                          setGrammarError(err.message || 'Grammar enforcement failed');
                        } finally {
                          setGrammarRunning(false);
                        }
                      }}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded text-[11px] font-semibold"
                    >
                      {grammarRunning ? 'Enforcing…' : 'Enforce Grammar & Repair JSON'}
                    </button>
                    {grammarResult && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(JSON.stringify(grammarResult.repairedJson, null, 2));
                            onNotify?.('Copied repaired JSON to clipboard');
                          } catch {
                            onNotify?.('Clipboard copy failed');
                          }
                        }}
                        className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px]"
                      >
                        Copy Repaired JSON
                      </button>
                    )}
                  </div>
                  {grammarError && (
                    <div className="text-[11px] text-red-600 dark:text-red-400">{grammarError}</div>
                  )}
                  {grammarResult && (
                    <div className="space-y-1.5">
                      <pre className="p-2 bg-slate-950 text-emerald-400 rounded text-[10px] overflow-x-auto max-h-24">
                        {JSON.stringify(grammarResult.repairedJson, null, 2)}
                      </pre>
                      <div className="text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        valid={String(grammarResult.valid)} coercions={grammarResult.typeCoercionsCount} missingFilled={(grammarResult.missingFieldsFilled || []).join(', ') || 'none'} hash={grammarResult.schemaHash}
                      </div>
                      <ul className="text-[10px] font-mono text-slate-600 dark:text-slate-400 space-y-0.5">
                        {(grammarResult.repairsApplied || []).map((repair: string, idx: number) => (
                          <li key={idx}>• {repair}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* C2. Vision Layout Critic & Bounding-Box Density Report */}
                <div
                  data-testid="agent-vision-critic-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      C2. Vision Layout Critic &amp; Density Report
                    </span>
                    <span className="text-[10px] text-indigo-600 font-mono tabular-nums">
                      {visionCritiqueResult ? `score ${visionCritiqueResult.layoutScore} / whitespace ${visionCritiqueResult.whitespacePercent}%` : 'Bounding-Box Critique'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={visionCritiqueTarget}
                      onChange={(e) => setVisionCritiqueTarget(e.target.value)}
                      placeholder="fileName in /output (blank = sample HTML)"
                      spellCheck={false}
                      className="flex-1 px-2.5 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                    <select
                      value={visionDensityMode}
                      onChange={(e) => setVisionDensityMode(e.target.value)}
                      className="px-2.5 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="airy-editorial">Airy Editorial</option>
                      <option value="balanced-corporate">Balanced Corporate</option>
                      <option value="high-density-data">High-Density Data</option>
                    </select>
                    <button
                      type="button"
                      data-testid="agent-vision-critique-btn"
                      disabled={visionCritiqueRunning}
                      onClick={async () => {
                        setVisionCritiqueRunning(true);
                        setVisionCritiqueError(null);
                        try {
                          const body: any = { targetDensity: visionDensityMode };
                          if (visionCritiqueTarget.trim()) body.fileName = visionCritiqueTarget.trim();
                          else body.html = '<h1>Sample Report</h1><p>Sample body copy for density estimation.</p><table><tr><td>a</td><td>b</td></tr></table>';
                          const res = await fetch('/api/agent-vision-critique', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                            body: JSON.stringify(body),
                          });
                          const data = await res.json();
                          if (!res.ok) throw new Error(data.error || 'Vision critique failed');
                          setVisionCritiqueResult(data);
                          onNotify?.(`Vision critique scored ${data.layoutScore} (${(data.detectedDefects || []).length} defects)`);
                        } catch (err: any) {
                          setVisionCritiqueError(err.message || 'Vision critique failed');
                        } finally {
                          setVisionCritiqueRunning(false);
                        }
                      }}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded text-[11px] font-semibold"
                    >
                      {visionCritiqueRunning ? 'Critiquing…' : 'Run Vision Layout Critique'}
                    </button>
                  </div>
                  {visionCritiqueError && (
                    <div className="text-[11px] text-red-600 dark:text-red-400">{visionCritiqueError}</div>
                  )}
                  {visionCritiqueResult && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        score={visionCritiqueResult.layoutScore} whitespace={visionCritiqueResult.whitespacePercent}% ink={visionCritiqueResult.inkDensityPercent}% selfCorrection={String(visionCritiqueResult.agentSelfCorrectionReady)}
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        header={visionCritiqueResult.zoneBalance?.headerPct}% body={visionCritiqueResult.zoneBalance?.bodyPct}% footer={visionCritiqueResult.zoneBalance?.footerPct}% margins={visionCritiqueResult.zoneBalance?.marginsPct}%
                      </div>
                      {(visionCritiqueResult.detectedDefects || []).length === 0 ? (
                        <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                          Layout nominal for {visionCritiqueResult.targetDensity} — no defects detected.
                        </div>
                      ) : (
                        <ul className="text-[10px] font-mono text-slate-600 dark:text-slate-400 space-y-0.5">
                          {(visionCritiqueResult.detectedDefects || []).map((defect: any, idx: number) => (
                            <li key={idx}>
                              • [{defect.zone}] {defect.defectType} ({defect.severity}) [{(defect.boundingBox || []).join(', ')}] — {defect.fixCss}
                            </li>
                          ))}
                        </ul>
                      )}
                      <pre className="p-2 bg-slate-950 text-sky-300 rounded text-[10px] overflow-x-auto max-h-24">
                        {visionCritiqueResult.autoPatchCss}
                      </pre>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(visionCritiqueResult.autoPatchCss || '');
                            onNotify?.('Copied remediation CSS to clipboard');
                          } catch {
                            onNotify?.('Clipboard copy failed');
                          }
                        }}
                        className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px]"
                      >
                        Copy Remediation CSS
                      </button>
                    </div>
                  )}
                </div>

                {/* Episodic Style Memory & Brand Preference Vector Store */}
                <div
                  data-testid="agent-style-memory-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      Episodic Style Memory &amp; Brand Preference Store
                    </span>
                    <span className="text-[10px] text-teal-600 font-mono tabular-nums">
                      {styleMemories.length} Profiles Stored
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={styleSearchQuery}
                      onChange={(e) => setStyleSearchQuery(e.target.value)}
                      placeholder='e.g. "board financial report style"'
                      spellCheck={false}
                      className="flex-1 px-2.5 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                    <button
                      type="button"
                      data-testid="agent-style-recall-btn"
                      disabled={styleRunning}
                      onClick={async () => {
                        setStyleRunning(true);
                        setStyleError(null);
                        try {
                          const res = await fetch('/api/agent-style-memory', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                            body: JSON.stringify({ action: 'recall', query: styleSearchQuery }),
                          });
                          const data = await res.json();
                          if (!res.ok) throw new Error(data.error || 'Style recall failed');
                          setRecalledMemory(data.match || null);
                          onNotify?.(`Recalled style "${data.match?.profileName || 'none'}" (score ${data.match?.similarityScore ?? 0})`);
                        } catch (err: any) {
                          setStyleError(err.message || 'Style recall failed');
                        } finally {
                          setStyleRunning(false);
                        }
                      }}
                      className="px-3 py-1 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white rounded text-[11px] font-semibold"
                    >
                      {styleRunning ? 'Recalling…' : 'Recall Style by Intent'}
                    </button>
                  </div>
                  {styleError && (
                    <div className="text-[11px] text-red-600 dark:text-red-400">{styleError}</div>
                  )}
                  {recalledMemory && (
                    <div className="p-2 rounded border border-teal-200 dark:border-teal-500/30 bg-white dark:bg-slate-950 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block w-4 h-4 rounded border border-slate-300"
                          style={{ backgroundColor: recalledMemory.brandPrimaryHex }}
                        />
                        <span
                          className="inline-block w-4 h-4 rounded border border-slate-300"
                          style={{ backgroundColor: recalledMemory.brandSecondaryHex }}
                        />
                        <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                          {recalledMemory.profileName}
                        </span>
                        <span className="text-[10px] font-mono tabular-nums text-teal-600">
                          score {recalledMemory.similarityScore}
                        </span>
                      </div>
                      <pre className="p-2 bg-slate-950 text-teal-300 rounded text-[10px] overflow-x-auto max-h-24">
                        {recalledMemory.synthesizedCss}
                      </pre>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(recalledMemory.synthesizedCss || '');
                            onNotify?.('Copied style CSS to clipboard');
                          } catch {
                            onNotify?.('Clipboard copy failed');
                          }
                        }}
                        className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px]"
                      >
                        Copy Style CSS
                      </button>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      value={newStyleName}
                      onChange={(e) => setNewStyleName(e.target.value)}
                      placeholder="Profile Name"
                      spellCheck={false}
                      className="flex-1 px-2.5 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      value={newStyleColor}
                      onChange={(e) => setNewStyleColor(e.target.value)}
                      placeholder="#0f2a44"
                      spellCheck={false}
                      className="w-24 px-2.5 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                    <select
                      value={newStyleHeading}
                      onChange={(e) => setNewStyleHeading(e.target.value)}
                      className="px-2.5 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="Georgia, serif">Georgia, serif</option>
                      <option value="Helvetica, Arial, sans-serif">Helvetica / Arial</option>
                      <option value="&quot;Times New Roman&quot;, serif">Times New Roman</option>
                    </select>
                    <select
                      value={newStylePageSize}
                      onChange={(e) => setNewStylePageSize(e.target.value)}
                      className="px-2.5 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="A4">A4</option>
                      <option value="Letter">Letter</option>
                      <option value="Legal">Legal</option>
                    </select>
                    <button
                      type="button"
                      data-testid="agent-style-store-btn"
                      disabled={styleRunning}
                      onClick={async () => {
                        setStyleRunning(true);
                        setStyleError(null);
                        try {
                          const res = await fetch('/api/agent-style-memory', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                            body: JSON.stringify({
                              action: 'store',
                              profileName: newStyleName,
                              brandPrimaryHex: newStyleColor,
                              fontHeading: newStyleHeading,
                              preferredPageSize: newStylePageSize,
                            }),
                          });
                          const data = await res.json();
                          if (!res.ok) throw new Error(data.error || 'Style store failed');
                          const listRes = await fetch('/api/agent-style-memory', { headers: { 'X-Studio-UI': '1' } });
                          if (listRes.ok) {
                            const list = await listRes.json();
                            setStyleMemories(list.memories || []);
                          }
                          setNewStyleName('');
                          onNotify?.(`Stored brand memory "${data.stored?.profileName}"`);
                        } catch (err: any) {
                          setStyleError(err.message || 'Style store failed');
                        } finally {
                          setStyleRunning(false);
                        }
                      }}
                      className="px-3 py-1 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white rounded text-[11px] font-semibold"
                    >
                      Save Memory
                    </button>
                  </div>
                  <ul className="space-y-1.5">
                    {styleMemories.map((mem: any) => (
                      <li key={mem.memoryId} className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block w-4 h-4 rounded border border-slate-300"
                            style={{ backgroundColor: mem.brandPrimaryHex }}
                          />
                          <span
                            className="inline-block w-4 h-4 rounded border border-slate-300"
                            style={{ backgroundColor: mem.brandSecondaryHex }}
                          />
                          <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                            {mem.profileName}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {mem.fontHeading} / {mem.fontBody} · {mem.preferredPageSize}
                          </span>
                          <span className="text-[10px] font-mono tabular-nums text-teal-600">
                            score {mem.similarityScore}
                          </span>
                          <span className="flex-1" />
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(mem.synthesizedCss || '');
                                onNotify?.(`Copied CSS for "${mem.profileName}"`);
                              } catch {
                                onNotify?.('Clipboard copy failed');
                              }
                            }}
                            className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[10px]"
                          >
                            Copy CSS
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const res = await fetch('/api/agent-style-memory', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                                  body: JSON.stringify({ action: 'delete', memoryId: mem.memoryId }),
                                });
                                const data = await res.json();
                                if (!res.ok) throw new Error(data.error || 'Delete failed');
                                setStyleMemories((prev) => prev.filter((m: any) => m.memoryId !== mem.memoryId));
                                onNotify?.(`Deleted brand memory "${mem.profileName}"`);
                              } catch (err: any) {
                                setStyleError(err.message || 'Delete failed');
                              }
                            }}
                            className="px-2 py-0.5 rounded border border-red-300 dark:border-red-700 text-red-600 text-[10px]"
                          >
                            Delete
                          </button>
                        </div>
                        <pre className="p-1.5 bg-slate-950 text-teal-300/80 rounded text-[10px] overflow-x-auto max-h-16">
                          {mem.synthesizedCss}
                        </pre>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Agent Streaming SSE Progress Multiplexer */}
                <div
                  data-testid="agent-sse-multiplexer-panel"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      Agent Streaming SSE Progress Multiplexer
                    </span>
                    <span className="text-[10px] text-sky-600 font-mono tabular-nums">
                      {sseMultiplexerState?.totalEventsEmitted ?? 0} Events Emitted · {sseMultiplexerState?.activeSubscribersCount ?? 0} Active Subscribers
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    SSE Endpoint URI:{' '}
                    <code className="font-mono text-sky-600">/api/agent-sse-progress?stream=1</code>
                    {' '}· {sseMultiplexerState?.recentStreams?.length ?? 0} Multiplexed Streams
                  </div>
                  {sseMultiplexerState?.recentStreams?.length ? (
                    <div className="space-y-2">
                      <div className="flex h-2.5 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                        {(sseMultiplexerState.recentStreams[sseMultiplexerState.recentStreams.length - 1].events || []).map((ev: any) => (
                          <div
                            key={ev.eventId}
                            title={`${ev.stageKey} — ${ev.percentComplete}%`}
                            className="h-full bg-sky-500 dark:bg-sky-400 border-r border-white/60 dark:border-slate-950/60 last:border-r-0"
                            style={{ width: `${Math.max(100 / 6, 0)}%`, opacity: 0.45 + (ev.stageIndex / 6) * 0.55 }}
                          />
                        ))}
                      </div>
                      <ul className="space-y-1">
                        {(sseMultiplexerState.recentStreams[sseMultiplexerState.recentStreams.length - 1].events || []).map((ev: any) => (
                          <li key={ev.eventId} className="flex items-center gap-2 text-[11px]">
                            <span className="font-mono text-slate-700 dark:text-slate-300">{ev.stageKey}</span>
                            <span className="flex-1" />
                            <span className="font-mono tabular-nums text-sky-600">{ev.percentComplete}%</span>
                            <span className="font-mono tabular-nums text-slate-500">{ev.elapsedMs}ms</span>
                            <span className="font-mono tabular-nums text-slate-500">{ev.memoryUsedMb}MB</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-500">No multiplexed streams yet — emit one to populate the milestone timeline.</div>
                  )}
                  <button
                    type="button"
                    data-testid="agent-sse-emit-btn"
                    disabled={isEmittingSse}
                    onClick={async () => {
                      setIsEmittingSse(true);
                      try {
                        const res = await fetch('/api/agent-sse-progress/emit', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({ jobName: 'agent-progress-demo' }),
                        });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data.error || 'SSE emit failed');
                        const snap = await fetch('/api/agent-sse-progress', { headers: { 'X-Studio-UI': '1' } });
                        if (snap.ok) setSseMultiplexerState(await snap.json());
                        onNotify?.(`Emitted SSE stream "${data.stream?.streamId}" (${data.stream?.events?.length ?? 6} stages)`);
                      } catch (err: any) {
                        onNotify?.(err.message || 'SSE emit failed');
                      } finally {
                        setIsEmittingSse(false);
                      }
                    }}
                    className="px-3 py-1 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded text-[11px] font-semibold"
                  >
                    {isEmittingSse ? 'Emitting…' : 'Emit Multiplexed SSE Job Stream'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Interactive Agent Playground, Atomic Chaining, Batch Multiplexer & Assertions */
            <div data-testid="agent-playground-panel" className="space-y-4">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      Interactive Agent Playground, Batch Multiplexer &amp; Contract Assertions
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Test atomic pipelines, <code className="font-mono">POST /api/agent-batch</code>,{' '}
                      <code className="font-mono">Prefer: respond-async</code> 202 jobs &amp;{' '}
                      <code className="font-mono">assert_pdf_contract</code>.
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="agent-playground-batch-mode-btn"
                    onClick={() => setPgBatchMode((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                      pgBatchMode
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {pgBatchMode ? 'Batch Multiplexer: ON' : 'Batch Multiplexer (/api/agent-batch)'}
                  </button>
                </div>

                {pgBatchMode ? (
                  <div className="space-y-2.5 p-3 rounded-lg border border-indigo-200 dark:border-indigo-500/30 bg-white dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Multi-Tool Batch Payload (Parallel / Sequential)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPgBatchJson(
                              JSON.stringify(
                                {
                                  mode: 'parallel',
                                  maxConcurrency: 3,
                                  requests: [
                                    { id: 'b1', tool: 'list_pdfs', args: {} },
                                    {
                                      id: 'b2',
                                      tool: 'generate_print_chart_svg',
                                      args: { chartType: 'donut', title: 'Parallel Donut KPI' },
                                    },
                                    { id: 'b3', tool: 'get_linux_runtime_telemetry', args: {} },
                                  ],
                                },
                                null,
                                2
                              )
                            )
                          }
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[10px]"
                        >
                          Load Sample 3-Tool Parallel Batch
                        </button>
                        <button
                          type="button"
                          data-testid="run-agent-batch-btn"
                          disabled={pgRunning}
                          onClick={async () => {
                            setPgRunning(true);
                            setPgBatchResults([]);
                            try {
                              const parsed = JSON.parse(pgBatchJson);
                              const res = await fetch('/api/agent-batch', {
                                method: 'POST',
                                headers: {
                                  'Content-Type': 'application/json',
                                  'X-Studio-UI': '1',
                                  ...(pgAsync202 ? { Prefer: 'respond-async' } : {}),
                                },
                                body: JSON.stringify(parsed),
                              });
                              const data = await res.json();
                              setPgResponse(JSON.stringify(data, null, 2));
                              if (Array.isArray(data.results)) setPgBatchResults(data.results);
                              if (res.status === 202) loadGovernance();
                            } catch (err: any) {
                              setPgResponse(JSON.stringify({ error: err?.message || 'Batch failed' }, null, 2));
                            } finally {
                              setPgRunning(false);
                            }
                          }}
                          className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px]"
                        >
                          {pgRunning ? 'Executing...' : 'Execute Batch'}
                        </button>
                      </div>
                    </div>
                    <textarea
                      value={pgBatchJson}
                      onChange={(e) => setPgBatchJson(e.target.value)}
                      rows={6}
                      className="w-full p-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-[10px]"
                    />
                    {pgBatchResults.length > 0 && (
                      <div className="border border-slate-200 dark:border-slate-800 rounded overflow-hidden font-mono tabular-nums text-[10px]">
                        {pgBatchResults.map((item) => (
                          <div key={String(item.id)} className="px-2.5 py-1 flex items-center justify-between border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                            <span>[{item.id}] {item.tool}</span>
                            <span className={item.ok ? 'text-emerald-600' : 'text-rose-600'}>
                              {item.ok ? `OK (${item.status}) · ${item.durationMs}ms` : `ERR: ${item.error}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Select Agent Capability / Macro
                    </label>
                    <select
                      data-testid="playground-action-select"
                      value={pgAction}
                      onChange={(e) => setPgAction(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    >
                      <option value="agent-chain">POST /api/agent-chain (Multi-Tool Atomic Chain)</option>
                      <option value="extract-json">POST /api/extract-structured-json (LLM JSON Extractor)</option>
                      <option value="assert-contract">POST /api/assert-pdf-contract (Deterministic QA Assert)</option>
                      <option value="stamp-seal">POST /api/stamp-vector-seal-pdf (Vector Stamp + Barcode)</option>
                      <option value="reflow">POST /api/reflow-pdf (Reflow to HTML5 + Markdown)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      X-Idempotency-Key Header
                    </label>
                    <input
                      data-testid="playground-idempotency-input"
                      type="text"
                      value={pgIdempotencyKey}
                      onChange={(e) => setPgIdempotencyKey(e.target.value)}
                      placeholder="idem-key-123"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>

                  <div className="flex flex-wrap items-end gap-1.5">
                    <label className="flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer">
                      <input
                        data-testid="playground-dryrun-checkbox"
                        type="checkbox"
                        checked={pgDryRun}
                        onChange={(e) => setPgDryRun(e.target.checked)}
                        className="rounded accent-indigo-600"
                      />
                      <span className="font-mono text-[10px]">dryRun</span>
                    </label>
                    <label className="flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer">
                      <input
                        data-testid="playground-async-checkbox"
                        type="checkbox"
                        checked={pgAsync202}
                        onChange={(e) => setPgAsync202(e.target.checked)}
                        className="rounded accent-indigo-600"
                      />
                      <span className="font-mono text-[10px]">Async 202</span>
                    </label>
                    <label className="flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer">
                      <input
                        data-testid="playground-sse-checkbox"
                        type="checkbox"
                        checked={pgSseStream}
                        onChange={(e) => setPgSseStream(e.target.checked)}
                        className="rounded accent-indigo-600"
                      />
                      <span className="font-mono text-[10px]">SSE</span>
                    </label>
                    <button
                      type="button"
                      data-testid="playground-execute-btn"
                      disabled={pgRunning}
                      onClick={async () => {
                        setPgRunning(true);
                        setPgResponse('');
                        try {
                          const targetFile = latestFileName || 'document.pdf';
                          const endpoint =
                            pgAction === 'agent-chain'
                              ? '/api/agent-chain'
                              : pgAction === 'extract-json'
                              ? '/api/extract-structured-json'
                              : pgAction === 'assert-contract'
                              ? '/api/assert-pdf-contract'
                              : pgAction === 'stamp-seal'
                              ? '/api/stamp-vector-seal-pdf'
                              : '/api/reflow-pdf';

                          let parsedSchema: Record<string, any> | undefined;
                          if (pgAction === 'extract-json' && pgResponseSchema.trim()) {
                            try {
                              parsedSchema = JSON.parse(pgResponseSchema);
                            } catch {
                              // pass undefined if invalid json
                            }
                          }

                          const payload =
                            pgAction === 'agent-chain'
                              ? {
                                  dryRun: pgDryRun,
                                  async: pgAsync202,
                                  stream: pgSseStream && !pgDryRun && !pgAsync202,
                                  steps: [
                                    {
                                      tool: 'html_to_pdf',
                                      args: {
                                        html: '<h1>Chained Agent Pipeline</h1><p>Step 1 rendered via atomic chain.</p>',
                                      },
                                    },
                                    {
                                      tool: 'stamp_vector_seal_pdf',
                                      args: { stampPreset: 'APPROVED' },
                                    },
                                    {
                                      tool: 'sign_certificate_pdf',
                                      args: { signerName: 'Autonomous CI Agent' },
                                    },
                                  ],
                                }
                              : pgAction === 'assert-contract'
                              ? {
                                  fileName: targetFile,
                                  minPages: 1,
                                  maxFileSizeKb: 5000,
                                  requireZeroPii: false,
                                }
                              : pgAction === 'stamp-seal'
                              ? {
                                  fileName: targetFile,
                                  stampPreset: 'APPROVED',
                                  dryRun: pgDryRun,
                                }
                              : pgAction === 'extract-json'
                              ? {
                                  fileName: targetFile,
                                  responseSchema: parsedSchema,
                                  dryRun: pgDryRun,
                                }
                              : {
                                  fileName: targetFile,
                                  dryRun: pgDryRun,
                                };
                          const headers: Record<string, string> = {
                            'Content-Type': 'application/json',
                            'X-Studio-UI': '1',
                          };
                          if (pgAsync202) {
                            headers['Prefer'] = 'respond-async';
                          }
                          if (pgIdempotencyKey.trim()) {
                            headers['X-Idempotency-Key'] = pgIdempotencyKey.trim();
                          }
                          if (pgNamespace.trim()) {
                            headers['X-Agent-Namespace'] = pgNamespace.trim();
                          }
                          if (pgSkipUnchanged) {
                            headers['X-Skip-If-Unchanged'] = 'true';
                          }
                          if (pgAction === 'agent-chain' && pgSseStream && !pgDryRun && !pgAsync202) {
                            headers['Accept'] = 'text/event-stream';
                          }

                          const res = await fetch(endpoint, {
                            method: 'POST',
                            headers,
                            body: JSON.stringify(payload),
                          });

                          if (res.headers.get('content-type')?.includes('text/event-stream') && res.body) {
                            const reader = res.body.getReader();
                            const dec = new TextDecoder();
                            let acc = '';
                            while (true) {
                              const { done, value } = await reader.read();
                              if (done) break;
                              acc += dec.decode(value, { stream: true });
                              setPgResponse(acc);
                            }
                          } else {
                            const data = await res.json();
                            setPgResponse(JSON.stringify(data, null, 2));
                            if (res.status === 202) loadGovernance();
                          }
                        } catch (err: any) {
                          setPgResponse(JSON.stringify({ error: err?.message || 'Execution failed' }, null, 2));
                        } finally {
                          setPgRunning(false);
                        }
                      }}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs"
                    >
                      {pgRunning ? 'Running...' : 'Execute Live'}
                    </button>
                  </div>
                </div>
                )}

                {/* Sandbox Namespace + Hash Dedup + Schema Filter Controls */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      X-Agent-Namespace Sandbox
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        data-testid="playground-namespace-input"
                        type="text"
                        value={pgNamespace}
                        onChange={(e) => setPgNamespace(e.target.value)}
                        placeholder="ci-sandbox-01"
                        className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        data-testid="playground-cleanup-ns-btn"
                        onClick={async () => {
                          if (!pgNamespace.trim()) return;
                          const r = await fetch('/api/agent-namespace/cleanup', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                            body: JSON.stringify({ namespace: pgNamespace.trim() }),
                          });
                          const d = await r.json();
                          setPgResponse(JSON.stringify(d, null, 2));
                          onNotify?.(`Cleaned ${d.deletedCount ?? 0} file(s) in namespace "${pgNamespace}".`);
                        }}
                        className="px-2 py-1 rounded border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-[10px] font-semibold"
                        title="Purge outputs tagged with this X-Agent-Namespace"
                      >
                        Purge NS
                      </button>
                    </div>
                  </div>

                  <div className="flex items-end">
                    <label className="w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer">
                      <input
                        data-testid="playground-etag-dedup-checkbox"
                        type="checkbox"
                        checked={pgSkipUnchanged}
                        onChange={(e) => setPgSkipUnchanged(e.target.checked)}
                        className="rounded accent-indigo-600"
                      />
                      <span className="font-mono text-[10px]">X-Skip-If-Unchanged (ETag Dedup)</span>
                    </label>
                  </div>

                  {pgAction === 'extract-json' && (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Schema-Guided responseSchema JSON
                      </label>
                      <input
                        data-testid="playground-schema-input"
                        type="text"
                        value={pgResponseSchema.replace(/\s+/g, ' ')}
                        onChange={(e) => setPgResponseSchema(e.target.value)}
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
                      />
                    </div>
                  )}
                </div>

                {/* Auto-Generated Client Snippet (curl / Python / TS / Linux Bash CLI / GitHub Actions) */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Ready-to-Copy Agent &amp; Linux CI Generators:
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {(
                        [
                          { id: 'curl', label: 'cURL' },
                          { id: 'python', label: 'Python' },
                          { id: 'ts', label: 'TypeScript' },
                          { id: 'bash-cli', label: 'html2pdf-cli.sh' },
                          { id: 'gh-actions', label: 'GitHub Actions CI' },
                        ] as const
                      ).map((lang) => (
                        <button
                          key={lang.id}
                          type="button"
                          data-testid={`snippet-tab-${lang.id}`}
                          onClick={() => setPgSnippetLang(lang.id)}
                          className={`px-2 py-0.5 rounded font-mono text-[10px] ${
                            pgSnippetLang === lang.id
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {lang.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <pre
                    data-testid="playground-snippet-box"
                    className="p-2.5 rounded-lg bg-slate-900 text-slate-100 font-mono text-[10px] overflow-x-auto max-h-48"
                  >
                    {pgSnippetLang === 'curl'
                      ? `curl -X POST ${appOrigin}/api/${pgAction === 'extract-json' ? 'extract-structured-json' : pgAction} \\\n  -H "Content-Type: application/json" \\\n  -H "X-Idempotency-Key: ${pgIdempotencyKey || 'idem-001'}" \\\n  -H "X-Agent-Namespace: ${pgNamespace || 'default'}" \\\n  ${pgSkipUnchanged ? '-H "X-Skip-If-Unchanged: true" \\\n  ' : ''}-d '{"fileName":"${latestFileName || 'document.pdf'}","dryRun":${pgDryRun}}'`
                      : pgSnippetLang === 'python'
                      ? `import requests\nres = requests.post(\n  "${appOrigin}/api/${pgAction === 'extract-json' ? 'extract-structured-json' : pgAction}",\n  headers={"X-Idempotency-Key": "${pgIdempotencyKey || 'idem-001'}", "X-Agent-Namespace": "${pgNamespace || 'default'}"},\n  json={"fileName": "${latestFileName || 'document.pdf'}", "dryRun": ${pgDryRun ? 'True' : 'False'}}\n)\nprint(res.json())`
                      : pgSnippetLang === 'ts'
                      ? `const res = await fetch("${appOrigin}/api/${pgAction === 'extract-json' ? 'extract-structured-json' : pgAction}", {\n  method: "POST",\n  headers: { "Content-Type": "application/json", "X-Idempotency-Key": "${pgIdempotencyKey || 'idem-001'}", "X-Agent-Namespace": "${pgNamespace || 'default'}" },\n  body: JSON.stringify({ fileName: "${latestFileName || 'document.pdf'}", dryRun: ${pgDryRun} })\n});\nconsole.log(await res.json());`
                      : pgSnippetLang === 'bash-cli'
                      ? `#!/usr/bin/env bash\n# Save as html2pdf-cli.sh && chmod +x html2pdf-cli.sh\nset -euo pipefail\nSTUDIO_URL="\${HTML2PDF_URL:-${appOrigin}}"\nNS="\${AGENT_NAMESPACE:-${pgNamespace || 'cli-batch'}}"\nINPUT_HTML="\${1:-report.html}"\nOUT_PDF="\${2:-output.pdf}"\nRESP=$(curl -sS -X POST "$STUDIO_URL/api/convert" \\\n  -H "Content-Type: application/json" \\\n  -H "X-Agent-Namespace: $NS" \\\n  -H "X-Skip-If-Unchanged: true" \\\n  -d "$(jq -Rs '{html: .}' < "$INPUT_HTML")")\nDL=$(echo "$RESP" | jq -r '.downloadUrl')\ncurl -sS "$STUDIO_URL$DL" -o "$OUT_PDF"\necho "Saved -> $OUT_PDF"`
                      : `name: PDF Pipeline CI\non:\n  push:\n    paths: ['docs/**/*.md', 'templates/**/*.html']\njobs:\n  build-pdfs:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - name: Render & Certify Docs via HTML2PDF Studio\n        env:\n          STUDIO_API: \${{ secrets.HTML2PDF_STUDIO_URL || '${appOrigin}' }}\n          STUDIO_KEY: \${{ secrets.HTML2PDF_AGENT_KEY }}\n        run: |\n          curl -fsSL -X POST "$STUDIO_API/api/agent-chain" \\\n            -H "Content-Type: application/json" \\\n            -H "Authorization: Bearer $STUDIO_KEY" \\\n            -H "X-Agent-Namespace: gh-ci-\${{ github.run_id }}" \\\n            -d '{"steps":[{"tool":"convert_markdown","args":{"markdown":"# Release Notes"}},{"tool":"sign_certificate_pdf","args":{"signerName":"GitHub Actions"}}]}'`}
                  </pre>
                </div>

                {pgResponse && (
                  <div>
                    <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Live Response / SSE Stream Log:
                    </div>
                    <pre
                      data-testid="playground-response-box"
                      className="p-3 rounded-lg bg-slate-950 text-emerald-300 font-mono text-[10px] max-h-48 overflow-y-auto"
                    >
                      {pgResponse}
                    </pre>
                  </div>
                )}
              </div>

              {/* Phase 8 Agent Optimizations Interactive Grid (D1, D2, D3, D4, D8) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* D1. Token-Budgeted PDF Context Summarizer */}
                <div
                  data-testid="agent-context-summarizer-card"
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="font-bold text-slate-900 dark:text-white">
                    D1. Token-Budgeted PDF Context Summarizer
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      data-testid="agent-summarizer-max-tokens"
                      type="number"
                      min={120}
                      max={16000}
                      value={sumMaxTokens}
                      onChange={(e) => setSumMaxTokens(Number(e.target.value))}
                      className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
                      title="Token Budget"
                    />
                    <input
                      type="text"
                      value={sumFocus}
                      onChange={(e) => setSumFocus(e.target.value)}
                      placeholder="Optional focus keyword..."
                      className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px]"
                    />
                    <button
                      type="button"
                      data-testid="run-agent-summarizer-btn"
                      onClick={async () => {
                        const r = await fetch('/api/agent-summarize-pdf-context', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({
                            fileName: latestFileName || shareFileName || 'document.pdf',
                            maxTokens: sumMaxTokens,
                            focus: sumFocus,
                          }),
                        });
                        const d = await r.json();
                        setSumOutput(
                          r.ok
                            ? `~${d.estimatedTokens}/${d.maxTokens} tokens (${d.tokenSavingsPercent}% saved)\n${d.markdownDigest}`
                            : d.error || 'Summarization failed'
                        );
                      }}
                      className="px-2.5 py-1 rounded bg-indigo-600 text-white font-semibold text-[10px]"
                    >
                      Summarize PDF
                    </button>
                  </div>
                  {sumOutput && (
                    <pre className="p-2 rounded bg-slate-950 text-emerald-300 font-mono text-[10px] max-h-24 overflow-y-auto whitespace-pre-wrap">
                      {sumOutput}
                    </pre>
                  )}
                </div>

                {/* D3. Semantic Tool Discovery Intent Router */}
                <div
                  data-testid="agent-intent-router-card"
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="font-bold text-slate-900 dark:text-white">
                    D3. Semantic Tool Discovery Intent Router
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      data-testid="agent-intent-query-input"
                      type="text"
                      value={intentGoal}
                      onChange={(e) => setIntentGoal(e.target.value)}
                      placeholder="Describe agent goal..."
                      className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px]"
                    />
                    <button
                      type="button"
                      data-testid="run-agent-intent-router-btn"
                      onClick={async () => {
                        const r = await fetch('/api/agent-route-intent', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({ goal: intentGoal, maxSteps: 4 }),
                        });
                        if (r.ok) setIntentOutput(await r.json());
                      }}
                      className="px-2.5 py-1 rounded bg-indigo-600 text-white font-semibold text-[10px]"
                    >
                      Route Intent
                    </button>
                  </div>
                  {intentOutput?.suggestedChain && (
                    <div className="p-2 rounded bg-slate-950 text-cyan-300 font-mono text-[10px] max-h-24 overflow-y-auto space-y-0.5">
                      {intentOutput.suggestedChain.map((st: any) => (
                        <div key={st.step}>
                          {st.step}. {st.tool} — {st.rationale}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* D2. Delta-Patch Incremental Document API */}
                <div
                  data-testid="agent-delta-patch-card"
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="font-bold text-slate-900 dark:text-white">
                    D2. Delta-Patch Incremental Document API {deltaEtag ? `(ETag: ${deltaEtag})` : ''}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={deltaDocId}
                      onChange={(e) => setDeltaDocId(e.target.value)}
                      className="w-28 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
                    />
                    <input
                      type="text"
                      value={deltaPatchText}
                      onChange={(e) => setDeltaPatchText(e.target.value)}
                      className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
                    />
                    <button
                      type="button"
                      data-testid="run-agent-delta-patch-btn"
                      onClick={async () => {
                        const r = await fetch('/api/agent-document-patch', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({
                            docId: deltaDocId,
                            operations: [{ op: 'insert-before-body-end', html: deltaPatchText }],
                            renderPdf: false,
                          }),
                        });
                        const d = await r.json();
                        if (r.ok) {
                          setDeltaEtag(d.etag);
                          setDeltaOutput(`v${d.version} · ETag ${d.etag} · ${d.appliedOps} op(s) applied`);
                        } else {
                          setDeltaOutput(d.error || 'Delta patch failed');
                        }
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold text-[10px]"
                    >
                      Apply Patch
                    </button>
                  </div>
                  {deltaOutput && (
                    <div className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300">{deltaOutput}</div>
                  )}
                </div>

                {/* D4. Pre-Flight Validator & Auto-Coercer */}
                <div
                  data-testid="agent-param-coercer-card"
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="font-bold text-slate-900 dark:text-white">
                    D4. Pre-Flight Parameter Coercer &amp; Validator
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={coerceTool}
                      onChange={(e) => setCoerceTool(e.target.value)}
                      className="w-28 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
                    />
                    <input
                      type="text"
                      value={coerceParamsRaw}
                      onChange={(e) => setCoerceParamsRaw(e.target.value)}
                      className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
                    />
                    <button
                      type="button"
                      data-testid="run-agent-coercer-btn"
                      onClick={async () => {
                        let parsed = {};
                        try {
                          parsed = JSON.parse(coerceParamsRaw);
                        } catch {
                          parsed = {};
                        }
                        const r = await fetch('/api/agent-validate-params', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                          body: JSON.stringify({ toolName: coerceTool, params: parsed }),
                        });
                        if (r.ok) setCoerceOutput(await r.json());
                      }}
                      className="px-2.5 py-1 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold text-[10px]"
                    >
                      Validate
                    </button>
                  </div>
                  {coerceOutput && (
                    <pre className="p-2 rounded bg-slate-950 text-amber-300 font-mono text-[10px] max-h-24 overflow-y-auto">
                      {JSON.stringify(coerceOutput, null, 2)}
                    </pre>
                  )}
                </div>
              </div>

              {/* D8. Streaming NDJSON Page Extraction Card */}
              <div
                data-testid="agent-ndjson-stream-card"
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">
                    D8. Streaming NDJSON Page-by-Page Text &amp; Hash Extractor
                  </span>
                  <button
                    type="button"
                    data-testid="run-agent-ndjson-stream-btn"
                    onClick={async () => {
                      const r = await fetch('/api/agent-stream-pdf-ndjson', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
                        body: JSON.stringify({
                          fileName: latestFileName || shareFileName || 'document.pdf',
                          format: 'ndjson',
                        }),
                      });
                      const txt = await r.text();
                      setNdjsonOutput(txt);
                    }}
                    className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[10px]"
                  >
                    Stream NDJSON Chunks
                  </button>
                </div>
                {ndjsonOutput && (
                  <pre className="p-2 rounded bg-slate-950 text-cyan-300 font-mono text-[10px] max-h-28 overflow-y-auto">
                    {ndjsonOutput}
                  </pre>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end bg-slate-50 dark:bg-slate-900/80">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-medium rounded-lg"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
