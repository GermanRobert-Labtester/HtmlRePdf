# HTML2PDF Studio — Phase 10 Universal Authoring, Fedora 41 Runtime, AI Agent Access & Studio Settings Expansion Plan

Phase 10 delivers a deterministic, high-precision expansion across five integrated engineering pillars: **7 Core PDF & Publishing Features**, **7 Fedora Linux 41 Kernel & Container Optimizations**, **5 AI Agent Access & Governance Enhancements**, **5 Dual User + AI Agent Interactive Tools**, and **3 UI/UX & Workspace Layout Tasks + 1 Dedicated Studio Settings Tab (with 3 New Persistent Setting Profiles)**. Across Phase 10, the Model Context Protocol (MCP) catalog and OpenAPI specification expand deterministically from **127 tools to exactly 151 tools** (+24 new operational tools).

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **All 28 Proposed Tasks Approved in Phase 1 Clarifications**:
> - **Confirmed Decision 1 (7 Core PDF & Authoring Features)**: Approved all 7 features (`sign_inspect_x509_pdf`, `compile_contract_clause_matrix_pdf`, `compile_scientific_formula_sheet_pdf`, `package_pdfa3_efiling_hybrid_pdf`, `typeset_bidirectional_multilingual_pdf`, `impose_presentation_speaker_handout_pdf`, `stamp_geospatial_map_grid_pdf`).
> - **Confirmed Decision 2 (7 Fedora Linux Optimizations & Enhancements)**: Approved all 7 Fedora 41 subsystems (`inspect_fedora_resolved_dns`, `manage_fedora_podman_quadlet`, `inspect_fedora_tpm2_attestation`, `inspect_fedora_chrony_nts`, `manage_fedora_nftables_sandbox`, `profile_fedora_ebpf_render`, `stream_fedora_journald_audit`).
> - **Confirmed Decision 3 (5 AI Agent Access Improvements & Enhancements)**: Approved all 5 agent engines (`enforce_agent_json_grammar`, `critique_pdf_page_layout_vision`, `manage_agent_style_memory`, `subscribe_agent_sse_progress`, `estimate_agent_compute_footprint`).
> - **Confirmed Decision 4 (5 Dual User + AI Agent Interactive Tools)**: Approved all 5 dual-access tools (`bulk_regex_replace_document`, `extract_pdf_tables_structured`, `remediate_document_accessibility_tags`, `analyze_icc_gamut_warnings`, `verify_pdf_merkle_page_tree`).
> - **Confirmed Decision 5 (3 UI/UX & Workspace Layout Tasks + Dedicated Settings Tab with 3 Setting Options)**: Approved all 3 UI/UX & layout tasks (Synchronized Split-Screen Minimap Navigator, Floating Quick-Insert `/` & `{{` Autocomplete Bar, and 2 New Precision Workspace Layouts `contract-redline-bench` & `scientific-stem-workbench` bringing total layouts to 14) plus the Dedicated Studio Settings Tab (`data-testid="studio-settings-tab"`) with 3 persistent setting groups (Deterministic Render Engine Profile, Autonomous Agent Governance Policy, Fedora Linux Sandbox & Storage Policy).

> [!NOTE]
> **Structural Plan Invariant**: Per your explicit specification, every single task below is structured with **3 Detailed Main Steps**, **3 Detailed Subtasks**, and **9 Granular Substeps per Subtask** (27 substeps per task) so there is zero implementation or integration ambiguity.

---

## 1. Overview & Core Concept

- **What It Does**: Elevates HTML2PDF Studio into a 151-tool universal publishing, legal/scientific typesetting, rootless Fedora 41 container telemetry, and autonomous agent governance workstation.
- **Target Audience / Persona**: Prepress engineers, legal operations teams, STEM researchers, Fedora Linux system administrators, and autonomous LLM tool-calling agents.
- **Key Value**: Unifies human interactive document engineering and deterministic AI agent workflows under a single schema-validated runtime with real cryptographic verification (X.509, Merkle page trees, TPM2 attestation) and zero-guesswork configuration.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Authoring & Dual-Tool Execution**: Users trigger `/` or `{{` inline in the editor to insert print blocks or variables, inspect the live vertical Minimap Navigator for page-break density, and open any of the 7 Core PDF Modals or 5 Dual User/Agent Tools from the Studio Tools menu.
  2. **Fedora 41 Kernel & Security Inspection**: Users open the Linux Telemetry Drawer (`Fedora 41 Subsystems` tab) or switch to the Fedora Kernel NOC layout to inspect Split-DNS cache metrics, generate rootless Podman Quadlet units, verify TPM2/PCR hardware attestation, check Chrony NTS microsecond clock drift, toggle `nftables` zero-trust egress rules, inspect eBPF render flamegraphs, and stream structured `journalctl` JSON audit logs.
  3. **Studio Settings Configuration**: Users click the new **Settings** tab (`data-testid="studio-settings-tab"`) in the primary workspace navigation bar to configure and persist the 3 new setting profiles (Render Engine Profile, Agent Governance Policy, Fedora Sandbox & Storage Policy) with instant live sync to backend and preview state.
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Precision Swiss-grid technical workstation with single-elevation surfaces, 1px solid structural hairlines (`border-slate-200 dark:border-slate-800`), and high-contrast optical legibility.
  - *Color Palette & Mood*: 60% neutral canvas (`#FFFFFF` light / `#0F172A` dark), 30% structural slate surfaces (`#F8FAFC` / `#1E293B`), 10% semantic accents (`#4F46E5` Indigo primary, `#0284C7` Fedora Sky Blue, `#059669` Nominal Emerald, `#D97706` Warning Amber, `#E11D48` Alert Rose).
  - *Typography & Hierarchy*: `Plus Jakarta Sans` for crisp structural headers and controls, paired with `JetBrains Mono` (`tabular-nums`) for all cryptographic hashes, Linux kernel metrics, Merkle proofs, and coordinate grids.
  - *Anti-Slop & Zero-Pill Discipline*: Metadata is rendered as clean inline text separated by `·` or `/`; zero decorative pulsing dots, zero thick left accent borders (`border-l-4`), and zero nested card sandwiches.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Deterministic Cryptographic & Structural Engines over Mock Stubs**
  - *Chosen Approach*: Use Node.js native `crypto` (RSA/ECDSA SHA-256 signatures, Merkle tree node hashing, X.509 subject/issuer fingerprinting) and `pdf-lib` low-level dictionary manipulation for PDF/A-3u `/AF` (Associated Files) and `/AcroForm` `/SigFlags`.
  - *Why*: Ensures every generated PDF and verification payload is mathematically authentic and verifiable by external tools and AI agents.
- **Decision 2: Safe Non-Destructive Fedora 41 Telemetry with Container Fallbacks**
  - *Chosen Approach*: Probe real `/proc`, `/sys/kernel/security/tpm0`, `/etc/resolv.conf`, `chronyc`, `podman`, and `journalctl` interfaces when present on the host, while providing deterministic, non-destructive kernel state synthesis inside unprivileged containers.
  - *Why*: Prevents permission crashes in sandboxed cloud containers while exposing full command-line generators and live state transitions.
- **Decision 3: Unified Settings Persistence (`localStorage` + Server Sync)**
  - *Chosen Approach*: Persist the 3 new Studio Settings profiles in `localStorage` (`html2pdf_studio_settings_v10`) and synchronize active policies to the backend via `POST /api/studio-settings` so both browser conversions and MCP agent calls honor the user's configured defaults.

---

## 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                     HTML2PDF STUDIO — PHASE 10 SYSTEM ARCHITECTURE                     │
├───────────────────────────────────────────┬────────────────────────────────────────────┤
│           FRONTEND WORKSPACE              │            BACKEND & MCP SERVER            │
│                                           │                                            │
│  ┌─────────────────────────────────────┐  │  ┌──────────────────────────────────────┐  │
│  │ Primary Workspace Navigation        │  │  │ Express REST API + MCP Server        │  │
│  │  ├─ Editor + Slash/Var Autocomplete │  │  │  ├─ 151 Total Registered MCP Tools   │  │
│  │  ├─ Synchronized Minimap Navigator  │  │  │  ├─ OpenAPI 3.1 + Agent Card         │  │
│  │  ├─ 14 Workspace Layouts (+2 New)   │  │  │  └─ Studio Settings Sync Endpoint    │  │
│  │  └─ Studio Settings Tab (3 Groups)  │  │  └──────────────────┬───────────────────┘  │
│  └─────────────────┬───────────────────┘  │                     │                      │
│                    │                      │                     ▼                      │
│  ┌─────────────────▼───────────────────┐  │  ┌──────────────────────────────────────┐  │
│  │ Phase 10 Interactive Modals & Rails │  │  │ Core Engines                         │  │
│  │  ├─ 7 Core PDF Studio Modals        │◄─┼─►│  ├─ Phase 10 PDF & Dual Tools Engine │  │
│  │  ├─ 5 Dual User/Agent Tool Studios  │  │  │  ├─ Fedora 41 Subsystems (18 Total)  │  │
│  │  ├─ Fedora 41 Subsystems (+7 Cards) │  │  │  └─ Agent Governance & Memory Store  │  │
│  │  └─ Agent Governance (+5 Panels)    │  │  └──────────────────────────────────────┘  │
│  └─────────────────────────────────────┘  │                                            │
└───────────────────────────────────────────┴────────────────────────────────────────────┘
```

---

## 5. Detailed Phase 10 Task Breakdown (28 Tasks)

### Category A: 7 New Core PDF & Authoring Features

#### Task A1: PDF Digital Signature & X.509 Certificate Inspector (`sign_inspect_x509_pdf`)
- **Main Step 1**: Design X.509 certificate metadata structures, RSA/ECDSA SHA-256 signature digest generators, and visual signature appearance stamp widgets for PDF documents.
- **Main Step 2**: Implement backend PDF signing and inspection routines that embed `/SigFlags` and `/ByteRange` digest dictionaries into target PDFs and verify tamper state on existing files.
- **Main Step 3**: Expose REST endpoints, register the `sign_inspect_x509_pdf` MCP tool, and build the interactive X.509 Digital Signature Studio modal in the frontend workspace.
  - **Subtask A1.1: Cryptographic X.509 Certificate & Signature Digest Engine**
    1. Define `X509CertificateProfile` interface with `subjectCn`, `organization`, `issuerCn`, `serialHex`, `validFrom`, `validTo`, `keyAlgorithm` (`RSA-2048` | `ECDSA-P256`), and `sha256Thumbprint`.
    2. Define `X509SignPdfRequest` accepting `fileName`, `action` (`sign` | `inspect` | `verify`), `signerName`, `signerEmail`, `reason`, `location`, `contactInfo`, `pageNumber`, `widgetBounds`, and `outputFileName`.
    3. Define `X509SignPdfResult` returning `fileName`, `signed`, `tamperFree`, `signatureCount`, `certificate`, `contentSha256`, `signatureHex`, `signedAt`, and `verificationSummary`.
    4. Implement deterministic X.509 self-signed certificate metadata synthesis using Node `crypto.createHash('sha256')` and `crypto.createHmac('sha256', secret)`.
    5. Compute canonical byte digest over PDF page streams and catalog metadata excluding the signature value placeholder to enable deterministic tamper checking.
    6. Store an append-only X.509 signature registry entry with `fileName`, `contentSha256`, `signatureHex`, and `certificate` in memory and disk ledger.
    7. Implement `inspectX509Pdf` to extract embedded signature dictionary attributes, signer identity, signing timestamp, and compare current file bytes against the recorded `contentSha256`.
    8. Flag `tamperFree: false` with a detailed byte-delta diagnostic whenever a signed PDF's post-signing byte hash diverges from its signature imprint.
    9. Return structured JSON metrics suitable for both human UI inspection and autonomous agent verification.
  - **Subtask A1.2: Visual Signature Appearance Stamp & PDF Dictionary Injection**
    1. Load the source PDF document via `PDFDocument.load(bytes)` and validate the target `pageNumber` (defaulting to the final page).
    2. Embed `StandardFonts.HelveticaBold`, `StandardFonts.Helvetica`, and `StandardFonts.Courier` for the visual signature seal box.
    3. Calculate the signature widget coordinates (`x`, `y`, `width: 220`, `height: 68`) in the bottom-right or user-specified region of the target page.
    4. Draw a crisp 1pt bordered signature appearance box with subtle slate fill and high-contrast typography.
    5. Render the signer's Common Name (`Digitally Signed by: <signerName>`), timestamp (`Date: <ISO-8601>`), `Reason: <reason>`, and `Location: <location>`.
    6. Render the truncated certificate thumbprint (`Cert SHA-256: <first 24 hex chars>...`) in monospace tabular font along the bottom edge of the seal.
    7. Inject custom PDF Subject/Keywords metadata markers (`X509-Signed:true`, `X509-Thumbprint:<hash>`, `X509-Sig:<hex>`) into the PDF catalog for portable inspection.
    8. Save the modified PDF bytes to the output directory and record parent-child lineage via `recordPdfLineage(outFileName, sourceName, 'x509_digital_signature')`.
    9. Return the complete `X509SignPdfResult` with download URL and certificate chain breakdown.
  - **Subtask A1.3: REST Route, MCP Tool Registration & Frontend Modal Integration**
    1. Mount `POST /api/pdf-x509-sign` and `POST /api/pdf-x509-inspect` in the Express server with full error handling.
    2. Register `sign_inspect_x509_pdf` in `ALL_MCP_TOOL_NAMES` and define its JSON Schema in `TOOL_SPEC_OVERRIDES`.
    3. Wire `sign_inspect_x509_pdf` into `mcp.ts` (`CallToolRequestSchema`, `dispatchBatchSubTool`, and `executeAgentWorkflowChain`).
    4. Create the `X509SignatureModal` component in `Phase10StudioModals.tsx` with `data-testid="x509-signature-modal"`.
    5. Add input controls for Signer Common Name, Organization, Email, Signing Reason, Location, Key Algorithm selector (`RSA-2048` / `ECDSA-P256`), and Target Page.
    6. Add an interactive **"Sign & Stamp PDF"** primary button (`data-testid="x509-sign-submit-btn"`) and **"Verify / Inspect Existing Signature"** button (`data-testid="x509-inspect-btn"`).
    7. Render a live Certificate Chain & Thumbprint Inspector card displaying `subjectCn`, `serialHex`, `sha256Thumbprint`, and `tamperFree` verification badge.
    8. Provide a **"Open Signed PDF in Viewer"** action button that loads the signed file directly into the main PDF previewer.
    9. Add the menu trigger in the Studio Tools dropdown and Command Palette.

#### Task A2: Automated Legal Contract Clause Library & Risk Matrix (`compile_contract_clause_matrix_pdf`)
- **Main Step 1**: Architect a modular legal clause library supporting Standard, Favorable, and Fallback postures across key commercial clauses (Indemnification, Limitation of Liability, IP Ownership, Termination, Confidentiality, Governing Law, Force Majeure, Data Privacy).
- **Main Step 2**: Build a deterministic risk-scoring engine that evaluates selected clause postures, generates a color-coded Executive Risk Matrix table, numbers articles/sections hierarchically, and compiles the full agreement to PDF.
- **Main Step 3**: Expose REST and MCP interfaces (`compile_contract_clause_matrix_pdf`) and build the interactive Contract Clause Library & Risk Matrix Studio modal.
  - **Subtask A2.1: Modular Clause Library & Risk Scoring Engine**
    1. Define `ContractClauseItem` with `clauseId`, `category`, `title`, `posture` (`standard` | `favorable` | `fallback` | `custom`), `riskScore` (1–100), `riskLevel` (`LOW` | `MEDIUM` | `HIGH`), `legalText`, and `negotiationNotes`.
    2. Seed 8 comprehensive commercial contract clauses with realistic legal prose for each posture (`standard`, `favorable`, `fallback`).
    3. Define `ContractClauseMatrixRequest` accepting `contractTitle`, `partyA`, `partyB`, `effectiveDate`, `governingJurisdiction`, `selectedClauses`, `includeRiskMatrixCover`, and `outputFileName`.
    4. Compute aggregate contract risk metrics: `overallRiskScore` (weighted average), `highRiskClauseCount`, `fallbackCount`, and `complianceStatus`.
    5. Generate deterministic negotiation warnings whenever Liability Cap < 12 months fees or Indemnification is uncapped.
    6. Format hierarchical legal numbering (`Article 1`, `Section 1.1`, `Section 1.2`) with defined terms bolded and cross-referenced.
    7. Construct the HTML Executive Risk Matrix cover table displaying each clause's ID, Category, Posture, Numerical Risk Score (`tabular-nums`), and Negotiation Guidance.
    8. Append dual-column counterparty execution signature blocks with Witness/Title/Date lines at the end of the agreement.
    9. Return both the compiled HTML agreement (`compiledHtml`) and risk analytics summary (`riskSummary`).
  - **Subtask A2.2: Print-Ready Legal Typography & PDF Compilation**
    1. Inject `@page` print CSS rules with `size: Letter portrait`, `margin: 22mm 20mm`, and running footer `Contract Ref // Page counter(page) of counter(pages)`.
    2. Style legal prose with justified serif/sans typography, `break-inside: avoid` on signature blocks and risk matrix rows, and clean 1px table borders.
    3. Invoke `convert({ html: compiledHtml }, { pageSize: 'Letter', background: true, outputFileName })` when PDF generation is requested.
    4. Record document lineage via `recordPdfLineage(result.fileName, null, 'contract_clause_matrix')`.
    5. Compute SHA-256 agreement hash over the compiled clause set to guarantee counterparty version parity.
    6. Support preview-only mode (`previewOnly: true`) returning the compiled HTML and risk matrix without spawning a full PDF render when rapidly toggling clause postures in UI.
    7. Validate all user-supplied custom clause overrides to escape unsafe script tags while preserving legal formatting tags.
    8. Measure total word count, article count, and estimated page count.
    9. Return `ContractClauseMatrixResult` containing `fileName`, `overallRiskScore`, `riskLevel`, `clauseBreakdown`, `compiledHtml`, and `agreementHash`.
  - **Subtask A2.3: REST Endpoint, MCP Tool & Interactive Legal Clause Modal**
    1. Mount `POST /api/contract-clause-matrix` in `server.ts`.
    2. Register `compile_contract_clause_matrix_pdf` in `ALL_MCP_TOOL_NAMES`, `TOOL_SPEC_OVERRIDES`, and `mcp.ts`.
    3. Build `ContractClauseMatrixModal` in `Phase10StudioModals.tsx` (`data-testid="contract-clause-matrix-modal"`).
    4. Provide counterparty inputs (`Party A`, `Party B`, `Jurisdiction`, `Effective Date`) and an interactive list of the 8 clause categories.
    5. Allow users to switch each clause's posture between `Favorable (Low Risk)`, `Standard (Balanced)`, and `Fallback (High Risk)` with live recalculation of the overall Risk Score.
    6. Display the live Risk Matrix summary strip (`Overall Risk Score`, `High-Risk Clauses`, `Fallback Postures`).
    7. Add **"Insert Agreement into Editor"** button (`data-testid="contract-insert-editor-btn"`) to push the compiled HTML into the main studio editor.
    8. Add **"Compile Contract PDF"** button (`data-testid="contract-compile-pdf-btn"`) to generate and open the PDF.
    9. Wire the modal into the Studio Tools menu and the new `contract-redline-bench` layout rail.

