/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PROJECT_ROOT, detectLinuxDistro } from './linux.ts';

export const ALL_MCP_TOOL_NAMES = [
  'html_to_pdf',
  'print_to_pdf',
  'preview_html',
  'list_pdfs',
  'inspect_pdf',
  'merge_pdfs',
  'split_pdf',
  'extract_pages',
  'reorder_pdf',
  'redact_scan',
  'redact_pdf',
  'build_outline_toc',
  'rotate_optimize_pdf',
  'watermark_scrub_pdf',
  'impose_nup_pdf',
  'sign_pdf',
  'acroform_pdf',
  'qr_seal_pdf',
  'qr_verify_pdf',
  'redline_diff',
  'normalize_bleed_pdf',
  'run_batch_recipe',
  'mail_merge_pdf',
  'extract_tables_invoice',
  'encrypt_pdf',
  'preflight_pdf',
  'list_pdf_attachments',
  'attach_files_pdf',
  'generate_booklet_cover',
  'convert_markdown',
  'unlock_pdf',
  'convert_color_pdf',
  'fill_acroform_pdf',
  'ocr_pdf',
  'facturx_invoice_pdf',
  'detect_clean_pages',
  'organize_pdf_pages',
  'create_signed_link',
  'tile_poster_pdf',
  'sign_certificate_pdf',
  'verify_certificate_pdf',
  'remediate_accessibility_pdf',
  'convert_bilingual_contract',
  'stamp_vector_seal_pdf',
  'update_pdf_links',
  'reflow_pdf_to_html_markdown',
  'extract_pdf_structured_json',
  'run_agent_workflow_chain',
  'impose_booklet_nup_pdf',
  'scan_and_redact_pii_pdf',
  'mail_merge_template_pdf',
  'convert_slide_deck_pdf',
  'package_pdf_portfolio',
  'stamp_exhibit_tabs_pdf',
  'design_acroform_fields_pdf',
  'inject_clickable_toc_pdf',
  'get_linux_runtime_telemetry',
  'discover_linux_system_fonts',
  'stamp_bates_numbering_pdf',
  'build_executive_cover_and_slipsheets_pdf',
  'normalize_pdf_page_geometry',
  'generate_redline_comparison_pdf',
  'run_linux_pdf_accelerator',
  'register_custom_linux_font',
  'execute_agent_batch',
  'get_async_agent_job_status',
  'export_sdk_tool_schemas',
  'assert_pdf_contract',
  'stamp_guilloche_security_pattern_pdf',
  'generate_print_chart_svg',
  'stamp_vector_callouts_pdf',
  'stamp_vector_border_frame_pdf',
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
  'generate_blueprint_grid',
  'generate_advanced_svg_chart',
  'generate_branded_verification_badge',
  'audit_cmyk_ink_density',
  'generate_vector_divider_ornament',
  // Phase 9 Category A: Core PDF & Publishing
  'stamp_rfc3161_timestamp_pdf',
  'typeset_multicolumn_magazine_pdf',
  'compile_calculated_acroform_pdf',
  'assemble_dataroom_deal_binder_pdf',
  'run_vdp_matrix_stream_pdf',
  // Phase 9 Category B: Fedora Linux Optimizations
  'run_fedora_transient_cgroup_scope',
  'audit_fedora_selinux_context',
  'inspect_fedora_rpm_dependencies',
  'get_fedora_zram_telemetry',
  'switch_fedora_tuned_profile',
  'verify_fedora_fapolicyd_ima',
  'manage_fedora_btrfs_reflink_scratch',
  'compile_fedora_headless_font_cache',
  'inspect_fedora_auditd_anomalies',
  'configure_fedora_oomd_shield',
  'enforce_fedora_crypto_policy',
  'inspect_fedora_resolved_dns',
  'manage_fedora_podman_quadlet',
  'inspect_fedora_tpm2_attestation',
  'inspect_fedora_chrony_nts',
  'manage_fedora_nftables_sandbox',
  'profile_fedora_ebpf_render',
  'stream_fedora_journald_audit',
  // Phase 9 Category C: AI Agent Access & Working Optimizations
  'dry_run_agent_tool_sandbox',
  'execute_agent_saga_transaction',
  'project_agent_response_fields',
  'lookup_or_store_agent_semantic_cache',
  'compress_html_ast_for_agent',
  'estimate_agent_compute_footprint',
  'manage_agent_dead_letter_queue',
  'schedule_agent_priority_lane_job',
  'verify_agent_tool_call_receipt',
  'execute_agent_registered_macro',
  'enforce_agent_json_grammar',
  'critique_pdf_page_layout_vision',
  'manage_agent_style_memory',
  'subscribe_agent_sse_progress',
  // Phase 9 Category D: Vector Graphics & Prepress
  'generate_vector_halftone_stipple_svg',
  'generate_polar_rose_chord_svg',
  'generate_guilloche_rosette_seal_svg',
  'simulate_spot_foil_plates_pdf',
  'generate_cad_dimension_overlay_svg',
  // Phase 10 Category A: X.509 Digital Signature & Certificate Inspector
  'sign_inspect_x509_pdf',
  // Phase 10 Category A: Contract Clause Library & Risk Matrix
  'compile_contract_clause_matrix_pdf',
  // Phase 10 Category A: Scientific Formula Sheet Compiler
  'compile_scientific_formula_sheet_pdf',
  // Phase 10 Category A: PDF/A-3u E-Filing Hybrid Packager
  'package_pdfa3_efiling_hybrid_pdf',
  // Phase 10 Category A: Multilingual RTL/CJK Bi-Directional Typesetter
  'typeset_bidirectional_multilingual_pdf',
  // Phase 10 Category A: Presentation Handout & Speaker Notes Imposition
  'impose_presentation_speaker_handout_pdf',
  // Phase 10 Category A: Geospatial Map Scale & Coordinate Grid Stamping
  'stamp_geospatial_map_grid_pdf',
  // Phase 10 Category D: Regex Bulk Document Find-and-Replace Studio
  'bulk_regex_replace_document',
  // Phase 10 Category D: PDF Table-to-CSV/JSON Structured Data Extractor
  'extract_pdf_tables_structured',
  // Phase 10 Category D: WCAG 2.2 AA & PDF/UA-2 Accessibility Tag Remediator
  'remediate_document_accessibility_tags',
  // Phase 10 Category D: Print Color-Space & ICC Profile Gamut Warning Analyzer
  'analyze_icc_gamut_warnings',
  // Phase 10 Category D: Document Cryptographic Hash & Merkle-Tree Page Verifier
  'verify_pdf_merkle_page_tree',
];

