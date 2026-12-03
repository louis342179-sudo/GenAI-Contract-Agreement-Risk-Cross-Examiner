import type { ContractNumbers, ContractType } from '../types/contract.ts';

export interface MissingProtectionItem {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  severity: 'high' | 'medium';
}

export function evaluateMissingProtections(
  contractType: ContractType,
  maskedText: string,
  params: ContractNumbers
): MissingProtectionItem[] {
  const lower = maskedText.toLowerCase();
  const items: MissingProtectionItem[] = [];

  if (contractType === 'rental_lease') {
    // 1. Missing explicit deposit refund timeline (e.g. 15-30 days near deposit refund/return)
    const hasRefundTimeline =
      /deposit[^.\n]{0,80}(?:refund|return|repay|repaid|handover)[^.\n]{0,60}(?:days|week|month|hours)|(?:refund|return|repay|repaid|handover)[^.\n]{0,60}deposit[^.\n]{0,60}(?:days|week|month|hours)/i.test(
        maskedText
      ) ||
      /security\s+deposit[^.\n]{0,80}(?:within\s+\d+|return|refund)/i.test(maskedText);

    if (!hasRefundTimeline) {
      items.push({
        id: 'missing-deposit-timeline',
        titleEn: 'Missing Deposit Refund Timeline (15–30 Days)',
        titleHi: 'डिपॉजिट वापसी की समयसीमा गायब (15–30 दिन)',
        descriptionEn:
          'No clear deadline for refunding the security deposit upon key handover. Standard practice mandates refund within 15–30 days.',
        descriptionHi:
          'चाबी सौंपने पर सिक्योरिटी डिपॉजिट वापस करने की कोई निश्चित समयसीमा नहीं दी गई है।',
        severity: 'high',
      });
    }

    // 2. Missing normal wear-and-tear exemption
    const hasWearAndTear =
      lower.includes('wear') ||
      lower.includes('tear') ||
      lower.includes('fair wear') ||
      lower.includes('normal usage');
    if (!hasWearAndTear) {
      items.push({
        id: 'missing-wear-tear',
        titleEn: 'Missing Normal Wear-and-Tear Exemption',
        titleHi: 'सामान्य टूट-फूट छूट का अभाव',
        descriptionEn:
          'Agreement lacks protection against deductions for ordinary residential wear-and-tear over time.',
        descriptionHi:
          'समय के साथ घर की सामान्य टूट-फूट या घिसाव पर कटौती से सुरक्षा का जिक्र नहीं है।',
        severity: 'medium',
      });
    }

    // 3. Missing mutual exit/notice parity when lock-in > 0
    if (params.lockInMonths > 0) {
      const hasMutualExit =
        lower.includes('mutual') ||
        lower.includes('either party') ||
        lower.includes('both parties') ||
        lower.includes('tenant may terminate');
      if (!hasMutualExit) {
        items.push({
          id: 'missing-mutual-notice',
          titleEn: 'Missing Mutual Exit & Notice Parity',
          titleHi: 'पारस्परिक एग्जिट और नोटिस समानता का अभाव',
          descriptionEn:
            'Lock-in clause is heavily unilateral without a provision for early exit upon tenant relocation or employment transfer.',
          descriptionHi:
            'लॉक-इन क्लॉज़ केवल एकतरफा है और ट्रांसफर या आपात स्थिति में बाहर निकलने का प्रावधान नहीं है।',
          severity: 'high',
        });
      }
    }
  } else {
    // Employment bond / Internship
    // 1. Missing 2-working-day exit wage settlement (Code on Wages 2019 Sec 17(2))
    const hasWageSettlement =
      lower.includes('2 working days') ||
      lower.includes('two working days') ||
      lower.includes('two days') ||
      lower.includes('48 hours') ||
      lower.includes('fnf') ||
      lower.includes('full and final settlement');
    if (!hasWageSettlement) {
      items.push({
        id: 'missing-wage-settlement-timeline',
        titleEn: 'Missing 2-Working-Day Wage Settlement (Code on Wages Sec 17(2))',
        titleHi: '2 कार्यदिवस में वेतन भुगतान का अभाव (वेतन संहिता धारा 17(2))',
        descriptionEn:
          'Fails to guarantee full and final wage settlement within 2 working days of resignation/termination as mandated under Section 17(2) of the Code on Wages, 2019.',
        descriptionHi:
          'वेतन संहिता 2019 की धारा 17(2) के तहत नौकरी छोड़ने के 2 कार्यदिवस के भीतर फुल एंड फाइनल भुगतान की गारंटी गायब है।',
        severity: 'high',
      });
    }

    // 2. Missing unconditional relieving & experience letter release
    const hasRelievingLetter =
      lower.includes('relieving') ||
      lower.includes('experience letter') ||
      lower.includes('service certificate');
    if (!hasRelievingLetter) {
      items.push({
        id: 'missing-relieving-release',
        titleEn: 'Missing Unconditional Relieving & Experience Letter Release',
        titleHi: 'बिना शर्त रिलीविंग और अनुभव प्रमाण पत्र जारी करने का अभाव',
        descriptionEn:
          'Does not explicitly bind the employer to issue relieving and experience letters promptly upon exit regardless of pending clearance disputes.',
        descriptionHi:
          'विवाद होने पर भी तुरंत रिलीविंग और अनुभव प्रमाण पत्र देने की कंपनी की बाध्यता का जिक्र नहीं है।',
        severity: 'medium',
      });
    }

    // 3. Missing pro-rata step-down schedule when bondPenaltyINR > 0
    if (params.bondPenaltyINR > 0) {
      const hasProRata =
        lower.includes('pro-rata') ||
        lower.includes('prorata') ||
        lower.includes('proportion') ||
        lower.includes('reducing') ||
        lower.includes('sliding') ||
        lower.includes('depreciation');
      if (!hasProRata) {
        items.push({
          id: 'missing-prorata-bond',
          titleEn: 'Missing Pro-Rata Bond Depreciation Schedule',
          titleHi: 'आनुपातिक बॉन्ड कम होने की अनुसूची का अभाव',
          descriptionEn:
            'Bond penalty remains a flat full amount even if exit occurs in the final months of the bond term, violating Section 74 reasonableness.',
          descriptionHi:
            'बॉन्ड के आखिरी महीनों में छोड़ने पर भी पूरी पेनल्टी वसूलने का प्रावधान है, जो धारा 74 के विपरीत है।',
          severity: 'high',
        });
      }
    }
  }

  return items;
}
