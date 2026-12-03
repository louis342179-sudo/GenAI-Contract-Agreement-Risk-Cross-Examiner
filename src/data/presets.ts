import type { AuditAIResponse, PresetContract } from '../types/contract.ts';

export const PRESET_CONTRACTS: PresetContract[] = [
  {
    id: 'preset_1_lease',
    shortLabel: '1. Bengaluru Lease Trap',
    shortLabelHi: '1. बेंगलुरु किराया अनुबंध',
    title: 'Bengaluru 14-Month Flat Lease',
    titleHi: 'बेंगलुरु 14-माह फ्लैट किराया अनुबंध',
    subtitle: '₹25,000/mo · 10-mo deposit · 11-mo lock-in · Unregistered',
    subtitleHi: '₹25,000/माह · 10-माह डिपॉजिट · 11-माह लॉक-इन · अपंजीकृत',
    rawText: `RESIDENTIAL RENTAL AGREEMENT (BENGALURU)
Landlord: Suresh Rao (PAN: BNZPR4412K, Mobile: +91 98451 22334, UPI: suresh.rent@okicici)
Tenant: Ananya Verma (Aadhaar: 4521 8832 1094, Email: ananya.v@example.com)

1. Term & Registration: This lease shall run for 14 months starting 1st May 2026 on Rs. 200 e-stamp paper only and shall not be registered at the Sub-Registrar office.
2. Monthly Rent & Deposit: Monthly rent is ₹25,000 payable via UPI before the 5th of every month. Tenant shall pay an interest-free Security Deposit of ₹2,50,000 (10 months' rent).
3. Lock-In Period: Tenant agrees to a strict 11-month lock-in period. Vacating before 11 months forfeits the entire remaining lock-in rent from the deposit.
4. Notice & Mandatory Painting Cut: Either party must give 30 days' notice after lock-in. Upon exit, Landlord will automatically deduct 1 month's rent (₹25,000) flatly towards painting and cleaning regardless of actual flat condition.`,
    defaultSliders: {
      simulatedExitMonth: 3,
      targetDepositMonths: 2,
      targetBondCapINR: 0,
      targetLockInMonths: 3,
      targetNoticeDays: 30,
      waiveWageWithholding: true,
      waiveArbitraryDeduction: true,
    },
    fallbackAudit: {
      contractType: 'rental_lease',
      inputSafety: {
        piiTokensDetected: true,
        detectedLanguage: 'en',
        photoProvided: false,
      },
      aiEstimateParams: {
        monthlyAmountINR: 25000,
        depositMonths: 10,
        lockInMonths: 11,
        leaseTermMonths: 14,
        noticeDays: 30,
        bondPenaltyINR: 0,
        arbitraryDeductionINR: 25000,
        hasPostExitNonCompete: false,
        hasWageWithholding: false,
        isRegistered: false,
      },
      overallSummary: {
        en: 'This 14-month Bengaluru lease locks up 10 months of rent (₹2,50,000) upfront, enforces an 11-month lock-in, deducts ₹25,000 unconditionally for painting, and skips mandatory registration required for leases over 12 months.',
        hi: 'यह 14 महीने का बेंगलुरु किराया अनुबंध शुरुआत में 10 महीने का किराया (₹2,50,000) डिपॉजिट में फंसाता है, 11 महीने का लॉक-इन लगाता है, पेंटिंग के नाम पर बिना शर्त ₹25,000 काटता है और 12 महीने से अधिक के अनुबंध के लिए जरूरी रजिस्ट्रेशन भी नहीं करता।',
      },
      flaggedClauses: [
        {
          id: 'lease-deposit',
          quote: "Tenant shall pay an interest-free Security Deposit of ₹2,50,000 (10 months' rent).",
          ruleId: 'MODEL_TENANCY_2021',
          severity: 'high',
          reasonEn:
            'A 10-month deposit ties up ₹2,50,000 of your cash with zero interest, far above the Model Tenancy Act 2021 benchmark of 2 months.',
          reasonHi:
            '10 महीने का डिपॉजिट (₹2,50,000) बिना ब्याज के फंसा रहता है, जो मॉडल टेनेंसी एक्ट 2021 के 2 महीने के मानक से कहीं अधिक है।',
          counterProposalEn:
            'Could we cap the refundable security deposit at 2–3 months’ rent (₹50,000–₹75,000) in line with standard residential norms?',
          counterProposalHi:
            'क्या हम रिफंडेबल सिक्योरिटी डिपॉजिट को सामान्य आवासीय नियम के अनुसार 2–3 महीने के किराये (₹50,000–₹75,000) तक सीमित कर सकते हैं?',
        },
        {
          id: 'lease-registration',
          quote:
            'This lease shall run for 14 months starting 1st May 2026 on Rs. 200 e-stamp paper only and shall not be registered at the Sub-Registrar office.',
          ruleId: 'REG_ACT_SEC_17',
          severity: 'high',
          reasonEn:
            'Under Section 17(1)(d) of the Registration Act, 1908, leases exceeding 12 months require compulsory registration to remain fully admissible in disputes.',
          reasonHi:
            'रजिस्ट्रेशन एक्ट, 1908 की धारा 17(1)(d) के तहत 12 महीने से अधिक का किराया अनुबंध कानूनी रूप से मान्य रहने के लिए पंजीकृत (रजिस्टर्ड) होना जरूरी है।',
          counterProposalEn:
            'Let us either keep the agreement term at 11 months or register the 14-month lease properly at the Sub-Registrar office.',
          counterProposalHi:
            'कृपया अनुबंध की अवधि 11 महीने रखें या 14 महीने के अनुबंध को सब-रजिस्ट्रार कार्यालय में विधिवत रजिस्टर कराएं।',
        },
        {
          id: 'lease-painting',
          quote:
            "Landlord will automatically deduct 1 month's rent (₹25,000) flatly towards painting and cleaning regardless of actual flat condition.",
          ruleId: 'GENERAL_FAIRNESS',
          severity: 'medium',
          reasonEn:
            'Flat automatic deductions ignore actual wear-and-tear and allow arbitrary forfeiture of ₹25,000 from your security deposit even if the flat is returned spotless.',
          reasonHi:
            'फ्लैट की वास्तविक स्थिति देखे बिना अपने-आप 1 महीने का किराया (₹25,000) काटना मनमानी कटौती है, भले ही घर साफ-सुथरा लौटाया जाए।',
          counterProposalEn:
            'Please revise painting deductions to actual documented bill costs only, with normal wear-and-tear excluded.',
          counterProposalHi:
            'कृपया पेंटिंग कटौती को केवल वास्तविक बिल के आधार पर रखें और सामान्य टूट-फूट को इसमें शामिल न करें।',
        },
      ],
      actionChecklist: {
        en: [
          'Ask in writing to cap security deposit at 2–3 months before paying any token advance.',
          'Request either an 11-month term or formal Sub-Registrar registration for the 14-month lease.',
          'Take timestamped move-in photos and replace the flat painting cut with actual-cost billing.',
          'Reduce the 11-month lock-in to 3 months or allow replacement-tenant exit without penalty.',
        ],
        hi: [
          'टोकन राशि देने से पहले लिखित में सिक्योरिटी डिपॉजिट को 2–3 महीने तक सीमित करने की बात करें।',
          'या तो अनुबंध को 11 महीने का बनवाएं या 14 महीने के अनुबंध का सब-रजिस्ट्रार ऑफिस में रजिस्ट्रेशन कराएं।',
          'शिफ्ट होते समय घर की तारीख-युक्त फोटो लें और पेंटिंग के लिए फिक्स्ड कटौती की जगह वास्तविक बिल की शर्त जोड़ें।',
          '11 महीने के लॉक-इन को घटाकर 3 महीने करवाएं या नया किरायेदार मिलने पर बिना जुर्माने बाहर निकलने का विकल्प जोड़ें।',
        ],
      },
      aiDecisionTrace: [
        'Identified residential lease structure in Bengaluru with ₹25,000 monthly rent.',
        'Extracted 10-month deposit (₹2,50,000), 11-month lock-in, 14-month unregistered term, and flat ₹25,000 exit cut.',
        'Mapped excess deposit to Model Tenancy Act 2021 and 14-month unregistered lease to Registration Act Sec 17(1)(d).',
      ],
    },
  },
  {
    id: 'preset_2_bond',
    shortLabel: '2. Hinglish IT Bond',
    shortLabelHi: '2. हिंग्लिश आईटी बॉन्ड',
    title: 'Fresher IT Employment Bond (Hinglish)',
    titleHi: 'फ्रेशर आईटी एम्प्लॉयमेंट बॉन्ड (हिंग्लिश)',
    subtitle: '₹30k/mo · ₹2,00,000 bond · 24-mo non-compete · Salary hold',
    subtitleHi: '₹30,000/माह · ₹2,00,000 बॉन्ड · 24-माह नॉन-कम्पीट · सैलरी रोक',
    rawText: `OFFER CUM TRAINING BOND AGREEMENT
Candidate: Arjun Mehta (PAN: CDEPM7821L, Mobile: +91 98765 43210, Aadhaar: 6432 9104 5518, UPI: arjun.pay@ybl)
Employer: ApexCode Services Pvt Ltd

1. Compensation: Monthly gross salary is ₹30,000 during probation and confirmation.
2. Service Bond & Penalty: Employee must serve a minimum lock-in of 24 months. Leaving early for any reason requires immediate payment of ₹2,00,000 (Two Lakh Rupees) liquidated training bond penalty.
3. Post-Exit Non-Compete: For 24 months after leaving the company, Employee shall not join any competing IT or software company anywhere in India.
4. Notice & Salary Withholding (Hinglish Clause): Notice period is 60 days. Agar employee bina full bond clearance diye leave karta hai, toh company earned salary aur relieving letter permanently rok sakti hai (withhold all pending pay).`,
    defaultSliders: {
      simulatedExitMonth: 3,
      targetDepositMonths: 0,
      targetBondCapINR: 15000,
      targetLockInMonths: 3,
      targetNoticeDays: 30,
      waiveWageWithholding: true,
      waiveArbitraryDeduction: true,
    },
    fallbackAudit: {
      contractType: 'employment_bond',
      inputSafety: {
        piiTokensDetected: true,
        detectedLanguage: 'mixed',
        photoProvided: false,
      },
      aiEstimateParams: {
        monthlyAmountINR: 30000,
        depositMonths: 0,
        lockInMonths: 24,
        leaseTermMonths: 24,
        noticeDays: 60,
        bondPenaltyINR: 200000,
        arbitraryDeductionINR: 0,
        hasPostExitNonCompete: true,
        hasWageWithholding: true,
        isRegistered: true,
      },
      overallSummary: {
        en: 'Critical risk alert: This agreement combines a ₹2,00,000 fixed bond, a 24-month lock-in, a 24-month post-exit non-compete, 60-day notice, and a Hinglish clause allowing permanent withholding of earned salary.',
        hi: 'गंभीर जोखिम चेतावनी: इस अनुबंध में ₹2,00,000 का फिक्स्ड बॉन्ड, 24 महीने का लॉक-इन, नौकरी छोड़ने के बाद 24 महीने का नॉन-कम्पीट, 60 दिन का नोटिस और हिंग्लिश क्लॉज़ के तहत कमाई गई सैलरी रोकने की शर्त शामिल है।',
      },
      flaggedClauses: [
        {
          id: 'bond-noncompete',
          quote:
            'For 24 months after leaving the company, Employee shall not join any competing IT or software company anywhere in India.',
          ruleId: 'SEC_27_ICA',
          severity: 'high',
          reasonEn:
            'Under Section 27 of the Indian Contract Act, 1872, post-employment restraints stopping you from working in your profession across India are generally void.',
          reasonHi:
            'भारतीय संविदा अधिनियम, 1872 की धारा 27 के अनुसार नौकरी छोड़ने के बाद भारत में कहीं भी काम करने से रोकने वाली शर्तें सामान्यतः अमान्य होती हैं।',
          counterProposalEn:
            'Please restrict confidentiality and non-solicitation to company trade secrets during employment and remove the 24-month post-exit non-compete.',
          counterProposalHi:
            'कृपया गोपनीयता की शर्त को केवल नौकरी के दौरान कंपनी के ट्रेड सीक्रेट तक सीमित रखें और नौकरी छोड़ने के बाद 24 महीने का नॉन-कम्पीट हटा दें।',
        },
        {
          id: 'bond-penalty',
          quote:
            'Leaving early for any reason requires immediate payment of ₹2,00,000 (Two Lakh Rupees) liquidated training bond penalty.',
          ruleId: 'SEC_74_ICA',
          severity: 'high',
          reasonEn:
            'Under Section 74 of the Indian Contract Act, fixed ₹2,00,000 penalties are not automatically enforceable—only reasonable proven training costs on a pro-rata basis may be claimed.',
          reasonHi:
            'संविदा अधिनियम की धारा 74 के तहत ₹2,00,000 की फिक्स्ड पेनल्टी अपने-आप वसूल नहीं की जा सकती; केवल वास्तविक साबित ट्रेनिंग खर्च का अनुपातिक हिस्सा ही मांगा जा सकता है।',
          counterProposalEn:
            'Could we replace the ₹2,00,000 flat bond with a pro-rata reimbursement capped at actual documented external training costs (e.g., ₹15,000 max)?',
          counterProposalHi:
            'क्या हम ₹2,00,000 के फिक्स्ड बॉन्ड को हटाकर केवल वास्तविक प्रमाणित ट्रेनिंग खर्च (अधिकतम ₹15,000, समय के अनुपात में कम होने वाला) तक सीमित कर सकते हैं?',
        },
        {
          id: 'bond-withholding',
          quote:
            'Agar employee bina full bond clearance diye leave karta hai, toh company earned salary aur relieving letter permanently rok sakti hai (withhold all pending pay).',
          ruleId: 'CODE_ON_WAGES_2019',
          severity: 'high',
          reasonEn:
            'Withholding earned salary for days already worked runs counter to the Code on Wages, 2019, which restricts deductions strictly to lawful categories.',
          reasonHi:
            'काम किए गए दिनों की कमाई गई सैलरी को रोकना वेतन संहिता, 2019 (Code on Wages) के विरुद्ध है, जो सैलरी से मनमानी रोक या कटौती की अनुमति नहीं देता।',
          counterProposalEn:
            'Please ensure earned salary for days worked is settled in full and final settlement within standard payroll timelines regardless of exit disputes.',
          counterProposalHi:
            'कृपया यह सुनिश्चित करें कि काम किए गए दिनों की पूरी सैलरी बिना किसी रोक के नियमित फुल एंड फाइनल सेटलमेंट में दी जाएगी।',
        },
      ],
      actionChecklist: {
        en: [
          'Request removal of the 24-month post-exit non-compete clause before signing.',
          'Ask HR to cap training cost recovery to pro-rata documented external training bills (<= ₹15,000) instead of ₹2,00,000.',
          'Insist on written confirmation that earned monthly salary will never be withheld.',
          'Negotiate notice period down from 60 days to 30 days during probation and confirmation.',
        ],
        hi: [
          'हस्ताक्षर करने से पहले 24 महीने के पोस्ट-एग्जिट नॉन-कम्पीट क्लॉज़ को हटाने का अनुरोध करें।',
          'HR से ₹2,00,000 के बजाय केवल प्रमाणित बाहरी ट्रेनिंग बिल (<= ₹15,000) की आनुपातिक वसूली रखने को कहें।',
          'लिखित आश्वासन लें कि काम किए गए दिनों की कमाई गई सैलरी कभी नहीं रोकी जाएगी।',
          'नोटिस पीरियड को 60 दिन से घटाकर 30 दिन करने का प्रस्ताव रखें।',
        ],
      },
      aiDecisionTrace: [
        'Detected bilingual English + Hinglish fresher employment bond with ₹30,000 monthly pay.',
        'Extracted ₹2,00,000 bond penalty, 24-month lock-in, 24-month post-exit non-compete, 60-day notice, and earned salary withholding.',
        'Mapped non-compete to ICA Sec 27, fixed penalty to ICA Sec 74, and salary withholding to Code on Wages 2019.',
      ],
    },
  },
  {
    id: 'preset_3_internship',
    shortLabel: '3. Safe Paid Internship',
    shortLabelHi: '3. सुरक्षित पेड इंटर्नशिप',
    title: 'Fair Paid Internship Offer',
    titleHi: 'उचित पेड इंटर्नशिप ऑफर',
    subtitle: '₹20k/mo stipend · ₹0 bond · 15-day mutual notice · Fair terms',
    subtitleHi: '₹20,000/माह स्टाइपेंड · ₹0 बॉन्ड · 15-दिन नोटिस · संतुलित शर्तें',
    rawText: `PAID INTERNSHIP OFFER LETTER
Intern: Priya Nair
Company: BrightGrid Analytics Pvt Ltd

1. Duration & Stipend: 3-month paid internship with a monthly stipend of ₹20,000 credited by the last working day of each month.
2. No Bond or Deposit: There is zero security deposit, zero training bond, and zero exit penalty.
3. Mutual Notice: Either party may end the internship by giving 15 days' written notice. Earned stipend up to the last working day will be paid in full.
4. Confidentiality: Intern agrees not to share confidential client data during the internship and for proprietary source code only—no restriction applies to future employment elsewhere.`,
    defaultSliders: {
      simulatedExitMonth: 1,
      targetDepositMonths: 0,
      targetBondCapINR: 0,
      targetLockInMonths: 0,
      targetNoticeDays: 15,
      waiveWageWithholding: true,
      waiveArbitraryDeduction: true,
    },
    fallbackAudit: {
      contractType: 'internship_agreement',
      inputSafety: {
        piiTokensDetected: false,
        detectedLanguage: 'en',
        photoProvided: false,
      },
      aiEstimateParams: {
        monthlyAmountINR: 20000,
        depositMonths: 0,
        lockInMonths: 0,
        leaseTermMonths: 3,
        noticeDays: 15,
        bondPenaltyINR: 0,
        arbitraryDeductionINR: 0,
        hasPostExitNonCompete: false,
        hasWageWithholding: false,
        isRegistered: true,
      },
      overallSummary: {
        en: 'Low-risk agreement: This 3-month ₹20,000/month paid internship has no bond, no deposit, a balanced 15-day mutual notice, guaranteed earned stipend payout, and no post-exit employment restrictions.',
        hi: 'कम जोखिम वाला अनुबंध: इस 3 महीने की ₹20,000/माह स्टाइपेंड वाली इंटर्नशिप में कोई बॉन्ड या डिपॉजिट नहीं है, 15 दिन का समान नोटिस पीरियड है, और नौकरी रोकने वाली कोई शर्त नहीं है।',
      },
      flaggedClauses: [],
      actionChecklist: {
        en: [
          'Keep a signed PDF copy of the offer letter confirming the ₹20,000 monthly stipend schedule.',
          'Verify mentor assignment and internship completion certificate criteria before joining.',
        ],
        hi: [
          '₹20,000 मासिक स्टाइपेंड की पुष्टि करने वाले ऑफर लेटर की हस्ताक्षरित PDF कॉपी सुरक्षित रखें।',
          'जॉइन करने से पहले मेंटर और इंटर्नशिप प्रमाणपत्र की प्रक्रिया की पुष्टि कर लें।',
        ],
      },
      aiDecisionTrace: [
        'Verified ₹20,000/month stipend, ₹0 bond, 0-month lock-in, and 15-day mutual notice.',
        'Confirmed confidentiality clause applies only to proprietary data with no post-exit non-compete restraint.',
        'Zero statutory red flags triggered.',
      ],
    },
  },
];

