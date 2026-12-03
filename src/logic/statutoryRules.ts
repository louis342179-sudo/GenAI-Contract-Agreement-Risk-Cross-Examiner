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
    actNameEn: 'Code on Wages, 2019 (Section 17(2) & Deductions)',
    actNameHi: 'वेतन संहिता, 2019 (धारा 17(2) एवं कटौती नियम)',
    summaryEn:
      'Restricts employer wage deductions strictly to permitted categories. Under Section 17(2) (effective Nov 21, 2025), earned wages upon resignation or termination must be settled within 2 working days.',
    summaryHi:
      'कमाई गई सैलरी या स्टाइपेंड से मनमानी कटौती पर रोक लगाता है। धारा 17(2) (21 नवंबर 2025 से प्रभावी) के तहत इस्तीफे या समाप्ति पर बकाया वेतन का निपटान 2 कार्यदिवसों के भीतर होना अनिवार्य है।',
  },
  MODEL_TENANCY_2021: {
    ruleId: 'MODEL_TENANCY_2021',
    actNameEn: 'Model Tenancy Act, 2021 (Central Benchmark)',
    actNameHi: 'मॉडल टेनेंसी एक्ट, 2021 (केंद्रीय मानक)',
    summaryEn:
      "Sets a 2-month residential security deposit benchmark and restricts exit deductions beyond normal wear-and-tear, subject to state enactment (for example, Karnataka has not enacted a 2-month cap).",
    summaryHi:
      'आवासीय किराये में 2 महीने के सिक्योरिटी डिपॉजिट और सामान्य टूट-फूट छोड़कर केवल वास्तविक मरम्मत कटौती का केंद्रीय मानक सुझाता है; यह राज्य स्तर पर लागू होने के अधीन है (जैसे कर्नाटक में 2-माह सीमा कानूनन लागू नहीं है)।',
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