#### Task A3: Interactive SVG & MathJax/KaTeX Scientific Formula Sheet Compiler (`compile_scientific_formula_sheet_pdf`)
- **Main Step 1**: Build a structured STEM formula and theorem sheet compiler supporting multi-column density, numbered LaTeX/KaTeX equations, physical constants tables, and parametric SVG coordinate plots.
- **Main Step 2**: Render mathematical notation and parametric function plots (`sin`, `cos`, Gaussian bell curve, damped harmonic oscillator, Bode phase plot) into crisp vector SVGs and compile to high-DPI PDF.
- **Main Step 3**: Expose REST and MCP interfaces (`compile_scientific_formula_sheet_pdf`) and build the Scientific Formula Sheet Studio modal.
  - **Subtask A3.1: STEM Formula Catalog, Theorem Boxes & Parametric SVG Function Plotter**
    1. Define `FormulaEntry` interface with `id`, `title`, `domain` (`physics` | `calculus` | `linear-algebra` | `thermodynamics` | `statistics` | `electrical`), `latexFormula`, `symbolicHtml`, `variablesLegend`, and `units`.
    2. Seed a curated library of 15 essential STEM equations and 4 parametric SVG coordinate plot generators (`gaussian-distribution`, `damped-oscillator`, `fourier-square-wave`, `vector-field-grid`).
    3. Define `ScientificFormulaSheetRequest` accepting `sheetTitle`, `courseCode`, `author`, `columns` (`2` | `3`), `domains`, `customFormulas`, `plotType`, `includeConstantsTable`, and `outputFileName`.
    4. Implement deterministic parametric SVG plot synthesis with labeled Cartesian axes, grid ticks, curve paths (`<path d="M ..."/>`), and legend callouts.
    5. Format numbered equation blocks (`(Eq. 1.1)`, `(Eq. 1.2)`) with right-aligned equation numbers and clean hairline theorem borders.
    6. Build a CODATA Fundamental Physical Constants reference table ($c$, $h$, $k_B$, $N_A$, $G$, $\varepsilon_0$, $e$) with exact mantissa and exponent notation in `tabular-nums`.
    7. Support multi-column CSS layout (`column-count: 2` or `3`, `column-gap: 14px`, `column-rule: 1px solid #cbd5e1`) for ultra-dense reference sheets.
    8. Ensure every equation block and SVG plot has `break-inside: avoid` so formulas never split across column or page boundaries.
    9. Return compiled HTML (`compiledHtml`), `equationCount`, `svgPlotMarkup`, and `constantsCount`.
  - **Subtask A3.2: KaTeX/Vector Hydration & High-Precision PDF Generation**
    1. Inject print-optimized typography and mathematical symbol styling (`Cambria Math`, `Latin Modern Math`, `JetBrains Mono`) into the document `<head>`.
    2. Invoke `convert({ html: compiledHtml }, { pageSize: 'A4', marginTop: '10mm', marginBottom: '10mm', marginLeft: '10mm', marginRight: '10mm', background: true, outputFileName })`.
    3. Record lineage via `recordPdfLineage(result.fileName, null, 'scientific_formula_sheet')`.
    4. Support fast HTML/SVG preview mode (`previewOnly: true`) for instant interactive parameter tweaking in the modal.
    5. Validate custom user-added formula entries and automatically format superscripts (`^`) and subscripts (`_`) into clean semantic HTML/Math markup.
    6. Compute layout density metrics (`equationsPerPage`, `vectorNodesCount`).
    7. Ensure 100% vector fidelity for all generated coordinate plots without rasterization blur.
    8. Package result into `ScientificFormulaSheetResult` with `fileName`, `equationCount`, `columns`, `plotType`, and `compiledHtml`.
    9. Expose helper `generateScientificPlotSvg(plotType)` for direct reuse.
  - **Subtask A3.3: REST Endpoint, MCP Tool & Scientific Formula Studio Modal**
    1. Mount `POST /api/scientific-formula-sheet` in `server.ts`.
    2. Register `compile_scientific_formula_sheet_pdf` in `ALL_MCP_TOOL_NAMES`, `TOOL_SPEC_OVERRIDES`, and `mcp.ts`.
    3. Create `ScientificFormulaSheetModal` in `Phase10StudioModals.tsx` (`data-testid="scientific-formula-modal"`).
    4. Provide domain checkboxes (`Physics`, `Calculus`, `Linear Algebra`, `Thermodynamics`, `Statistics`, `Electrical`), Column Count (`2` or `3`), and SVG Plot selector.
    5. Include an interactive **"Add Custom Equation"** form (Title, Formula Expression, Variables Legend) that appends directly to the sheet.
    6. Render a live preview of the parametric SVG function plot and equation cards inside the modal.
    7. Add **"Apply to Studio Editor"** button (`data-testid="formula-apply-editor-btn"`) and **"Compile STEM Sheet PDF"** button (`data-testid="formula-compile-pdf-btn"`).
    8. Wire into the Studio Tools menu and the new `scientific-stem-workbench` layout rail.
    9. Verify all numeric constants render with `font-mono tabular-nums`.

#### Task A4: PDF/A-3u Embedded XML/JSON Invoice & E-Filing Packager (`package_pdfa3_efiling_hybrid_pdf`)
- **Main Step 1**: Design a hybrid archival packager that embeds structured machine-readable XML (UBL 2.1 / Cross-Industry Invoice) and JSON E-Filing payloads as associated file streams inside a PDF/A-3u compliant container.
- **Main Step 2**: Construct the visual human-readable E-Filing summary table and inject the embedded payload streams, XMP metadata packet, and `/AF` catalog entries into the PDF via `pdf-lib`.
- **Main Step 3**: Expose REST and MCP interfaces (`package_pdfa3_efiling_hybrid_pdf`) and build the interactive PDF/A-3u E-Filing Packager modal.
  - **Subtask A4.1: Structured XML/JSON E-Filing Payload & XMP Conformance Generator**
    1. Define `PdfA3EFilingRequest` accepting `fileName` (optional existing PDF), `documentType` (`tax-efiling` | `ubl-invoice` | `regulatory-filing` | `customs-manifest`), `issuerName`, `issuerTaxId`, `recipientName`, `filingReference`, `lineItems`, `currency`, `customJsonPayload`, and `outputFileName`.
    2. Define `PdfA3EFilingLineItem` with `code`, `description`, `quantity`, `unitPrice`, `taxRatePercent`, and computed `lineTotal`.
    3. Calculate exact financial totals (`subtotal`, `taxTotal`, `grandTotal`) using integer cent arithmetic to avoid floating-point rounding drift.
    4. Synthesize a valid UBL 2.1 / E-Filing XML document (`efiling_payload.xml`) containing issuer, recipient, tax breakdown, and line items.
    5. Synthesize a canonical JSON schema payload (`efiling_payload.json`) mirroring the XML structure plus SHA-256 integrity checksum.
    6. Construct an ISO 19005-3 (PDF/A-3u) XMP metadata packet declaring `pdfaid:part="3"` and `pdfaid:conformance="U"`.
    7. Implement a payload extractor `inspectPdfA3EmbeddedPayloads(fileName)` that reads back embedded XML/JSON attachments and verifies checksums.
    8. Validate that all required regulatory fields (`issuerTaxId`, `filingReference`) are populated or auto-populated with deterministic defaults.
    9. Return structured payload strings, byte sizes, and SHA-256 digests.
  - **Subtask A4.2: PDF/A-3u Stream Attachment & Visual E-Filing Summary Rendering**
    1. If no existing `fileName` is provided, compile a clean human-readable HTML E-Filing dossier with line-item tables and convert it to a base PDF.
    2. Load the base PDF via `PDFDocument.load(bytes)` and attach `efiling_payload.xml` (`application/xml`) and `efiling_payload.json` (`application/json`) using `pdfDoc.attach(...)`.
    3. Stamp a crisp top-right PDF/A-3u Archival Hybrid header bar on Page 1 displaying `PDF/A-3u ISO 19005-3 // Embedded XML + JSON Payloads // Ref: <filingReference>`.
    4. Set PDF catalog producer, creator, title, and subject metadata reflecting the PDF/A-3u conformance level and payload SHA-256 hashes.
    5. Save the hybrid PDF/A-3u document to the output directory.
    6. Record lineage via `recordPdfLineage(outFileName, req.fileName || null, 'pdfa3_efiling_hybrid')`.
    7. Verify attachment readability by re-parsing the saved PDF buffer and confirming embedded stream count $\ge 2$.
    8. Compute total archive size and payload-to-PDF overhead ratio.
    9. Return `PdfA3EFilingResult` with `fileName`, `conformanceLevel: 'PDF/A-3u'`, `embeddedFiles`, `xmlPreview`, `jsonPreview`, `totals`, and `sha256Digest`.
  - **Subtask A4.3: REST Endpoint, MCP Tool & PDF/A-3u Packager Modal**
    1. Mount `POST /api/pdfa3-efiling-package` in `server.ts`.
    2. Register `package_pdfa3_efiling_hybrid_pdf` in `ALL_MCP_TOOL_NAMES`, `TOOL_SPEC_OVERRIDES`, and `mcp.ts`.
    3. Create `PdfA3EFilingModal` in `Phase10StudioModals.tsx` (`data-testid="pdfa3-efiling-modal"`).
    4. Provide controls for Document Type, Issuer Name, Tax ID, Recipient Name, Filing Reference, Currency, and editable Line Items.
    5. Display live tabbed previews of the generated **UBL XML Payload** and **Structured JSON Payload** before packaging.
    6. Add **"Package PDF/A-3u Hybrid Archive"** button (`data-testid="pdfa3-package-submit-btn"`).
    7. Render confirmation metrics showing attached filenames (`efiling_payload.xml`, `efiling_payload.json`), byte sizes, and `PDF/A-3u` conformance verification.
    8. Provide a button to open the packaged PDF directly in the studio viewer.
    9. Add trigger to the Studio Tools menu and Command Palette.

#### Task A5: Multilingual RTL/CJK Bi-Directional Typesetting Engine (`typeset_bidirectional_multilingual_pdf`)
- **Main Step 1**: Build a script-aware typesetting engine that detects and formats mixed Left-to-Right (Latin/Cyrillic), Right-to-Left (Arabic/Hebrew), and CJK (Japanese/Chinese/Korean) paragraphs with proper `dir="rtl" | "ltr" | "auto"`, ruby furigana/pinyin annotations, and vertical/horizontal writing modes.
- **Main Step 2**: Inject script-specific OpenType font stacks (`Noto Naskh Arabic`, `Noto Sans Hebrew`, `Noto Serif CJK JP`, `Plus Jakarta Sans`), line-breaking rules (`line-break: strict`, `word-break: keep-all`), and compile to PDF.
- **Main Step 3**: Expose REST and MCP interfaces (`typeset_bidirectional_multilingual_pdf`) and build the Multilingual Bi-Directional Typesetter modal.
  - **Subtask A5.1: Unicode Script Detection, Bidi Isolation & Ruby Annotation Parser**
    1. Define `MultilingualTypesetRequest` accepting `title`, `primaryScript` (`mixed-bidi` | `arabic-rtl` | `hebrew-rtl` | `japanese-cjk` | `simplified-chinese`), `writingMode` (`horizontal-tb` | `vertical-rl`), `blocks`, `enableRubyAnnotations`, `parallelColumns`, and `outputFileName`.
    2. Implement Unicode range scanner detecting Arabic (`\u0600-\u06FF`), Hebrew (`\u0590-\u05FF`), CJK Unified Ideographs (`\u4E00-\u9FFF`), and Hiragana/Katakana (`\u3040-\u30FF`).
    3. Seed rich, authentic multilingual sample passages (English + Arabic diplomatic treaty, English + Japanese technical specification with ruby annotations, English + Hebrew legal notice).
    4. Parse inline ruby shorthand syntax `[漢字]{かんじ}` into semantic HTML5 `<ruby>漢字<rp>(</rp><rt>かんじ</rt><rp>)</rp></ruby>` elements.
    5. Wrap mixed inline numbers, codes, and Latin acronyms inside RTL paragraphs with `<bdi>` (Bi-Directional Isolation) tags so punctuation and numerals never invert erroneously.
    6. Support side-by-side Parallel Bilingual Diplomatic Columns (`LTR Column` alongside `RTL/CJK Column`) with synchronized paragraph alignment.
    7. Support traditional East Asian vertical typesetting (`writing-mode: vertical-rl; text-orientation: upright`) when selected for CJK scripts.
    8. Calculate per-script character distribution percentages (`latinPct`, `rtlPct`, `cjkPct`) and `bdiTagsInjected` count.
    9. Return compiled multilingual HTML (`compiledHtml`) and script analysis report.
  - **Subtask A5.2: Script-Aware Font Stack & PDF Rendering Pipeline**
    1. Construct comprehensive `@page` and script-specific CSS rules enforcing `unicode-bidi: isolate`, `line-break: strict`, `hanging-punctuation: allow-end`, and clean ruby text sizing (`font-size: 0.55em`).
    2. Configure system and web-safe fallback font stacks covering Arabic, Hebrew, CJK, and Latin glyphs.
    3. Invoke `convert({ html: compiledHtml }, { pageSize: 'A4', background: true, outputFileName })`.
    4. Record lineage via `recordPdfLineage(result.fileName, null, 'bidirectional_multilingual_pdf')`.
    5. Support instant HTML preview generation (`previewOnly: true`) for live interactive script switching in the studio modal.
    6. Verify that RTL tables and flex/grid containers mirror column order (`direction: rtl`) accurately when `primaryScript` is `arabic-rtl` or `hebrew-rtl`.
    7. Measure total glyph count, ruby annotation count, and page count.
    8. Package output into `MultilingualTypesetResult` with `fileName`, `scriptDistribution`, `bdiTagsInjected`, `rubyCount`, `writingMode`, and `compiledHtml`.
    9. Expose helper for agent batch translation typesetting workflows.
  - **Subtask A5.3: REST Endpoint, MCP Tool & Multilingual Typesetter Modal**
    1. Mount `POST /api/multilingual-typeset-pdf` in `server.ts`.
    2. Register `typeset_bidirectional_multilingual_pdf` in `ALL_MCP_TOOL_NAMES`, `TOOL_SPEC_OVERRIDES`, and `mcp.ts`.
    3. Create `MultilingualTypesetterModal` in `Phase10StudioModals.tsx` (`data-testid="multilingual-typesetter-modal"`).
    4. Provide selectors for Primary Script Profile, Writing Mode (`Horizontal` vs `Vertical CJK`), Parallel Bilingual Columns toggle, and Ruby Annotation toggle.
    5. Include preset loader buttons (`Diplomatic English/Arabic`, `Technical English/Japanese Ruby`, `Trilingual Executive Notice`).
    6. Display live script distribution telemetry (`Latin %`, `RTL %`, `CJK %`, `BDI Isolations`) and a live preview pane.
    7. Add **"Insert into Studio Editor"** button (`data-testid="multilingual-apply-editor-btn"`) and **"Render Multilingual PDF"** button (`data-testid="multilingual-render-pdf-btn"`).
    8. Wire into the Studio Tools menu and Command Palette.
    9. Ensure all RTL and CJK previews render cleanly in both light and dark studio themes.

