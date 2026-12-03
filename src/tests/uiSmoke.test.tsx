import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import App from '../App.tsx';
import { AuditActionPanel } from '../components/AuditActionPanel.tsx';
import { ExposureCenter } from '../components/ExposureCenter.tsx';
import { HeaderBar } from '../components/HeaderBar.tsx';
import { PRESET_CONTRACTS } from '../data/presets.ts';
import { calculateExposureAndRisk } from '../logic/exposureCalculator.ts';
import { maskIndianPii } from '../logic/piiMasker.ts';
import { evaluateStatutoryRules } from '../logic/statutoryRules.ts';

describe('UI Component Render Smoke Tests', () => {
  it('renders App root with 3-zone workspace, presets, and zero missing-key alarm before health check', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('ClauseShield India');
    expect(html).toContain('1. Contract Input &amp; Local Privacy Shield');
    expect(html).toContain('2. Rupee Exposure &amp; What-If Simulator');
    expect(html).toContain('3. Audit Findings, Action Plan &amp; Export');
    expect(html).toContain('1. Bengaluru Lease Trap');
    expect(html).toContain('2. Hinglish IT Bond');
    expect(html).toContain('3. Safe Paid Internship');
    expect(html).not.toContain('Live Gemini Key Missing');
  });

  it('renders HeaderBar cleanly in Hindi without whitespace-nowrap clipping on h1', () => {
    const html = renderToStaticMarkup(
      <HeaderBar
        language="hi"
        onLanguageChange={() => {}}
        meta={{
          mode: 'live',
          latencyMs: 210,
          cacheStatus: 'MISS',
          modelUsed: 'gemini-3.5-flash-lite',
        }}
      />
    );
    expect(html).toContain('क्लॉज़शील्ड इंडिया (ClauseShield)');
    expect(html).toContain('leading-tight');
    expect(html).not.toContain('<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap"');
  });

  it('adapts ExposureCenter sliders dynamically: hides Bond Cap on rental leases and expands max exit month for 24-mo bonds', () => {
    const leasePreset = PRESET_CONTRACTS[0];
    const leaseExposure = calculateExposureAndRisk(
      leasePreset.fallbackAudit.contractType,
      leasePreset.fallbackAudit.aiEstimateParams,
      leasePreset.defaultSliders
    );

    const leaseHtml = renderToStaticMarkup(
      <ExposureCenter
        language="en"
        contractType={leasePreset.fallbackAudit.contractType}
        params={leasePreset.fallbackAudit.aiEstimateParams}
        sliders={leasePreset.defaultSliders}
        exposure={leaseExposure}
        onChangeSliders={() => {}}
        onResetSliders={() => {}}
        onChangeParams={() => {}}
      />
    );
    expect(leaseHtml).not.toContain('Target Bond Cap (₹)');
    expect(leaseHtml).toContain('max="14"');

    const bondPreset = PRESET_CONTRACTS[1];
    const bondExposure = calculateExposureAndRisk(
      bondPreset.fallbackAudit.contractType,
      bondPreset.fallbackAudit.aiEstimateParams,
      bondPreset.defaultSliders
    );

    const bondHtml = renderToStaticMarkup(
      <ExposureCenter
        language="en"
        contractType={bondPreset.fallbackAudit.contractType}
        params={bondPreset.fallbackAudit.aiEstimateParams}
        sliders={bondPreset.defaultSliders}
        exposure={bondExposure}
        onChangeSliders={() => {}}
        onResetSliders={() => {}}
        onChangeParams={() => {}}
      />
    );
    expect(bondHtml).toContain('Target Bond Cap (₹)');
    expect(bondHtml).toContain('max="24"');
    expect(bondHtml).toContain('CRITICAL RISK (≥ 85)');
  });

  it('renders AuditActionPanel in Hindi with statutory cards and WhatsApp export controls', () => {
    const bondPreset = PRESET_CONTRACTS[1];
    const exposure = calculateExposureAndRisk(
      bondPreset.fallbackAudit.contractType,
      bondPreset.fallbackAudit.aiEstimateParams,
      bondPreset.defaultSliders
    );
    const statutoryRules = evaluateStatutoryRules(
      bondPreset.fallbackAudit.contractType,
      bondPreset.fallbackAudit.aiEstimateParams
    );
    const maskingResult = maskIndianPii(bondPreset.rawText);

    const html = renderToStaticMarkup(
      <AuditActionPanel
        language="hi"
        audit={bondPreset.fallbackAudit}
        meta={{
          mode: 'offline_fallback',
          latencyMs: 1,
          cacheStatus: 'LOCAL',
          modelUsed: 'Deterministic Local Engine',
        }}
        exposure={exposure}
        statutoryRules={statutoryRules}
        sliders={bondPreset.defaultSliders}
        maskingResult={maskingResult}
      />
    );
    expect(html).toContain('भारतीय संविदा अधिनियम, 1872 (धारा 27)');
    expect(html).toContain('AI अनुमान — केवल मार्गदर्शन के लिए');
    expect(html).toContain('व्हाट्सएप संदेश कॉपी करें');
    expect(html).toContain('0% AI · स्थानीय नियम');
    expect(html).toContain('वेतन संहिता, 2019');
  });

  it('renders clean empty state placeholders in ExposureCenter and AuditActionPanel when isEmpty is true', () => {
    const preset = PRESET_CONTRACTS[0];
    const exposure = calculateExposureAndRisk(
      preset.fallbackAudit.contractType,
      preset.fallbackAudit.aiEstimateParams,
      preset.defaultSliders
    );

    const emptyCenter = renderToStaticMarkup(
      <ExposureCenter
        language="en"
        contractType={preset.fallbackAudit.contractType}
        params={preset.fallbackAudit.aiEstimateParams}
        sliders={preset.defaultSliders}
        exposure={exposure}
        onChangeSliders={() => {}}
        onResetSliders={() => {}}
        onChangeParams={() => {}}
        isEmpty
      />
    );
    expect(emptyCenter).toContain('No contract loaded for simulation');

    const emptyPanel = renderToStaticMarkup(
      <AuditActionPanel
        language="en"
        audit={preset.fallbackAudit}
        meta={{
          mode: 'offline_fallback',
          latencyMs: 1,
          cacheStatus: 'LOCAL',
          modelUsed: 'Deterministic Local Engine',
        }}
        exposure={exposure}
        statutoryRules={[]}
        sliders={preset.defaultSliders}
        maskingResult={maskIndianPii('')}
        isEmpty
      />
    );
    expect(emptyPanel).toContain('Ready for audit findings');
  });
});
