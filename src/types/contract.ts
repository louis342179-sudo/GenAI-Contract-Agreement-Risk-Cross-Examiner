import { z } from 'zod';

export type ContractType = 'rental_lease' | 'employment_bond' | 'internship_agreement';
export type LanguageCode = 'en' | 'hi';
export type StatutoryRuleId =
  | 'SEC_27_ICA'
  | 'SEC_74_ICA'
  | 'CODE_ON_WAGES_2019'
  | 'MODEL_TENANCY_2021'
  | 'REG_ACT_SEC_17'
  | 'GENERAL_FAIRNESS';

export type RiskBand = 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';

export const ContractNumbersSchema = z.object({
  monthlyAmountINR: z.number().min(0),
  depositMonths: z.number().min(0),
  lockInMonths: z.number().min(0),
  leaseTermMonths: z.number().min(0),
  noticeDays: z.number().min(0),
  bondPenaltyINR: z.number().min(0),
  arbitraryDeductionINR: z.number().min(0),
  hasPostExitNonCompete: z.boolean(),
  hasWageWithholding: z.boolean(),
  isRegistered: z.boolean(),
});

export type ContractNumbers = z.infer<typeof ContractNumbersSchema>;

export const FlaggedClauseSchema = z.object({
  id: z.string(),
  quote: z.string(),
  ruleId: z.enum([
    'SEC_27_ICA',
    'SEC_74_ICA',
    'CODE_ON_WAGES_2019',
    'MODEL_TENANCY_2021',
    'REG_ACT_SEC_17',
    'GENERAL_FAIRNESS',
  ]),
  severity: z.enum(['high', 'medium', 'low']),
  reasonEn: z.string(),
  reasonHi: z.string(),
  counterProposalEn: z.string(),
  counterProposalHi: z.string(),
});

export type FlaggedClause = z.infer<typeof FlaggedClauseSchema>;

export const AuditAIResponseSchema = z.object({
  contractType: z.enum(['rental_lease', 'employment_bond', 'internship_agreement']),
  inputSafety: z.object({
    piiTokensDetected: z.boolean(),
    detectedLanguage: z.enum(['en', 'hi', 'mixed']),
    photoProvided: z.boolean(),
  }),
  aiEstimateParams: ContractNumbersSchema,
  overallSummary: z.object({
    en: z.string(),
    hi: z.string(),
  }),
  flaggedClauses: z.array(FlaggedClauseSchema),
  actionChecklist: z.object({
    en: z.array(z.string()),
    hi: z.array(z.string()),
  }),
  aiDecisionTrace: z.array(z.string()),
});

export type AuditAIResponse = z.infer<typeof AuditAIResponseSchema>;

export const AuditRequestSchema = z.object({
  maskedText: z.string().max(30000),
  imageBase64: z.string().max(2_900_000).optional(),
  imageMimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']).optional(),
});

export type AuditRequestPayload = z.infer<typeof AuditRequestSchema>;

export interface AuditMeta {
  mode: 'live' | 'offline_fallback';
  latencyMs: number;
  cacheStatus: 'HIT' | 'MISS' | 'LOCAL';
  modelUsed: string;
  fallbackReason?: string;
}

export interface AuditApiResult {
  audit: AuditAIResponse;
  meta: AuditMeta;
}

export interface SliderTargets {
  simulatedExitMonth: number;
  targetDepositMonths: number;
  targetBondCapINR: number;
  targetLockInMonths: number;
  targetNoticeDays: number;
  waiveWageWithholding: boolean;
  waiveArbitraryDeduction?: boolean;
}

export interface ScoreBreakdownItem {
  label: string;
  labelHi: string;
  points: number;
  reason: string;
  reasonHi: string;
}

export interface ExposureResult {
  upfrontLockupINR: number;
  remainingLockInMonths: number;
  lockInExposureINR: number;
  noticeShortfallINR: number;
  bondAndWithholdingINR: number;
  worstCaseExposureINR: number;
  negotiatedDepositINR: number;
  negotiatedLockInINR: number;
  negotiatedNoticeINR: number;
  negotiatedBondINR: number;
  negotiatedExposureINR: number;
  potentialSavingsINR: number;
  worstDepositLockINR: number;
  worstBondDeductINR: number;
  worstNoticeWithheldINR: number;
  negDepositLockINR: number;
  negBondDeductINR: number;
  negNoticeWithheldINR: number;
  riskScore: number;
  isHighRiskAlert: boolean;
  riskBand: RiskBand;
  scoreBreakdown: ScoreBreakdownItem[];
}

export type PiiType = 'EMAIL' | 'PAN' | 'AADHAAR' | 'PHONE' | 'UPI';

export interface RedactedItem {
  token: string;
  type: PiiType;
  originalPreview: string;
}

export interface MaskingResult {
  maskedText: string;
  redactionCount: number;
  items: RedactedItem[];
  countsByType: Record<PiiType, number>;
}

export interface StatutoryRuleCard {
  ruleId: Exclude<StatutoryRuleId, 'GENERAL_FAIRNESS'>;
  actNameEn: string;
  actNameHi: string;
  summaryEn: string;
  summaryHi: string;
}

export interface PresetContract {
  id: 'preset_1_lease' | 'preset_2_bond' | 'preset_3_internship';
  shortLabel: string;
  shortLabelHi: string;
  title: string;
  titleHi: string;
  subtitle: string;
  subtitleHi: string;
  rawText: string;
  defaultSliders: SliderTargets;
  fallbackAudit: AuditAIResponse;
}