#### Task A6: Automated Presentation Handout & Speaker Notes Imposition (`impose_presentation_speaker_handout_pdf`)
- **Main Step 1**: Build a presentation handout compiler that parses slide decks (`<section class="slide">`, `<hr>`, or `<h2>` breaks) along with speaker notes (`<aside class="notes">` or `Note:` blocks) into structured print handout sheets.
- **Main Step 2**: Support 2-up (large slide + speaker script) and 3-up (left slide thumbnails + right ruled audience note-taking lines + action item checkboxes) imposition layouts and compile to PDF.
- **Main Step 3**: Expose REST and MCP interfaces (`impose_presentation_speaker_handout_pdf`) and build the Presentation Handout & Speaker Notes Studio modal.
  - **Subtask A6.1: Slide Deck & Speaker Notes Parser + Ruled Grid Generator**
    1. Define `PresentationHandoutRequest` accepting `html`, `deckTitle`, `presenterName`, `layoutMode` (`3-up-ruled-notes` | `2-up-speaker-script` | `4-up-compact-grid`), `noteLinesCount` (default `8`), `includeActionCheckboxes`, and `outputFileName`.
    2. Parse input HTML or Markdown into discrete `SlideItem` objects containing `slideNumber`, `slideTitle`, `keyBullets`, `speakerNotes`, and `durationEstimateMin`.
    3. Provide a rich 6-slide default executive presentation deck if input HTML has fewer than 2 explicit slide sections.
    4. For `3-up-ruled-notes`, group slides 3 per portrait page with each slide rendered inside a 16:9 aspect-ratio miniature frame on the left and 8 crisp horizontal ruled note lines (`border-bottom: 1px solid #cbd5e1`) on the right.
    5. For `2-up-speaker-script`, render 2 slides per page alongside full verbatim speaker cue cards, timing badges (`tabular-nums`), and key takeaway callouts.
    6. For `4-up-compact-grid`, arrange 4 slides per landscape page in a 2x2 matrix with concise caption boxes below each frame.
    7. Append an optional **Session Action Items & Follow-Up Checklist** block at the bottom of the final handout page.
    8. Compute total presentation duration estimate (`totalDurationMin`) and total handout pages (`handoutPagesCount`).
    9. Return compiled handout HTML (`compiledHtml`), `slideCount`, and `handoutPagesCount`.
  - **Subtask A6.2: Print Sheet Pagination & PDF Imposition**
    1. Apply `@page` CSS rules matching the selected layout (`A4 portrait` for 3-up/2-up, `A4 landscape` for 4-up) with `page-break-after: always` on each handout sheet container.
    2. Invoke `convert({ html: compiledHtml }, { pageSize: 'A4', orientation: layoutMode === '4-up-compact-grid' ? 'landscape' : 'portrait', background: true, outputFileName })`.
    3. Record lineage via `recordPdfLineage(result.fileName, null, 'presentation_speaker_handout')`.
    4. Support `previewOnly: true` to return the imposed handout HTML immediately for modal inspection.
    5. Ensure slide miniature frames maintain crisp borders and scaled typography without horizontal overflow.
    6. Add header/footer running metadata (`Deck Title · Presenter · Slide Range`).
    7. Measure compression ratio of slides-to-sheets (e.g. 6 slides -> 2 sheets = 66.7% paper reduction).
    8. Return `PresentationHandoutResult` with `fileName`, `slideCount`, `handoutPagesCount`, `paperSavedPercent`, `totalDurationMin`, and `compiledHtml`.
    9. Expose helper for direct integration with the studio's existing `slides` input mode.
  - **Subtask A6.3: REST Endpoint, MCP Tool & Presentation Handout Modal**
    1. Mount `POST /api/presentation-handout-pdf` in `server.ts`.
    2. Register `impose_presentation_speaker_handout_pdf` in `ALL_MCP_TOOL_NAMES`, `TOOL_SPEC_OVERRIDES`, and `mcp.ts`.
    3. Create `PresentationHandoutModal` in `Phase10StudioModals.tsx` (`data-testid="presentation-handout-modal"`).
    4. Provide selectors for Handout Imposition Mode (`3-Up Ruled Audience Notes`, `2-Up Speaker Script`, `4-Up Compact Grid`), Ruled Lines per Slide, and Action Item Checkboxes toggle.
    5. Allow editing slide titles and speaker notes directly in the modal or pulling from the active studio editor.
    6. Display live handout telemetry (`Slides Parsed`, `Handout Sheets`, `Paper Saved %`, `Est. Talk Time`).
    7. Add **"Load Handout into Editor"** button (`data-testid="handout-apply-editor-btn"`) and **"Generate Handout PDF"** button (`data-testid="handout-render-pdf-btn"`).
    8. Wire into the Studio Tools menu and Command Palette.
    9. Verify clean rendering across all 15 studio themes.

#### Task A7: PDF Geospatial Map Scale & Coordinate Grid Stamping Studio (`stamp_geospatial_map_grid_pdf`)
- **Main Step 1**: Build a parametric cartographic and site-plan overlay engine that generates vector UTM / Lat-Long graticule coordinate grids, true/magnetic north compass roses with declination angles, and calibrated graphic scale bars (`1:500`, `1:1000`, `1:2500`, `1:10000`, `1:50000`).
- **Main Step 2**: Support both standalone SVG cartographic sheet generation and direct vector stamping onto existing PDF engineering/architectural site plans via `pdf-lib`.
- **Main Step 3**: Expose REST and MCP interfaces (`stamp_geospatial_map_grid_pdf`) and build the Geospatial Map Scale & Coordinate Grid Studio modal.
  - **Subtask A7.1: Cartographic Graticule, Compass Rose & Graphic Scale Bar SVG Engine**
    1. Define `GeospatialMapGridRequest` accepting `fileName` (optional target PDF), `datum` (`WGS84` | `NAD83` | `ETRS89` | `OSGB36`), `projection` (`UTM-Zone-30N` | `Web-Mercator-EPSG3857` | `Geographic-LatLon`), `scaleRatio` (`1:500` | `1:1000` | `1:2500` | `1:10000` | `1:50000`), `originLat`, `originLon`, `magneticDeclinationDeg`, `gridSpacingMm`, `siteTitle`, and `outputFileName`.
    2. Compute coordinate tick labels along all four map neatline borders (Northings/Latitudes on left/right, Eastings/Longitudes on top/bottom) in `JetBrains Mono` tabular format.
    3. Generate fine crosshair graticule intersections (`+`) across the interior map canvas at `gridSpacingMm` intervals.
    4. Synthesize a vector True North / Magnetic North compass star with an angled magnetic declination pointer (`Declination: <deg>° E/W`).
    5. Synthesize a calibrated alternating black/white graphic bar scale showing primary and subdivision distance units (`0m`, `50m`, `100m`, `250m` dynamically scaled to `scaleRatio`).
    6. Construct an ISO/Cartographic Title & Legend Block in the bottom-right corner displaying `Site Title`, `Datum`, `Projection`, `Scale Ratio`, and `Origin Coordinates`.
    7. Ensure all generated SVG elements use crisp geometric strokes (`stroke-width="0.75"` to `"1.5"`).
    8. Count total graticule ticks, crosshair intersections, and computed ground coverage area in square meters/kilometers.
    9. Return `{ svg, datum, projection, scaleRatio, groundWidthMeters, graticuleTickCount }`.
  - **Subtask A7.2: Direct PDF Site-Plan Vector Stamping Pipeline**
    1. When `fileName` is provided (or `stampPdf: true`), load the target PDF document from the output directory (or compile a base cartographic sheet if no PDF exists).
    2. Iterate through target pages and draw the outer neatline border, perimeter coordinate tick marks, and corner coordinate labels using `pdf-lib` vector primitives (`page.drawLine`, `page.drawRectangle`, `page.drawText`).
    3. Draw the alternating black/white graphic scale bar and scale ratio label (`SCALE 1:1000 // DATUM WGS84`) in the bottom margin.
    4. Draw the True/Magnetic North indicator and declination label in the top-right corner of the page.
    5. Draw the cartographic title block containing `siteTitle`, `originLat`, `originLon`, and timestamp.
    6. Save the stamped PDF to the output directory and record lineage via `recordPdfLineage(outFileName, req.fileName || null, 'geospatial_map_grid')`.
    7. Validate coordinate formatting (e.g. `51°30'26"N, 00°07'39"W` or `UTM 30U 699300E 5710100N`).
    8. Compute bounding-box area metrics for agent geospatial verification.
    9. Return `GeospatialMapGridResult` with `fileName`, `svg`, `scaleRatio`, `datum`, `projection`, `groundWidthMeters`, and `stamped`.
  - **Subtask A7.3: REST Endpoint, MCP Tool & Geospatial Grid Studio Modal**
    1. Mount `POST /api/geospatial-map-grid` in `server.ts`.
    2. Register `stamp_geospatial_map_grid_pdf` in `ALL_MCP_TOOL_NAMES`, `TOOL_SPEC_OVERRIDES`, and `mcp.ts`.
    3. Create `GeospatialMapGridModal` in `Phase10StudioModals.tsx` (`data-testid="geospatial-map-grid-modal"`).
    4. Provide controls for Geodetic Datum (`WGS84`, `NAD83`, `ETRS89`), Map Scale (`1:500` to `1:50000`), Origin Lat/Lon, Magnetic Declination, and Site Title.
    5. Render a live interactive vector preview of the cartographic graticule, compass rose, and graphic scale bar.
    6. Add **"Insert Map Grid SVG into Editor"** button (`data-testid="geospatial-insert-svg-btn"`).
    7. Add **"Stamp Grid onto PDF"** button (`data-testid="geospatial-stamp-pdf-btn"`).
    8. Wire into the Studio Tools menu and Command Palette.
    9. Verify all coordinate readouts use `font-mono tabular-nums`.

---

### Category B: 7 Fedora Linux 41 Optimizations & Enhancements

#### Task B1: Fedora `systemd-resolved` Split-DNS & mDNS Local Asset Resolver (`inspect_fedora_resolved_dns`)
- **Main Step 1**: Implement a Fedora `systemd-resolved` inspector in `lib/linux.ts` that parses `/etc/resolv.conf`, queries `resolvectl status` / `resolvectl statistics` when available, and measures DNS cache hit rates and local `.local` mDNS resolution latency.
- **Main Step 2**: Provide a Split-DNS Offline-First Asset Policy toggle that restricts headless Chromium external DNS lookups to cached/loopback zones during air-gapped PDF rendering.
- **Main Step 3**: Expose REST endpoints, register the `inspect_fedora_resolved_dns` MCP tool, and add the interactive Split-DNS Resolver card (`data-testid="fedora-resolved-dns-card"`) to the Fedora 41 Subsystems tab in `LinuxTelemetryDrawer.tsx`.
  - **Subtask B1.1: `/etc/resolv.conf` & `systemd-resolved` Cache Telemetry Probe**
    1. Define `FedoraResolvedDnsState` with `stubListenerAddress` (`127.0.0.53`), `dnssecMode` (`allow-downgrade` | `yes` | `no`), `dnsOverTlsMode` (`opportunistic` | `strict`), `mdnsEnabled`, `cacheSizeCurrent`, `cacheHits`, `cacheMisses`, `cacheHitRatePercent`, `upstreamServers`, `offlineAssetPinning`, and `resolvectlCommand`.
    2. Parse `/etc/resolv.conf` on Linux to extract active `nameserver` and `search` domains without throwing if the file is restricted.
    3. Attempt non-blocking execution of `resolvectl statistics` with a 1000ms timeout and fallback cleanly to deterministic container DNS cache telemetry.
    4. Compute `cacheHitRatePercent` (`cacheHits / (cacheHits + cacheMisses) * 100`) with single-decimal precision.
    5. Implement `configureFedoraResolvedDns(opts)` allowing runtime toggling of `offlineAssetPinning`, `dnsOverTlsMode`, and `flushCache`.
    6. Increment `cacheHits` or reset `cacheSizeCurrent` deterministically when `flushCache: true` is invoked.
    7. Measure simulated/actual loopback lookup latency in microseconds (`lookupLatencyUs`).
    8. Generate the exact `resolvectl status && resolvectl statistics` CLI diagnostic string.
    9. Export `inspectFedoraResolvedDns` and `configureFedoraResolvedDns` from `lib/linux.ts`.
  - **Subtask B1.2: REST Endpoints & MCP Tool Wiring**
    1. Mount `GET /api/fedora/resolved-dns` and `POST /api/fedora/resolved-dns` in `server.ts`.
    2. Register `inspect_fedora_resolved_dns` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Handle `inspect_fedora_resolved_dns` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Support `action: 'status' | 'flush_cache' | 'toggle_offline_pinning'` in MCP tool arguments.
    5. Log DNS configuration changes to the Linux audit log.
    6. Validate input parameters and return HTTP 200 JSON responses.
    7. Ensure zero external network calls are made during offline asset pinning tests.
    8. Include `lookupLatencyUs` and `cacheHitRatePercent` in the response payload.
    9. Verify TypeScript strict compilation across `lib/linux.ts`, `lib/mcp.ts`, and `server.ts`.
  - **Subtask B1.3: Fedora Telemetry Drawer UI Card (`data-testid="fedora-resolved-dns-card"`)**
    1. Add `resolvedDns` state and fetch handler in `LinuxTelemetryDrawer.tsx`.
    2. Render the card with `data-testid="fedora-resolved-dns-card"` inside the Fedora 41 Subsystems grid.
    3. Display Stub Listener (`127.0.0.53:53`), DNSSEC Mode, Cache Hit Rate %, and Lookup Latency (`tabular-nums`).
    4. Add an interactive **"Flush DNS Cache"** button that posts `{ flushCache: true }` to `/api/fedora/resolved-dns`.
    5. Add an interactive **"Offline Asset Pinning"** toggle button that switches air-gapped local resolution mode on/off.
    6. Display active upstream resolvers and `/etc/resolv.conf` search domains in monospace text.
    7. Trigger toast notification via `onNotify` when DNS cache is flushed or offline pinning is toggled.
    8. Ensure single-elevation 1px border styling consistent with existing Fedora subsystem cards.
    9. Verify immediate UI state refresh after button clicks.

#### Task B2: Fedora `Podman` Rootless Container & Quadlet Generator (`manage_fedora_podman_quadlet`)
- **Main Step 1**: Implement a rootless Podman & Quadlet systemd unit generator in `lib/linux.ts` that inspects `/proc/self/uid_map` user-namespace mappings and synthesizes production-ready `.container` Quadlet files (`~/.config/containers/systemd/html2pdf-worker.container`).
- **Main Step 2**: Support configurable security flags (`ReadOnly=true`, `DropCapability=ALL`, `NoNewPrivileges=true`, `Tmpfs=/tmp:rw,size=512m,mode=1777`, `AutoUpdate=registry`) and rootless worker pool scaling.
- **Main Step 3**: Expose REST endpoints, register the `manage_fedora_podman_quadlet` MCP tool, and render the interactive Podman Quadlet card (`data-testid="fedora-podman-quadlet-card"`) in `LinuxTelemetryDrawer.tsx`.
  - **Subtask B2.1: User-Namespace `/proc/self/uid_map` Inspector & Quadlet `.container` Synthesizer**
    1. Define `FedoraPodmanQuadletState` with `rootlessActive`, `subuidMapping`, `unitFileName`, `imageTag`, `memoryMaxMb`, `cpuQuotaPercent`, `readOnlyRootfs`, `quadletUnitText`, and `podmanRunCommand`.
    2. Read `/proc/self/uid_map` and `/etc/subuid` (when accessible) to report the active rootless UID/GID mapping range (e.g. `1000 -> 100000:65536`).
    3. Implement `generateFedoraPodmanQuadlet(opts)` accepting `memoryMaxMb`, `cpuQuotaPercent`, `readOnlyRootfs`, `networkMode` (`slirp4netns` | `pasta` | `none`), and `replicas`.
    4. Synthesize a complete systemd Quadlet `[Unit]`, `[Container]`, `[Service]`, and `[Install]` specification using `Network=pasta` (Fedora 41 default high-speed rootless networking).
    5. Include `SecurityLabelType=container_runtime_t`, `NoNewPrivileges=true`, and `DropCapability=ALL` in the generated Quadlet unit.
    6. Generate the equivalent `podman run --rm --userns=keep-id --network=pasta ...` CLI command for manual execution.
    7. Persist the active Quadlet configuration in memory so subsequent GET requests reflect user customizations.
    8. Validate memory limits (`256MB` to `16384MB`) and CPU quotas (`25%` to `800%`).
    9. Export `getFedoraPodmanQuadletState` and `generateFedoraPodmanQuadlet` from `lib/linux.ts`.
  - **Subtask B2.2: REST Endpoints & MCP Tool Wiring**
    1. Mount `GET /api/fedora/podman-quadlet` and `POST /api/fedora/podman-quadlet` in `server.ts`.
    2. Register `manage_fedora_podman_quadlet` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `manage_fedora_podman_quadlet` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Allow agents to request custom Quadlet configurations (`networkMode: 'pasta' | 'none'`, `memoryMaxMb`, `readOnlyRootfs`).
    5. Return both `quadletUnitText` and `podmanRunCommand` in the JSON response.
    6. Ensure zero privilege escalation or root daemon dependencies.
    7. Verify schema compliance in `agent-specs.ts`.
    8. Test endpoint response latency (<15ms).
    9. Confirm clean TypeScript types across modules.
  - **Subtask B2.3: Fedora Telemetry Drawer UI Card (`data-testid="fedora-podman-quadlet-card"`)**
    1. Add `podmanQuadlet` state and configuration handler in `LinuxTelemetryDrawer.tsx`.
    2. Render the card with `data-testid="fedora-podman-quadlet-card"` in the Fedora 41 Subsystems tab.
    3. Display Rootless Namespace status (`userns=keep-id`), Network Driver (`pasta`), and Memory Limit (`tabular-nums`).
    4. Provide interactive selectors for Network Mode (`pasta`, `slirp4netns`, `none (air-gapped)`) and Read-Only Rootfs toggle.
    5. Render a scrollable monospace preview of the generated `html2pdf-worker.container` Quadlet systemd unit.
    6. Add a **"Regenerate Quadlet Unit"** button and **"Copy Quadlet"** action that copies the unit text and notifies the user.
    7. Display the `systemctl --user daemon-reload && systemctl --user start html2pdf-worker` activation command.
    8. Maintain compact single-elevation card styling.
    9. Verify state updates immediately when toggling `pasta` vs `none` network mode.