export function buildOpenApiSpec(baseUrl: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'HTML2PDF Studio Universal Agent & PDF API',
      version: '2.0.0',
      description:
        'Full PDF authoring, mail-merge, table/invoice extraction, password encryption, print preflight, embedded attachments, booklet spine generator, signatures, AcroForms, redaction, QR seal verification, and headless Chromium HTML-to-PDF API.',
    },
    servers: [{ url: baseUrl, description: 'Active HTML2PDF Studio Server' }],
    paths: {
      '/api/health': {
        get: {
          operationId: 'getHealth',
          summary: 'Check server health, Chromium readiness, and Linux system info',
          responses: { '200': { description: 'OK', content: { 'application/json': { schema: { type: 'object' } } } } },
        },
      },
      '/api/convert': {
        post: {
          operationId: 'convertHtmlToPdf',
          summary: 'Convert HTML, URL, or filePath into a vector PDF',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ConvertRequest' } } },
          },
          responses: {
            '200': { description: 'PDF result', content: { 'application/json': { schema: { $ref: '#/components/schemas/ConvertResponse' } } } },
          },
        },
      },
      '/api/print-pdf': {
        post: {
          operationId: 'printToPdf',
          summary: 'Render HTML or URL to PDF with strict @media print emulation',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ConvertRequest' } } },
          },
          responses: {
            '200': { description: 'Print PDF result', content: { 'application/json': { schema: { $ref: '#/components/schemas/ConvertResponse' } } } },
          },
        },
      },
      '/api/preview': {
        post: {
          operationId: 'previewHtml',
          summary: 'Capture a crisp 2x PNG screenshot and console diagnostics for HTML or URL',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    html: { type: 'string' },
                    url: { type: 'string' },
                    filePath: { type: 'string' },
                    emulateMedia: { type: 'string', enum: ['screen', 'print'], default: 'screen' },
                    viewportWidth: { type: 'number', default: 1280 },
                    viewportHeight: { type: 'number', default: 800 },
                    css: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Screenshot PNG base64', content: { 'application/json': { schema: { type: 'object' } } } } },
        },
      },
      '/api/list': {
        get: {
          operationId: 'listPdfs',
          summary: 'List all generated PDFs in output storage',
          responses: { '200': { description: 'Array of PDF files', content: { 'application/json': { schema: { type: 'array', items: { type: 'object' } } } } } },
        },
      },
      '/api/pdf-info/{file}': {
        get: {
          operationId: 'inspectPdfInfo',
          summary: 'Inspect a generated PDF for dimensions, rotation, orientation, and metadata',
          parameters: [
            { name: 'file', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'includeText', in: 'query', required: false, schema: { type: 'boolean', default: false } },
          ],
          responses: { '200': { description: 'Inspection info', content: { 'application/json': { schema: { type: 'object' } } } } },
        },
      },
      '/api/pdf-text/{file}': {
        get: {
          operationId: 'extractPdfText',
          summary: 'Extract searchable text per page from a PDF',
          parameters: [{ name: 'file', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Page texts', content: { 'application/json': { schema: { type: 'object' } } } } },
        },
      },
      '/api/download/{file}': {
        get: {
          operationId: 'downloadPdf',
          summary: 'Download a generated PDF binary file',
          parameters: [{ name: 'file', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'PDF binary stream', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } } },
        },
      },
      '/api/merge-pdfs': {
        post: {
          operationId: 'mergePdfs',
          summary: 'Merge multiple existing PDFs into a single document with optional cover page',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['fileNames'],
                  properties: {
                    fileNames: { type: 'array', items: { type: 'string' }, minItems: 2 },
                    outputFileName: { type: 'string' },
                    titlePage: { type: 'object' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Merged PDF', content: { 'application/json': { schema: { $ref: '#/components/schemas/ConvertResponse' } } } } },
        },
      },
      '/api/split-pdf': {
        post: {
          operationId: 'splitPdf',
          summary: 'Split a PDF by page ranges into separate files',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['fileName', 'parts'],
                  properties: {
                    fileName: { type: 'string' },
                    parts: { type: 'array', items: { type: 'object' } },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Split output files' } },
        },
      },
      '/api/extract-pages': {
        post: {
          operationId: 'extractPages',
          summary: 'Extract selected page range into a new PDF',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['fileName', 'pageRange'],
                  properties: { fileName: { type: 'string' }, pageRange: { type: 'string' }, outputFileName: { type: 'string' } },
                },
              },
            },
          },
          responses: { '200': { description: 'Extracted PDF' } },
        },
      },
      '/api/mail-merge': {
        post: {
          operationId: 'mailMergePdf',
          summary: 'Bind CSV/JSON dataset rows to HTML {{placeholders}} to output combined or individual PDFs',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['htmlTemplate'],
                  properties: {
                    htmlTemplate: { type: 'string' },
                    dataset: { type: 'string' },
                    records: { type: 'array', items: { type: 'object' } },
                    outputMode: { type: 'string', enum: ['combined', 'individual'], default: 'combined' },
                    filenamePattern: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Mail-merge output files' } },
        },
      },
      '/api/extract-tables': {
        post: {
          operationId: 'extractTablesAndInvoice',
          summary: 'Extract structured tabular grids (CSV/Markdown/JSON) and invoice key-value fields from a PDF',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['fileName'],
                  properties: { fileName: { type: 'string' }, pages: { type: 'array', items: { type: 'integer' } } },
                },
              },
            },
          },
          responses: { '200': { description: 'Extracted tables and invoice summary' } },
        },
      },
      '/api/encrypt-pdf': {
        post: {
          operationId: 'encryptPdf',
          summary: 'Lock a PDF with user/owner passwords and granular print/copy/modify/annotation permissions',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['fileName', 'ownerPassword'],
                  properties: {
                    fileName: { type: 'string' },
                    userPassword: { type: 'string' },
                    ownerPassword: { type: 'string' },
                    allowPrint: { type: 'boolean', default: true },
                    allowCopy: { type: 'boolean', default: false },
                    allowModify: { type: 'boolean', default: false },
                    allowAnnotations: { type: 'boolean', default: false },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Encrypted PDF file' } },
        },
      },
      '/api/preflight-pdf': {
        post: {
          operationId: 'preflightPdf',
          summary: 'Inspect font embedding, image effective DPI, trim/bleed boxes, color spaces, and compression estimates',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['fileName'], properties: { fileName: { type: 'string' } } } } },
          },
          responses: { '200': { description: 'Preflight report' } },
        },
      },
      '/api/pdf-attachments/{file}': {
        get: {
          operationId: 'listPdfAttachments',
          summary: 'List embedded /EmbeddedFiles inside a PDF',
          parameters: [{ name: 'file', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Attachments array' } },
        },
      },
      '/api/pdf-attachments': {
        post: {
          operationId: 'embedFilesInPdf',
          summary: 'Embed source files (CSV, JSON, HTML, PNG) inside a PDF container',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['fileName', 'attachments'],
                  properties: { fileName: { type: 'string' }, attachments: { type: 'array', items: { type: 'object' } } },
                },
              },
            },
          },
          responses: { '200': { description: 'PDF with embedded attachments' } },
        },
      },
      '/api/booklet-cover': {
        post: {
          operationId: 'generateBookletCover',
          summary: 'Calculate spine width & generate print-ready wrap-around booklet cover PDF',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['trimWidthMm', 'trimHeightMm', 'pageCount'],
                  properties: {
                    trimWidthMm: { type: 'number' },
                    trimHeightMm: { type: 'number' },
                    pageCount: { type: 'integer' },
                    paperStockId: { type: 'string' },
                    bleedMm: { type: 'number', default: 3 },
                    title: { type: 'string' },
                    generatePdf: { type: 'boolean', default: true },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Cover specs & generated cover PDF' } },
        },
      },
      '/api/sign-pdf': {
        post: {
          operationId: 'signPdf',
          summary: 'Place drawn/stamped signature images on PDF pages',
          responses: { '200': { description: 'Signed PDF' } },
        },
      },
      '/api/acroform-pdf': {
        post: {
          operationId: 'buildAcroForm',
          summary: 'Insert fillable AcroForm inputs, checkboxes, dropdowns, and radio groups',
          responses: { '200': { description: 'Form PDF' } },
        },
      },
      '/api/qr-seal-pdf': {
        post: {
          operationId: 'qrSealPdf',
          summary: 'Embed cryptographic SHA-256 QR verification seal onto a PDF',
          responses: { '200': { description: 'Sealed PDF' } },
        },
      },
      '/api/qr-verify-pdf': {
        post: {
          operationId: 'qrVerifyPdf',
          summary: 'Verify a sealed PDF integrity against SHA-256 registry',
          responses: { '200': { description: 'Verification verdict' } },
        },
      },
      '/api/redline-diff': {
        post: {
          operationId: 'redlineDiffPdf',
          summary: 'Generate word-level redline diff PDF comparing baseline vs revised PDF',
          responses: { '200': { description: 'Redline diff PDF' } },
        },
      },
      '/api/normalize-bleed-pdf': {
        post: {
          operationId: 'normalizeBleedPdf',
          summary: 'Unify page dimensions, margins, and print crop/bleed marks across a PDF',
          responses: { '200': { description: 'Normalized PDF' } },
        },
      },
      '/api/redact-scan': {
        post: {
          operationId: 'redactScanPdf',
          summary: 'Scan PDF pages for PII matches',
          responses: { '200': { description: 'PII hits' } },
        },
      },
      '/api/redact-pdf': {
        post: {
          operationId: 'redactPdf',
          summary: 'Burn permanent redaction boxes into PDF pages',
          responses: { '200': { description: 'Redacted PDF' } },
        },
      },
      '/api/build-outline-toc': {
        post: {
          operationId: 'buildOutlineToc',
          summary: 'Build PDF sidebar bookmarks and clickable Table of Contents page',
          responses: { '200': { description: 'Outlined PDF' } },
        },
      },
      '/api/rotate-optimize-pdf': {
        post: {
          operationId: 'rotateOptimizePdf',
          summary: 'Rotate pages and optimize PDF size',
          responses: { '200': { description: 'Optimized PDF' } },
        },
      },
      '/api/watermark-scrub-pdf': {
        post: {
          operationId: 'watermarkScrubPdf',
          summary: 'Stamp watermark and scrub identifying PDF metadata',
          responses: { '200': { description: 'Processed PDF' } },
        },
      },
      '/api/impose-nup-pdf': {
        post: {
          operationId: 'imposeNupPdf',
          summary: 'Create N-up grids (2-up/4-up/6-up) or booklet imposition',
          responses: { '200': { description: 'Imposed PDF' } },
        },
      },
      '/api/jobs/run-recipe': {
        post: {
          operationId: 'runBatchRecipeJob',
          summary: 'Start an asynchronous multi-step batch pipeline job across PDFs',
          responses: { '200': { description: 'Background job record' } },
        },
      },
      '/api/render-markdown': {
        post: {
          operationId: 'renderMarkdownPreview',
          summary: 'Compile Markdown/MDX + YAML frontmatter + KaTeX + Mermaid blocks into HTML',
          responses: { '200': { description: 'Rendered HTML and counts' } },
        },
      },
      '/api/convert-markdown': {
        post: {
          operationId: 'convertMarkdownToPdf',
          summary: 'Convert Markdown/MDX with Mermaid & KaTeX directly to PDF (supports dryRun and webhookUrl)',
          responses: { '200': { description: 'Generated PDF result' } },
        },
      },
      '/api/unlock-pdf': {
        post: {
          operationId: 'unlockPdf',
          summary: 'Decrypt a password-locked PDF using Ghostscript',
          responses: { '200': { description: 'Unlocked PDF result' } },
        },
      },
      '/api/convert-color-pdf': {
        post: {
          operationId: 'convertPdfColor',
          summary: 'Convert PDF color profile to prepress DeviceCMYK or DeviceGray',
          responses: { '200': { description: 'Color-converted PDF' } },
        },
      },
      '/api/acroform-values/{file}': {
        get: {
          operationId: 'inspectAcroFormWidgets',
          summary: 'Inspect fillable AcroForm widgets, values, options, and normalized coordinates',
          parameters: [{ name: 'file', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'AcroForm field widgets' } },
        },
      },
      '/api/fill-acroform': {
        post: {
          operationId: 'fillAcroFormFields',
          summary: 'Populate interactive AcroForm fields and optionally flatten into permanent graphics',
          responses: { '200': { description: 'Filled PDF result' } },
        },
      },
      '/api/ocr-pdf': {
        post: {
          operationId: 'ocrPdfPages',
          summary: 'Run local OCR to overlay an invisible searchable vector text layer onto scanned PDF pages',
          responses: { '200': { description: 'Searchable OCR PDF' } },
        },
      },
      '/api/facturx-pdf': {
        post: {
          operationId: 'packageFacturXInvoice',
          summary: 'Build EN16931 / BASIC Factur-X e-invoice PDF with embedded factur-x.xml and XMP metadata',
          responses: { '200': { description: 'Factur-X PDF & XML summary' } },
        },
      },
      '/api/detect-clean-pages': {
        post: {
          operationId: 'detectAndCleanPages',
          summary: 'Detect blank or duplicate pages and optionally remove them into a cleaned PDF',
          responses: { '200': { description: 'Findings or cleaned PDF' } },
        },
      },
      '/api/organize-pdf': {
        post: {
          operationId: 'organizePdfPages',
          summary: 'Reorder, duplicate, delete, and rotate PDF pages in a single operation',
          responses: { '200': { description: 'Organized PDF result' } },
        },
      },
      '/api/lineage': {
        get: {
          operationId: 'getPdfLineage',
          summary: 'Retrieve hierarchical parent-child derivation lineage tree for generated PDFs',
          responses: { '200': { description: 'Lineage tree' } },
        },
      },
      '/api/storage-quota': {
        get: {
          operationId: 'getStorageQuota',
          summary: 'Inspect output disk storage consumption across pinned and unpinned PDFs',
          responses: { '200': { description: 'Storage quota metrics' } },
        },
      },
      '/api/storage-cleanup': {
        post: {
          operationId: 'runStorageCleanup',
          summary: 'Run non-pinned storage cleanup rules (supports dryRun)',
          responses: { '200': { description: 'Cleanup summary' } },
        },
      },
      '/api/signed-links': {
        post: {
          operationId: 'createSignedDownloadLink',
          summary: 'Mint a time-limited HMAC-signed output download URL',
          responses: { '200': { description: 'Signed URL and expiry timestamp' } },
        },
      },
      '/api/signed-download/{token}': {
        get: {
          operationId: 'downloadSignedPdf',
          summary: 'Download a PDF binary via a valid HMAC-signed ephemeral token',
          parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'PDF binary stream' } },
        },
      },
      '/api/agent-governance/activity/stream': {
        get: {
          operationId: 'streamAgentActivity',
          summary: 'Subscribe to live Server-Sent Events (SSE) agent execution logs',
          responses: { '200': { description: 'text/event-stream' } },
        },
      },
      '/api/agent-governance/activity/export': {
        get: {
          operationId: 'exportAgentActivity',
          summary: 'Export agent audit activity log as jsonl or csv',
          parameters: [{ name: 'format', in: 'query', schema: { type: 'string', enum: ['jsonl', 'csv'] } }],
          responses: { '200': { description: 'Exported audit file' } },
        },
      },
      '/api/tile-poster-pdf': {
        post: {
          operationId: 'tilePosterPdf',
          summary: 'Split a PDF page into a multi-sheet poster grid (2x2, 3x3, 4x4) with assembly map, overlap glue margins, and cut guides',
          responses: { '200': { description: 'Tiled poster PDF' } },
        },
      },
      '/api/sign-certificate-pdf': {
        post: {
          operationId: 'signCertificatePdf',
          summary: 'Cryptographically sign a PDF with an RSA-SHA256 / X.509 digital certificate seal and embed a visual signature appearance block',
          responses: { '200': { description: 'Cryptographically signed PDF' } },
        },
      },
      '/api/verify-certificate-pdf': {
        post: {
          operationId: 'verifyCertificatePdf',
          summary: 'Verify an RSA-SHA256 / X.509 digital certificate signature and content hash against tamper detection',
          responses: { '200': { description: 'Certificate verification verdict' } },
        },
      },
      '/api/inspect-accessibility-pdf': {
        post: {
          operationId: 'inspectAccessibilityPdf',
          summary: 'Inspect PDF/UA accessibility reading order blocks, figure alt-text slots, /Lang tag, and /MarkInfo flags',
          responses: { '200': { description: 'Accessibility audit result' } },
        },
      },
      '/api/remediate-accessibility-pdf': {
        post: {
          operationId: 'remediateAccessibilityPdf',
          summary: 'Remediate PDF/UA accessibility by setting /Lang, /Title, /DisplayDocTitle, /MarkInfo, and figure alt-texts',
          responses: { '200': { description: 'Remediated accessible PDF' } },
        },
      },
      '/api/compile-bilingual-html': {
        post: {
          operationId: 'compileBilingualHtml',
          summary: 'Compile a synchronized side-by-side dual-language contract specification into print-ready HTML',
          responses: { '200': { description: 'Compiled bilingual HTML' } },
        },
      },
      '/api/convert-bilingual-pdf': {
        post: {
          operationId: 'convertBilingualPdf',
          summary: 'Render a synchronized side-by-side dual-language contract directly into a vector PDF',
          responses: { '200': { description: 'Bilingual contract PDF' } },
        },
      },
      '/api/stamp-vector-seal-pdf': {
        post: {
          operationId: 'stampVectorSealPdf',
          summary: 'Stamp crisp vector rubber seals (APPROVED, CONFIDENTIAL, PAID, RECEIVED, VOID, FINAL, CUSTOM) with dynamic variables and 1D Code128 barcode',
          responses: { '200': { description: 'Stamped PDF' } },
        },
      },
      '/api/inspect-links-pdf': {
        post: {
          operationId: 'inspectPdfLinks',
          summary: 'Extract all URI link annotations and inline URLs from a PDF',
          responses: { '200': { description: 'Detected PDF links' } },
        },
      },
      '/api/update-links-pdf': {
        post: {
          operationId: 'updatePdfLinks',
          summary: 'Batch rewrite PDF link URLs, append UTM parameters, or add clickable URI hotspot rectangles',
          responses: { '200': { description: 'Updated PDF with rewritten links/hotspots' } },
        },
      },
      '/api/reflow-pdf': {
        post: {
          operationId: 'reflowPdfToHtmlMarkdown',
          summary: 'Convert a fixed-layout PDF back into semantic reflowed HTML5 and clean Markdown',
          responses: { '200': { description: 'Reflowed HTML5 and Markdown' } },
        },
      },
      '/api/extract-structured-json': {
        post: {
          operationId: 'extractPdfStructuredJson',
          summary: 'Extract a unified LLM-ready JSON payload (metadata, outline, per-page text, tables, AcroForm values, links, attachments)',
          responses: { '200': { description: 'Structured LLM-ready JSON document representation' } },
        },
      },
      '/api/agent-chain': {
        post: {
          operationId: 'runAgentWorkflowChain',
          summary: 'Execute an atomic multi-step tool pipeline in a single request (supports SSE streaming via Accept: text/event-stream or stream: true)',
          responses: { '200': { description: 'Chained execution results and final output PDF' } },
        },
      },
      '/api/impose-pdf': {
        post: {
          operationId: 'imposeBookletOrNupPdf',
          summary: 'Impose a PDF into 2-up, 4-up, or printer saddle-stitch booklet signatures with fold guides',
          responses: { '200': { description: 'Imposed PDF result' } },
        },
      },
      '/api/scan-redact-pii-pdf': {
        post: {
          operationId: 'scanRedactPiiWithCertificate',
          summary: 'Auto-scan emails, phones, CCs, IBANs, SSNs, and API keys, redact permanently, and append a Redaction Certificate PDF page',
          responses: { '200': { description: 'Redacted PDF & certificate summary' } },
        },
      },
      '/api/mail-merge-pdf': {
        post: {
          operationId: 'mailMergePipelinePdf',
          summary: 'Merge CSV/JSON datasets into HTML/Markdown templates outputting combined PDF, separate PDFs, or .zip archive',
          responses: { '200': { description: 'Mail-merge output files or ZIP archive' } },
        },
      },
      '/api/compile-slides-html': {
        post: {
          operationId: 'compileSlideDeckHtml',
          summary: 'Compile Markdown slides separated by --- into 16:9 or 4:3 widescreen HTML presentation',
          responses: { '200': { description: 'Compiled slides HTML & dimensions' } },
        },
      },
      '/api/convert-slides-pdf': {
        post: {
          operationId: 'convertSlideDeckPdf',
          summary: 'Render Markdown slide deck directly into a widescreen 16:9 or 4:3 presentation PDF',
          responses: { '200': { description: 'Slide deck PDF' } },
        },
      },
      '/api/package-portfolio-pdf': {
        post: {
          operationId: 'packagePdfPortfolio',
          summary: 'Package multiple PDFs and source assets into a PDF Portfolio with index cover sheet & SHA-256 manifest',
          responses: { '200': { description: 'Packaged PDF portfolio' } },
        },
      },
      '/api/stamp-exhibit-tabs-pdf': {
        post: {
          operationId: 'stampExhibitTabsPdf',
          summary: 'Stamp color-coded legal exhibit tab dividers and prepend a clickable Court Appendix Index page',
          responses: { '200': { description: 'Exhibit-tabbed PDF' } },
        },
      },
      '/api/design-acroform-pdf': {
        post: {
          operationId: 'designAcroFormFieldsPdf',
          summary: 'Place interactive AcroForm TextFields, CheckBoxes, and Dropdowns at explicit coordinates',
          responses: { '200': { description: 'AcroForm PDF' } },
        },
      },
      '/api/inject-toc-pdf': {
        post: {
          operationId: 'injectClickableTocPdf',
          summary: 'Inject a clickable Table of Contents page and synchronized PDF /Outlines bookmarks',
          responses: { '200': { description: 'PDF with clickable TOC' } },
        },
      },
      '/api/batch-download-zip': {
        post: {
          operationId: 'batchDownloadZip',
          summary: 'Bundle selected output PDFs and manifest JSON into a single downloadable .zip archive',
          responses: { '200': { description: 'ZIP binary archive' } },
        },
      },
      '/api/linux-telemetry': {
        get: {
          operationId: 'getLinuxTelemetry',
          summary: 'Inspect Linux /proc/meminfo, /proc/loadavg, /dev/shm scratch stats, and Chromium warm pool telemetry',
          responses: { '200': { description: 'Linux telemetry snapshot' } },
        },
      },
      '/api/linux-fonts': {
        get: {
          operationId: 'discoverLinuxFonts',
          summary: 'List installed Linux system font families discovered via fc-list and /usr/share/fonts',
          responses: { '200': { description: 'Discovered system fonts' } },
        },
      },
      '/api/linux-optimize': {
        post: {
          operationId: 'optimizeLinuxRuntime',
          summary: 'Recycle Chromium context pool and purge /dev/shm scratch files',
          responses: { '200': { description: 'Updated telemetry after optimization' } },
        },
      },
      '/api/history-meta/collection': {
        post: {
          operationId: 'updateHistoryCollection',
          summary: 'Assign a generated PDF file to a Smart Output Collection',
          responses: { '200': { description: 'Updated history metadata store' } },
        },
      },
      '/api/agent-namespace/cleanup': {
        post: {
          operationId: 'cleanupAgentNamespace',
          summary: 'Delete generated PDF files belonging to an isolated X-Agent-Namespace sandbox',
          responses: { '200': { description: 'Namespace cleanup summary' } },
        },
      },
      '/api/bates-number-pdf': {
        post: {
          operationId: 'stampBatesNumberingPdf',
          summary: 'Consolidate PDFs and stamp sequential legal discovery Bates pagination badges with embedded JSON manifest',
          responses: { '200': { description: 'Bates-numbered PDF & manifest' } },
        },
      },
      '/api/cover-slipsheet-pdf': {
        post: {
          operationId: 'buildExecutiveCoverAndSlipSheetsPdf',
          summary: 'Prepend an executive cover page and insert section slip-sheet divider pages before target pages',
          responses: { '200': { description: 'Cover & slip-sheet PDF' } },
        },
      },
      '/api/normalize-geometry-pdf': {
        post: {
          operationId: 'normalizePdfPageGeometry',
          summary: 'Normalize heterogeneous PDF page sizes, crop margins, bleed boxes, and corner trim marks',
          responses: { '200': { description: 'Geometry-normalized PDF' } },
        },
      },
      '/api/generate-redline-pdf': {
        post: {
          operationId: 'generateRedlineComparisonPdf',
          summary: 'Generate a visual executive change-summary and page-by-page line/word redline report PDF',
          responses: { '200': { description: 'Visual redline audit report PDF' } },
        },
      },
      '/api/linux-cgroup-profile': {
        get: {
          operationId: 'getLinuxCgroupProfile',
          summary: 'Inspect Linux cgroups v2 memory/CPU pressure PSI and /proc/self/io throughput metrics',
          responses: { '200': { description: 'cgroup v2 and /proc/self/io telemetry' } },
        },
      },
      '/api/linux-accelerate-pdf': {
        post: {
          operationId: 'runLinuxPdfAccelerator',
          summary: 'Execute native poppler-utils/qpdf/gs PDF acceleration (with transparent pure-JS fallback)',
          responses: { '200': { description: 'Accelerated PDF result and engineUsed telemetry' } },
        },
      },
      '/api/linux-shm-pool/flush': {
        post: {
          operationId: 'flushLinuxShmPool',
          summary: 'Flush pooled zero-copy /dev/shm streaming buffers and reclaim tmpfs memory',
          responses: { '200': { description: 'Reclaimed buffer pool metrics' } },
        },
      },
      '/api/linux-fonts/upload': {
        post: {
          operationId: 'uploadCustomLinuxFont',
          summary: 'Hot-load a custom .ttf/.otf/.woff2 font into /dev/shm/html2pdf-fonts with fontconfig and @font-face bundle',
          responses: { '200': { description: 'Registered custom font record' } },
        },
      },
      '/api/linux-fonts/custom': {
        get: {
          operationId: 'listCustomLinuxFonts',
          summary: 'List custom hot-loaded Linux fonts registered in /dev/shm/html2pdf-fonts',
          responses: { '200': { description: 'Custom fonts list' } },
        },
      },
      '/api/agent-keys': {
        get: {
          operationId: 'listAgentKeysAlias',
          summary: 'List agent API keys with RPM rate-limit, MB quota usage, and expiry metadata',
          responses: { '200': { description: 'Agent API keys' } },
        },
        post: {
          operationId: 'createAgentKeyWithLimits',
          summary: 'Create a scoped agent API key with optional maxRequestsPerMinute, maxOutputMegabytes, and expiresAt',
          responses: { '200': { description: 'Newly created key and plaintext token' } },
        },
      },
      '/api/agent-keys/{id}': {
        patch: {
          operationId: 'updateAgentKeyLimits',
          summary: 'Update per-key RPM rate limits, output MB quota, expiry, or reset byte usage',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            '200': { description: 'Updated agent key governance record' },
            '403': { description: 'Key expired (KEY_EXPIRED)' },
            '429': { description: 'Rate limit or output quota exceeded (RATE_LIMIT_EXCEEDED / QUOTA_EXCEEDED)' },
          },
        },
      },
      '/api/agent-batch': {
        post: {
          operationId: 'executeAgentBatch',
          summary: 'Multiplex multiple tool invocations in parallel or sequential mode (also accepts JSON-RPC 2.0 batch arrays)',
          responses: { '200': { description: 'Aggregated batch results' }, '202': { description: 'Async queued batch job' } },
        },
      },
      '/api/agent-jobs': {
        get: {
          operationId: 'listAsyncAgentJobs',
          summary: 'List queued, running, completed, and failed async agent jobs',
          responses: { '200': { description: 'Async agent jobs list' } },
        },
      },
      '/api/agent-jobs/{id}': {
        get: {
          operationId: 'getAsyncAgentJob',
          summary: 'Poll status, result, and webhook delivery log for an async agent job',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Async agent job record' } },
        },
      },
      '/api/agent-jobs/{id}/replay-webhook': {
        post: {
          operationId: 'replayAsyncJobWebhook',
          summary: 'Re-send HMAC-SHA256 signed completion webhook (X-HTML2PDF-Signature) for an async job',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Webhook replay delivery result' } },
        },
      },
      '/api/agent-schemas': {
        get: {
          operationId: 'exportAgentSdkSchemas',
          summary: 'Export Studio tool definitions formatted for OpenAI function calling, Anthropic tool use, Gemini declarations, or MCP',
          parameters: [
            { name: 'format', in: 'query', schema: { type: 'string', enum: ['openai', 'anthropic', 'gemini', 'mcp'], default: 'openai' } },
            { name: 'category', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Formatted SDK tool declarations and wrapper snippets' } },
        },
      },
      '/api/assert-pdf-contract': {
        post: {
          operationId: 'assertPdfContract',
          summary: 'Run deterministic regression assertions (pages, max size, text, regex, zero PII, signature) against a generated PDF',
          responses: { '200': { description: 'Contract assertion report' }, '422': { description: 'Contract failed with strictStatusCode=true' } },
        },
      },
      '/api/graphics/guilloche-svg': {
        post: {
          operationId: 'generateGuillocheSvg',
          summary: 'Generate a mathematical spirograph/wave-lattice vector guilloche security SVG pattern',
          responses: { '200': { description: 'Generated guilloche SVG markup' } },
        },
      },
      '/api/graphics/stamp-guilloche-pdf': {
        post: {
          operationId: 'stampGuillochePdf',
          summary: 'Draw vector guilloche security patterns and microtext directly onto PDF pages',
          responses: { '200': { description: 'Stamped PDF result' } },
        },
      },
      '/api/graphics/chart-svg': {
        post: {
          operationId: 'generatePrintChartSvg',
          summary: 'Compile print-safe vector SVG charts (donut, stacked-bar, multi-line, kpi-strip) with tabular labels',
          responses: { '200': { description: 'SVG chart markup and print figure HTML' } },
        },
      },
      '/api/graphics/stamp-callouts-pdf': {
        post: {
          operationId: 'stampVectorCalloutsPdf',
          summary: 'Stamp numbered callout badges, angled leader lines, arrowheads, and optional BOM legend onto a PDF',
          responses: { '200': { description: 'PDF with vector callout overlays' } },
        },
      },
      '/api/graphics/stamp-border-pdf': {
        post: {
          operationId: 'stampVectorBorderPdf',
          summary: 'Stamp vector page borders, architectural title blocks, or ornate certificate frames onto PDF pages',
          responses: { '200': { description: 'Framed PDF result' } },
        },
      },
    },
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          description: 'Optional or required scoped agent key (`sk_studio_...`) created in AI Agents -> Keys & Activity.',
        },
      },
      schemas: {
        ConvertRequest: {
          type: 'object',
          properties: {
            html: { type: 'string' },
            url: { type: 'string' },
            filePath: { type: 'string' },
            options: {
              type: 'object',
              properties: {
                pageSize: { type: 'string', default: 'A4' },
                orientation: { type: 'string', enum: ['portrait', 'landscape'], default: 'portrait' },
                pageRotation: { type: 'integer', enum: [0, 90, 180, 270], default: 0 },
                margins: { type: 'object' },
                scale: { type: 'number', default: 1.0 },
                background: { type: 'boolean', default: true },
                displayHeaderFooter: { type: 'boolean', default: false },
                headerTemplate: { type: 'string' },
                footerTemplate: { type: 'string' },
                headerFooterRules: { type: 'object' },
                pageRanges: { type: 'string' },
                css: { type: 'string' },
                compression: { type: 'string', enum: ['high', 'balanced', 'small'], default: 'high' },
                toc: { type: 'object' },
                metadata: { type: 'object' },
                qrCode: { type: 'object' },
                printImageShader: {
                  type: 'string',
                  enum: ['none', 'duotone-navy-gold', 'duotone-charcoal-crimson', 'archival-sepia', 'monochrome-high-contrast', 'cmyk-halftone-sim'],
                },
                outputFileName: { type: 'string' },
              },
            },
          },
        },
        ConvertResponse: {
          type: 'object',
          properties: {
            pdfPath: { type: 'string' },
            fileName: { type: 'string' },
            pages: { type: 'integer' },
            fileSize: { type: 'integer' },
            durationMs: { type: 'integer' },
            downloadUrl: { type: 'string' },
            pageMetrics: { type: 'array', items: { type: 'object' } },
            pageTexts: { type: 'array', items: { type: 'object' } },
          },
        },
      },
    },
  };
}

