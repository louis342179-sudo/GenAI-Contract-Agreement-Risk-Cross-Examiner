# ClauseShield India

**ClauseShield India** is an informational contract cross-examiner for Indian rental leases, internships, and employment bonds. It masks sensitive personal details locally in the browser, computes worst-case rupee exposure and risk thresholds deterministically in TypeScript, surfaces Indian statutory context, and generates polite English and Hindi renegotiation counter-proposals.

> **Disclaimer:** Informational Risk Audit Only — Not Formal Legal Advice. AI-extracted parameters are marked **AI Estimate — For Guidance Only** and can be verified or edited directly in the workspace.

## Problem Alignment

Students, interns, freshers, and renters in India routinely face opaque contracts containing 10-month security deposits, unregistered >12-month leases, ₹2,00,000 training bonds, post-exit non-competes, and Hinglish salary-withholding clauses. ClauseShield India puts plain-language risk cross-examination, live rupee negotiation modeling, and bilingual counter-proposals into a single 3-zone workspace.

## Architecture

- **Pure Deterministic Core (`src/logic/`)**:
  - `piiMasker.ts`: Browser-local Indian PII redaction for Emails, PAN cards, 12-digit Aadhaar numbers, `+91` / 10-digit Indian mobile numbers, and UPI IDs—preserving rupee amounts like `₹2,00,000`.
  - `exposureCalculator.ts`: Pure TypeScript calculations for worst-case exposure, negotiated What-If savings, deterministic `0–100` risk scoring, and the `>= 85` High-Risk Alert threshold.
  - `statutoryRules.ts`: Deterministic mapper for Indian statutory context (Indian Contract Act Sec 27 & Sec 74, Code on Wages 2019, Model Tenancy Act 2021, Registration Act 1908 Sec 17(1)(d)).
  - `auditCache.ts`: Deterministic client-side SHA-256 memoization (`sessionStorage` + in-memory cache) so identical masked contract audits return instantaneously across serverless cold starts.
- **Server-Side AI Handler (`api/audit.ts`, `api/health.ts` & `server.ts`)**:
  - Uses `@google/genai` (`gemini-3.5-flash-lite` with automatic 404 fallback) exclusively on the server side via `process.env.GEMINI_API_KEY`.
  - Enforces Gemini structured JSON (`responseSchema` with strict `enum` constraints) + Zod validation (`AuditAIResponseSchema`).
  - Includes `Cache-Control: private, no-store` on `/api/audit`, per-IP rate limiting, bounded `1.5s` retry on HTTP 429/503, and a visible `"Live Gemini Key Missing — Demo Fallback Active"` warning banner when `GEMINI_API_KEY` is absent.
- **3-Zone Workspace (`src/components/`)**:
  - `InputWorkspace.tsx`: 3 one-click sample presets, text input, optional cropped clause photo upload (<= 2 MB), and live Zero-Leak Privacy Shield payload inspector.
  - `ExposureCenter.tsx`: Risk Score readout, `>= 85` alert banner, interactive inline SVG stacked bar comparison chart, live What-If negotiation sliders, and manual AI parameter verification controls.
  - `AuditActionPanel.tsx`: Bilingual EN/HI summaries and counter-proposals, statutory context, interactive checklist, collapsible "How AI Decided & Safety Check" panel, WhatsApp copy/share, `.txt` download, and print/PDF export.

## Security Safeguards

- `GEMINI_API_KEY` is read strictly on the server inside `api/audit.ts` / `api/health.ts` and never exposed to `src/` or `VITE_` variables.
- Personal identifiers (`PHONE`, `PAN`, `AADHAAR`, `UPI`, `EMAIL`) are masked in the browser before `/api/audit` is called.
- Contract text sent to Gemini is wrapped inside `<untrusted_input>...</untrusted_input>` with prompt-injection resistance instructions.
- React `ErrorBoundary` wraps each workspace zone so an isolated UI error never blanks the entire page.

## Testing

Run the offline Vitest suite (`vitest.config.ts`, `src/logic/*.test.ts`, and `src/tests/*.test.{ts,tsx}` — requires zero API keys):

```bash
npm test
```

GitHub Actions CI (`.github/workflows/test.yml`) runs `npm install`, `npm run lint`, `npm test`, and `npm run build` on every push and pull request.

## Local Development & Vercel Deployment

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env` (optional—app runs with a `"Live Gemini Key Missing — Demo Fallback Active"` banner without a key):
   ```env
   GEMINI_API_KEY=your_key_here
   ```
3. Start development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Deploy to Vercel:
   - Push repository to GitHub and import into Vercel.
   - Add `GEMINI_API_KEY` in Vercel Project Settings → Environment Variables.
   - `vercel.json` uses a negative-lookahead SPA rewrite (`/((?!api/).*)`) so `/api/audit` and `/api/health` route directly to serverless functions without colliding with `/index.html`.