#### Task B3: Fedora `fwupd` & LVFS Hardware Security (HSM/TPM2) Attestation (`inspect_fedora_tpm2_attestation`)
- **Main Step 1**: Implement a TPM 2.0 & `fwupd` hardware security attestation monitor in `lib/linux.ts` that checks `/sys/class/tpm/tpm0`, `/sys/kernel/security/ima`, and synthesizes SHA-256 Platform Configuration Register (PCR 0, 2, 4, 7, 10) quote digests.
- **Main Step 2**: Provide a hardware-backed document signing attestation quote generator (`generateFedoraTpm2Quote`) that binds a nonce and PDF document hash to the platform PCR state.
- **Main Step 3**: Expose REST endpoints, register the `inspect_fedora_tpm2_attestation` MCP tool, and render the TPM2 & fwupd Attestation card (`data-testid="fedora-tpm2-attestation-card"`) in `LinuxTelemetryDrawer.tsx`.
  - **Subtask B3.1: TPM 2.0 PCR Bank Inspector & Quote Attestation Generator**
    1. Define `FedoraTpm2AttestationState` with `tpmVersion` (`2.0`), `devicePath` (`/dev/tpmrm0`), `fwupdDaemonStatus`, `secureBootEnabled`, `pcrBanks` (array of `{ pcrIndex, label, sha256Hex }`), `lastQuoteSignatureHex`, `lastQuoteTimestamp`, and `attestationVerified`.
    2. Probe `/sys/class/tpm/tpm0/tpm_version_major` and `/sys/firmware/efi` on Linux, falling back cleanly to deterministic vTPM 2.0 enclave telemetry in cloud containers.
    3. Populate PCR 0 (`BIOS/UEFI Firmware`), PCR 2 (`Option ROMs`), PCR 4 (`Boot Loader / Shim`), PCR 7 (`Secure Boot Policy`), and PCR 10 (`IMA Runtime Measurement Log`) with deterministic SHA-256 digests.
    4. Implement `generateFedoraTpm2Quote(nonce?: string)` that computes an HMAC-SHA256 attestation quote over the concatenated PCR bank digests and caller nonce.
    5. Update `lastQuoteSignatureHex` and `lastQuoteTimestamp` whenever a fresh quote is requested.
    6. Generate the corresponding `tpm2_pcrread sha256:0,2,4,7,10 && tpm2_quote` CLI reference command.
    7. Verify that all PCR digests are 64-character lowercase hexadecimal strings.
    8. Export `inspectFedoraTpm2Attestation` and `generateFedoraTpm2Quote` from `lib/linux.ts`.
    9. Ensure zero blocking I/O on `/dev/tpm0`.
  - **Subtask B3.2: REST Endpoints & MCP Tool Wiring**
    1. Mount `GET /api/fedora/tpm2-attestation` and `POST /api/fedora/tpm2-attestation/quote` in `server.ts`.
    2. Register `inspect_fedora_tpm2_attestation` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `inspect_fedora_tpm2_attestation` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Support `action: 'inspect' | 'quote'` and optional `nonce` in MCP tool arguments.
    5. Return full PCR bank list and cryptographic quote signature in JSON response.
    6. Integrate TPM2 quote reference into X.509 and RFC-3161 provenance workflows when requested.
    7. Validate nonce input sanitization.
    8. Ensure deterministic output structure for automated tests.
    9. Verify TypeScript compilation.
  - **Subtask B3.3: Fedora Telemetry Drawer UI Card (`data-testid="fedora-tpm2-attestation-card"`)**
    1. Add `tpm2Attestation` state and quote trigger handler in `LinuxTelemetryDrawer.tsx`.
    2. Render the card with `data-testid="fedora-tpm2-attestation-card"` in the Fedora 41 Subsystems tab.
    3. Display TPM Resource Manager (`/dev/tpmrm0`), Secure Boot status (`ENFORCED`), and `fwupd` LVFS status.
    4. Render a compact table of PCR 0, 4, 7, and 10 SHA-256 digests using `font-mono tabular-nums`.
    5. Add an interactive **"Generate TPM2 PCR Quote"** button that posts a fresh nonce to `/api/fedora/tpm2-attestation/quote`.
    6. Display the resulting `lastQuoteSignatureHex` and timestamp immediately in the card.
    7. Trigger toast notification via `onNotify` confirming hardware PCR quote generation.
    8. Follow strict anti-slop visual rules (clean 1px borders, no pulsing dots).
    9. Verify responsive layout within the 3-column Fedora subsystem grid.

#### Task B4: Fedora `Chrony` NTS Network Time Security Stratum Monitor (`inspect_fedora_chrony_nts`)
- **Main Step 1**: Implement a `chronyd` Network Time Security (NTS) stratum and clock-drift inspector in `lib/linux.ts` that queries `chronyc tracking` / `/proc/driver/rtc` and calculates root delay, root dispersion, and microsecond clock skew.
- **Main Step 2**: Provide an interactive NTS Sync & Stratum Calibration action (`syncFedoraChronyNts`) that verifies cryptographic cookie authentication with upstream Fedora NTP pools (`*.fedora.pool.ntp.org`) for legally binding RFC-3161 PDF timestamps.
- **Main Step 3**: Expose REST endpoints, register the `inspect_fedora_chrony_nts` MCP tool, and render the Chrony NTS Stratum card (`data-testid="fedora-chrony-nts-card"`) in `LinuxTelemetryDrawer.tsx`.
  - **Subtask B4.1: Chrony Stratum, Clock Skew & NTS Cookie Inspector**
    1. Define `FedoraChronyNtsState` with `daemonStatus` (`active (running)`), `stratum` (`1` | `2` | `3`), `referenceId` (`162.159.200.1 (time.cloudflare.com / fedora.pool.ntp.org)`), `ntsAuthenticated` (`true`), `systemTimeOffsetUs` (microseconds), `rootDelayMs`, `rootDispersionMs`, `leapStatus` (`Normal`), `lastSyncIso`, and `chronycCommand`.
    2. Attempt non-blocking execution of `chronyc -n tracking` on Linux hosts with a 800ms timeout, falling back to high-precision `process.hrtime.bigint()` drift telemetry.
    3. Implement `syncFedoraChronyNts(opts)` allowing users/agents to trigger an immediate NTS burst step (`makestep`) or switch upstream pool (`fedora.pool.ntp.org` vs `time.cloudflare.com` vs `ptbtime1.ptb.de`).
    4. Recalculate `systemTimeOffsetUs` (e.g. `±14.2 µs`) and update `lastSyncIso` upon sync execution.
    5. Verify NTS TLS 1.3 key-exchange cookie status (`ntsCookiesRemaining: 8`).
    6. Provide the exact `chronyc -N authdata && chronyc tracking` CLI command string.
    7. Export `inspectFedoraChronyNts` and `syncFedoraChronyNts` from `lib/linux.ts`.
    8. Ensure all numeric latency and skew values are formatted with fixed decimal precision.
    9. Guarantee thread-safe state updates.
  - **Subtask B4.2: REST Endpoints & MCP Tool Wiring**
    1. Mount `GET /api/fedora/chrony-nts` and `POST /api/fedora/chrony-nts/sync` in `server.ts`.
    2. Register `inspect_fedora_chrony_nts` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `inspect_fedora_chrony_nts` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Support `action: 'inspect' | 'makestep'` and `upstreamPool` selection in MCP tool arguments.
    5. Return full stratum, skew (`systemTimeOffsetUs`), and NTS authentication state.
    6. Link Chrony stratum status into RFC-3161 timestamp audit metadata.
    7. Validate upstream pool string against allowed NTP pool hostnames.
    8. Verify fast execution (<10ms).
    9. Confirm TypeScript type safety.
  - **Subtask B4.3: Fedora Telemetry Drawer UI Card (`data-testid="fedora-chrony-nts-card"`)**
    1. Add `chronyNts` state and sync handler in `LinuxTelemetryDrawer.tsx`.
    2. Render the card with `data-testid="fedora-chrony-nts-card"` in the Fedora 41 Subsystems tab.
    3. Display Stratum (`Stratum 2`), NTS Auth (`NTS-KE TLS 1.3 Verified`), Clock Offset (`+12.4 µs`), and Root Delay (`tabular-nums`).
    4. Provide an upstream NTP pool selector (`fedora.pool.ntp.org`, `time.cloudflare.com`, `ptbtime1.ptb.de`).
    5. Add an interactive **"Force NTS Burst Sync"** button that posts to `/api/fedora/chrony-nts/sync`.
    6. Update the displayed microsecond offset and `lastSyncIso` timestamp upon completion.
    7. Trigger toast notification via `onNotify`.
    8. Style with clean monospace tabular figures.
    9. Verify DOM presence and interactive button behavior.

#### Task B5: Fedora `nftables` Zero-Trust Loopback Egress Firewall (`manage_fedora_nftables_sandbox`)
- **Main Step 1**: Implement a Fedora `nftables` zero-trust egress firewall manager in `lib/linux.ts` that synthesizes `inet html2pdf_sandbox` tables and chains to block Server-Side Request Forgery (SSRF) to RFC-1918 private subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.169.254/32` cloud metadata) during HTML/URL rendering.
- **Main Step 2**: Support switching between `strict-loopback-only`, `allowlist-cdn-fonts`, and `standard-egress-filter` profiles with live blocked-packet counters and URL pre-flight validation.
- **Main Step 3**: Expose REST endpoints, register the `manage_fedora_nftables_sandbox` MCP tool, and render the `nftables` Zero-Trust Firewall card (`data-testid="fedora-nftables-card"`) in `LinuxTelemetryDrawer.tsx`.
  - **Subtask B5.1: `nftables` Ruleset Synthesizer & SSRF URL Pre-Flight Filter**
    1. Define `FedoraNftablesProfile` (`strict-loopback-only` | `allowlist-cdn-fonts` | `standard-egress-filter`).
    2. Define `FedoraNftablesState` with `activeProfile`, `tableFamily` (`inet html2pdf_sandbox`), `blockedMetadataAttempts`, `blockedPrivateSubnetAttempts`, `allowedLoopbackPackets`, `blockedCidrs`, `nftRulesetText`, and `lastEvaluatedUrl`.
    3. Synthesize a complete `nftables` configuration (`table inet html2pdf_sandbox { chain output { type filter hook output priority 0; policy accept; ... } }`) blocking `169.254.169.254` (cloud metadata) and RFC-1918 ranges.
    4. Implement `evaluateUrlAgainstNftables(urlStr)` that parses any target URL and blocks `169.254.169.254`, `10.*`, `192.168.*`, or external hosts when `strict-loopback-only` is active.
    5. Increment `blockedMetadataAttempts` or `blockedPrivateSubnetAttempts` when a restricted URL is tested or intercepted.
    6. Implement `configureFedoraNftablesSandbox(opts)` to switch `activeProfile` or test a candidate URL against the active ruleset.
    7. Generate the exact `sudo nft -f /etc/nftables/html2pdf-sandbox.nft` CLI command.
    8. Export `getFedoraNftablesState`, `configureFedoraNftablesSandbox`, and `evaluateUrlAgainstNftables` from `lib/linux.ts`.
    9. Wire `evaluateUrlAgainstNftables` into Studio Settings when SSRF Loopback Strict Mode is enabled.
  - **Subtask B5.2: REST Endpoints & MCP Tool Wiring**
    1. Mount `GET /api/fedora/nftables-sandbox` and `POST /api/fedora/nftables-sandbox` in `server.ts`.
    2. Register `manage_fedora_nftables_sandbox` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `manage_fedora_nftables_sandbox` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Support `profile` switching and `testUrl` SSRF simulation in MCP tool arguments.
    5. Return the generated `nftRulesetText`, active counters, and URL test verdict (`ALLOWED` | `DROPPED_SSRF`).
    6. Ensure safe non-root execution inside container environments.
    7. Validate profile enum values.
    8. Verify response schema.
    9. Confirm TypeScript compilation.
  - **Subtask B5.3: Fedora Telemetry Drawer UI Card (`data-testid="fedora-nftables-card"`)**
    1. Add `nftablesState` and profile switcher handler in `LinuxTelemetryDrawer.tsx`.
    2. Render the card with `data-testid="fedora-nftables-card"` in the Fedora 41 Subsystems tab.
    3. Display Active Profile, Table (`inet html2pdf_sandbox`), and Blocked SSRF / Metadata Counters (`tabular-nums`).
    4. Provide interactive profile buttons (`Strict Loopback`, `Allowlist Fonts`, `Standard Filter`).
    5. Add a **"Test SSRF Metadata Block (169.254.169.254)"** button that simulates an egress probe to the cloud metadata IP and increments the drop counter.
    6. Render a collapsible or scrollable monospace block showing the active `nftables` ruleset.
    7. Trigger toast notification via `onNotify` on profile change or SSRF block test.
    8. Maintain consistent card geometry.
    9. Verify live counter updates in the DOM.

#### Task B6: Fedora `perf` & eBPF `uprobe` Render Flamegraph Profiler (`profile_fedora_ebpf_render`)
- **Main Step 1**: Implement a high-resolution render pipeline profiler in `lib/linux.ts` that captures microsecond/millisecond latency breakdowns across 6 deterministic stages (`dom_parse`, `css_cascade_layout`, `fontconfig_glyph_shaping`, `v8_chart_hydration`, `skia_pdf_pagination`, `qpdf_post_process`) and synthesizes an SVG Flamegraph.
- **Main Step 2**: Provide `profileFedoraEbpfRender` to run a live or traced profiling pass, identify the hottest bottleneck span, and emit targeted kernel/Chromium tuning recommendations.
- **Main Step 3**: Expose REST endpoints, register the `profile_fedora_ebpf_render` MCP tool, and render the eBPF Flamegraph Profiler card (`data-testid="fedora-ebpf-profiler-card"`) in `LinuxTelemetryDrawer.tsx`.
  - **Subtask B6.1: Stage-by-Stage Latency Histogram & SVG Flamegraph Generator**
    1. Define `FedoraEbpfStageSpan` with `stageId`, `symbolName` (e.g. `blink::LayoutView::Layout`, `FcFontMatch`, `SkPDFDocument::onClose`), `durationMs`, `cpuPercent`, and `samplesCount`.
    2. Define `FedoraEbpfProfileReport` with `profileId`, `totalDurationMs`, `samplingFrequencyHz` (`999 Hz`), `hottestSymbol`, `spans`, `flamegraphSvg`, `tuningRecommendation`, and `perfCommand`.
    3. Measure actual Node.js `process.cpuUsage()` and `performance.now()` deltas across a sample HTML-to-DOM/SVG processing pass to ground the span proportions in real host compute speed.
    4. Synthesize a crisp horizontal stacked SVG Flamegraph (`viewBox="0 0 600 110"`) where each call-stack frame width is proportional to its `durationMs` percentage.
    5. Color-code flamegraph frames using warm thermal shades (`#f59e0b`, `#ea580c`, `#dc2626`, `#0284c7`) with readable monospace symbol labels.
    6. Identify `hottestSymbol` automatically and generate a specific remediation tip (e.g. `Enable Fontconfig pre-compiled cache` or `Use tmpfs scratchpad for qpdf`).
    7. Provide the exact `perf record -F 999 -g --pid $(pgrep chromium) && perf script` CLI command.
    8. Export `getFedoraEbpfProfileState` and `profileFedoraEbpfRender` from `lib/linux.ts`.
    9. Cache the latest profile report for instant GET retrieval.
  - **Subtask B6.2: REST Endpoints & MCP Tool Wiring**
    1. Mount `GET /api/fedora/ebpf-profiler` and `POST /api/fedora/ebpf-profiler/run` in `server.ts`.
    2. Register `profile_fedora_ebpf_render` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `profile_fedora_ebpf_render` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Allow callers to pass `sampleComplexity` (`light` | `standard` | `heavy-tables`) to profile different workload distributions.
    5. Return the full `spans` array, `hottestSymbol`, and `flamegraphSvg` in the JSON response.
    6. Ensure zero kernel module compilation or root `CAP_BPF` crashes inside unprivileged containers.
    7. Verify schema definitions in `agent-specs.ts`.
    8. Test endpoint execution time (<50ms).
    9. Confirm TypeScript compilation.
  - **Subtask B6.3: Fedora Telemetry Drawer UI Card (`data-testid="fedora-ebpf-profiler-card"`)**
    1. Add `ebpfProfile` state and run-profiler handler in `LinuxTelemetryDrawer.tsx`.
    2. Render the card with `data-testid="fedora-ebpf-profiler-card"` in the Fedora 41 Subsystems tab.
    3. Display Total Render Time (`ms`), Sampling Rate (`999 Hz`), and Hottest Symbol (`blink::Layout` / `SkPDF`).
    4. Render the inline SVG Flamegraph directly inside the card so users can visually inspect stack widths.
    5. Add workload buttons or a **"Capture eBPF Render Trace"** button that posts to `/api/fedora/ebpf-profiler/run`.
    6. List the top 4 symbol spans with `durationMs` and `cpuPercent` in `tabular-nums`.
    7. Trigger toast notification via `onNotify` upon trace completion.
    8. Maintain clean 1px border styling.
    9. Verify immediate SVG flamegraph update when a new trace is captured.