export function buildMcpWellKnown(baseUrl: string) {
  return {
    schemaVersion: '2025-03-26',
    name: 'html2pdf-studio',
    displayName: 'HTML2PDF Studio',
    version: '2.0.0',
    description:
      'Universal PDF authoring, conversion, mail-merge, table extraction, encryption, print preflight, attachments, booklet spine, signing, AcroForms, and batch automation engine.',
    transports: {
      streamableHttp: {
        url: `${baseUrl}/mcp`,
        methods: ['POST', 'GET', 'DELETE'],
        supportsStateless: true,
        supportsStatefulSessions: true,
      },
      sse: {
        url: `${baseUrl}/sse`,
        messagesUrl: `${baseUrl}/messages`,
        legacyUrl: `${baseUrl}/mcp`,
        legacyMessagesUrl: `${baseUrl}/mcp/messages`,
      },
      stdio: {
        command: 'npx',
        args: ['-y', 'tsx', `${PROJECT_ROOT}/bin/mcp-stdio.ts`],
      },
    },
    tools: ALL_MCP_TOOL_NAMES,
    openApiUrl: `${baseUrl}/openapi.json`,
    llmsTxtUrl: `${baseUrl}/llms.txt`,
  };
}

export function buildAgentCard(baseUrl: string) {
  const distro = detectLinuxDistro();
  return {
    name: 'HTML2PDF Studio',
    description:
      `High-fidelity HTML/Markdown/Slides to PDF studio, OCR, Factur-X e-invoicing, CMYK prepress, mail-merge binder, PII redaction certification, and ${ALL_MCP_TOOL_NAMES.length}-tool MCP automation hub.`,
    url: baseUrl,
    version: '2.2.0',
    protocolVersions: ['mcp-2025-03-26', 'mcp-sse-2024-11-05', 'openapi-3.1.0', 'rest-json', 'sse'],
    authentication: { schemes: ['bearer', 'none'] },
    capabilities: {
      streaming: true,
      mcpStreamableHttp: `${baseUrl}/mcp`,
      mcpSse: `${baseUrl}/sse`,
      openApi: `${baseUrl}/openapi.json`,
      llmsTxt: `${baseUrl}/llms.txt`,
    },
    runtime: {
      platform: distro.platform,
      arch: distro.arch,
      distro: distro.distroName,
      linuxFamily: distro.family,
    },
    skills: ALL_MCP_TOOL_NAMES.map((id) => ({
      id,
      name: id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      description: `Studio MCP/REST capability: ${id}`,
    })),
  };
}