function extractINRFromRegex(text: string, regex: RegExp): number {
  const match = regex.exec(text);
  if (!match || !match[1]) return 0;
  const numeric = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(numeric) ? Math.max(0, numeric) : 0;
}

export function buildOfflineFallbackResponse(
  maskedText: string,
  hasPhoto: boolean
): AuditAIResponse {
  const lower = maskedText.toLowerCase();
  const hasEmploymentSignals =
    lower.includes('salary') ||
    lower.includes('ctc') ||
    lower.includes('stipend') ||
    lower.includes('employment') ||
    lower.includes('probation') ||
    lower.includes('offer letter') ||
    lower.includes('house rent allowance');
  const isLease =
    !hasEmploymentSignals &&
    (lower.includes('landlord') ||
      lower.includes('tenant') ||
      lower.includes('rent') ||
      lower.includes('lease'));
  const isInternship = lower.includes('intern') || lower.includes('stipend');
  const contractType = isLease
    ? 'rental_lease'
    : isInternship
      ? 'internship_agreement'
      : 'employment_bond';

  const monthlyAmountINR = extractINRFromRegex(
    maskedText,
    /(?:monthly\s+(?:rent|gross\s+salary|salary|stipend)|rent\s+is|stipend\s+of|ctc\s*(?:is|of))\D{0,20}(?:₹|rs\.?\s*|inr\s*)([\d,]+)/i
  );

  const rawBondPenaltyINR = extractINRFromRegex(
    maskedText,
    /(?:bond|penalty|forfeit|liquidated)[^₹\n]{0,40}(?:₹|rs\.?\s*|inr\s*)([\d,]+)/i
  );
  const bondPenaltyINR = isLease ? 0 : rawBondPenaltyINR;

  const depositMonthsMatch = /(\d+)\s*months?['’]?\s*(?:rent\s+)?(?:security\s+)?deposit|security\s+deposit[^\n]{0,40}\((\d+)\s*months?/i.exec(
    maskedText
  );
  const depositMonths = depositMonthsMatch
    ? Number(depositMonthsMatch[1] || depositMonthsMatch[2] || 0)
    : 0;

  const lockInMatch = /(\d+)[\s-]*months?\s*lock[\s-]*in/i.exec(maskedText);
  const lockInMonths = lockInMatch ? Number(lockInMatch[1]) : 0;

  const leaseTermMatch = /(?:run\s+for|term\s+of|duration)\D{0,15}(\d+)[\s-]*months?/i.exec(
    maskedText
  );
  const leaseTermMonths = leaseTermMatch ? Number(leaseTermMatch[1]) : isLease ? 11 : 12;

  const noticeMatch = /(\d+)[\s-]*days?['’]?\s*(?:written\s+)?notice|notice\s+period\s+is\s+(\d+)\s*days/i.exec(
    maskedText
  );
  const noticeDays = noticeMatch ? Number(noticeMatch[1] || noticeMatch[2] || 30) : 30;

  const arbitraryDeductionINR =
    lower.includes('painting') || lower.includes('deduct')
      ? extractINRFromRegex(
          maskedText,
          /(?:deduct|painting|cleaning)[^₹\n]{0,45}(?:₹|rs\.?\s*|inr\s*)([\d,]+)/i
        )
      : 0;

  const hasPostExitNonCompete =
    lower.includes('non-compete') ||
    lower.includes('not join any competing') ||
    lower.includes('shall not join');
  const hasWageWithholding =
    lower.includes('withhold') ||
    lower.includes('rok sakti') ||
    lower.includes('earned salary');
  const isRegistered =
    lower.includes('not be registered') || lower.includes('unregistered') ? false : true;

  const hasPiiTokens = /\[(?:EMAIL|PAN|AADHAAR|PHONE|UPI)_\d+\]/.test(maskedText);
  const hasHindiHints = /[\u0900-\u097F]|agar|karta|sakti|rok|nahi|hai/.test(lower);

  const flaggedClauses: AuditAIResponse['flaggedClauses'] = [];
  if (hasPostExitNonCompete) {
    flaggedClauses.push({
      id: 'offline-noncompete',
      quote: 'Post-termination restriction against joining competing employers.',
      ruleId: 'SEC_27_ICA',
      severity: 'high',
      reasonEn:
        'Post-exit non-compete restraints on lawful employment are generally void under Section 27 of the Indian Contract Act, 1872.',
      reasonHi:
        'नौकरी छोड़ने के बाद प्रतिस्पर्धी कंपनी में काम करने से रोकने वाली शर्तें संविदा अधिनियम धारा 27 के तहत सामान्यतः अमान्य होती हैं।',
      counterProposalEn:
        'Limit restrictions strictly to confidentiality during active employment and remove post-exit non-compete language.',
      counterProposalHi:
        'प्रतिबंध को केवल नौकरी के दौरान गोपनीयता तक सीमित रखें और नौकरी के बाद का नॉन-कम्पीट हटाएं।',
    });
  }
  if (bondPenaltyINR > 0) {
    flaggedClauses.push({
      id: 'offline-bond',
      quote: `Fixed exit bond / penalty clause referencing ₹${bondPenaltyINR.toLocaleString('en-IN')}.`,
      ruleId: 'SEC_74_ICA',
      severity: 'high',
      reasonEn:
        'Under Section 74 of the Indian Contract Act, fixed penalties require proof of actual reasonable loss.',
      reasonHi:
        'संविदा अधिनियम धारा 74 के अनुसार फिक्स्ड पेनल्टी के बजाय केवल वास्तविक साबित नुकसान का ही दावा किया जा सकता है।',
      counterProposalEn:
        'Replace fixed penalty with pro-rata reimbursement capped at actual documented training costs.',
      counterProposalHi:
        'फिक्स्ड पेनल्टी की जगह केवल वास्तविक प्रमाणित ट्रेनिंग खर्च की आनुपातिक वसूली रखें।',
    });
  }
  if (hasWageWithholding || (!isLease && arbitraryDeductionINR > 0)) {
    flaggedClauses.push({
      id: 'offline-wages',
      quote: 'Clause permitting salary withholding or automatic flat deduction.',
      ruleId: 'CODE_ON_WAGES_2019',
      severity: 'high',
      reasonEn:
        'Withholding earned pay or making arbitrary flat deductions raises compliance issues under the Code on Wages, 2019.',
      reasonHi:
        'कमाई गई सैलरी रोकना या मनमानी कटौती करना वेतन संहिता, 2019 के नियमों के विपरीत हो सकता है।',
      counterProposalEn:
        'Ensure full settlement of earned pay and restrict deductions strictly to documented actual costs.',
      counterProposalHi:
        'कमाई गई सैलरी का पूरा भुगतान सुनिश्चित करें और कटौती केवल वास्तविक प्रमाणित खर्च तक सीमित रखें।',
    });
  }
  if (isLease && arbitraryDeductionINR > 0) {
    flaggedClauses.push({
      id: 'offline-lease-deduction',
      quote: `Automatic exit deduction of ₹${arbitraryDeductionINR.toLocaleString('en-IN')} regardless of flat condition.`,
      ruleId: 'GENERAL_FAIRNESS',
      severity: 'medium',
      reasonEn:
        'Flat automatic painting or cleaning cuts ignore normal wear-and-tear and reduce your refundable security deposit.',
      reasonHi:
        'फ्लैट की वास्तविक स्थिति देखे बिना तय पेंटिंग या सफाई कटौती सामान्य टूट-फूट को अनदेखा करती है और डिपॉजिट कम करती है।',
      counterProposalEn:
        'Restrict exit deductions strictly to actual documented repair bills beyond normal wear-and-tear.',
      counterProposalHi:
        'निकासी के समय कटौती को केवल सामान्य टूट-फूट छोड़कर वास्तविक बिल खर्च तक सीमित रखें।',
    });
  }
  if (isLease && depositMonths > 2) {
    flaggedClauses.push({
      id: 'offline-deposit',
      quote: `Security deposit of ${depositMonths} months' rent.`,
      ruleId: 'MODEL_TENANCY_2021',
      severity: 'high',
      reasonEn:
        'Exceeds the 2-month residential security deposit cap recommended by the Model Tenancy Act, 2021.',
      reasonHi:
        'यह मॉडल टेनेंसी एक्ट, 2021 में सुझाए गए 2 महीने के सिक्योरिटी डिपॉजिट मानक से अधिक है।',
      counterProposalEn:
        'Request capping the refundable security deposit at 2–3 months of rent.',
      counterProposalHi:
        'सिक्योरिटी डिपॉजिट को 2–3 महीने के किराये तक सीमित करने का अनुरोध करें।',
    });
  }
  if (isLease && leaseTermMonths > 12 && !isRegistered) {
    flaggedClauses.push({
      id: 'offline-reg',
      quote: `${leaseTermMonths}-month lease without Sub-Registrar registration.`,
      ruleId: 'REG_ACT_SEC_17',
      severity: 'high',
      reasonEn:
        'Leases over 12 months require compulsory registration under Section 17(1)(d) of the Registration Act, 1908.',
      reasonHi:
        '12 महीने से अधिक के अनुबंध का रजिस्ट्रेशन एक्ट, 1908 की धारा 17(1)(d) के तहत पंजीकरण अनिवार्य है।',
      counterProposalEn:
        'Use an 11-month agreement or complete formal registration at the Sub-Registrar office.',
      counterProposalHi:
        '11 महीने का अनुबंध बनाएं या सब-रजिस्ट्रार कार्यालय में रजिस्ट्रेशन पूरा कराएं।',
    });
  }

  return {
    contractType,
    inputSafety: {
      piiTokensDetected: hasPiiTokens,
      detectedLanguage: hasHindiHints ? 'mixed' : 'en',
      photoProvided: hasPhoto,
    },
    aiEstimateParams: {
      monthlyAmountINR,
      depositMonths,
      lockInMonths,
      leaseTermMonths,
      noticeDays,
      bondPenaltyINR,
      arbitraryDeductionINR,
      hasPostExitNonCompete,
      hasWageWithholding,
      isRegistered,
    },
    overallSummary: {
      en:
        flaggedClauses.length > 0
          ? `Offline deterministic scan flagged ${flaggedClauses.length} key clause(s) for review. Verify extracted numbers in the center panel and customize your negotiation targets.`
          : 'Offline deterministic scan found no major statutory red flags in the pasted text. Please verify the extracted numbers before signing.',
      hi:
        flaggedClauses.length > 0
          ? `ऑफ़लाइन जांच में समीक्षा के लिए ${flaggedClauses.length} मुख्य बिंदु मिले हैं। कृपया मध्य पैनल में निकाले गए आंकड़ों की जांच करें और अपनी शर्तें तय करें।`
          : 'ऑफ़लाइन जांच में इस टेक्स्ट में कोई बड़ा कानूनी जोखिम नहीं मिला। हस्ताक्षर से पहले कृपया सभी आंकड़ों की जांच कर लें।',
    },
    flaggedClauses,
    actionChecklist: {
      en: [
        'Verify all numbers extracted into the parameter panel against your written document.',
        'Send polite counter-proposals in writing via email or WhatsApp before paying or signing.',
      ],
      hi: [
        'अपने मूल दस्तावेज़ से पैनल में दिखाए गए सभी आंकड़ों का मिलान करें।',
        'हस्ताक्षर या भुगतान करने से पहले लिखित रूप में ईमेल या व्हाट्सएप से संशोधित प्रस्ताव भेजें।',
      ],
    },
    aiDecisionTrace: [
      'Executed local deterministic keyword & rupee extraction (Offline Demo Mode).',
      `Detected contract type: ${contractType}; monthly baseline ₹${monthlyAmountINR.toLocaleString('en-IN')}.`,
      `Flagged ${flaggedClauses.length} clause(s) via deterministic statutory rules.`,
    ],
  };
}