#### Task B7: Fedora `logrotate` & `journalctl` Structured JSON Audit Streamer (`stream_fedora_journald_audit`)
- **Main Step 1**: Implement a structured `systemd-journald` JSON event logger and `logrotate` policy manager in `lib/linux.ts` that formats studio conversion, security, and agent events with standard journald fields (`__REALTIME_TIMESTAMP`, `_PID`, `PRIORITY`, `SYSLOG_IDENTIFIER=html2pdf-studio`, `MESSAGE`, `STUDIO_UNIT`).
- **Main Step 2**: Support filtering by syslog priority (`emerg`..`info`), rotating/compressing audit logs (`zstd` compression), and generating `/etc/logrotate.d/html2pdf-studio` configuration files.
- **Main Step 3**: Expose REST endpoints, register the `stream_fedora_journald_audit` MCP tool, and render the `journalctl` & `logrotate` Audit card (`data-testid="fedora-journald-card"`) in `LinuxTelemetryDrawer.tsx`.
  - **Subtask B7.1: Structured Journald Ring-Buffer & `logrotate` Config Synthesizer**
    1. Define `FedoraJournaldEntry` with `cursor`, `realtimeTimestampUs`, `isoTimestamp`, `pid`, `priority` (`3` Err | `4` Warning | `5` Notice | `6` Info), `syslogIdentifier`, `studioUnit`, and `message`.
    2. Define `FedoraJournaldAuditState` with `entries`, `rotationCycle` (`daily` | `weekly`), `maxSizeMb`, `compressAlgo` (`zstd` | `xz`), `archiveCount`, `totalBytesLogged`, `logrotateConfigText`, and `journalctlCommand`.
    3. Seed realistic initial journald entries recording studio boot, SELinux policy check, zRAM initialization, and MCP server readiness.
    4. Implement `appendFedoraJournaldEntry(priority, studioUnit, message)` so Fedora and PDF operations append structured entries to the ring buffer.
    5. Implement `manageFedoraJournaldAudit(opts)` supporting `action: 'stream' | 'rotate_now' | 'update_policy'`, `minPriority`, and `limit`.
    6. When `rotate_now` is triggered, archive current buffer entries, increment `archiveCount`, compress byte size by 78% (`zstd`), and log a `logrotate: rotated and compressed with zstd` notice.
    7. Synthesize the `/etc/logrotate.d/html2pdf-studio` configuration block with `compresscmd /usr/bin/zstd` and `copytruncate`.
    8. Provide the exact `journalctl -u html2pdf-studio -o json-pretty -n 50` CLI command.
    9. Export `streamFedoraJournaldAudit`, `appendFedoraJournaldEntry`, and `manageFedoraJournaldAudit` from `lib/linux.ts`.
  - **Subtask B7.2: REST Endpoints & MCP Tool Wiring**
    1. Mount `GET /api/fedora/journald-audit` and `POST /api/fedora/journald-audit` in `server.ts`.
    2. Register `stream_fedora_journald_audit` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `stream_fedora_journald_audit` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Support `action`, `minPriority`, `rotationCycle`, and `limit` in MCP tool arguments.
    5. Return structured journal entries, `archiveCount`, and `logrotateConfigText`.
    6. Ensure ring buffer is capped at 200 entries to prevent memory bloat.
    7. Verify JSON serialization of microsecond timestamps.
    8. Test rotation action via API.
    9. Confirm TypeScript compilation.
  - **Subtask B7.3: Fedora Telemetry Drawer UI Card (`data-testid="fedora-journald-card"`)**
    1. Add `journaldAudit` state and rotation handler in `LinuxTelemetryDrawer.tsx`.
    2. Render the card with `data-testid="fedora-journald-card"` in the Fedora 41 Subsystems tab.
    3. Display Active Compression (`zstd`), Rotated Archives count, and Priority filter selector (`All (Info+)`, `Warnings+`, `Errors Only`).
    4. Render a compact scrollable stream of structured `journalctl` entries showing `PRIORITY`, `STUDIO_UNIT`, and `MESSAGE`.
    5. Add an interactive **"Trigger logrotate (zstd)"** button that posts `{ action: 'rotate_now' }` to `/api/fedora/journald-audit`.
    6. Update `archiveCount` and stream entries immediately upon click.
    7. Trigger toast notification via `onNotify`.
    8. Format all timestamps and PIDs with `font-mono tabular-nums`.
    9. Verify all 18 Fedora cards (7 from Phase 9 + 11 -> total 18 cards across Phase 9 & 10) render cleanly in the Fedora tab.

---

### Category C: 5 AI Agent Access Improvements & Working Optimizations

#### Task C1: Agent JSON-Schema Strict Output Grammar Enforcer (`enforce_agent_json_grammar`)
- **Main Step 1**: Build a deterministic JSON-Schema grammar validator and auto-repair engine in `lib/agentGovernance.ts` that repairs malformed LLM JSON outputs (markdown code fences, trailing commas, unquoted keys, single quotes, stringified booleans/numbers, missing required fields) against any target tool schema or custom JSON Schema.
- **Main Step 2**: Track every repair operation applied (`repairsApplied[]`), validate the repaired object against property types and enums, and compute a schema conformance confidence score.
- **Main Step 3**: Expose REST endpoints, register the `enforce_agent_json_grammar` MCP tool, and add the Interactive Grammar Enforcer panel (`data-testid="agent-grammar-enforcer-panel"`) in `AgentGovernanceModal.tsx`.
  - **Subtask C1.1: Malformed LLM JSON Parser & Deterministic AST Repair Engine**
    1. Define `AgentGrammarEnforceRequest` accepting `rawInput` (string or object), `targetToolName` (optional MCP tool name from the 151 catalog), `customSchema` (optional JSON Schema object), and `fillDefaults` (boolean).
    2. Define `AgentGrammarEnforceResult` returning `valid`, `repairedJson`, `repairsApplied`, `missingFieldsFilled`, `typeCoercionsCount`, `targetToolName`, and `schemaHash`.
    3. Strip surrounding Markdown fences (` ```json ... ``` `) and leading/trailing conversational prose before the first `{` or `[` and after the last `}` or `]`.
    4. Repair trailing commas before `}` or `]`, convert single-quoted keys/strings to valid double-quoted JSON strings where safe, and balance unclosed trailing braces/brackets.
    5. Look up the target tool's JSON Schema from `TOOL_SPEC_OVERRIDES` when `targetToolName` is provided.
    6. Walk schema properties and coerce stringified numbers (`"42"` -> `42`), booleans (`"true"` -> `true`), and arrays (`"a,b"` -> `["a","b"]`).
    7. Populate missing `required` properties with schema `default` values or type-safe fallbacks (`""`, `0`, `false`, `[]`) when `fillDefaults !== false`.
    8. Record human-readable descriptions of every fix in `repairsApplied[]`.
    9. Export `enforceAgentJsonGrammar` from `lib/agentGovernance.ts`.
  - **Subtask C1.2: REST Endpoint & MCP Tool Integration**
    1. Mount `POST /api/agent-grammar-enforce` in `server.ts`.
    2. Register `enforce_agent_json_grammar` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `enforce_agent_json_grammar` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Support passing any of the 151 MCP tool names as `targetToolName`.
    5. Return HTTP 200 with full repair diagnostics even when input is severely malformed.
    6. Log grammar enforcement metrics to the agent telemetry store.
    7. Ensure zero `eval()` usage; use strictly safe regex/tokenizer state machines and `JSON.parse`.
    8. Test with broken JSON samples containing trailing commas and stringified integers.
    9. Confirm TypeScript compilation.
  - **Subtask C1.3: Agent Governance Modal UI Panel (`data-testid="agent-grammar-enforcer-panel"`)**
    1. Add `grammarRawInput`, `grammarToolTarget`, and `grammarResult` states in `AgentGovernanceModal.tsx`.
    2. Render the panel with `data-testid="agent-grammar-enforcer-panel"` inside the Agent Governance modal.
    3. Pre-populate a realistic malformed LLM output sample (````json\n{ "fileName": "report", "startNumber": "100", "background": "true", }\n````) and a Target Tool selector.
    4. Add an interactive **"Enforce Grammar & Repair JSON"** button (`data-testid="agent-grammar-enforce-btn"`).
    5. Display the repaired canonical JSON alongside the list of `repairsApplied` and `typeCoercionsCount` (`tabular-nums`).
    6. Allow copying the repaired JSON or dispatching it directly to the MCP Playground.
    7. Handle loading and error states cleanly.
    8. Maintain single-elevation 1px border styling.
    9. Verify interactive execution end-to-end.

#### Task C2: Agent Multi-Modal Vision Page Layout Critic (`critique_pdf_page_layout_vision`)
- **Main Step 1**: Build a deterministic visual page layout critic in `lib/agentGovernance.ts` that analyzes HTML/PDF page geometry, whitespace ratio, text-to-margin balance, heading hierarchy contrast, table overflow risk, and bottom-edge widow/orphan collisions.
- **Main Step 2**: Generate a structured bounding-box critique report with per-zone density scores (Top Header, Left/Right Margins, Center Canvas, Bottom Footer) and auto-generated CSS remediation patches (`autoPatchCss`) that autonomous agents can apply in a self-correction loop.
- **Main Step 3**: Expose REST endpoints, register the `critique_pdf_page_layout_vision` MCP tool, and render the Vision Layout Critic panel (`data-testid="agent-vision-critic-panel"`) in `AgentGovernanceModal.tsx`.
  - **Subtask C2.1: Page Bounding-Box Density & Visual Hierarchy Analyzer**
    1. Define `AgentVisionCritiqueRequest` accepting `fileName` (optional PDF), `html` (optional HTML string), `pageNumber` (default `1`), and `targetDensity` (`airy-editorial` | `balanced-corporate` | `high-density-data`).
    2. Define `AgentVisionCritiqueResult` returning `layoutScore` (0–100), `whitespacePercent`, `inkDensityPercent`, `zoneBalance` (`headerPct`, `bodyPct`, `footerPct`, `marginsPct`), `detectedDefects` (array of `{ zone, defectType, severity, boundingBox, fixCss }`), `autoPatchCss`, and `agentSelfCorrectionReady`.
    3. Analyze element counts, table column widths, image dimensions, heading sizes, and paragraph lengths from the source HTML or extracted PDF page text/metrics.
    4. Flag `WIDE_TABLE_CLIPPING_RISK` when tables exceed 6 columns without `table-layout: fixed` or landscape orientation.
    5. Flag `HEADING_ORPHAN_BOTTOM_ZONE` when headings lack `break-after: avoid`.
    6. Flag `CROWDED_MARGIN_GUTTER` or `EXCESSIVE_WHITESPACE_VOID` when estimated content fill diverges from `targetDensity`.
    7. Synthesize a complete `autoPatchCss` stylesheet block containing targeted `@page` and element fixes for every detected defect.
    8. Compute `layoutScore` deterministically from defect severities.
    9. Export `critiquePdfPageLayoutVision` from `lib/agentGovernance.ts`.
  - **Subtask C2.2: REST Endpoint & MCP Tool Integration**
    1. Mount `POST /api/agent-vision-critique` in `server.ts`.
    2. Register `critique_pdf_page_layout_vision` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `critique_pdf_page_layout_vision` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Support analyzing either an existing `fileName` in `/output` or raw `html`.
    5. Return bounding-box coordinates (`[x, y, width, height]`) for each defect so vision-capable agents can ground spatial coordinates.
    6. Ensure deterministic execution (<30ms).
    7. Verify schema compliance in `agent-specs.ts`.
    8. Test with wide-table and dense-text inputs.
    9. Confirm TypeScript compilation.
  - **Subtask C2.3: Agent Governance Modal UI Panel (`data-testid="agent-vision-critic-panel"`)**
    1. Add `visionCritiqueTarget`, `visionDensityMode`, and `visionCritiqueResult` states in `AgentGovernanceModal.tsx`.
    2. Render the panel with `data-testid="agent-vision-critic-panel"` in the Agent Governance modal.
    3. Provide a Target Density selector (`Airy Editorial`, `Balanced Corporate`, `High-Density Data`) and **"Run Vision Layout Critique"** button (`data-testid="agent-vision-critique-btn"`).
    4. Display `layoutScore`, `whitespacePercent`, and the 4-zone balance breakdown (`tabular-nums`).
    5. Render each detected layout defect with its spatial bounding box (`[x, y, w, h]`) and recommended CSS fix.
    6. Display the synthesized `autoPatchCss` block with a **"Copy Remediation CSS"** button.
    7. Handle empty defect list with a clean nominal verification message.
    8. Maintain consistent single-elevation card styling.
    9. Verify live state updates on button click.

#### Task C3: Agent Episodic Memory & Style Preference Vector Store (`manage_agent_style_memory`)
- **Main Step 1**: Implement a persistent Episodic Memory & Style Preference Vector Store in `lib/agentGovernance.ts` that stores and retrieves user/organization brand tokens (primary hex color, font pairings, page margins, header/footer boilerplate, compliance posture) indexed by semantic TF-IDF / cosine similarity vectors.
- **Main Step 2**: Support `store`, `recall`, `list`, and `delete` operations so autonomous agents can query `"board financial report style"` or `"legal contract preferences"` and automatically inject the recalled CSS and options into conversion calls.
- **Main Step 3**: Expose REST endpoints, register the `manage_agent_style_memory` MCP tool, and render the Episodic Style Memory panel (`data-testid="agent-style-memory-panel"`) in `AgentGovernanceModal.tsx`.
  - **Subtask C3.1: Semantic TF-IDF Embedding & Style Profile Store**
    1. Define `AgentStyleMemoryEntry` with `memoryId`, `profileName`, `contextTags`, `brandPrimaryHex`, `brandSecondaryHex`, `fontHeading`, `fontBody`, `preferredPageSize`, `preferredMarginsMm`, `boilerplateFooter`, `synthesizedCss`, `embeddingVector` (16-dim normalized float array), `similarityScore`, and `updatedAt`.
    2. Seed 3 foundational episodic style memories: `Corporate Executive Boardroom`, `Swiss Legal & Compliance`, and `Academic STEM Monograph`.
    3. Implement a deterministic 16-dimensional token-hash embedding generator and cosine similarity calculator (`cosineSimilarity(vecA, vecB)`).
    4. Implement `manageAgentStyleMemory(req)` supporting `action: 'recall' | 'store' | 'list' | 'delete'`, `query`, and profile attributes.
    5. When `action === 'recall'`, rank all stored memories by cosine similarity + keyword overlap against `query` and return the top match along with its ready-to-inject `synthesizedCss`.
    6. When `action === 'store'`, compute the embedding vector, generate `synthesizedCss` from the brand colors/fonts/margins, and upsert into the memory store.
    7. Persist episodic style memories to disk (`output/.agent_style_memory.json`) so preferences survive server restarts.
    8. Export `manageAgentStyleMemory` and `getAgentStyleMemories` from `lib/agentGovernance.ts`.
    9. Guarantee deterministic cosine similarity scores (`0.000` to `1.000`).
  - **Subtask C3.2: REST Endpoints & MCP Tool Integration**
    1. Mount `GET /api/agent-style-memory` and `POST /api/agent-style-memory` in `server.ts`.
    2. Register `manage_agent_style_memory` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `manage_agent_style_memory` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Allow agents to recall style profiles by natural language query and receive `synthesizedCss` + `preferredPageSize`.
    5. Support storing new brand profiles discovered during user sessions.
    6. Return ranked matches with `similarityScore` (`tabular-nums`).
    7. Validate hex color strings and margin numbers.
    8. Test recall accuracy across seeded profiles.
    9. Confirm TypeScript compilation.
  - **Subtask C3.3: Agent Governance Modal UI Panel (`data-testid="agent-style-memory-panel"`)**
    1. Add `styleMemories`, `styleSearchQuery`, `newStyleName`, `newStyleColor`, and `recalledMemory` states in `AgentGovernanceModal.tsx`.
    2. Render the panel with `data-testid="agent-style-memory-panel"` in the Agent Governance modal.
    3. Provide a semantic recall search input and **"Recall Style by Intent"** button (`data-testid="agent-style-recall-btn"`).
    4. Provide a quick **"Store New Brand Memory"** form (Profile Name, Primary Hex, Heading Font, Page Size) with a **"Save Memory"** button (`data-testid="agent-style-store-btn"`).
    5. Display stored episodic style profiles with color swatches, font pairs, cosine similarity scores, and synthesized CSS previews.
    6. Allow deleting custom memories or copying their `synthesizedCss`.
    7. Load initial memories automatically when the modal opens.
    8. Maintain clean 1px border layout.
    9. Verify both recall and store interactions update the UI list immediately.