export function buildAiPluginManifest(baseUrl: string) {
  return {
    schema_version: 'v1',
    name_for_human: 'HTML2PDF Studio',
    name_for_model: 'html2pdf_studio',
    description_for_human: 'Full HTML/Markdown/Slide-Deck-to-PDF studio, OCR, Factur-X, mail-merge, PII redaction cert, PDF portfolios, and batch automation.',
    description_for_model:
      `Supports ${ALL_MCP_TOOL_NAMES.length} MCP tools at /mcp and OpenAPI 3.1 REST endpoints at /openapi.json. Supports dryRun: true validation, X-Agent-Namespace isolation, X-Skip-If-Unchanged ETag dedup, SSE chain streaming, signed webhookUrl callbacks, and ephemeral signed download links.`,
    auth: { type: 'none' },
    api: { type: 'openapi', url: `${baseUrl}/openapi.json` },
    mcp: { streamable_http_url: `${baseUrl}/mcp`, sse_url: `${baseUrl}/sse` },
  };
}

export function buildLlmsTxt(baseUrl: string, full = false): string {
  const summary = `# HTML2PDF Studio (v2.2)

> Full-suite PDF generation, Markdown/MDX + Slide Decks + Mermaid + KaTeX rendering, Factur-X e-invoicing, OCR, CMYK prepress, and automation engine exposed via ${ALL_MCP_TOOL_NAMES.length} MCP tools and OpenAPI 3.1 REST endpoints.

## Agent Integration Endpoints
- MCP Streamable HTTP: POST/GET/DELETE ${baseUrl}/mcp
- MCP Legacy HTTP+SSE: GET ${baseUrl}/sse (POST ${baseUrl}/messages)
- MCP Stdio CLI: npx -y tsx ${PROJECT_ROOT}/bin/mcp-stdio.ts
- OpenAPI 3.1 Specification: ${baseUrl}/openapi.json
- MCP Well-Known Manifest: ${baseUrl}/.well-known/mcp.json
- Optional Scoped Bearer Auth: Authorization: Bearer <sk_studio_...>
- Live Audit SSE Tail: GET ${baseUrl}/api/agent-governance/activity/stream (Export: /api/agent-governance/activity/export?format=jsonl|csv)
- Dry-Run Validation Flag: Pass ?dryRun=true or {"dryRun": true} on POST endpoints or MCP calls
- Signed Webhooks & Ephemeral Links: Pass webhookUrl (X-Studio-Signature: sha256=...) or call create_signed_link / POST /api/signed-links

## Core & Post-Processing Tools (${ALL_MCP_TOOL_NAMES.length} Total)
- Rendering & Authoring: html_to_pdf, print_to_pdf, convert_markdown, preview_html, facturx_invoice_pdf, generate_booklet_cover, normalize_bleed_pdf, convert_color_pdf
- Data, OCR & Extraction: mail_merge_pdf, extract_tables_invoice, ocr_pdf, inspect_pdf, list_pdfs
- Security, Unlock & Forms: encrypt_pdf, unlock_pdf, sign_pdf, acroform_pdf, fill_acroform_pdf, redact_scan, redact_pdf, qr_seal_pdf, qr_verify_pdf, watermark_scrub_pdf, list_pdf_attachments, attach_files_pdf, create_signed_link
- Document Assembly & Cleanup: merge_pdfs, split_pdf, extract_pages, reorder_pdf, organize_pdf_pages, detect_clean_pages, build_outline_toc, rotate_optimize_pdf, impose_nup_pdf, redline_diff, preflight_pdf, run_batch_recipe
`;

  if (!full) return summary;

  return `${summary}
## Example: Direct Stateless MCP tools/list
curl -X POST ${baseUrl}/mcp \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

## Example: Markdown + Mermaid + KaTeX Conversion with Dry-Run or Webhook
curl -X POST ${baseUrl}/api/convert-markdown \\
  -H "Content-Type: application/json" \\
  -d '{"markdown":"# Architecture\\n\\n$$E = mc^2$$","theme":"technical","dryRun":true}'
`;
}

export type SdkSchemaFormat = 'openai' | 'anthropic' | 'gemini' | 'mcp';

export interface CanonicalToolSpec {
  name: string;
  category:
    | 'Core Convert'
    | 'Legal & Discovery'
    | 'Graphics & Prepress'
    | 'Security & Signing'
    | 'Linux Runtime'
    | 'Extraction & QA';
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
}

