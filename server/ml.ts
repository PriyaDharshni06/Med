import type { FeatureContribution, PredictionInput, PredictionResult } from '../src/types.ts';

function logistic(z: number): number {
  const clamped = Math.max(-10, Math.min(10, z));
  return 1 / (1 + Math.exp(-clamped));
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function runDiseaseRiskModel(input: PredictionInput): PredictionResult {
  const age = clamp(Number(input.age) || 52, 18, 95);
  const sbp = clamp(Number(input.systolicBp) || 126, 80, 220);
  const totalChol = clamp(Number(input.totalCholesterolMgDl) || 195, 100, 400);
  const hdl = clamp(Number(input.hdlCholesterolMgDl) || 52, 20, 120);
  const bmi = clamp(Number(input.bmi) || 26.5, 14, 55);
  const glucose = clamp(Number(input.fastingGlucoseMgDl) || 98, 60, 320);
  const fev1 = clamp(Number(input.fev1PercentPredicted) || 84, 20, 125);
  const exacerbations = clamp(Number(input.priorExacerbationsPerYear) || 0, 0, 10);

  if (input.modelId === 'cvd_10yr') {
    // Framingham / ACC-AHA inspired linear-logit research parameterization (demonstration coefficients)
    const ageTerm = (age - 50) * 0.062;
    const sexTerm = input.sex === 'male' ? 0.34 : -0.18;
    const sbpTerm = (sbp - 120) * (input.hypertensionTreatment ? 0.022 : 0.017);
    const cholRatio = totalChol / Math.max(hdl, 20);
    const lipidTerm = (cholRatio - 3.8) * 0.24;
    const smokerTerm = input.smoker ? 0.68 : -0.08;
    const glucoseTerm = glucose >= 126 ? 0.42 : (glucose - 95) * 0.005;

    const logit = -2.25 + ageTerm + sexTerm + sbpTerm + lipidTerm + smokerTerm + glucoseTerm;
    const prob = logistic(logit);
    const riskPercent = Number((prob * 100).toFixed(1));
    const se = 0.28 * prob * (1 - prob) * 100;
    const ciLow = Number(Math.max(0.5, riskPercent - 1.96 * se).toFixed(1));
    const ciHigh = Number(Math.min(92.0, riskPercent + 1.96 * se).toFixed(1));

    const contributions: FeatureContribution[] = [
      {
        feature: 'Age (Cohort Baseline 50 yrs)',
        impactScore: Number(ageTerm.toFixed(2)),
        direction: ageTerm > 0.05 ? 'increases_risk' : ageTerm < -0.05 ? 'reduces_risk' : 'baseline',
        observedValue: `${age} yrs`,
      },
      {
        feature: 'Systolic Blood Pressure',
        impactScore: Number(sbpTerm.toFixed(2)),
        direction: sbpTerm > 0.05 ? 'increases_risk' : sbpTerm < -0.05 ? 'reduces_risk' : 'baseline',
        observedValue: `${sbp} mmHg${input.hypertensionTreatment ? ' (Treated)' : ''}`,
      },
      {
        feature: 'Total / HDL Cholesterol Ratio',
        impactScore: Number(lipidTerm.toFixed(2)),
        direction: lipidTerm > 0.05 ? 'increases_risk' : lipidTerm < -0.05 ? 'reduces_risk' : 'baseline',
        observedValue: `${cholRatio.toFixed(2)} (${totalChol}/${hdl} mg/dL)`,
      },
      {
        feature: 'Smoking Exposure',
        impactScore: Number(smokerTerm.toFixed(2)),
        direction: input.smoker ? 'increases_risk' : 'reduces_risk',
        observedValue: input.smoker ? 'Active Smoker' : 'Non-Smoker',
      },
      {
        feature: 'Fasting Glycemic Load',
        impactScore: Number(glucoseTerm.toFixed(2)),
        direction: glucoseTerm > 0.05 ? 'increases_risk' : glucoseTerm < -0.03 ? 'reduces_risk' : 'baseline',
        observedValue: `${glucose} mg/dL`,
      },
    ];

    const stratum =
      riskPercent < 5 ? 'Low' : riskPercent < 10 ? 'Moderate' : riskPercent < 20 ? 'Elevated' : 'High Research Priority';

    return {
      modelId: 'cvd_10yr',
      modelName: 'Cardiovascular 10-Year Incident Risk Model',
      cohortReference: 'Inspired by Framingham Heart Study & ACC/AHA Pooled Cohort Equations (Public Research Parameterization)',
      riskPercent,
      confidenceInterval: [ciLow, ciHigh],
      stratum,
      populationPercentile: clamp(Math.round(riskPercent * 2.9 + 12), 4, 99),
      aucValidationScore: 0.784,
      featureContributions: contributions,
      calibrationCurve: [
        { decile: 'D1–D2', predictedPct: 2.4, observedCohortPct: 2.1 },
        { decile: 'D3–D4', predictedPct: 5.8, observedCohortPct: 5.5 },
        { decile: 'D5–D6', predictedPct: 10.6, observedCohortPct: 11.2 },
        { decile: 'D7–D8', predictedPct: 18.9, observedCohortPct: 18.1 },
        { decile: 'D9–D10', predictedPct: 31.4, observedCohortPct: 32.8 },
      ],
      limitations: [
        'Calibration weights reflect North American and European reference cohorts; external validation is required for South Asian, East Asian, and Sub-Saharan populations.',
        'Does not incorporate coronary artery calcium (CAC) scoring, lipoprotein(a), or polygenic risk scores.',
        'Confidence intervals reflect parametric covariate uncertainty only and exclude measurement variability.',
      ],
      disclaimer:
        'RESEARCH USE ONLY: This experimental statistical model is intended solely for epidemiological research and educational exploration. It does not constitute a clinical diagnosis or treatment directive.',
      isDemonstrationModel: true,
    };
  }

  if (input.modelId === 't2d_metabolic') {
    // FINDRISC / NHANES inspired metabolic risk logit
    const ageTerm = (age - 45) * 0.038;
    const bmiTerm = (bmi - 25) * 0.145;
    const glucoseTerm = (glucose - 95) * 0.048;
    const hdlTerm = (50 - hdl) * 0.025;
    const famTerm = input.familyHistoryMetabolic ? 0.62 : 0;
    const bpTerm = sbp >= 135 || input.hypertensionTreatment ? 0.31 : 0;

    const logit = -2.45 + ageTerm + bmiTerm + glucoseTerm + hdlTerm + famTerm + bpTerm;
    const prob = logistic(logit);
    const riskPercent = Number((prob * 100).toFixed(1));
    const se = 0.25 * prob * (1 - prob) * 100;
    const ciLow = Number(Math.max(0.5, riskPercent - 1.96 * se).toFixed(1));
    const ciHigh = Number(Math.min(94.0, riskPercent + 1.96 * se).toFixed(1));

    const contributions: FeatureContribution[] = [
      {
        feature: 'Fasting Plasma Glucose',
        impactScore: Number(glucoseTerm.toFixed(2)),
        direction: glucoseTerm > 0.05 ? 'increases_risk' : glucoseTerm < -0.05 ? 'reduces_risk' : 'baseline',
        observedValue: `${glucose} mg/dL`,
      },
      {
        feature: 'Body Mass Index (BMI)',
        impactScore: Number(bmiTerm.toFixed(2)),
        direction: bmiTerm > 0.05 ? 'increases_risk' : bmiTerm < -0.05 ? 'reduces_risk' : 'baseline',
        observedValue: `${bmi.toFixed(1)} kg/m²`,
      },
      {
        feature: 'First-Degree Family History',
        impactScore: Number(famTerm.toFixed(2)),
        direction: input.familyHistoryMetabolic ? 'increases_risk' : 'baseline',
        observedValue: input.familyHistoryMetabolic ? 'Present' : 'Absent',
      },
      {
        feature: 'Age Factor',
        impactScore: Number(ageTerm.toFixed(2)),
        direction: ageTerm > 0.05 ? 'increases_risk' : ageTerm < -0.05 ? 'reduces_risk' : 'baseline',
        observedValue: `${age} yrs`,
      },
      {
        feature: 'HDL Inverse Protective Term',
        impactScore: Number(hdlTerm.toFixed(2)),
        direction: hdlTerm > 0.05 ? 'increases_risk' : hdlTerm < -0.05 ? 'reduces_risk' : 'baseline',
        observedValue: `${hdl} mg/dL`,
      },
    ];

    const stratum =
      riskPercent < 7 ? 'Low' : riskPercent < 15 ? 'Moderate' : riskPercent < 28 ? 'Elevated' : 'High Research Priority';

    return {
      modelId: 't2d_metabolic',
      modelName: 'Type 2 Diabetes 5-Year Metabolic Progression Model',
      cohortReference: 'Inspired by FINDRISC & NHANES Public Metabolic Surveillance Cohorts',
      riskPercent,
      confidenceInterval: [ciLow, ciHigh],
      stratum,
      populationPercentile: clamp(Math.round(riskPercent * 2.4 + 10), 3, 99),
      aucValidationScore: 0.812,
      featureContributions: contributions,
      calibrationCurve: [
        { decile: 'D1–D2', predictedPct: 1.9, observedCohortPct: 2.0 },
        { decile: 'D3–D4', predictedPct: 6.2, observedCohortPct: 5.9 },
        { decile: 'D5–D6', predictedPct: 12.8, observedCohortPct: 13.4 },
        { decile: 'D7–D8', predictedPct: 24.5, observedCohortPct: 23.2 },
        { decile: 'D9–D10', predictedPct: 44.1, observedCohortPct: 45.3 },
      ],
      limitations: [
        'HbA1c, oral glucose tolerance (OGTT), and waist-to-hip anthropometry are omitted in this reduced covariate specification.',
        'BMI risk thresholds vary across ancestry groups (e.g., WHO Asia-Pacific cutoffs occur at lower BMI values).',
        'Model outputs represent statistical cohort association rather than individual clinical progression certainty.',
      ],
      disclaimer:
        'RESEARCH USE ONLY: Experimental metabolic risk projection for academic cohort analysis. Not validated for diagnostic screening or clinical care decisions.',
      isDemonstrationModel: true,
    };
  }

  // COPD / Respiratory Exacerbation 12-Month Research Model
  const fev1Term = (80 - fev1) * 0.036;
  const exacTerm = exacerbations * 0.58;
  const smokerTerm = input.smoker ? 0.52 : -0.1;
  const ageTerm = (age - 60) * 0.025;
  const bmiTerm = bmi < 21 ? 0.35 : 0;

  const logit = -1.75 + fev1Term + exacTerm + smokerTerm + ageTerm + bmiTerm;
  const prob = logistic(logit);
  const riskPercent = Number((prob * 100).toFixed(1));
  const se = 0.31 * prob * (1 - prob) * 100;
  const ciLow = Number(Math.max(1.0, riskPercent - 1.96 * se).toFixed(1));
  const ciHigh = Number(Math.min(95.0, riskPercent + 1.96 * se).toFixed(1));

  const contributions: FeatureContribution[] = [
    {
      feature: 'Prior 12-Month Exacerbations',
      impactScore: Number(exacTerm.toFixed(2)),
      direction: exacerbations > 0 ? 'increases_risk' : 'baseline',
      observedValue: `${exacerbations} events/yr`,
    },
    {
      feature: 'FEV₁ % Predicted Impairment',
      impactScore: Number(fev1Term.toFixed(2)),
      direction: fev1Term > 0.05 ? 'increases_risk' : fev1Term < -0.05 ? 'reduces_risk' : 'baseline',
      observedValue: `${fev1}% predicted`,
    },
    {
      feature: 'Active Tobacco Exposure',
      impactScore: Number(smokerTerm.toFixed(2)),
      direction: input.smoker ? 'increases_risk' : 'reduces_risk',
      observedValue: input.smoker ? 'Active Smoker' : 'Non-Smoker',
    },
    {
      feature: 'Age Baseline (60 yrs)',
      impactScore: Number(ageTerm.toFixed(2)),
      direction: ageTerm > 0.05 ? 'increases_risk' : ageTerm < -0.05 ? 'reduces_risk' : 'baseline',
      observedValue: `${age} yrs`,
    },
    {
      feature: 'Low BMI Nutritional Signal',
      impactScore: Number(bmiTerm.toFixed(2)),
      direction: bmiTerm > 0 ? 'increases_risk' : 'baseline',
      observedValue: `${bmi.toFixed(1)} kg/m²`,
    },
  ];

  const stratum =
    riskPercent < 12 ? 'Low' : riskPercent < 25 ? 'Moderate' : riskPercent < 42 ? 'Elevated' : 'High Research Priority';

  return {
    modelId: 'copd_exacerbation',
    modelName: 'Respiratory / COPD 12-Month Exacerbation Research Model',
    cohortReference: 'Inspired by GOLD Strategy & SPIROMICS Public Longitudinal Cohort Indicators',
    riskPercent,
    confidenceInterval: [ciLow, ciHigh],
    stratum,
    populationPercentile: clamp(Math.round(riskPercent * 1.6 + 8), 5, 99),
    aucValidationScore: 0.768,
    featureContributions: contributions,
    calibrationCurve: [
      { decile: 'D1–D2', predictedPct: 8.2, observedCohortPct: 7.8 },
      { decile: 'D3–D4', predictedPct: 16.4, observedCohortPct: 17.1 },
      { decile: 'D5–D6', predictedPct: 26.8, observedCohortPct: 25.9 },
      { decile: 'D7–D8', predictedPct: 39.5, observedCohortPct: 41.0 },
      { decile: 'D9–D10', predictedPct: 58.2, observedCohortPct: 56.8 },
    ],
    limitations: [
      'Excludes blood eosinophil count, CT emphysema quantification, and inhaled corticosteroid adherence variables.',
      'Environmental particulate exposure (PM2.5) and seasonal viral circulation vary substantially by region.',
      'Demonstration risk estimator calibrated on synthetic public baseline distributions.',
    ],
    disclaimer:
      'RESEARCH USE ONLY: Experimental respiratory exacerbation risk estimator. Never use as a substitute for spirometry interpretation or physician assessment.',
    isDemonstrationModel: true,
  };
}