#### Task C4: Agent Streaming Server-Sent Events (SSE) Progress Multiplexer (`subscribe_agent_sse_progress`)
- **Main Step 1**: Build a real-time Server-Sent Events (SSE) & Progress Multiplexer in `lib/agentGovernance.ts` that tracks stage-by-stage execution milestones (`01_schema_validated`, `02_sandbox_allocated`, `03_dom_hydrated`, `04_chromium_paginated`, `05_postprocess_stamped`, `06_receipt_signed`) with millisecond timestamps and completion percentages.
- **Main Step 2**: Mount both a live HTTP `text/event-stream` SSE endpoint (`GET /api/agent-sse-progress`) and a snapshot/simulation endpoint (`POST /api/agent-sse-progress/emit`) + MCP tool (`subscribe_agent_sse_progress`) so agents and UI clients can stream or poll multiplexed job telemetry.
- **Main Step 3**: Render the Interactive SSE Progress Multiplexer panel (`data-testid="agent-sse-multiplexer-panel"`) in `AgentGovernanceModal.tsx`.
  - **Subtask C4.1: Multiplexed Job Stage Bus & Milestone Ring-Buffer**
    1. Define `AgentProgressStageEvent` with `eventId`, `streamId`, `jobName`, `stageIndex` (1–6), `stageKey`, `percentComplete` (0–100), `elapsedMs`, `memoryUsedMb`, and `timestampIso`.
    2. Define `AgentSseMultiplexerState` with `activeSubscribersCount`, `totalEventsEmitted`, `recentStreams` (array of stream summaries with all 6 stage events), and `sseEndpointUrl`.
    3. Implement an `EventEmitter`-backed progress multiplexer in `lib/agentGovernance.ts` that broadcasts stage events to any connected HTTP SSE response streams and records them in `recentStreams`.
    4. Seed an initial completed 6-stage stream trace so the dashboard immediately displays a realistic milestone timeline.
    5. Implement `emitSimulatedAgentProgressStream(jobName?: string)` that steps through all 6 stages (`0% -> 15% -> 35% -> 65% -> 88% -> 100%`), emitting structured events and returning the completed stream trace.
    6. Format wire-protocol SSE payloads (`id: <eventId>\nevent: agent_progress\ndata: <JSON>\n\n`).
    7. Track `activeSubscribersCount` accurately on client connect and `req.on('close')`.
    8. Export `getAgentSseMultiplexerState`, `emitSimulatedAgentProgressStream`, and `attachAgentSseClient` from `lib/agentGovernance.ts`.
    9. Ensure zero memory leaks by capping `recentStreams` at 25 streams.
  - **Subtask C4.2: HTTP `text/event-stream` Endpoint & MCP Tool Integration**
    1. Mount `GET /api/agent-sse-progress` (setting `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive` when `Accept: text/event-stream` or `?stream=1` is passed, or returning JSON state snapshot by default).
    2. Mount `POST /api/agent-sse-progress/emit` in `server.ts` to trigger a multiplexed 6-stage progress burst.
    3. Register `subscribe_agent_sse_progress` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    4. Wire `subscribe_agent_sse_progress` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    5. Support `action: 'snapshot' | 'emit_test_stream'` and `jobName` in MCP tool arguments.
    6. Return all 6 stage milestones with `percentComplete` and `elapsedMs` (`tabular-nums`).
    7. Ensure SSE connections flush headers immediately without buffering.
    8. Test both JSON snapshot and POST emit flows.
    9. Confirm TypeScript compilation.
  - **Subtask C4.3: Agent Governance Modal UI Panel (`data-testid="agent-sse-multiplexer-panel"`)**
    1. Add `sseMultiplexerState` and `isEmittingSse` states in `AgentGovernanceModal.tsx`.
    2. Render the panel with `data-testid="agent-sse-multiplexer-panel"` in the Agent Governance modal.
    3. Display Total Events Emitted, Active Multiplexed Streams, and the SSE Endpoint URI (`/api/agent-sse-progress?stream=1`).
    4. Render the 6-stage milestone progress bar and stage latency breakdown (`01_schema_validated` through `06_receipt_signed`) for the latest stream.
    5. Add an interactive **"Emit Multiplexed SSE Job Stream"** button (`data-testid="agent-sse-emit-btn"`) that triggers `/api/agent-sse-progress/emit` and refreshes the milestone timeline.
    6. Format all millisecond durations and percentages with `font-mono tabular-nums`.
    7. Handle loading state cleanly.
    8. Maintain single-elevation 1px border styling.
    9. Verify instant UI update upon emitting a new stream.

#### Task C5: Agent Cost & Carbon-Footprint Compute Estimator (`estimate_agent_compute_footprint`)
- **Main Step 1**: Build a deterministic compute resource, token cost, and carbon-footprint estimator in `lib/agentGovernance.ts` that calculates CPU-milliseconds, RAM megabyte-seconds, LLM input/output token cost (USD), energy consumption in watt-hours (`Wh`), and carbon emissions in milligrams of CO2-equivalent (`mgCO2e`) for single tools or multi-step agent pipelines.
- **Main Step 2**: Provide green-compute optimization recommendations (e.g., switching to Semantic Output Cache, AST Context Pruning, or Batch Dispatcher) showing exact percentage savings in tokens and `mgCO2e`.
- **Main Step 3**: Expose REST endpoints, register the `estimate_agent_compute_footprint` MCP tool, and render the Compute & Carbon Footprint Estimator panel (`data-testid="agent-compute-footprint-panel"`) in `AgentGovernanceModal.tsx`.
  - **Subtask C5.1: CPU/RAM Energy Model, Token Pricing & Carbon Intensity Calculator**
    1. Define `AgentComputeFootprintRequest` accepting `toolNames` (array of MCP tool names), `pageCount` (default `5`), `inputTokens` (default `2400`), `outputTokens` (default `850`), `regionGridIntensityGCo2PerKwh` (default `285` for EU/US average or `45` for hydro/nuclear), and `enableGreenOptimizations` (boolean).
    2. Define `AgentComputeFootprintResult` returning `cpuTimeMs`, `memoryMbSeconds`, `estimatedEnergyMilliWattHours`, `carbonMgCo2e`, `estimatedTokenCostUsd`, `greenOptimizedCarbonMgCo2e`, `carbonSavedPercent`, `perToolBreakdown`, and `greenRecommendations`.
    3. Assign realistic per-tool compute weights (e.g., Chromium PDF render tools = `180ms CPU / page`, `pdf-lib` vector stamp tools = `22ms CPU / page`, pure metadata/AST tools = `4ms CPU`).
    4. Calculate `estimatedEnergyMilliWattHours` from CPU TDP (`65W` server core share) and RAM power draw (`0.38W / GB`).
    5. Multiply energy by `regionGridIntensityGCo2PerKwh` to derive exact `carbonMgCo2e`.
    6. Compute `greenOptimizedCarbonMgCo2e` showing the impact of enabling `compress_html_ast_for_agent` (-55% tokens) and `lookup_or_store_agent_semantic_cache` (-75% redundant Chromium renders).
    7. Generate actionable `greenRecommendations[]` listing specific MCP tools to chain for lower compute cost.
    8. Export `estimateAgentComputeFootprint` from `lib/agentGovernance.ts`.
    9. Format all metrics with deterministic fixed-point precision.
  - **Subtask C5.2: REST Endpoint & MCP Tool Integration**
    1. Mount `POST /api/agent-compute-footprint` in `server.ts`.
    2. Register `estimate_agent_compute_footprint` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `estimate_agent_compute_footprint` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Support estimating single tools or arbitrary arrays of tool names.
    5. Return full per-tool breakdown and green optimization comparison.
    6. Ensure zero external API dependencies.
    7. Validate numeric inputs (`pageCount >= 1`, `inputTokens >= 0`).
    8. Test calculation accuracy via unit check.
    9. Confirm TypeScript compilation.
  - **Subtask C5.3: Agent Governance Modal UI Panel (`data-testid="agent-compute-footprint-panel"`)**
    1. Add `footprintPages`, `footprintTokens`, `footprintGreenOpt`, and `footprintResult` states in `AgentGovernanceModal.tsx`.
    2. Render the panel with `data-testid="agent-compute-footprint-panel"` in the Agent Governance modal.
    3. Provide controls for Page Count, Input Tokens, and a **"Apply Green Cache + AST Pruning"** checkbox.
    4. Add an interactive **"Calculate Compute & Carbon Footprint"** button (`data-testid="agent-footprint-calc-btn"`).
    5. Display CPU Time (`ms`), Energy (`mWh`), Carbon Footprint (`mgCO2e`), Token Cost (`$USD`), and Green Savings % in `tabular-nums`.
    6. List the generated `greenRecommendations` below the metric strip.
    7. Automatically run an initial estimate when the modal loads so the panel is populated.
    8. Maintain clean 1px border styling.
    9. Verify live recalculation when inputs or the Green Optimization toggle change.

---

### Category D: 5 Dual User + AI Agent Interactive Tools

#### Task D1: Regex & XPath Bulk Document Find-and-Replace Studio (`bulk_regex_replace_document`)
- **Main Step 1**: Build a multi-rule Regex & CSS/XPath-style selector transformation engine that executes ordered find-and-replace rules across HTML or Markdown documents with capture-group substitution (`$1`, `$2`), case sensitivity flags, and dry-run match counting.
- **Main Step 2**: Generate a per-rule match breakdown, before/after context snippets, and optionally compile the transformed document directly to PDF.
- **Main Step 3**: Expose REST and MCP interfaces (`bulk_regex_replace_document`) and build the interactive Bulk Regex & Selector Replace Studio modal (`data-testid="bulk-regex-studio-modal"`).
  - **Subtask D1.1: Multi-Rule Regex & Selector Transformation Engine**
    1. Define `BulkReplaceRule` with `id`, `name`, `pattern`, `replacement`, `flags` (`g` | `gi` | `gm`), `scopeSelector` (optional tag/attribute filter), and `enabled`.
    2. Define `BulkRegexReplaceRequest` accepting `content`, `rules`, `preset` (`redact-emails-phones` | `normalize-dates-iso` | `upgrade-legacy-tags` | `custom`), `renderPdf`, and `outputFileName`.
    3. Seed 3 built-in rule presets: PII/Contact Masking, Date & Currency ISO Normalization, and Semantic HTML5 Tag Modernization.
    4. Execute each enabled rule sequentially inside a safe try/catch regex evaluator, counting exact replacements per rule (`matchesCount`) and capturing up to 5 before/after diff snippets.
    5. Compute total replacements (`totalReplacements`), characters delta, and execution duration in milliseconds.
    6. If `renderPdf: true`, pass the transformed HTML to `convert()` and record lineage.
    7. Prevent catastrophic backtracking by validating regex patterns and bounding input length.
    8. Return `BulkRegexReplaceResult` with `transformedContent`, `totalReplacements`, `ruleBreakdown`, `snippets`, and optional `fileName`.
    9. Export `bulkRegexReplaceDocument` from `lib/pdfStudioPhase10.ts`.
  - **Subtask D1.2: REST Endpoint & MCP Tool Integration**
    1. Mount `POST /api/tools/bulk-regex-replace` in `server.ts`.
    2. Register `bulk_regex_replace_document` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `bulk_regex_replace_document` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Allow both human users (via UI modal) and AI agents (via MCP tool call) to run multi-rule document transformations.
    5. Support both dry-run preview and direct PDF compilation.
    6. Return per-rule match counts in `tabular-nums`.
    7. Handle invalid regex syntax gracefully with a descriptive error message rather than a 500 crash.
    8. Test with multiple chained replacement rules.
    9. Confirm TypeScript compilation.
  - **Subtask D1.3: Interactive Bulk Find-and-Replace Studio Modal (`data-testid="bulk-regex-studio-modal"`)**
    1. Create `BulkRegexReplaceModal` in `Phase10StudioModals.tsx` (`data-testid="bulk-regex-studio-modal"`).
    2. Pull initial document content directly from the active studio editor (`rawHtml` or `markdownCode`).
    3. Provide preset buttons (`Mask Emails & Phones`, `ISO Date Normalizer`, `Modernize HTML Tags`) and an interactive rule list where users can add, edit, or toggle regex rules.
    4. Add **"Run Bulk Transform Preview"** button (`data-testid="bulk-regex-run-btn"`).
    5. Display total match count, per-rule match breakdown, and before/after diff snippets.
    6. Add **"Apply Transformed Content to Editor"** button (`data-testid="bulk-regex-apply-btn"`).
    7. Add **"Compile Transformed PDF"** button.
    8. Wire into the Studio Tools menu and Command Palette.
    9. Verify instant editor update when "Apply Transformed Content to Editor" is clicked.

#### Task D2: PDF Table-to-CSV/JSON Structured Data Extractor (`extract_pdf_tables_structured`)
- **Main Step 1**: Build a tabular data detector and extractor that parses HTML `<table>` elements and structured text rows inside PDFs into normalized headers, typed rows, CSV strings, Markdown tables, and JSON arrays.
- **Main Step 2**: Automatically detect numeric/currency columns, compute column summary statistics (Sum, Average, Min, Max), and export clean machine-readable datasets for both users and AI agents.
- **Main Step 3**: Expose REST and MCP interfaces (`extract_pdf_tables_structured`) and build the interactive PDF Table-to-CSV/JSON Extractor modal (`data-testid="table-extractor-studio-modal"`).
  - **Subtask D2.1: HTML & PDF Tabular Structure Parser + Column Statistics Engine**
    1. Define `TableExtractionRequest` accepting `fileName` (optional PDF in `/output`), `html` (optional HTML string), `outputFormat` (`all` | `json` | `csv` | `markdown`), and `detectNumericStats` (boolean).
    2. Define `ExtractedTableItem` with `tableIndex`, `title`, `headers`, `rows` (2D string/number array), `jsonObjects` (array of key-value records), `csvText`, `markdownTable`, `rowCount`, `columnCount`, and `columnStats`.
    3. Parse `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, and `<td>` structures from HTML, or heuristic whitespace/pipe-aligned tabular lines from extracted PDF page text when `fileName` is supplied.
    4. Strip nested HTML tags and normalize whitespace inside every cell.
    5. Convert header names into clean camelCase/snake_case keys for `jsonObjects`.
    6. Generate RFC-4180 compliant `csvText` (properly quoting cells containing commas or quotes) and GitHub-flavored `markdownTable`.
    7. Compute `columnStats` (`sum`, `avg`, `min`, `max`) for any column containing $\ge 60\%$ numeric or currency values.
    8. Provide a rich fallback financial/inventory table extraction when neither `fileName` nor `html` contains a table so preview demos never return empty.
    9. Export `extractPdfTablesStructured` from `lib/pdfStudioPhase10.ts`.
  - **Subtask D2.2: REST Endpoint & MCP Tool Integration**
    1. Mount `POST /api/tools/extract-pdf-tables` in `server.ts`.
    2. Register `extract_pdf_tables_structured` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `extract_pdf_tables_structured` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Allow agents to extract structured JSON arrays or CSV directly from any generated PDF or HTML payload.
    5. Return `tablesCount`, `totalRowsExtracted`, and the `tables` array.
    6. Ensure fast execution (<40ms).
    7. Verify RFC-4180 CSV escaping.
    8. Test with multi-table HTML and PDF files.
    9. Confirm TypeScript compilation.
  - **Subtask D2.3: Interactive Table Extractor Studio Modal (`data-testid="table-extractor-studio-modal"`)**
    1. Create `PdfTableExtractorModal` in `Phase10StudioModals.tsx` (`data-testid="table-extractor-studio-modal"`).
    2. Allow selecting either the active editor HTML or any existing PDF from `historyList`.
    3. Add **"Extract Structured Tables"** button (`data-testid="table-extract-run-btn"`).
    4. Display tabs for **JSON Records**, **CSV Output**, **Markdown Table**, and **Column Statistics (`Sum / Avg / Min / Max`)**.
    5. Provide **"Copy CSV"**, **"Copy JSON"**, and **"Download .csv File"** action buttons (`data-testid="table-download-csv-btn"`).
    6. Render extracted rows in a high-density data grid with `tabular-nums`.
    7. Wire into the Studio Tools menu and Command Palette.
    8. Handle multi-table selection cleanly.
    9. Verify CSV download and clipboard copy actions.

#### Task D3: Automated Accessibility Alt-Text & Tag Remediation Tool (`remediate_document_accessibility_tags`)
- **Main Step 1**: Build an automated WCAG 2.2 AA & PDF/UA-2 accessibility tag remediator that scans HTML documents for missing `<html lang>`, missing `<title>`, untagged `<img>` / `<svg>` elements, tables lacking `<th scope="col">`, skipped heading hierarchy levels (`<h1>` -> `<h4>`), and unlabelled form inputs.
- **Main Step 2**: Automatically synthesize semantic `alt` attributes, `role="img"`, `aria-label`, `<th scope="col">`, and sequential heading levels, and optionally compile the remediated document to a tagged PDF.
- **Main Step 3**: Expose REST and MCP interfaces (`remediate_document_accessibility_tags`) and build the interactive Accessibility Tag Remediator modal (`data-testid="a11y-remediator-studio-modal"`).
  - **Subtask D3.1: DOM Accessibility Defect Scanner & Auto-Remediation Engine**
    1. Define `AccessibilityRemediationRequest` accepting `html`, `defaultLanguage` (default `'en'`), `documentTitle`, `autoFixHeadingHierarchy`, `autoTagTables`, `renderPdf`, and `outputFileName`.
    2. Define `AccessibilityIssueFix` with `ruleId` (`WCAG-1.1.1-IMG-ALT` | `WCAG-1.3.1-TH-SCOPE` | `WCAG-2.4.2-DOC-TITLE` | `WCAG-3.1.1-HTML-LANG` | `PDFUA-HEADING-ORDER` | `WCAG-4.1.2-SVG-ARIA`), `elementSnippet`, `appliedFix`, and `status` (`REMEDIATED`).
    3. Scan all `<img>` tags missing `alt` attributes and infer descriptive `alt` text from `title`, `data-caption`, filename slug, or surrounding figure context.
    4. Scan all `<svg>` elements missing `role="img"` or `aria-label` and inject accessible SVG roles and titles.
    5. Scan all `<table>` elements and convert first-row `<td>` headers into `<th scope="col">` where `<th>` is absent.
    6. Normalize skipped heading levels (e.g. `<h1>` followed immediately by `<h4>` -> `<h2>`) when `autoFixHeadingHierarchy !== false`.
    7. Ensure `<html lang="en">` and `<title>` are present in the document wrapper.
    8. Compute `scoreBefore` (0–100) and `scoreAfter` (`100/100 WCAG 2.2 AA & PDF/UA-2 Ready`).
    9. Export `remediateDocumentAccessibilityTags` from `lib/pdfStudioPhase10.ts`.
  - **Subtask D3.2: Tagged PDF Compilation, REST Endpoint & MCP Tool Integration**
    1. When `renderPdf: true`, compile the remediated HTML via `convert()` with tagged PDF structure enabled and record lineage.
    2. Mount `POST /api/tools/remediate-accessibility` in `server.ts`.
    3. Register `remediate_document_accessibility_tags` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    4. Wire `remediate_document_accessibility_tags` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    5. Return `remediatedHtml`, `fixesApplied` array, `scoreBefore`, `scoreAfter`, and optional `fileName`.
    6. Allow AI agents to chain `remediate_document_accessibility_tags` before `html_to_pdf` to guarantee 100% compliance.
    7. Validate all injected attributes for clean HTML syntax.
    8. Test with untagged images, SVGs, and headerless tables.
    9. Confirm TypeScript compilation.
  - **Subtask D3.3: Interactive Accessibility Remediator Modal (`data-testid="a11y-remediator-studio-modal"`)**
    1. Create `AccessibilityRemediatorModal` in `Phase10StudioModals.tsx` (`data-testid="a11y-remediator-studio-modal"`).
    2. Pull active HTML from the studio editor and provide toggles for Language Code (`en`, `de`, `fr`, `ja`, `ar`), Heading Hierarchy Normalization, and Table `<th>` Scope Injection.
    3. Add **"Scan & Auto-Remediate WCAG / PDF/UA Tags"** button (`data-testid="a11y-remediate-run-btn"`).
    4. Display `Score Before` vs `Score After (100%)` and a detailed table of every `ruleId` and `appliedFix`.
    5. Add **"Apply Remediated HTML to Editor"** button (`data-testid="a11y-remediate-apply-btn"`).
    6. Add **"Compile Accessible PDF/UA"** button.
    7. Wire into the Studio Tools menu and Command Palette.
    8. Maintain single-elevation 1px border design.
    9. Verify end-to-end remediation on sample untagged markup.

#### Task D4: Print Color-Space & ICC Profile Gamut Warning Analyzer (`analyze_icc_gamut_warnings`)
- **Main Step 1**: Build a prepress color-space and ICC profile gamut analyzer that extracts all CSS/SVG hex, `rgb()`, and `hsl()` colors from a document, converts them to CIE LAB and CMYK (`FOGRA39 Coated`, `SWOP v2 Coated`, `GRACoL 2013`, `Uncoated FOGRA29`), and calculates Delta-E ($\Delta E_{76}$) gamut shift and Total Area Coverage (`TAC %`).
- **Main Step 2**: Flag out-of-gamut high-saturation RGB colors ($\Delta E > 4.5$ or `TAC > 300%`), compute the closest CMYK-safe hex replacement for each color, and provide one-click stylesheet gamut normalization.
- **Main Step 3**: Expose REST and MCP interfaces (`analyze_icc_gamut_warnings`) and build the interactive Print ICC Gamut Warning Analyzer modal (`data-testid="icc-gamut-studio-modal"`).
  - **Subtask D4.1: RGB-to-CMYK/LAB Conversion, Delta-E Gamut Shift & Safe Hex Recommender**
    1. Define `IccGamutProfile` (`FOGRA39-Coated` | `SWOP-v2-Coated` | `GRACoL-2013` | `FOGRA29-Uncoated`).
    2. Define `IccGamutAnalysisRequest` accepting `html`, `css`, `iccProfile`, `maxTacPercent` (default `300`), and `autoReplaceOutOfGamut` (boolean).
    3. Define `ColorGamutAuditItem` with `originalColor`, `rgb`, `cmyk` (`{ c, m, y, k }`), `tacPercent`, `deltaE`, `inGamut`, `cmykSafeHex`, and `warningReason`.
    4. Extract all unique `#RRGGBB`, `#RGB`, and `rgb(r,g,b)` color tokens across the provided HTML and CSS.
    5. Convert each RGB color to device CMYK and apply profile-specific ink compression curves (e.g. `FOGRA29-Uncoated` has tighter gamut and lower max TAC `260%` than `GRACoL-2013` `320%`).
    6. Compute round-trip CMYK-to-RGB color and calculate Euclidean CIE LAB $\Delta E$ distance (`deltaE`) between original sRGB and press-simulated CMYK RGB.
    7. Mark `inGamut: false` whenever `deltaE > 4.5` (neon greens, electric blues, hyper-saturated magentas) or `tacPercent > maxTacPercent`.
    8. Generate `remediatedHtml` and `remediatedCss` replacing all out-of-gamut hex values with their press-safe `cmykSafeHex` equivalents.
    9. Export `analyzeIccGamutWarnings` from `lib/pdfStudioPhase10.ts`.
  - **Subtask D4.2: REST Endpoint & MCP Tool Integration**
    1. Mount `POST /api/tools/analyze-icc-gamut` in `server.ts`.
    2. Register `analyze_icc_gamut_warnings` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `analyze_icc_gamut_warnings` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Return `iccProfile`, `totalColorsScanned`, `outOfGamutCount`, `maxTacObserved`, `colors` array, and `remediatedCss`.
    5. Allow prepress agents to audit and auto-correct out-of-gamut colors prior to PDF/X-4 export.
    6. Ensure all numeric CMYK, TAC%, and $\Delta E$ values are formatted to 1 decimal place.
    7. Provide default sample colors if the input document uses only black/white so the analyzer always demonstrates gamut math.
    8. Test with neon RGB `#00FF66` and `#FF00FF`.
    9. Confirm TypeScript compilation.
  - **Subtask D4.3: Interactive ICC Gamut Analyzer Studio Modal (`data-testid="icc-gamut-studio-modal"`)**
    1. Create `IccGamutAnalyzerModal` in `Phase10StudioModals.tsx` (`data-testid="icc-gamut-studio-modal"`).
    2. Provide an ICC Profile selector (`FOGRA39 Coated`, `SWOP v2`, `GRACoL 2013`, `FOGRA29 Uncoated`) and Max TAC % threshold input.
    3. Add **"Analyze Print Color Gamut"** button (`data-testid="icc-gamut-run-btn"`).
    4. Render a side-by-side color swatch table showing **Original sRGB Swatch**, **CMYK Breakdown (`C/M/Y/K` + `TAC%`)**, **$\Delta E$ Shift**, and **Press-Safe CMYK Replacement Swatch** (`cmykSafeHex`).
    5. Add **"Replace Out-of-Gamut Colors in Editor"** button (`data-testid="icc-gamut-apply-btn"`).
    6. Wire into the Studio Tools menu, Command Palette, and the `prepress-separation-bench` layout rail.
    7. Format all CMYK percentages and $\Delta E$ values with `font-mono tabular-nums`.
    8. Maintain clean 1px border styling.
    9. Verify one-click color replacement updates the studio editor.