export const TOOL_SPEC_OVERRIDES: Record<string, Partial<CanonicalToolSpec>> = {
  html_to_pdf: {
    category: 'Core Convert',
    description: 'Convert raw HTML, a local HTML file, or a live URL into a print-ready vector PDF.',
    parameters: {
      type: 'object',
      properties: {
        html: { type: 'string', description: 'HTML markup to render' },
        url: { type: 'string', description: 'Live webpage URL to render' },
        pageSize: { type: 'string', enum: ['A4', 'Letter', 'Legal', 'A3', 'Tabloid'], default: 'A4' },
        orientation: { type: 'string', enum: ['portrait', 'landscape'], default: 'portrait' },
        printImageShader: { type: 'string', enum: ['none', 'duotone-navy-gold', 'duotone-charcoal-crimson', 'archival-sepia', 'monochrome-high-contrast', 'cmyk-halftone-sim'] },
        outputFileName: { type: 'string', description: 'Output PDF filename or token template ({title}_{date}_{sha8})' },
      },
    },
  },
  convert_markdown: {
    category: 'Core Convert',
    description: 'Compile Markdown/MDX with Mermaid diagrams, KaTeX math, and YAML frontmatter into PDF.',
    parameters: {
      type: 'object',
      properties: {
        markdown: { type: 'string' },
        theme: { type: 'string', default: 'minimal' },
        pageSize: { type: 'string', default: 'A4' },
        outputFileName: { type: 'string' },
      },
      required: ['markdown'],
    },
  },
  stamp_bates_numbering_pdf: {
    category: 'Legal & Discovery',
    description: 'Merge PDFs in sequence and stamp legal discovery Bates numbers (e.g. ACME-000101) with embedded bates-manifest.json.',
    parameters: {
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
        outputFileName: { type: 'string' },
      },
      required: ['fileNames', 'prefix'],
    },
  },
  build_executive_cover_and_slipsheets_pdf: {
    category: 'Legal & Discovery',
    description: 'Prepend an executive cover sheet and insert section slip-sheet divider pages prior to specified page numbers.',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        cover: { type: 'object' },
        slipSheets: { type: 'array', items: { type: 'object' } },
        outputFileName: { type: 'string' },
      },
      required: ['fileName'],
    },
  },
  normalize_pdf_page_geometry: {
    category: 'Graphics & Prepress',
    description: 'Normalize mixed PDF page sizes to uniform MediaBox/CropBox/BleedBox/TrimBox dimensions with optional trim marks.',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        targetSize: { type: 'string', enum: ['A4', 'Letter', 'Legal', 'A3'], default: 'A4' },
        orientation: { type: 'string', enum: ['portrait', 'landscape', 'auto'], default: 'portrait' },
        fitMode: { type: 'string', enum: ['contain', 'cover', 'center-100'], default: 'contain' },
        bleedPt: { type: 'number', default: 8.5 },
        drawTrimBoxMarks: { type: 'boolean', default: true },
        outputFileName: { type: 'string' },
      },
      required: ['fileName'],
    },
  },
  generate_redline_comparison_pdf: {
    category: 'Legal & Discovery',
    description: 'Compare baseline and revised PDFs page-by-page and render a formatted visual Redline Audit Report PDF.',
    parameters: {
      type: 'object',
      properties: {
        baseFileName: { type: 'string' },
        revisedFileName: { type: 'string' },
        reportTitle: { type: 'string' },
        granularity: { type: 'string', enum: ['line', 'word'], default: 'word' },
        includeUnchangedPages: { type: 'boolean', default: false },
        outputFileName: { type: 'string' },
      },
      required: ['baseFileName', 'revisedFileName'],
    },
  },
  assert_pdf_contract: {
    category: 'Extraction & QA',
    description: 'Deterministically assert page count bounds, file size limits, required/forbidden text, regexes, zero PII, and digital signature status.',
    parameters: {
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
  stamp_guilloche_security_pattern_pdf: {
    category: 'Graphics & Prepress',
    description: 'Draw mathematical spirograph/wave-lattice vector guilloche security patterns and microtext onto PDF pages.',
    parameters: {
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
      },
      required: ['fileName'],
    },
  },
  generate_print_chart_svg: {
    category: 'Graphics & Prepress',
    description: 'Compile print-safe vector SVG charts (donut, stacked-bar, multi-line, kpi-strip) with tabular labels.',
    parameters: {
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
  stamp_vector_callouts_pdf: {
    category: 'Graphics & Prepress',
    description: 'Overlay numbered vector callout badges, leader lines, arrowheads, and optional legend box onto a PDF.',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        callouts: { type: 'array', items: { type: 'object' } },
        appendLegendTable: { type: 'boolean', default: true },
        outputFileName: { type: 'string' },
      },
      required: ['fileName', 'callouts'],
    },
  },
  stamp_vector_border_frame_pdf: {
    category: 'Graphics & Prepress',
    description: 'Stamp vector legal borders, architectural title blocks, ornate certificate corners, or Swiss grid frames onto PDF pages.',
    parameters: {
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
      },
      required: ['fileName', 'frameStyle'],
    },
  },
  run_linux_pdf_accelerator: {
    category: 'Linux Runtime',
    description: 'Accelerate PDF linearization, fast text extraction, or inspection using poppler-utils/qpdf/gs with pure-JS fallback.',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        operation: { type: 'string', enum: ['linearize', 'extract-text', 'inspect-info'], default: 'linearize' },
        outputFileName: { type: 'string' },
      },
      required: ['fileName', 'operation'],
    },
  },
  register_custom_linux_font: {
    category: 'Linux Runtime',
    description: 'Hot-load a base64-encoded .ttf/.otf/.woff2 font into /dev/shm/html2pdf-fonts with fontconfig and inline @font-face support.',
    parameters: {
      type: 'object',
      properties: {
        familyName: { type: 'string' },
        fileName: { type: 'string' },
        base64Data: { type: 'string' },
      },
      required: ['familyName', 'fileName', 'base64Data'],
    },
  },
  execute_agent_batch: {
    category: 'Core Convert',
    description: 'Execute multiple Studio tool calls in parallel or sequential batch mode.',
    parameters: {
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
  get_async_agent_job_status: {
    category: 'Extraction & QA',
    description: 'Retrieve status, result, and signed webhook delivery history for an asynchronous agent job.',
    parameters: {
      type: 'object',
      properties: {
        jobId: { type: 'string' },
      },
      required: ['jobId'],
    },
  },
  export_sdk_tool_schemas: {
    category: 'Extraction & QA',
    description: 'Export Studio tool definitions for OpenAI, Anthropic, Gemini, or MCP SDKs.',
    parameters: {
      type: 'object',
      properties: {
        format: { type: 'string', enum: ['openai', 'anthropic', 'gemini', 'mcp'], default: 'openai' },
        category: { type: 'string' },
      },
    },
  },
  stamp_provenance_watermark_pdf: {
    category: 'Security & Signing',
    description: 'Embed visible provenance watermark, HMAC-SHA256 catalog manifest, micro-dot grid, and steganographic canary bits onto a PDF.',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        issuer: { type: 'string', default: 'HTML2PDF Studio Authority' },
        documentId: { type: 'string' },
        watermarkText: { type: 'string' },
        opacity: { type: 'number', default: 0.14 },
        embedZeroWidthCanary: { type: 'boolean', default: true },
        embedMicroDots: { type: 'boolean', default: true },
        outputFileName: { type: 'string' },
      },
      required: ['fileName'],
    },
  },
  prepend_executive_briefing_pdf: {
    category: 'Core Convert',
    description: 'Analyze PDF content and prepend an executive briefing & abstract page summarizing key metrics and takeaways.',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        title: { type: 'string' },
        subtitle: { type: 'string' },
        tone: { type: 'string', enum: ['board-executive', 'legal-counsel', 'technical-architecture'], default: 'board-executive' },
        audience: { type: 'string' },
        customSummary: { type: 'string' },
        maxBullets: { type: 'integer', default: 4 },
        outputFileName: { type: 'string' },
      },
      required: ['fileName'],
    },
  },
  compile_academic_citations_pdf: {
    category: 'Core Convert',
    description: 'Compile source text with [@key] citations, BibTeX/JSON references, and [^note] footnotes into a formatted IEEE/APA/Bluebook PDF.',
    parameters: {
      type: 'object',
      properties: {
        sourceText: { type: 'string' },
        title: { type: 'string' },
        citationStyle: { type: 'string', enum: ['ieee', 'apa', 'bluebook'], default: 'ieee' },
        bibtexOrJson: { type: 'string' },
        includeBibliography: { type: 'boolean', default: true },
        pageSize: { type: 'string', enum: ['A4', 'Letter', 'Legal'], default: 'A4' },
        outputFileName: { type: 'string' },
      },
      required: ['sourceText'],
    },
  },
  build_pdf_bookmarks_and_destinations: {
    category: 'Core Convert',
    description: 'Write native 2-level PDF /Outlines bookmarks, /XYZ named destinations, and optional page-1 clickable GoTo jump buttons.',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        bookmarks: { type: 'array', items: { type: 'object' } },
        appendJumpButtons: { type: 'boolean', default: true },
        outputFileName: { type: 'string' },
      },
      required: ['fileName', 'bookmarks'],
    },
  },
  get_linux_psi_pressure: {
    category: 'Linux Runtime',
    description: 'Inspect Linux /proc/pressure CPU/memory/io PSI stall metrics and optionally update stall governor thresholds.',
    parameters: {
      type: 'object',
      properties: {
        cpuSome10Limit: { type: 'number' },
        memorySome10Limit: { type: 'number' },
        ioSome10Limit: { type: 'number' },
        pauseQueueOnStall: { type: 'boolean' },
      },
    },
  },
  configure_linux_cpu_affinity: {
    category: 'Linux Runtime',
    description: 'Query or pin Linux Chromium/PDF worker processes to specific CPU cores via taskset.',
    parameters: {
      type: 'object',
      properties: {
        coreMask: { type: 'string', description: 'CPU core list or range e.g. 0-1 or 0,1' },
      },
    },
  },
  configure_linux_process_priority: {
    category: 'Linux Runtime',
    description: 'Inspect or configure Linux nice & ionice scheduler policy profiles (balanced, batch-low-impact, latency-priority).',
    parameters: {
      type: 'object',
      properties: {
        profile: { type: 'string', enum: ['balanced', 'batch-low-impact', 'latency-priority'], default: 'balanced' },
        niceLevel: { type: 'integer' },
        ioniceClass: { type: 'integer' },
      },
    },
  },
  manage_linux_tmpfs_asset_cache: {
    category: 'Linux Runtime',
    description: 'Inspect, warm, or clear the ephemeral /dev/shm tmpfs LRU ring-buffer cache for SVGs and assets.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['stats', 'warm', 'clear'], default: 'stats' },
      },
    },
  },
  run_linux_fd_watchdog: {
    category: 'Linux Runtime',
    description: 'Inspect /proc/self/fd socket/pipe/shm open descriptor counts or reap stale temporary handles.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['inspect', 'reap'], default: 'inspect' },
      },
    },
  },
  inspect_pdf_images_linux: {
    category: 'Linux Runtime',
    description: 'Audit embedded PDF images DPI/color-space/encoding via native poppler pdfimages & pdftoppm (with JS fallback).',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        renderFirstPageThumbnail: { type: 'boolean', default: false },
      },
      required: ['fileName'],
    },
  },
  switch_linux_chromium_profile: {
    category: 'Linux Runtime',
    description: 'Switch hardened Linux Chromium security flag profile (standard-container, rootless-podman-selinux, low-memory-edge).',
    parameters: {
      type: 'object',
      properties: {
        profileId: { type: 'string', enum: ['standard-container', 'rootless-podman-selinux', 'low-memory-edge'], default: 'standard-container' },
        recyclePool: { type: 'boolean', default: false },
      },
      required: ['profileId'],
    },
  },
  summarize_pdf_for_llm: {
    category: 'Extraction & QA',
    description: 'Produce a token-budgeted compact Markdown digest of a multi-page PDF without overflowing LLM context windows.',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        maxTokens: { type: 'integer', default: 1200 },
        focus: { type: 'string' },
      },
      required: ['fileName'],
    },
  },
  patch_and_render_document: {
    category: 'Core Convert',
    description: 'Apply incremental delta operations (replace-text, replace-selector-inner, append-css) with ETag OCC check and optional PDF render.',
    parameters: {
      type: 'object',
      properties: {
        docId: { type: 'string', default: 'default' },
        operations: { type: 'array', items: { type: 'object' } },
        ifMatch: { type: 'string' },
        renderPdf: { type: 'boolean', default: false },
        outputFileName: { type: 'string' },
      },
      required: ['operations'],
    },
  },
  route_agent_intent: {
    category: 'Extraction & QA',
    description: 'Score natural-language goals against all registered tools and return ranked matches plus a recommended execution chain.',
    parameters: {
      type: 'object',
      properties: {
        goal: { type: 'string' },
        maxSteps: { type: 'integer', default: 4 },
      },
      required: ['goal'],
    },
  },
  validate_and_coerce_tool_params: {
    category: 'Extraction & QA',
    description: 'Pre-flight validate and auto-coerce stringified numbers, booleans, CSV arrays, enums, and filenames for any Studio tool.',
    parameters: {
      type: 'object',
      properties: {
        toolName: { type: 'string' },
        params: { type: 'object' },
      },
      required: ['toolName', 'params'],
    },
  },
  manage_agent_resource_lock: {
    category: 'Extraction & QA',
    description: 'List, acquire, or release TTL-bounded multi-agent concurrency lease locks on a PDF or document resource.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['list', 'acquire', 'release'], default: 'list' },
        resource: { type: 'string' },
        agentId: { type: 'string' },
        ttlSeconds: { type: 'integer', default: 120 },
        leaseToken: { type: 'string' },
      },
    },
  },
  replay_agent_execution_trace: {
    category: 'Extraction & QA',
    description: 'List or replay a recorded Flight Recorder agent tool execution trace.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['list', 'replay'], default: 'list' },
        traceId: { type: 'string' },
        limit: { type: 'integer', default: 25 },
      },
    },
  },
  configure_agent_circuit_breaker: {
    category: 'Extraction & QA',
    description: 'Inspect, configure, or reset the self-healing retry & circuit breaker policy.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['status', 'config', 'reset'], default: 'status' },
        failureThreshold: { type: 'integer' },
        cooldownSeconds: { type: 'integer' },
        maxRetries: { type: 'integer' },
      },
    },
  },
  stream_pdf_pages_ndjson: {
    category: 'Extraction & QA',
    description: 'Extract page-by-page PDF text formatted as chunked NDJSON records with SHA-8 hashes.',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        maxCharsPerPage: { type: 'integer', default: 8000 },
      },
      required: ['fileName'],
    },
  },
  get_agent_telemetry_leaderboard: {
    category: 'Extraction & QA',
    description: 'Return per-tool call counts, avg/p95 latencies, estimated token savings, and cost leaderboard metrics.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  generate_blueprint_grid: {
    category: 'Graphics & Prepress',
    description: 'Generate parametric SVG or PDF blueprint grids (isometric-30, orthographic-mm, polar-radar, golden-ratio-spiral).',
    parameters: {
      type: 'object',
      properties: {
        gridType: { type: 'string', enum: ['isometric-30', 'orthographic-mm', 'polar-radar', 'golden-ratio-spiral'], default: 'isometric-30' },
        cellSize: { type: 'integer', default: 28 },
        strokeColor: { type: 'string', default: '#0284c7' },
        bgColor: { type: 'string', default: '#0b192c' },
        opacity: { type: 'number', default: 0.38 },
        fileName: { type: 'string', description: 'Optional target PDF filename to stamp blueprint grid onto' },
        outputFileName: { type: 'string' },
      },
    },
  },
  generate_advanced_svg_chart: {
    category: 'Graphics & Prepress',
    description: 'Compile crisp vector SVG Sankey, Funnel, or Executive Waterfall charts cached in /dev/shm tmpfs.',
    parameters: {
      type: 'object',
      properties: {
        chartType: { type: 'string', enum: ['sankey', 'funnel', 'waterfall', 'donut', 'stacked-bar'], default: 'waterfall' },
        title: { type: 'string' },
        subtitle: { type: 'string' },
        palette: { type: 'string', enum: ['executive-blue', 'emerald-slate', 'crimson-editorial', 'monochrome-ink'], default: 'executive-blue' },
        data: { type: 'array', items: { type: 'object' } },
        flows: { type: 'array', items: { type: 'object' } },
      },
      required: ['chartType'],
    },
  },
  generate_branded_verification_badge: {
    category: 'Graphics & Prepress',
    description: 'Generate custom vector QR or ECC-200 DataMatrix verification badges or stamp onto PDF pages.',
    parameters: {
      type: 'object',
      properties: {
        payload: { type: 'string' },
        badgeType: { type: 'string', enum: ['qr-vector', 'datamatrix-2d'], default: 'qr-vector' },
        brandLabel: { type: 'string', default: 'VERIFIED DOCUMENT SEAL' },
        accentColor: { type: 'string', default: '#1d4ed8' },
        borderStyle: { type: 'string', enum: ['octagon-seal', 'shield-badge', 'swiss-square'], default: 'octagon-seal' },
        fileName: { type: 'string', description: 'Optional target PDF to stamp badge onto' },
        outputFileName: { type: 'string' },
      },
      required: ['payload'],
    },
  },
  audit_cmyk_ink_density: {
    category: 'Graphics & Prepress',
    description: 'Audit HTML/CSS hex & RGB colors for prepress CMYK Total Area Coverage (TAC%) limits and generate GCR safe print CSS.',
    parameters: {
      type: 'object',
      properties: {
        html: { type: 'string' },
        css: { type: 'string' },
        tacLimitPercent: { type: 'integer', default: 240 },
      },
    },
  },
  generate_vector_divider_ornament: {
    category: 'Graphics & Prepress',
    description: 'Generate parametric SVG print section dividers, fleuron ornaments, and ribbon banners.',
    parameters: {
      type: 'object',
      properties: {
        style: { type: 'string', enum: ['editorial-diamond', 'swiss-hairline-ticks', 'classic-fleuron', 'ribbon-banner', 'circuit-trace'], default: 'editorial-diamond' },
        width: { type: 'integer', default: 600 },
        colorHex: { type: 'string', default: '#1e293b' },
        accentHex: { type: 'string', default: '#2563eb' },
        label: { type: 'string' },
      },
    },
  },
  // Phase 9 Category A: Core PDF & Publishing
  stamp_rfc3161_timestamp_pdf: {
    category: 'Security & Signing',
    description: 'Embed an RFC-3161 Time-Stamp Protocol cryptographic token and append-only audit ledger entry into a PDF.',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string' },
        hashAlgorithm: { type: 'string', enum: ['SHA-256', 'SHA-384', 'SHA-512'], default: 'SHA-256' },
        policyOid: { type: 'string', default: '1.3.6.1.4.1.59263.1.1' },
        tsaAuthority: { type: 'string' },
        visualStamp: { type: 'string', enum: ['top-right', 'bottom-right', 'metadata-only'], default: 'bottom-right' },
        outputFileName: { type: 'string' },
      },
      required: ['fileName'],
    },
  },
  typeset_multicolumn_magazine_pdf: {
    category: 'Core Convert',
    description: 'Typeset editorial prose into balanced 2/3/4-column magazine or newspaper layout with drop-caps and pull-quotes.',
    parameters: {
      type: 'object',
      properties: {
        sourceHtml: { type: 'string' },
        columns: { type: 'integer', enum: [2, 3, 4], default: 3 },
        preset: { type: 'string', enum: ['swiss-magazine', 'financial-broadsheet', 'scientific-journal'], default: 'swiss-magazine' },
        mastheadTitle: { type: 'string' },
        dropCaps: { type: 'boolean', default: true },
        autoPullQuotes: { type: 'boolean', default: true },
        outputFileName: { type: 'string' },
      },
    },
  },
  compile_calculated_acroform_pdf: {
    category: 'Core Convert',
    description: 'Generate interactive PDF AcroForms with arithmetic calculation formulas and conditional audit rules.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        fields: { type: 'array', items: { type: 'object' } },
        rules: { type: 'array', items: { type: 'object' } },
        inputValues: { type: 'object' },
        outputFileName: { type: 'string' },
      },
    },
  },
  assemble_dataroom_deal_binder_pdf: {
    category: 'Legal & Discovery',
    description: 'Assemble M&A deal binder with master index, exhibit divider sheets, margin tabs, and closing manifest.',
    parameters: {
      type: 'object',
      properties: {
        dealName: { type: 'string' },
        matterId: { type: 'string' },
        clientName: { type: 'string' },
        exhibits: { type: 'array', items: { type: 'object' } },
        outputFileName: { type: 'string' },
      },
    },
  },
  run_vdp_matrix_stream_pdf: {
    category: 'Core Convert',
    description: 'Compile high-speed Variable Data Publishing (VDP) stream PDF with personalized barcodes and QR codes.',
    parameters: {
      type: 'object',
      properties: {
        templateHtml: { type: 'string' },
        dataset: { type: 'array', items: { type: 'object' } },
        impositionMode: { type: 'string', enum: ['1-up-sheet', '2-up-half', '4-up-grid'], default: '1-up-sheet' },
        outputFileName: { type: 'string' },
      },
    },
  },
  // Phase 9 Category B: Fedora Linux Optimizations
  run_fedora_transient_cgroup_scope: {
    category: 'Linux Runtime',
    description: 'Execute or configure transient Fedora systemd-run cgroup scopes (MemoryHigh, MemoryMax, CPUWeight).',
    parameters: {
      type: 'object',
      properties: {
        memoryHighMb: { type: 'integer', default: 1536 },
        memoryMaxMb: { type: 'integer', default: 2048 },
        cpuWeight: { type: 'integer', default: 500 },
        ioWeight: { type: 'integer', default: 500 },
      },
    },
  },
  audit_fedora_selinux_context: {
    category: 'Linux Runtime',
    description: 'Inspect Fedora SELinux enforcing mode, process/file contexts, and required web rendering booleans.',
    parameters: {
      type: 'object',
      properties: {
        booleanName: { type: 'string' },
        state: { type: 'string', enum: ['on', 'off'] },
      },
    },
  },
  inspect_fedora_rpm_dependencies: {
    category: 'Linux Runtime',
    description: 'Audit installed Fedora RPM / DNF native dependencies and verify shared library links.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  get_fedora_zram_telemetry: {
    category: 'Linux Runtime',
    description: 'Inspect Fedora zram-generator swap compression ratio and configure target compression algorithm.',
    parameters: {
      type: 'object',
      properties: {
        algorithm: { type: 'string', enum: ['zstd', 'lz4', 'lzo-rle'] },
        zramFraction: { type: 'number' },
      },
    },
  },
  switch_fedora_tuned_profile: {
    category: 'Linux Runtime',
    description: 'Switch active Fedora tuned-adm throughput/latency performance profile and sync worker concurrency.',
    parameters: {
      type: 'object',
      properties: {
        profile: { type: 'string', enum: ['throughput-performance', 'latency-performance', 'virtual-guest', 'balanced', 'powersave'], default: 'throughput-performance' },
      },
      required: ['profile'],
    },
  },
  verify_fedora_fapolicyd_ima: {
    category: 'Linux Runtime',
    description: 'Verify Fedora fapolicyd trust rules and IMA SHA-256 integrity measurements over studio binaries.',
    parameters: {
      type: 'object',
      properties: {
        targetFileName: { type: 'string' },
      },
    },
  },
  manage_fedora_btrfs_reflink_scratch: {
    category: 'Linux Runtime',
    description: 'Manage Btrfs Copy-on-Write (CoW) instant reflink snapshots for zero-cost PDF version cloning.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['snapshot', 'restore', 'prune'], default: 'snapshot' },
        fileName: { type: 'string' },
        snapshotId: { type: 'string' },
      },
    },
  },
  compile_fedora_headless_font_cache: {
    category: 'Linux Runtime',
    description: 'Compile print-tuned Fontconfig XML metric aliases and mute headless PipeWire audio probes.',
    parameters: {
      type: 'object',
      properties: {
        hintingMode: { type: 'string', enum: ['none', 'slight', 'full'], default: 'slight' },
        enableMetricAliases: { type: 'boolean', default: true },
      },
    },
  },
  inspect_fedora_auditd_anomalies: {
    category: 'Linux Runtime',
    description: 'Inspect Linux auditd syscall anomaly events, seccomp filters, and sandbox boundary logs.',
    parameters: {
      type: 'object',
      properties: {
        scanNow: { type: 'boolean', default: false },
      },
    },
  },
  configure_fedora_oomd_shield: {
    category: 'Linux Runtime',
    description: 'Configure Fedora systemd-oomd memory pressure thresholds and proactive worker recycling.',
    parameters: {
      type: 'object',
      properties: {
        pressureLimitPercent: { type: 'integer', default: 80 },
        triggerRecycleNow: { type: 'boolean', default: false },
      },
    },
  },
  enforce_fedora_crypto_policy: {
    category: 'Linux Runtime',
    description: 'Enforce Fedora system-wide cryptographic policies (DEFAULT, FIPS, FUTURE, DEFAULT:TEST-PQ).',
    parameters: {
      type: 'object',
      properties: {
        policy: { type: 'string', enum: ['DEFAULT', 'FIPS', 'FUTURE', 'DEFAULT:TEST-PQ'], default: 'DEFAULT' },
      },
      required: ['policy'],
    },
  },
  inspect_fedora_resolved_dns: {
    category: 'Linux Runtime',
    description: 'Inspect Fedora systemd-resolved split-DNS cache telemetry (hit rate, stub listener, upstreams) and toggle offline asset pinning.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['status', 'flush_cache', 'toggle_offline_pinning'], default: 'status' },
        offlineAssetPinning: { type: 'boolean', default: false },
        dnsOverTlsMode: { type: 'string', enum: ['opportunistic', 'strict'], default: 'opportunistic' },
        flushCache: { type: 'boolean', default: false },
      },
    },
  },
  manage_fedora_podman_quadlet: {
    category: 'Linux Runtime',
    description: 'Manage Fedora rootless Podman Quadlet worker units (user-namespace mapping, pasta networking, memory/CPU limits) and generate .container units plus podman run commands.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['status', 'generate'], default: 'status' },
        memoryMaxMb: { type: 'integer', default: 2048 },
        cpuQuotaPercent: { type: 'integer', default: 200 },
        readOnlyRootfs: { type: 'boolean', default: true },
        networkMode: { type: 'string', enum: ['pasta', 'slirp4netns', 'none'], default: 'pasta' },
        replicas: { type: 'integer', default: 2 },
        imageTag: { type: 'string', default: 'quay.io/html2pdf/worker:latest' },
      },
    },
  },
  inspect_fedora_tpm2_attestation: {
    category: 'Linux Runtime',
    description: 'Inspect Fedora TPM2 hardware attestation (PCR 0/2/4/7/10 digests, Secure Boot, fwupd status) and generate HMAC PCR quotes bound to a caller nonce.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['inspect', 'quote'], default: 'inspect' },
        nonce: { type: 'string', default: 'fedora-tpm2-default-nonce' },
      },
    },
  },
  inspect_fedora_chrony_nts: {
    category: 'Linux Runtime',
    description: 'Inspect Fedora Chrony NTS stratum, microsecond clock offset, root delay/dispersion, and NTS-KE cookie auth; trigger makestep burst sync or switch upstream NTP pool.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['inspect', 'makestep'], default: 'inspect' },
        upstreamPool: {
          type: 'string',
          enum: ['fedora.pool.ntp.org', 'time.cloudflare.com', 'ptbtime1.ptb.de'],
          default: 'fedora.pool.ntp.org',
        },
      },
    },
  },
  manage_fedora_nftables_sandbox: {
    category: 'Linux Runtime',
    description: 'Manage Fedora nftables zero-trust loopback egress firewall (table inet html2pdf_sandbox): switch strict-loopback-only | allowlist-cdn-fonts | standard-egress-filter profiles and pre-flight test render URLs for SSRF to cloud metadata / RFC-1918 subnets (verdict ALLOWED | DROPPED_SSRF).',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['status', 'configure'], default: 'status' },
        profile: {
          type: 'string',
          enum: ['strict-loopback-only', 'allowlist-cdn-fonts', 'standard-egress-filter'],
          default: 'strict-loopback-only',
        },
        testUrl: { type: 'string' },
      },
    },
  },
  profile_fedora_ebpf_render: {
    category: 'Linux Runtime',
    description: 'Profile the Fedora render pipeline with a perf-style 999 Hz eBPF uprobe flamegraph across dom_parse, css_cascade_layout, fontconfig_glyph_shaping, v8_chart_hydration, skia_pdf_pagination, and qpdf_post_process stages; returns hottest symbol, tuning recommendation, and SVG flamegraph.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['status', 'profile'], default: 'status' },
        sampleComplexity: {
          type: 'string',
          enum: ['light', 'standard', 'heavy-tables'],
          default: 'standard',
        },
      },
    },
  },
  stream_fedora_journald_audit: {
    category: 'Linux Runtime',
    description: 'Stream Fedora structured journalctl JSON audit entries for studio conversion, security, and agent events; filter by syslog priority, rotate/compress audit logs with zstd, and synthesize the /etc/logrotate.d/html2pdf-studio configuration.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['stream', 'rotate_now', 'update_policy'], default: 'stream' },
        minPriority: { type: 'number', enum: [3, 4, 5, 6], default: 6 },
        limit: { type: 'number', default: 50 },
        rotationCycle: { type: 'string', enum: ['daily', 'weekly'], default: 'daily' },
        maxSizeMb: { type: 'number', default: 100 },
        compressAlgo: { type: 'string', enum: ['zstd', 'xz'], default: 'zstd' },
      },
    },
  },
  // Phase 9 Category C: AI Agent Access & Working Optimizations
  dry_run_agent_tool_sandbox: {
    category: 'Extraction & QA',
    description: 'Execute any studio tool in zero-side-effect speculative dry-run sandbox with cost estimation.',
    parameters: {
      type: 'object',
      properties: {
        toolName: { type: 'string' },
        params: { type: 'object' },
        preWarmContext: { type: 'boolean', default: false },
      },
      required: ['toolName'],
    },
  },
  execute_agent_saga_transaction: {
    category: 'Extraction & QA',
    description: 'Execute multi-step PDF transformation saga with automatic compensating CoW rollback on failure.',
    parameters: {
      type: 'object',
      properties: {
        sagaName: { type: 'string' },
        steps: { type: 'array', items: { type: 'object' } },
        simulateFailureAtStep: { type: 'integer' },
      },
      required: ['steps'],
    },
  },
  project_agent_response_fields: {
    category: 'Extraction & QA',
    description: 'Project JSON-Pointer fields from tool output to reduce response tokens by up to 90%.',
    parameters: {
      type: 'object',
      properties: {
        sourceData: { type: 'object' },
        pointers: { type: 'array', items: { type: 'string' } },
      },
      required: ['pointers'],
    },
  },
  lookup_or_store_agent_semantic_cache: {
    category: 'Extraction & QA',
    description: 'Lookup or store normalized HTML/PDF results in semantic SimHash cache with fuzzy deduplication.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['lookup', 'store', 'clear'], default: 'lookup' },
        toolName: { type: 'string' },
        payload: { type: 'object' },
      },
      required: ['toolName'],
    },
  },
  compress_html_ast_for_agent: {
    category: 'Extraction & QA',
    description: 'Compress verbose HTML into token-efficient semantic AST or Markdown while preserving {{variables}}.',
    parameters: {
      type: 'object',
      properties: {
        html: { type: 'string' },
        mode: { type: 'string', enum: ['semantic-html', 'compact-markdown', 'dom-skeleton'], default: 'semantic-html' },
        maxTokensBudget: { type: 'integer' },
      },
    },
  },
  estimate_agent_compute_footprint: {
    category: 'Extraction & QA',
    description: 'Estimate CPU/RAM, energy (mWh), carbon (mgCO2e), and token USD cost for agent tool pipelines with green-optimized comparison.',
    parameters: {
      type: 'object',
      properties: {
        toolNames: { type: 'array', items: { type: 'string' } },
        pageCount: { type: 'integer', default: 5 },
        inputTokens: { type: 'integer', default: 2400 },
        outputTokens: { type: 'integer', default: 850 },
        regionGridIntensityGCo2PerKwh: { type: 'number', default: 285 },
        enableGreenOptimizations: { type: 'boolean', default: false },
      },
    },
  },
  manage_agent_dead_letter_queue: {
    category: 'Extraction & QA',
    description: 'Quarantine, inspect, diagnose, and autonomously repair failed agent tool calls in the DLQ.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['list', 'repair_replay', 'repair_all', 'inject_test'], default: 'list' },
        dlqId: { type: 'string' },
      },
    },
  },
  schedule_agent_priority_lane_job: {
    category: 'Extraction & QA',
    description: 'Schedule an agent job across Weighted Fair Queuing (WFQ) priority lanes with virtual clock timing.',
    parameters: {
      type: 'object',
      properties: {
        lane: { type: 'string', enum: ['CRITICAL_REALTIME', 'STANDARD_INTERACTIVE', 'BULK_BACKGROUND'], default: 'STANDARD_INTERACTIVE' },
        toolName: { type: 'string' },
        params: { type: 'object' },
      },
    },
  },
  verify_agent_tool_call_receipt: {
    category: 'Security & Signing',
    description: 'Inspect and cryptographically verify chained non-repudiation HMAC tool-call receipts.',
    parameters: {
      type: 'object',
      properties: {
        receiptId: { type: 'string' },
      },
    },
  },
  execute_agent_registered_macro: {
    category: 'Core Convert',
    description: 'Execute parameterized multi-step document workflow macro with token-efficient variable binding.',
    parameters: {
      type: 'object',
      properties: {
        macroId: { type: 'string' },
        variables: { type: 'object' },
      },
      required: ['macroId'],
    },
  },
  enforce_agent_json_grammar: {
    category: 'Extraction & QA',
    description: 'Enforce strict JSON-Schema grammar on malformed LLM outputs with deterministic auto-repair, type coercion, and required-field defaults.',
    parameters: {
      type: 'object',
      properties: {
        rawInput: { type: 'string', description: 'Malformed LLM JSON output (string with fences, trailing commas, single quotes) or an already-parsed object' },
        targetToolName: { type: 'string', description: 'Canonical studio tool name whose TOOL_SPEC_OVERRIDES schema validates the payload' },
        customSchema: { type: 'object', description: 'Optional inline JSON Schema object ({ properties, required }) used instead of a tool schema' },
        fillDefaults: { type: 'boolean', default: true },
      },
      required: ['rawInput'],
    },
  },
  critique_pdf_page_layout_vision: {
    category: 'Extraction & QA',
    description: 'Critique PDF/HTML page layout geometry with bounding-box defect report, zone density scores, and auto-generated remediation CSS.',
    parameters: {
      type: 'object',
      properties: {
        fileName: { type: 'string', description: 'Existing PDF or HTML file in /output to analyze (omit when passing raw html)' },
        html: { type: 'string', description: 'Raw HTML source to analyze directly' },
        pageNumber: { type: 'integer', default: 1 },
        targetDensity: { type: 'string', enum: ['airy-editorial', 'balanced-corporate', 'high-density-data'], default: 'balanced-corporate' },
      },
    },
  },
  manage_agent_style_memory: {
    category: 'Extraction & QA',
    description: 'Recall, store, list, or delete episodic brand style preference vectors; returns ranked profiles with ready-to-inject synthesizedCss.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['recall', 'store', 'list', 'delete'], default: 'recall' },
        query: { type: 'string', description: 'Natural-language style intent, e.g. "board financial report style"' },
        profileName: { type: 'string' },
        memoryId: { type: 'string' },
        contextTags: { type: 'array', items: { type: 'string' } },
        brandPrimaryHex: { type: 'string' },
        brandSecondaryHex: { type: 'string' },
        fontHeading: { type: 'string' },
        fontBody: { type: 'string' },
        preferredPageSize: { type: 'string' },
        preferredMarginsMm: { type: 'object' },
        boilerplateFooter: { type: 'string' },
        topK: { type: 'integer', default: 3 },
      },
      required: ['action'],
    },
  },
  subscribe_agent_sse_progress: {
    category: 'Extraction & QA',
    description: 'Subscribe to the multiplexed 6-stage agent SSE progress stream; returns a milestone snapshot or emits a simulated test stream.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['snapshot', 'emit_test_stream'], default: 'snapshot' },
        jobName: { type: 'string', description: 'Job name for the simulated progress stream' },
      },
    },
  },
  // Phase 9 Category D: Vector Graphics & Prepress
  generate_vector_halftone_stipple_svg: {
    category: 'Graphics & Prepress',
    description: 'Generate mathematical vector halftone engraving or currency stipple SVG illustration.',
    parameters: {
      type: 'object',
      properties: {
        pattern: { type: 'string', enum: ['dot-halftone', 'banknote-crosshatch', 'concentric-engraving', 'sine-wave-relief'], default: 'dot-halftone' },
        subjectPreset: { type: 'string', enum: ['portrait-medallion', 'globe-meridian', 'architectural-column', 'gradient-crest'], default: 'portrait-medallion' },
        densityLpi: { type: 'integer', default: 28 },
        screenAngleDeg: { type: 'number', default: 45 },
        inkColorHex: { type: 'string', default: '#1e293b' },
      },
    },
  },
  generate_polar_rose_chord_svg: {
    category: 'Graphics & Prepress',
    description: 'Compile vector Nightingale Polar Rose, Relational Chord, or Sunburst diagram SVG.',
    parameters: {
      type: 'object',
      properties: {
        chartType: { type: 'string', enum: ['nightingale-rose', 'chord-diagram', 'sunburst-ring'], default: 'nightingale-rose' },
        title: { type: 'string' },
        segments: { type: 'array', items: { type: 'object' } },
      },
    },
  },
  generate_guilloche_rosette_seal_svg: {
    category: 'Graphics & Prepress',
    description: 'Generate parametric mathematical Guilloche Spirograph rosette security seal with microtext.',
    parameters: {
      type: 'object',
      properties: {
        outerRadiusR: { type: 'number', default: 110 },
        innerRadiusr: { type: 'number', default: 42 },
        penOffsetd: { type: 'number', default: 34 },
        layersCount: { type: 'integer', default: 3 },
        primaryColorHex: { type: 'string', default: '#1e3a8a' },
        centerTitle: { type: 'string', default: 'OFFICIAL SEAL' },
      },
    },
  },
  simulate_spot_foil_plates_pdf: {
    category: 'Graphics & Prepress',
    description: 'Audit and simulate 5-plate prepress spot-color Pantone and metallic foil separation proof.',
    parameters: {
      type: 'object',
      properties: {
        spotPantoneCode: { type: 'string', default: 'PMS 871 C Rich Gold' },
        foilFinish: { type: 'string', enum: ['gold-871c', 'silver-877c', 'copper-876c', 'holographic-foil', 'spot-uv-varnish'], default: 'gold-871c' },
        overprintMode: { type: 'string', enum: ['knockout', 'overprint'], default: 'knockout' },
        generatePdf: { type: 'boolean', default: false },
      },
    },
  },
  generate_cad_dimension_overlay_svg: {
    category: 'Graphics & Prepress',
    description: 'Generate ISO-128 / ASME Y14.5 CAD technical dimensioning overlay and engineering title block.',
    parameters: {
      type: 'object',
      properties: {
        drawingNumber: { type: 'string', default: 'DWG-ENG-01' },
        drawingTitle: { type: 'string' },
        dimensions: { type: 'array', items: { type: 'object' } },
      },
    },
  },
  // Phase 10 Category A: X.509 Digital Signature & Certificate Inspector
  sign_inspect_x509_pdf: {
    category: 'Security & Signing',
    description: 'Sign a PDF with a deterministic X.509 certificate seal (visual stamp + /SigFlags digest dictionary) or inspect/verify an existing signature for tampering.',
    parameters: {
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
  // Phase 10 Category A: Contract Clause Library & Risk Matrix
  compile_contract_clause_matrix_pdf: {
    category: 'Legal & Discovery',
    description: 'Compile a modular commercial contract (8 clauses: indemnification, liability, IP, termination, confidentiality, governing law, force majeure, data privacy) with posture-aware risk scoring and an Executive Risk Matrix cover into a print-ready PDF.',
    parameters: {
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
  // Phase 10 Category A: Scientific Formula Sheet Compiler
  compile_scientific_formula_sheet_pdf: {
    category: 'Graphics & Prepress',
    description: 'Compile a multi-column STEM formula sheet (15 curated equations, CODATA constants table, parametric SVG coordinate plot) into a print-ready PDF.',
    parameters: {
      type: 'object',
      properties: {
        sheetTitle: { type: 'string' },
        courseCode: { type: 'string' },
        author: { type: 'string' },
        columns: { type: 'integer', enum: [2, 3], default: 2 },
        domains: { type: 'array', items: { type: 'string' } },
        customFormulas: { type: 'array', items: { type: 'object' } },
        plotType: { type: 'string', enum: ['gaussian-distribution', 'damped-oscillator', 'fourier-square-wave', 'vector-field-grid'], default: 'gaussian-distribution' },
        includeConstantsTable: { type: 'boolean', default: true },
        outputFileName: { type: 'string' },
        previewOnly: { type: 'boolean', default: false },
        dryRun: { type: 'boolean', default: false },
      },
    },
  },
  // Phase 10 Category A: PDF/A-3u E-Filing Hybrid Packager
  package_pdfa3_efiling_hybrid_pdf: {
    category: 'Legal & Discovery',
    description: 'Package a PDF/A-3u hybrid archive embedding UBL 2.1 XML and JSON e-filing payloads as associated file streams with XMP conformance metadata.',
    parameters: {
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
  // Phase 10 Category A: Multilingual RTL/CJK Bi-Directional Typesetter
  typeset_bidirectional_multilingual_pdf: {
    category: 'Graphics & Prepress',
    description: 'Typeset mixed LTR/RTL (Arabic/Hebrew) and CJK paragraphs with bidi isolation, ruby furigana annotations, parallel bilingual columns, and vertical-rl writing mode into a print-ready PDF.',
    parameters: {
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
  // Phase 10 Category A: Presentation Handout & Speaker Notes Imposition
  impose_presentation_speaker_handout_pdf: {
    category: 'Graphics & Prepress',
    description: 'Impose a slide deck with speaker notes into 3-up ruled audience notes, 2-up speaker script, or 4-up compact grid handout sheets.',
    parameters: {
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
  // Phase 10 Category A: Geospatial Map Scale & Coordinate Grid Stamping
  stamp_geospatial_map_grid_pdf: {
    category: 'Graphics & Prepress',
    description: 'Generate a cartographic UTM/Lat-Lon graticule sheet with north arrow and graphic scale bar, optionally stamping it onto an existing site-plan PDF.',
    parameters: {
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
  // Phase 10 Category D: Regex Bulk Document Find-and-Replace Studio
  bulk_regex_replace_document: {
    category: 'Core Convert',
    description: 'Execute ordered multi-rule regex find-and-replace across an HTML document with capture-group substitution, per-rule match counts, before/after snippets, and optional PDF compilation.',
    parameters: {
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
  extract_pdf_tables_structured: {
    category: 'Extraction & QA',
    description: 'Extract structured tables from HTML markup or PDF page text into JSON records, RFC-4180 CSV, Markdown tables, and numeric column statistics (sum/avg/min/max).',
    parameters: {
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
  remediate_document_accessibility_tags: {
    category: 'Extraction & QA',
    description: 'Auto-remediate HTML for WCAG 2.2 AA & PDF/UA-2: infer img alt text, inject svg ARIA roles, convert headerless table rows to th scope=col, normalize heading hierarchy, ensure html lang + title, with before/after scores and optional tagged PDF compile.',
    parameters: {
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
  analyze_icc_gamut_warnings: {
    category: 'Extraction & QA',
    description: 'Analyze document sRGB colors against a press ICC profile (FOGRA39, SWOP v2, GRACoL 2013, FOGRA29 Uncoated): RGB-to-CMYK with profile ink curves, round-trip Delta-E gamut shift, TAC overflow flags, press-safe hex replacements, and remediated HTML/CSS.',
    parameters: {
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
  verify_pdf_merkle_page_tree: {
    category: 'Extraction & QA',
    description: 'Build a per-page SHA-256 Merkle tree for a PDF (or HTML sections): leaf hashes over normalized text + dimensions, binary tree with odd-node duplication, master root hex, and single-page sibling inclusion proofs verified without exposing other pages.',
    parameters: {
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
};

function inferToolCategory(name: string): CanonicalToolSpec['category'] {
  if (TOOL_SPEC_OVERRIDES[name]?.category) return TOOL_SPEC_OVERRIDES[name]!.category!;
  const n = name.toLowerCase();
  if (n.includes('linux') || n.includes('font')) return 'Linux Runtime';
  if (
    n.includes('encrypt') ||
    n.includes('unlock') ||
    n.includes('redact') ||
    n.includes('sign') ||
    n.includes('qr_') ||
    n.includes('watermark') ||
    n.includes('provenance') ||
    n.includes('signed_link')
  ) {
    return 'Security & Signing';
  }
  if (
    n.includes('bates') ||
    n.includes('cover') ||
    n.includes('exhibit') ||
    n.includes('redline') ||
    n.includes('bilingual') ||
    n.includes('portfolio')
  ) {
    return 'Legal & Discovery';
  }
  if (
    n.includes('guilloche') ||
    n.includes('chart') ||
    n.includes('callout') ||
    n.includes('border') ||
    n.includes('color') ||
    n.includes('bleed') ||
    n.includes('geometry') ||
    n.includes('seal') ||
    n.includes('poster') ||
    n.includes('impose')
  ) {
    return 'Graphics & Prepress';
  }
  if (
    n.includes('extract') ||
    n.includes('inspect') ||
    n.includes('preflight') ||
    n.includes('reflow') ||
    n.includes('assert') ||
    n.includes('detect') ||
    n.includes('schema') ||
    n.includes('job') ||
    n === 'list_pdfs'
  ) {
    return 'Extraction & QA';
  }
  return 'Core Convert';
}

function buildDefaultParametersForTool(name: string): CanonicalToolSpec['parameters'] {
  if (TOOL_SPEC_OVERRIDES[name]?.parameters) return TOOL_SPEC_OVERRIDES[name]!.parameters!;
  if (name === 'list_pdfs' || name === 'get_linux_runtime_telemetry') {
    return { type: 'object', properties: {} };
  }
  if (name.includes('markdown') || name.includes('slide')) {
    return {
      type: 'object',
      properties: {
        markdown: { type: 'string', description: 'Markdown content to render' },
        outputFileName: { type: 'string' },
        dryRun: { type: 'boolean', default: false },
      },
      required: ['markdown'],
    };
  }
  if (name.includes('merge')) {
    return {
      type: 'object',
      properties: {
        fileNames: { type: 'array', items: { type: 'string' } },
        outputFileName: { type: 'string' },
      },
      required: ['fileNames'],
    };
  }
  return {
    type: 'object',
    properties: {
      fileName: { type: 'string', description: 'Target PDF filename in output storage' },
      outputFileName: { type: 'string', description: 'Optional derived output filename' },
      dryRun: { type: 'boolean', default: false },
    },
    required: ['fileName'],
  };
}

export function getCanonicalToolCatalog(allowedTools?: string[]): CanonicalToolSpec[] {
  const allowAll = !allowedTools || allowedTools.length === 0 || allowedTools.includes('*');
  const allowedSet = new Set((allowedTools || []).map((t) => t.trim().toLowerCase()));

  return ALL_MCP_TOOL_NAMES.filter((name) => allowAll || allowedSet.has(name.toLowerCase())).map((name) => {
    const ov = TOOL_SPEC_OVERRIDES[name];
    return {
      name,
      category: inferToolCategory(name),
      description:
        ov?.description ||
        `HTML2PDF Studio operation: ${name.replace(/_/g, ' ')}`,
      parameters: buildDefaultParametersForTool(name),
    };
  });
}

export function exportAgentToolSchemas(
  format: SdkSchemaFormat = 'openai',
  categoryFilter?: string,
  allowedTools?: string[]
) {
  let catalog = getCanonicalToolCatalog(allowedTools);
  if (categoryFilter && categoryFilter.trim() && categoryFilter.trim().toLowerCase() !== 'all') {
    const cf = categoryFilter.trim().toLowerCase();
    catalog = catalog.filter((t) => t.category.toLowerCase() === cf);
  }

  const snippet =
    format === 'openai'
      ? `import OpenAI from "openai";
const tools = await fetch("http://localhost:3000/api/agent-schemas?format=openai").then(r => r.json());
const openai = new OpenAI();
const resp = await openai.chat.completions.create({ model: "gpt-4o", messages, tools: tools.tools });`
      : format === 'anthropic'
      ? `import Anthropic from "@anthropic-ai/sdk";
const schema = await fetch("http://localhost:3000/api/agent-schemas?format=anthropic").then(r => r.json());
const anthropic = new Anthropic();
const msg = await anthropic.messages.create({ model: "claude-3-5-sonnet-latest", max_tokens: 1024, tools: schema.tools, messages });`
      : format === 'gemini'
      ? `import { GoogleGenAI } from "@google/genai";
const schema = await fetch("http://localhost:3000/api/agent-schemas?format=gemini").then(r => r.json());
const ai = new GoogleGenAI({});
const res = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: prompt, config: { tools: [{ functionDeclarations: schema.functionDeclarations }] } });`
      : `// MCP JSON-RPC 2.0 HTTP endpoint: POST http://localhost:3000/mcp
// {"jsonrpc":"2.0","id":1,"method":"tools/list"}`;

  if (format === 'openai') {
    return {
      format: 'openai' as const,
      count: catalog.length,
      totalRegisteredTools: ALL_MCP_TOOL_NAMES.length,
      categories: ['Core Convert', 'Legal & Discovery', 'Graphics & Prepress', 'Security & Signing', 'Linux Runtime', 'Extraction & QA'],
      snippet,
      tools: catalog.map((t) => ({
        type: 'function',
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters,
        },
      })),
    };
  }

  if (format === 'anthropic') {
    return {
      format: 'anthropic' as const,
      count: catalog.length,
      totalRegisteredTools: ALL_MCP_TOOL_NAMES.length,
      categories: ['Core Convert', 'Legal & Discovery', 'Graphics & Prepress', 'Security & Signing', 'Linux Runtime', 'Extraction & QA'],
      snippet,
      tools: catalog.map((t) => ({
        name: t.name,
        description: t.description,
        input_schema: t.parameters,
      })),
    };
  }

  if (format === 'gemini') {
    return {
      format: 'gemini' as const,
      count: catalog.length,
      totalRegisteredTools: ALL_MCP_TOOL_NAMES.length,
      categories: ['Core Convert', 'Legal & Discovery', 'Graphics & Prepress', 'Security & Signing', 'Linux Runtime', 'Extraction & QA'],
      snippet,
      functionDeclarations: catalog.map((t) => ({
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      })),
    };
  }

  return {
    format: 'mcp' as const,
    count: catalog.length,
    totalRegisteredTools: ALL_MCP_TOOL_NAMES.length,
    categories: ['Core Convert', 'Legal & Discovery', 'Graphics & Prepress', 'Security & Signing', 'Linux Runtime', 'Extraction & QA'],
    snippet,
    tools: catalog.map((t) => ({
      name: t.name,
      category: t.category,
      description: t.description,
      inputSchema: t.parameters,
    })),
  };
}

