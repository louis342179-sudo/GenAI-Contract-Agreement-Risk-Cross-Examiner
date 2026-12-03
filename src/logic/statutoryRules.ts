import type { ContractNumbers, ContractType, StatutoryRuleCard } from '../types/contract.ts';

export const STATUTORY_RULE_CATALOG: Record<
  StatutoryRuleCard['ruleId'],
  StatutoryRuleCard
> = {
  SEC_27_ICA: {
    ruleId: 'SEC_27_ICA',
    actNameEn: 'Indian Contract Act, 1872 (Section 27)',
    actNameHi: 'भारतीय संविदा अधिनियम, 1872 (धारा 27)',
    summaryEn:
      'Post-termination non-compete restraints on a lawful profession, trade, or business are generally void in India.',
    summaryHi:
      'नौकरी या अनुबंध समाप्त होने के बाद किसी वैध पेशे या काम पर रोक लगाने वाली शर्तें भारत में सामान्यतः अमान्य (void) मानी जाती हैं।',
  },
  SEC_74_ICA: {
    ruleId: 'SEC_74_ICA',
    actNameEn: 'Indian Contract Act, 1872 (Section 74)',
    actNameHi: 'भारतीय संविदा अधिनियम, 1872 (धारा 74)',
    summaryEn:
      'Fixed bond penalties are not automatically recoverable; only reasonable compensation up to the named sum for actual proven loss is permitted.',
    summaryHi:
      'तय की गई बॉन्ड पेनल्टी अपने-आप वसूल नहीं की जा सकती; केवल वास्तविक साबित नुकसान के लिए उचित मुआवजा ही मांगा जा सकता है।',
  },
  CODE_ON_WAGES_2019: {
    ruleId: 'CODE_ON_WAGES_2019',
    actNameEn: 'Code on Wages, 2019',
    actNameHi: 'वेतन संहिता, 2019 (Code on Wages)',
    summaryEn:
      'Restricts employer deductions or withholding of earned wages strictly to statutorily permitted categories.',
    summaryHi:
      'कमाई गई सैलरी या स्टाइपेंड को रोकने या मनमानी कटौती करने पर रोक लगाता है; केवल कानून द्वारा मान्य कटौतियां ही की जा सकती हैं।',
  },
  MODEL_TENANCY_2021: {
    ruleId: 'MODEL_TENANCY_2021',
    actNameEn: 'Model Tenancy Act, 2021',
    actNameHi: 'मॉडल टेनेंसी एक्ट, 2021',
    summaryEn:
      "Recommends capping residential security deposits at 2 months' rent and limiting exit deductions to actual documented repairs beyond normal wear-and-tear (subject to state-level adoption and state rent laws).",
    summaryHi:
      'आवासीय किराये में सिक्योरिटी डिपॉजिट को अधिकतम 2 महीने के किराये तक सीमित रखने और निकासी कटौती को सामान्य टूट-फूट छोड़कर केवल वास्तविक मरम्मत खर्च तक रखने की सिफारिश करता है (राज्य कानूनों के अधीन)।',
  },
  REG_ACT_SEC_17: {
    ruleId: 'REG_ACT_SEC_17',
    actNameEn: 'Registration Act, 1908 (Section 17(1)(d))',
    actNameHi: 'रजिस्ट्रेशन एक्ट, 1908 (धारा 17(1)(d))',
    summaryEn:
      'Leases exceeding 1 year require compulsory registration (and some states require registration even for shorter residential leases).',
    summaryHi:
      '1 वर्ष से अधिक अवधि के किराया अनुबंध का पंजीकरण (रजिस्ट्रेशन) अनिवार्य है; बिना रजिस्ट्रेशन के कानूनी प्रमाण कमजोर पड़ता है।',
  },
};

export function evaluateStatutoryRules(
  contractType: ContractType,
  params: ContractNumbers
): StatutoryRuleCard[] {
  const triggered: StatutoryRuleCard[] = [];

  if (params.hasPostExitNonCompete) {
    triggered.push(STATUTORY_RULE_CATALOG.SEC_27_ICA);
  }
  if (params.bondPenaltyINR > 0) {
    triggered.push(STATUTORY_RULE_CATALOG.SEC_74_ICA);
  }
  if (
    params.hasWageWithholding ||
    (contractType !== 'rental_lease' && params.arbitraryDeductionINR > 0)
  ) {
    triggered.push(STATUTORY_RULE_CATALOG.CODE_ON_WAGES_2019);
  }
  if (
    contractType === 'rental_lease' &&
    (params.depositMonths > 2 || params.arbitraryDeductionINR > 0)
  ) {
    triggered.push(STATUTORY_RULE_CATALOG.MODEL_TENANCY_2021);
  }
  if (contractType === 'rental_lease' && params.leaseTermMonths > 12 && !params.isRegistered) {
    triggered.push(STATUTORY_RULE_CATALOG.REG_ACT_SEC_17);
  }

  return triggered;
}