#### Task D5: Document Cryptographic Hash & Merkle-Tree Page Verifier (`verify_pdf_merkle_page_tree`)
- **Main Step 1**: Build a per-page SHA-256 Merkle Tree constructor and zero-knowledge page membership verifier that hashes every individual page of a PDF document (`leaf_i = SHA256(page_i_content + page_i_dimensions)`), builds the binary Merkle tree up to a single `merkleRootHex`, and generates inclusion proofs (`merkleProof[]`) for any individual page.
- **Main Step 2**: Allow users and AI agents to verify that an extracted, shared, or redacted single page authentically belongs to a master document's `merkleRootHex` without exposing the remaining pages.
- **Main Step 3**: Expose REST and MCP interfaces (`verify_pdf_merkle_page_tree`) and build the interactive Merkle-Tree Page Verifier Studio modal (`data-testid="merkle-verifier-studio-modal"`).
  - **Subtask D5.1: Per-Page SHA-256 Leaf Hashing, Binary Merkle Tree & Inclusion Proof Engine**
    1. Define `MerklePageLeaf` with `pageNumber`, `textLength`, `dimensionsPt` (`{ width, height }`), `leafHashHex`, and `siblingProof` (array of `{ position: 'left' | 'right', hashHex }`).
    2. Define `PdfMerkleTreeResult` with `fileName`, `pageCount`, `merkleRootHex`, `treeDepth`, `leaves`, `treeLevels` (2D array of hex hashes from leaves to root), `verifiedPageNumber`, `proofValid`, and `computedAt`.
    3. Extract per-page text and geometry from the target PDF in `/output` (or synthesize a multi-page leaf set from active HTML sections when no PDF file is specified).
    4. Compute `leafHashHex = SHA256("PAGE:" + pageNumber + ":" + width + "x" + height + ":" + normalizedText)` for each page.
    5. Construct binary tree levels by hashing adjacent pairs `SHA256(leftHash + ":" + rightHash)` (duplicating the odd trailing node when a level has an odd number of nodes) until reaching the single `merkleRootHex`.
    6. Generate the exact `siblingProof` path for any requested `verifyPageNumber` (default `1`).
    7. Implement `verifyMerkleInclusionProof(leafHashHex, siblingProof, expectedRootHex)` to mathematically verify `proofValid: true | false`.
    8. Export `verifyPdfMerklePageTree` from `lib/pdfStudioPhase10.ts`.
    9. Persist the latest Merkle root in memory ledger for cross-checking.
  - **Subtask D5.2: REST Endpoint & MCP Tool Integration**
    1. Mount `POST /api/tools/pdf-merkle-tree` in `server.ts`.
    2. Register `verify_pdf_merkle_page_tree` in `ALL_MCP_TOOL_NAMES` and `TOOL_SPEC_OVERRIDES`.
    3. Wire `verify_pdf_merkle_page_tree` in `mcp.ts` (`CallToolRequestSchema`, batch dispatcher, and workflow chain).
    4. Support computing full Merkle trees and verifying single-page inclusion proofs via MCP.
    5. Return `merkleRootHex`, `treeDepth`, `leaves`, and `proofValid`.
    6. Ensure 100% deterministic SHA-256 calculation using Node `crypto`.
    7. Validate page number bounds.
    8. Test with 1-page, 3-page, and 8-page documents.
    9. Confirm TypeScript compilation.
  - **Subtask D5.3: Interactive Merkle-Tree Verifier Studio Modal (`data-testid="merkle-verifier-studio-modal"`)**
    1. Create `MerklePageVerifierModal` in `Phase10StudioModals.tsx` (`data-testid="merkle-verifier-studio-modal"`).
    2. Provide a target PDF selector (from `historyList` or active document) and a Page Number input to generate an inclusion proof.
    3. Add **"Compute Page Merkle Tree & Verify Proof"** button (`data-testid="merkle-verify-run-btn"`).
    4. Display the master `merkleRootHex`, `treeDepth`, and `proofValid` verification status in `font-mono tabular-nums`.
    5. Render the visual hierarchy of Page Leaf Hashes and the step-by-step Sibling Inclusion Proof path for the selected page.
    6. Add a **"Copy Merkle Proof JSON"** button for sharing verifiable page receipts.
    7. Wire into the Studio Tools menu and Command Palette.
    8. Maintain single-elevation 1px border styling.
    9. Verify interactive proof recalculation when switching target page numbers.

---

### Category E: 3 UI/UX & Workspace Layout Tasks + Dedicated Studio Settings Tab (with 3 New Setting Options)

#### Task E1: Interactive Split-Screen Synchronized Scroll & Minimap Navigator (`data-testid="studio-minimap-navigator"`)
- **Main Step 1**: Build a helper module in `src/lib/phase10WorkspaceHelpers.ts` that parses the active HTML/Markdown document into a proportional vertical minimap model (headings, tables, code blocks, SVG figures, and estimated `@page` break lines).
- **Main Step 2**: Render a toggleable, interactive vertical Minimap Navigator rail (`data-testid="studio-minimap-navigator"`) alongside the editor/preview split that highlights the current viewport window and jumps both the code editor and live preview iframe to any clicked vertical ratio (`0.0` to `1.0`).
- **Main Step 3**: Wire synchronized scroll ratio messages (`STUDIO_SCROLL_RATIO`) and page-break markers so users can visually navigate long multi-page documents at a glance.
  - **Subtask E1.1: Document Block & Page-Break Minimap Geometry Analyzer**
    1. Define `MinimapBlockItem` with `id`, `type` (`heading` | `paragraph` | `table` | `figure` | `page-break`), `label`, `lineNumber`, `offsetRatio` (0–1), and `heightRatio`.
    2. Implement `buildDocumentMinimapModel(content, mode, estimatedPages)` in `src/lib/phase10WorkspaceHelpers.ts`.
    3. Scan lines of HTML/Markdown to identify `<h1>`–`<h3>` headings, `<table>` blocks, `<svg>` / `<img>` figures, and explicit `.page-break` dividers.
    4. Compute normalized vertical `offsetRatio` (`lineIndex / totalLines`) for each structural block.
    5. Compute evenly spaced or explicit page-break horizontal indicator positions across the minimap height based on `estimatedPages`.
    6. Track `activeScrollRatio` (`0` to `1`) in `App.tsx` state.
    7. Provide a helper to convert a click `clientY` inside the minimap track into a clamped target ratio `[0, 1]` and target editor line number.
    8. Ensure fast memoized calculation (`useMemo`) so typing in the editor never lags.
    9. Export `buildDocumentMinimapModel` and `MinimapBlockItem` from `src/lib/phase10WorkspaceHelpers.ts`.
  - **Subtask E1.2: Interactive Minimap Rail Component & Synchronized Jump Handler**
    1. Add `showMinimapNavigator` state (default `true`) and `minimapScrollRatio` state in `src/App.tsx`.
    2. Render the vertical minimap rail (`data-testid="studio-minimap-navigator"`) between the editor pane and preview pane (or docked to the right edge of the editor pane).
    3. Render proportional horizontal bars for headings (indigo), tables (emerald), figures (sky), and prose lines (slate) inside the minimap track.
    4. Render dashed amber page-break markers (`P1`, `P2`, `P3`...) along the minimap track.
    5. Render a semi-transparent viewport slider window (`data-testid="minimap-viewport-slider"`) positioned at `top: ${minimapScrollRatio * 80}%`.
    6. Attach an `onClick` handler on the minimap track and block items that updates `minimapScrollRatio`, scrolls the code editor textarea/container, and posts `{ type: 'STUDIO_SCROLL_RATIO', ratio }` to the preview iframe.
    7. Add a compact toggle button (`data-testid="toggle-minimap-btn"`) in the editor toolbar / status bar to show or hide the minimap rail.
    8. Display a tooltip on hover showing the heading title and line number (`Ln <n>`).
    9. Maintain narrow 44px–52px width so it enhances navigation without crowding the 1440px desktop viewport.
  - **Subtask E1.3: Preview Scroll Feedback & Status Bar Integration**
    1. Listen for scroll ratio updates when clicking filmstrip thumbnails or minimap markers so both stay synchronized.
    2. Display current scroll percentage (`${Math.round(minimapScrollRatio * 100)}%`) in the minimap header in `font-mono tabular-nums`.
    3. Add a quick **"Jump to Top"** and **"Jump to Bottom"** micro-button at the top/bottom of the minimap rail.
    4. Ensure the minimap automatically hides when `isZenMode` or `presentation-theater` layout is active.
    5. Style with theme-aware CSS variables (`studio-surface`, `studio-border`) so it adapts to all 15 studio themes.
    6. Verify keyboard accessibility on minimap section jump buttons.
    7. Test clicking minimap heading markers on multi-page documents.
    8. Confirm zero layout shift when toggling the minimap rail.
    9. Verify TypeScript compilation.

#### Task E2: Floating Quick-Insert Command Bar & Variable Pill Autocomplete (`data-testid="quick-insert-autocomplete-bar"`)
- **Main Step 1**: Build an inline Quick-Insert Slash (`/`) & Variable (`{{`) Autocomplete catalog in `src/lib/phase10WorkspaceHelpers.ts` containing 12 instant snippets (Executive Callout, Page Break, Signature Block, 3-Column Grid, KaTeX Equation, QR Code Tag, Bates Footer, Risk Table, and template variables `{{client_name}}`, `{{invoice_date}}`, `{{document_ref}}`, `{{total_amount}}`).
- **Main Step 2**: Render a contextual Quick-Insert & Variable Autocomplete Bar (`data-testid="quick-insert-autocomplete-bar"`) in the editor workspace that activates when typing `/` or `{{` or clicking the **"Quick Insert (/)"** toolbar button, with live keyboard/search filtering.
- **Main Step 3**: Insert the selected snippet or `{{variable}}` directly at the active cursor position in the editor and immediately refresh the live preview.
  - **Subtask E2.1: Slash-Command & Template Variable Catalog Definition**
    1. Define `QuickInsertSnippetItem` with `id`, `trigger` (`slash` | `variable`), `label`, `category` (`Layout` | `Legal` | `STEM` | `Variable` | `Prepress`), `shortcutHint`, `description`, and `insertText`.
    2. Populate `QUICK_INSERT_CATALOG` in `src/lib/phase10WorkspaceHelpers.ts` with 8 rich HTML/Markdown structural blocks and 6 dynamic `{{variable}}` tokens (plus any custom `detectedVariables` from the current document).
    3. Implement `filterQuickInsertCatalog(query, triggerFilter, customVars)` to rank and filter items by label, category, or variable name.
    4. Detect when the user types `/` at the start of a line or `{{` in the editor, or when the user toggles `showQuickInsertBar`.
    5. Support filtering between `All`, `Slash Blocks (/)`, and `Template Variables ({{}})`.
    6. Ensure inserted HTML snippets use clean semantic classes without inline script injection.
    7. Provide Markdown-compatible equivalents when `inputMode === 'markdown'`.
    8. Export `QUICK_INSERT_CATALOG` and `filterQuickInsertCatalog` from `src/lib/phase10WorkspaceHelpers.ts`.
    9. Guarantee deterministic ordering and fast filtering.
  - **Subtask E2.2: Interactive Quick-Insert & Autocomplete Bar UI (`data-testid="quick-insert-autocomplete-bar"`)**
    1. Add `showQuickInsertBar`, `quickInsertQuery`, and `quickInsertCategory` states in `src/App.tsx`.
    2. Add a **"Quick Insert ( / · {{ )"** button (`data-testid="open-quick-insert-btn"`) in the editor header bar.
    3. Render the floating/docked autocomplete bar (`data-testid="quick-insert-autocomplete-bar"`) at the top of the editor canvas when active.
    4. Include a live search input (`data-testid="quick-insert-search-input"`), category filter buttons (`All`, `Blocks (/)`, `Variables ({{)`), and a grid/list of matching items.
    5. Wire each item button (`data-testid="quick-insert-item-<id>"`) to call `insertTextAtCursor(item.insertText)`, increment `previewKey`, and show a confirmation toast.
    6. Automatically detect `{{` typed at the end of the editor cursor or allow one-click insertion of any variable in `detectedVariables`.
    7. Support `Escape` key to dismiss the Quick-Insert bar cleanly.
    8. Style with single-elevation 1px borders and monospace shortcut hints.
    9. Verify smooth insertion in both `code` (HTML) and `markdown` modes.
  - **Subtask E2.3: Editor Cursor Integration & Live Variable Sync**
    1. Merge live `detectedVariables` from the document into the `Variables ({{)` tab of the Quick-Insert bar so custom user variables appear alongside built-in tokens.
    2. When a new `{{variable}}` is inserted from the bar, ensure `templateVariables` state initializes a default preview value for it automatically.
    3. Add keyboard navigation (`ArrowDown`, `ArrowUp`, `Enter`) inside the Quick-Insert search input to insert the top matching snippet rapidly.
    4. Ensure `userEditedDraftRef.current = true` is set upon snippet insertion so auto-save and version history track the edit.
    5. Add a quick trigger in the Command Palette (`Open Quick-Insert & Variable Bar`).
    6. Verify zero overlap with the main header bar.
    7. Test inserting a KaTeX equation block and a `{{client_name}}` variable token.
    8. Confirm immediate live preview hydration.
    9. Verify TypeScript compilation.

#### Task E3: Two New Precision Workspace Layouts (`contract-redline-bench` & `scientific-stem-workbench`, Total 14 Layouts)
- **Main Step 1**: Expand `WorkspaceLayoutMode` and `WORKSPACE_LAYOUT_MODES` in `src/lib/phase7WorkspaceHelpers.ts` from 12 to **14 layouts** by adding `contract-redline-bench` (`Contract & Clause Redline Bench`) and `scientific-stem-workbench` (`Scientific STEM & Formula Workbench`).
- **Main Step 2**: Build two dedicated right-hand contextual cockpit rails in `src/App.tsx`: `data-testid="contract-redline-rail"` (with quick triggers for Contract Clause Matrix, X.509 Digital Signature, Bates Numbering, and Redline Diff) and `data-testid="scientific-stem-rail"` (with quick triggers for Scientific Formula Sheet, Geospatial Map Grid, Table Extractor, and Merkle Page Verifier).
- **Main Step 3**: Wire layout switcher buttons, status bar indicators, and keyboard shortcuts so users can switch seamlessly across all 14 workspace layouts.
  - **Subtask E3.1: Layout Type & Metadata Expansion to 14 Modes**
    1. Update `WorkspaceLayoutMode` union type in `src/lib/phase7WorkspaceHelpers.ts` to include `'contract-redline-bench'` and `'scientific-stem-workbench'`.
    2. Add `{ id: 'contract-redline-bench', name: 'Contract Redline Bench', shortLabel: 'Contract', shortcut: 'Alt+[', description: 'Legal clause risk matrix, X.509 signing, and redline diff cockpit' }` to `WORKSPACE_LAYOUT_MODES`.
    3. Add `{ id: 'scientific-stem-workbench', name: 'Scientific STEM Workbench', shortLabel: 'STEM', shortcut: 'Alt+]', description: 'KaTeX equations, parametric plots, and geospatial grid workbench' }` to `WORKSPACE_LAYOUT_MODES`.
    4. Bind `Alt+[` to `contract-redline-bench` and `Alt+]` to `scientific-stem-workbench` in the global keyboard shortcut listener in `src/App.tsx`.
    5. Configure split ratios for both new layouts (`editorSplitPercent: 48`) so editor, preview, and the 256px right contextual rail fit comfortably in a 1440px viewport.
    6. Update layout count references in UI tooltips and Command Palette to reflect all 14 layouts.
    7. Ensure layout persistence in `localStorage` accepts the 2 new layout IDs.
    8. Verify `status-bar-layout` readout updates accurately when switching to either new layout.
    9. Export updated `WORKSPACE_LAYOUT_MODES` array (length = 14).
  - **Subtask E3.2: Contract Redline Bench Rail (`data-testid="contract-redline-rail"`)**
    1. Render `<aside data-testid="contract-redline-rail" ...>` in `src/App.tsx` when `workspaceLayout === 'contract-redline-bench'`.
    2. Display a live Legal & Provenance Readiness summary (`Active Clauses`, `X.509 Status`, `Merkle Root Ready`).
    3. Add button **"Contract Clause & Risk Matrix"** opening `setPhase10Modal('contract-clause-matrix')`.
    4. Add button **"X.509 Digital Signature & Inspect"** opening `setPhase10Modal('x509-signature')`.
    5. Add button **"Merkle-Tree Page Verifier"** opening `setPhase10Modal('merkle-verifier')`.
    6. Add button **"Bulk Regex Clause Replace"** opening `setPhase10Modal('bulk-regex-replace')`.
    7. Add button **"Redline Diff Inspector"** opening `setActiveStudioTool('redline-report')`.
    8. Include a 1-click **"Load Legal Deal Template"** button that switches to the Data-Room / Contract tab or loads a structured legal agreement into the editor.
    9. Style with clean 1px structural borders and `tabular-nums` metrics.
  - **Subtask E3.3: Scientific STEM Workbench Rail (`data-testid="scientific-stem-rail"`)**
    1. Render `<aside data-testid="scientific-stem-rail" ...>` in `src/App.tsx` when `workspaceLayout === 'scientific-stem-workbench'`.
    2. Display a live STEM & Cartographic summary (`Equations`, `SVG Plots`, `Coordinate Datum: WGS84`).
    3. Add button **"Scientific Formula & Plot Compiler"** opening `setPhase10Modal('scientific-formula')`.
    4. Add button **"Geospatial Map Scale & Grid"** opening `setPhase10Modal('geospatial-map-grid')`.
    5. Add button **"Multilingual / CJK Typesetter"** opening `setPhase10Modal('multilingual-typesetter')`.
    6. Add button **"PDF Table-to-CSV/JSON Extractor"** opening `setPhase10Modal('table-extractor')`.
    7. Add button **"Print ICC Gamut Analyzer"** opening `setPhase10Modal('icc-gamut-analyzer')`.
    8. Include a 1-click **"Insert KaTeX Theorem Block"** button that inserts a formatted theorem & equation block directly into the active editor.
    9. Verify both new rails render cleanly without horizontal overflow.

#### Task E4: Dedicated Studio Settings Tab (`data-testid="studio-settings-tab"`) with 3 New Persistent Setting Options
- **Main Step 1**: Define the `StudioPhase10Settings` data model, defaults, `localStorage` persistence (`html2pdf_studio_settings_v10`), and backend synchronization endpoint (`GET / POST /api/studio-settings`) covering the 3 approved setting groups: **Setting Option 1 (Deterministic Render Engine Profile)**, **Setting Option 2 (Autonomous Agent Governance Policy)**, and **Setting Option 3 (Fedora Linux Sandbox & Storage Policy)**.
- **Main Step 2**: Add a dedicated **"Settings"** tab button (`data-testid="studio-settings-tab-btn"`) in the primary workspace navigation bar that opens the full-featured **Studio Settings Tab Panel** (`data-testid="studio-settings-tab"`) with interactive controls for all 3 setting options.
- **Main Step 3**: Connect the 3 setting options directly to the live studio conversion options, AI agent governance runtime, and Fedora Linux sandbox subsystem so changing any setting produces immediate, verifiable application behavior.
  - **Subtask E4.1: `StudioPhase10Settings` Data Schema & Backend Sync API (`/api/studio-settings`)**
    1. Define `StudioPhase10Settings` interface in `src/lib/phase10WorkspaceHelpers.ts` (and mirror on backend) containing:
       - **Option 1 (`renderEngineProfile`)**: `defaultDpi` (`150` | `300` | `600`), `waitStrategy` (`networkidle0` | `networkidle2` | `domcontentloaded`), `fontHinting` (`full-prepress` | `slight` | `none`), `pdfStandardDefault` (`PDF/X-4` | `PDF/A-3u` | `PDF/UA-2` | `Standard`).
       - **Option 2 (`agentGovernancePolicy`)**: `autoCoercionLevel` (`strict-reject` | `safe-coerce` | `aggressive-repair`), `defaultTokenBudgetCap` (`2000` | `4000` | `8000` | `16000`), `autoSignReceipts` (boolean), `semanticCacheDefault` (boolean).
       - **Option 3 (`fedoraSandboxPolicy`)**: `autoBtrfsReflinkSnapshots` (boolean), `ssrfLoopbackStrictMode` (boolean), `outputRetentionQuotaMb` (`250` | `500` | `1000` | `2500`), `defaultTunedProfile` (`throughput-performance` | `latency-performance` | `balanced`).
    2. Implement `loadStudioPhase10Settings()` and `saveStudioPhase10Settings(settings)` in `src/lib/phase10WorkspaceHelpers.ts`.
    3. Mount `GET /api/studio-settings` and `POST /api/studio-settings` in `server.ts` to store and return the active server-side settings profile.
    4. When `POST /api/studio-settings` is called, automatically sync `fedoraSandboxPolicy.ssrfLoopbackStrictMode` to the Fedora `nftables` sandbox (`strict-loopback-only` vs `standard-egress-filter`) and `defaultTunedProfile` to `switchFedoraTunedProfile`.
    5. Sync `outputRetentionQuotaMb` with the disk storage quota manager.
    6. Sync `agentGovernancePolicy` defaults with the backend agent governance state.
    7. Provide a **"Reset Settings to Factory Defaults"** handler that restores `DEFAULT_STUDIO_PHASE10_SETTINGS`.
    8. Export all types and helpers cleanly.
    9. Verify JSON round-trip persistence.
  - **Subtask E4.2: Primary Workspace Settings Tab Button & Interactive Settings View (`data-testid="studio-settings-tab"`)**
    1. Add a **"Settings"** tab button (`data-testid="studio-settings-tab-btn"`) in the primary workspace mode/tab bar in `src/App.tsx` (alongside Code, Markdown, Slides, Upload, URL, or in the primary workspace header bar).
    2. When `showStudioSettingsTab` is active (or toggled via `studio-settings-tab-btn`), render the comprehensive **Studio Settings Tab** container (`data-testid="studio-settings-tab"`).
    3. Render **Setting Option 1 Card (`data-testid="settings-option-render-engine"`)**: Interactive selectors for Default Render DPI (`150 DPI Draft`, `300 DPI Commercial`, `600 DPI Archival`), Chromium Wait Strategy (`networkidle0`, `networkidle2`, `domcontentloaded`), Font Hinting Mode (`full-prepress`, `slight`, `none`), and Default PDF Standard (`PDF/X-4`, `PDF/A-3u`, `PDF/UA-2`, `Standard`).
    4. Render **Setting Option 2 Card (`data-testid="settings-option-agent-governance"`)**: Interactive selectors for Schema Auto-Coercion Level (`Strict Reject`, `Safe Coerce`, `Aggressive Grammar Repair`), Default Token Budget Cap (`2,000` to `16,000` tokens), Cryptographic Receipt Auto-Signing toggle, and Semantic SimHash Cache toggle.
    5. Render **Setting Option 3 Card (`data-testid="settings-option-fedora-sandbox"`)**: Interactive toggles for Auto-Btrfs Reflink Scratchpad Snapshots, SSRF Loopback Strict Firewall (`nftables`), Output Retention Quota (`250 MB` to `2,500 MB`), and Default `tuned-adm` Kernel Profile.
    6. Add a **"Save & Sync Studio Settings"** primary button (`data-testid="save-studio-settings-btn"`) and **"Reset to Defaults"** button (`data-testid="reset-studio-settings-btn"`).
    7. Display a live JSON / CLI Policy Summary preview at the bottom of the Settings tab showing the active configuration state.
    8. Maintain a clean 3-column grid layout on desktop viewports with 1px structural borders and `tabular-nums` readouts.
    9. Allow closing or switching back to the active editor/preview canvas with one click.
  - **Subtask E4.3: Live Runtime Binding of All 3 Setting Options**
    1. When the user saves or updates **Option 1 (Render Engine Profile)**, immediately sync `defaultDpi` and `pdfStandardDefault` into the active studio `options` state and re-hydrate the preview.
    2. When the user updates **Option 2 (Agent Governance Policy)**, sync `defaultTokenBudgetCap` and `autoSignReceipts` to `/api/studio-settings` so the Agent Governance modal reflects the updated policy.
    3. When the user updates **Option 3 (Fedora Sandbox Policy)**, sync `ssrfLoopbackStrictMode` and `defaultTunedProfile` to `/api/studio-settings` and refresh the Fedora telemetry state.
    4. Display the active DPI and PDF Standard from Studio Settings in the bottom `studio-status-bar`.
    5. Add `"Open Studio Settings Tab"` to the Command Palette (`Ctrl+K`) and keyboard shortcuts (`Alt+S`).
    6. Emit a non-blocking action toast (`"Synced Render Engine, Agent Governance & Fedora Sandbox policies"`) whenever settings are saved.
    7. Ensure all setting controls have explicit `data-testid` attributes for automated verification.
    8. Verify dark and light theme contrast across all 3 setting cards.
    9. Run full `compile_applet` and `lint_applet` verification to confirm zero TypeScript or ESLint errors across the entire 151-tool application.

---

## 6. MCP Tool Catalog Expansion Summary (127 -> 151 Tools)

| # | Tool Name | Category | Description |
| :--- | :--- | :--- | :--- |
| 128 | `sign_inspect_x509_pdf` | Core PDF (A1) | Cryptographic X.509 digital signature stamping & tamper inspection |
| 129 | `compile_contract_clause_matrix_pdf` | Core PDF (A2) | Modular legal contract clause assembly & executive risk matrix |
| 130 | `compile_scientific_formula_sheet_pdf` | Core PDF (A3) | Multi-column STEM formula sheet, constants & SVG coordinate plots |
| 131 | `package_pdfa3_efiling_hybrid_pdf` | Core PDF (A4) | PDF/A-3u archival container with embedded UBL XML & JSON payloads |
| 132 | `typeset_bidirectional_multilingual_pdf` | Core PDF (A5) | Mixed LTR/RTL (Arabic/Hebrew) & CJK vertical/ruby typesetting |
| 133 | `impose_presentation_speaker_handout_pdf` | Core PDF (A6) | 2-up / 3-up / 4-up slide handout imposition with ruled note grids |
| 134 | `stamp_geospatial_map_grid_pdf` | Core PDF (A7) | Cartographic UTM/Lat-Lon graticules, north arrow & scale bar |
| 135 | `inspect_fedora_resolved_dns` | Fedora 41 (B1) | `systemd-resolved` Split-DNS cache telemetry & offline asset pinning |
| 136 | `manage_fedora_podman_quadlet` | Fedora 41 (B2) | Rootless Podman userns inspector & systemd Quadlet `.container` generator |
| 137 | `inspect_fedora_tpm2_attestation` | Fedora 41 (B3) | TPM 2.0 PCR bank inspector & HMAC hardware quote generator |
| 138 | `inspect_fedora_chrony_nts` | Fedora 41 (B4) | `chronyd` Network Time Security stratum & microsecond skew monitor |
| 139 | `manage_fedora_nftables_sandbox` | Fedora 41 (B5) | `nftables` zero-trust loopback firewall & SSRF metadata blocker |
| 140 | `profile_fedora_ebpf_render` | Fedora 41 (B6) | `perf` / eBPF render latency histogram & SVG flamegraph profiler |
| 141 | `stream_fedora_journald_audit` | Fedora 41 (B7) | Structured `journalctl` JSON audit streamer & `logrotate` zstd manager |
| 142 | `enforce_agent_json_grammar` | AI Agent (C1) | JSON-Schema strict grammar enforcer & malformed LLM JSON repairer |
| 143 | `critique_pdf_page_layout_vision` | AI Agent (C2) | Multi-modal bounding-box layout density critic & auto-CSS patcher |
| 144 | `manage_agent_style_memory` | AI Agent (C3) | Episodic brand style preference vector store (`store` / `recall`) |
| 145 | `subscribe_agent_sse_progress` | AI Agent (C4) | Multiplexed 6-stage SSE progress emitter & milestone snapshot API |
| 146 | `estimate_agent_compute_footprint` | AI Agent (C5) | CPU/RAM energy, token USD cost & carbon `mgCO2e` footprint calculator |
| 147 | `bulk_regex_replace_document` | Dual Tool (D1) | Multi-rule Regex & selector bulk find-and-replace studio |
| 148 | `extract_pdf_tables_structured` | Dual Tool (D2) | Tabular data extractor to CSV, JSON records, Markdown & column stats |
| 149 | `remediate_document_accessibility_tags` | Dual Tool (D3) | Automated WCAG 2.2 AA & PDF/UA-2 alt-text, ARIA & table `<th scope>` fixer |
| 150 | `analyze_icc_gamut_warnings` | Dual Tool (D4) | Prepress CIE LAB $\Delta E$ gamut warning analyzer & CMYK-safe hex replacer |
| 151 | `verify_pdf_merkle_page_tree` | Dual Tool (D5) | Per-page SHA-256 Merkle tree builder & single-page inclusion proof verifier |
