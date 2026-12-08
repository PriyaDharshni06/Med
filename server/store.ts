import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AuditLogEntry,
  Bookmark,
  ClinicalCase,
  CollaborationRequest,
  ConferenceEvent,
  CountryDiseaseStat,
  ForumThread,
  KnowledgeArticle,
  Publication,
  UserProfile,
} from '../src/types.ts';
import { hashPassword } from './auth.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface StoreData {
  users: StoredUser[];
  publications: Publication[];
  bookmarks: Bookmark[];
  cases: ClinicalCase[];
  forumThreads: ForumThread[];
  collaborations: CollaborationRequest[];
  knowledge: KnowledgeArticle[];
  conferences: ConferenceEvent[];
  conferenceRegistrations: Array<{ userId: string; conferenceId: string; registeredAt: string }>;
  countryStats: CountryDiseaseStat[];
  auditLogs: AuditLogEntry[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'medinexus-store.json');

function createInitialSeedData(): StoreData {
  const users: StoredUser[] = [
    {
      id: 'usr_reed',
      email: 'dr.reed@medinexus.org',
      passwordHash: hashPassword('MedinexusDemo2026!'),
      fullName: 'Dr. Elizabeth Reed, MD, PhD',
      title: 'Chief of Preventive Cardiology & Translational Epidemiology',
      specialty: 'Cardiology',
      institution: 'Zurich University Heart & Vascular Institute',
      country: 'Switzerland',
      orcid: '0000-0002-1825-0097',
      licenseNumber: 'CH-FMH-849201',
      role: 'researcher',
      verificationStatus: 'verified',
      avatarUrl: '/src/assets/images/avatar_dr_elena_vance_1796651636308.jpg',
      bio: 'Principal investigator focusing on multimodal cardiovascular risk calibration, hypertensive organ protection, and federated biobank cohorts across Europe.',
      publicationsCount: 64,
      hIndex: 31,
      createdAt: '2025-02-14T09:00:00.000Z',
    },
    {
      id: 'usr_takahashi',
      email: 'k.takahashi@medinexus.org',
      passwordHash: hashPassword('MedinexusDemo2026!'),
      fullName: 'Dr. Kenji Takahashi, MD, MPH',
      title: 'Director of Global Infectious Disease Surveillance',
      specialty: 'Infectious Diseases & Epidemiology',
      institution: 'Tokyo Center for Global Health Research',
      country: 'Japan',
      orcid: '0000-0003-4119-7721',
      licenseNumber: 'JP-MHLW-392104',
      role: 'physician',
      verificationStatus: 'verified',
      avatarUrl: '/src/assets/images/avatar_dr_kenji_takahashi_1796651636601.jpg',
      bio: 'Epidemiologist specializing in genomic respiratory pathogen surveillance, antimicrobial resistance stewardship, and Western Pacific public health intelligence.',
      publicationsCount: 52,
      hIndex: 27,
      createdAt: '2025-03-01T11:30:00.000Z',
    },
    {
      id: 'usr_mensah',
      email: 'a.mensah@medinexus.org',
      passwordHash: hashPassword('MedinexusDemo2026!'),
      fullName: 'Dr. Amara Mensah, MBChB, MSc',
      title: 'Senior Fellow in Pulmonary & Critical Care Medicine',
      specialty: 'Pulmonology',
      institution: 'Korle Bu Clinical Research Consortium',
      country: 'Ghana',
      orcid: '0000-0001-9204-5538',
      licenseNumber: 'GH-MDC-51092',
      role: 'physician',
      verificationStatus: 'verified',
      bio: 'Investigating environmental respiratory morbidity, post-infectious airway remodeling, and scalable spirometry triage protocols.',
      publicationsCount: 23,
      hIndex: 14,
      createdAt: '2025-05-19T14:20:00.000Z',
    },
    {
      id: 'usr_lindqvist',
      email: 's.lindqvist@medinexus.org',
      passwordHash: hashPassword('MedinexusDemo2026!'),
      fullName: 'Prof. Henrik Lindqvist, PhD',
      title: 'Professor of Clinical Endocrinology & Metabolic Biometrics',
      specialty: 'Endocrinology',
      institution: 'Karolinska Metabolic Discovery Lab',
      country: 'Sweden',
      orcid: '0000-0004-7712-3044',
      licenseNumber: 'SE-HSL-67210',
      role: 'researcher',
      verificationStatus: 'verified',
      bio: 'Leads Nordic multi-omics longitudinal cohorts studying early insulin resistance trajectories and cardiometabolic risk stratification.',
      publicationsCount: 89,
      hIndex: 42,
      createdAt: '2025-01-10T08:15:00.000Z',
    },
    {
      id: 'usr_patel',
      email: 'r.patel@medinexus.org',
      passwordHash: hashPassword('MedinexusDemo2026!'),
      fullName: 'Dr. Roshni Patel, MD',
      title: 'Attending Neuroradiologist & AI Imaging Fellow',
      specialty: 'Radiology & Oncology',
      institution: 'National University Hospital Singapore',
      country: 'Singapore',
      orcid: '0000-0002-6619-8420',
      licenseNumber: 'SG-SMC-M44912',
      role: 'physician',
      verificationStatus: 'pending',
      bio: 'Focused on multi-parametric thoracic and neuroimaging biomarkers, de-identified DICOM registries, and clinical decision support validation.',
      publicationsCount: 19,
      hIndex: 11,
      createdAt: '2026-01-12T10:05:00.000Z',
    },
    {
      id: 'usr_admin',
      email: 'admin@medinexus.org',
      passwordHash: hashPassword('AdminDemo2026!'),
      fullName: 'Dr. Clara Lindholm, MD, JD',
      title: 'Chief Medical Governance & Compliance Officer',
      specialty: 'Health Informatics & Regulatory Governance',
      institution: 'MEDINEXUS International Governance Board',
      country: 'Netherlands',
      orcid: '0000-0001-5502-9910',
      licenseNumber: 'NL-BIG-9901842',
      role: 'admin',
      verificationStatus: 'verified',
      bio: 'Oversees international physician credential verification, GDPR/HIPAA research privacy compliance, and peer-review curation standards.',
      publicationsCount: 31,
      hIndex: 18,
      createdAt: '2024-11-01T08:00:00.000Z',
    },
  ];

  const publications: Publication[] = [
    {
      id: 'pub_framingham_2008',
      title: 'General Cardiovascular Risk Profile for Use in Primary Care: The Framingham Heart Study',
      authors: ['R. B. D’Agostino Sr', 'R. S. Vasan', 'M. J. Pencina', 'P. A. Wolf', 'W. B. Kannel'],
      journal: 'Circulation',
      year: 2008,
      specialty: 'Cardiology',
      studyType: 'Cohort Study',
      doi: '10.1161/CIRCULATIONAHA.107.699579',
      pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/18212285/',
      abstract:
        'A sex-specific multivariable risk factor algorithm developed from 8,491 Framingham Heart Study participants to estimate 10-year general cardiovascular disease risk using age, total and HDL cholesterol, systolic blood pressure, antihypertensive treatment, smoking, and diabetes status.',
      keyFindings: [
        'C-statistic discrimination of 0.763 in men and 0.793 in women for 10-year composite cardiovascular events.',
        'Established office-based and lipid-based global risk scoring baselines widely adapted in clinical prevention guidelines.',
      ],
      evidenceLevel: 'Level II',
      citationCount: 6840,
      dataSourceLabel: 'Verified Peer-Reviewed Record (PubMed / AHA)',
      moderationStatus: 'approved',
    },
    {
      id: 'pub_sprint_2015',
      title: 'A Randomized Trial of Intensive versus Standard Blood-Pressure Control (SPRINT)',
      authors: ['The SPRINT Research Group', 'J. T. Wright Jr', 'J. D. Williamson', 'P. K. Whelton'],
      journal: 'New England Journal of Medicine',
      year: 2015,
      specialty: 'Cardiology',
      studyType: 'Randomized Controlled Trial',
      doi: '10.1056/NEJMoa1511939',
      pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/26551272/',
      abstract:
        'Among 9,361 nondiabetic adults at elevated cardiovascular risk, targeting a systolic blood pressure of less than 120 mm Hg compared with less than 140 mm Hg significantly lowered rates of fatal and nonfatal major cardiovascular events and all-cause mortality.',
      keyFindings: [
        '25% lower relative hazard of the primary composite cardiovascular outcome (HR 0.75; 95% CI, 0.64–0.89).',
        '27% lower all-cause mortality accompanied by higher incidence of hypotension, syncope, and acute kidney injury monitoring events.',
      ],
      evidenceLevel: 'Level I',
      citationCount: 5412,
      dataSourceLabel: 'Verified Peer-Reviewed Record (NEJM / PubMed)',
      moderationStatus: 'approved',
    },
    {
      id: 'pub_recovery_2021',
      title: 'Dexamethasone in Hospitalized Patients with Covid-19 (RECOVERY Collaborative Group)',
      authors: ['P. Horby', 'W. S. Lim', 'J. R. Emberson', 'M. Mafham', 'M. J. Landray'],
      journal: 'New England Journal of Medicine',
      year: 2021,
      specialty: 'Infectious Diseases',
      studyType: 'Randomized Controlled Trial',
      doi: '10.1056/NEJMoa2021436',
      pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/32678530/',
      abstract:
        'Open-label controlled platform trial evaluating oral or intravenous dexamethasone (6 mg once daily for up to 10 days) versus usual care in hospitalized patients with acute viral pneumonia, demonstrating mortality benefit restricted to patients requiring respiratory support.',
      keyFindings: [
        '28-day mortality was 29.3% vs 41.4% among patients receiving invasive mechanical ventilation (rate ratio 0.64).',
        'No mortality benefit observed among patients not receiving supplemental oxygen at randomization.',
      ],
      evidenceLevel: 'Level I',
      citationCount: 8920,
      dataSourceLabel: 'Verified Peer-Reviewed Record (NEJM / PubMed)',
      moderationStatus: 'approved',
    },
    {
      id: 'pub_who_glass_2022',
      title: 'Global Antimicrobial Resistance and Use Surveillance System (GLASS) Report',
      authors: ['World Health Organization AMR Surveillance Division'],
      journal: 'WHO Technical Surveillance Publication',
      year: 2022,
      specialty: 'Infectious Diseases',
      studyType: 'Surveillance Report',
      doi: '10.1016/S2214-109X(22)00001-0',
      pubmedUrl: 'https://www.who.int/publications/i/item/9789240062702',
      abstract:
        'Comprehensive global surveillance synthesis covering bloodstream and urinary bacterial isolates across 127 participating territories, highlighting high median resistance rates in third-generation cephalosporin-resistant E. coli and carbapenem-resistant Klebsiella pneumoniae.',
      keyFindings: [
        'Median resistance rate of 42% for third-generation cephalosporin-resistant E. coli across reporting sites.',
        'Marked regional disparities in laboratory diagnostic coverage requiring standardized blood-culture quality denominators.',
      ],
      evidenceLevel: 'WHO/CDC Reference',
      citationCount: 1840,
      dataSourceLabel: 'WHO Reference Publication',
      moderationStatus: 'approved',
    },
    {
      id: 'pub_gold_copd_2024',
      title: 'Global Strategy for Prevention, Diagnosis and Management of COPD: GOLD Executive Summary',
      authors: ['A. Agustí', 'B. R. Celli', 'G. J. Criner', 'D. Halpin', 'M. Montes de Oca'],
      journal: 'European Respiratory Journal',
      year: 2023,
      specialty: 'Pulmonology',
      studyType: 'Clinical Guideline',
      doi: '10.1183/13993003.00239-2023',
      pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/36858443/',
      abstract:
        'Updated international consensus classification consolidating COPD exacerbation risk stratification into the ABE assessment framework and integrating blood eosinophil thresholds alongside spirometric confirmation.',
      keyFindings: [
        'Pre- and post-bronchodilator FEV1/FVC < 0.70 remains mandatory for diagnostic confirmation.',
        'Prior moderate-to-severe exacerbation frequency is the strongest longitudinal predictor of subsequent hospitalization risk.',
      ],
      evidenceLevel: 'WHO/CDC Reference',
      citationCount: 2150,
      dataSourceLabel: 'Verified Peer-Reviewed Record (ERJ / PubMed)',
      moderationStatus: 'approved',
    },
    {
      id: 'pub_findrisc_2003',
      title: 'The Diabetes Risk Score: A Practical Tool to Predict Type 2 Diabetes Risk',
      authors: ['J. Lindström', 'J. Tuomilehto'],
      journal: 'Diabetes Care',
      year: 2003,
      specialty: 'Endocrinology',
      studyType: 'Cohort Study',
      doi: '10.2337/diacare.26.3.725',
      pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/12610029/',
      abstract:
        'Prospective Finnish population cohort validation of a non-invasive multivariable diabetes risk score incorporating age, BMI, waist circumference, antihypertensive medication history, and prior elevated blood glucose.',
      keyFindings: [
        'Achieved area under the ROC curve of 0.85 in the primary cohort and 0.87 in an independent validation sample.',
        'Demonstrated feasibility of scalable population metabolic screening prior to laboratory OGTT confirmation.',
      ],
      evidenceLevel: 'Level II',
      citationCount: 3420,
      dataSourceLabel: 'Verified Peer-Reviewed Record (ADA / PubMed)',
      moderationStatus: 'approved',
    },
    {
      id: 'pub_empa_kidney_2023',
      title: 'Empagliflozin in Patients with Chronic Kidney Disease (EMPA-KIDNEY Collaborative)',
      authors: ['EMPA-KIDNEY Collaborative Group', 'W. G. Herrington', 'N. Staplin'],
      journal: 'New England Journal of Medicine',
      year: 2023,
      specialty: 'Nephrology & Endocrinology',
      studyType: 'Randomized Controlled Trial',
      doi: '10.1056/NEJMoa2204233',
      pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/36331190/',
      abstract:
        'Randomized trial across 6,609 patients with chronic kidney disease across a wide range of eGFR and albuminuria levels, evaluating SGLT2 inhibition on progression of kidney disease or death from cardiovascular causes.',
      keyFindings: [
        '28% relative reduction in progression of kidney disease or cardiovascular death (HR 0.72; 95% CI, 0.64–0.82).',
        'Consistent risk reduction across patients with and without baseline diabetes mellitus.',
      ],
      evidenceLevel: 'Level I',
      citationCount: 1620,
      dataSourceLabel: 'Verified Peer-Reviewed Record (NEJM / PubMed)',
      moderationStatus: 'approved',
    },
    {
      id: 'pub_lancet_ai_radiology_2023',
      title: 'Clinical Evaluation of Deep Learning Triage in Thoracic Imaging Screening Workflows',
      authors: ['K. Lång', 'V. Josefsson', 'A. M. Larsson', 'S. Larsson', 'I. Zackrisson'],
      journal: 'The Lancet Oncology',
      year: 2023,
      specialty: 'Radiology & Oncology',
      studyType: 'Randomized Controlled Trial',
      doi: '10.1016/S1470-2045(23)00298-X',
      pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/37536332/',
      abstract:
        'Prospective randomized safety analysis comparing AI-supported screen reading against standard double reading in population-based imaging screening, measuring cancer detection rate and radiologist screen-reading workload.',
      keyFindings: [
        'AI-supported workflow reduced screen-reading workload by 44.3% without lowering detection sensitivity.',
        'Confirmed requirement for prospective human specialist oversight and post-deployment calibration audits.',
      ],
      evidenceLevel: 'Level I',
      citationCount: 890,
      dataSourceLabel: 'Verified Peer-Reviewed Record (Lancet / PubMed)',
      moderationStatus: 'approved',
    },
  ];

  const bookmarks: Bookmark[] = [
    {
      id: 'bmk_1',
      userId: 'usr_reed',
      publicationId: 'pub_sprint_2015',
      collection: 'Hypertension Calibration',
      notes: 'Review SPRINT intensive SBP target subgroup stratification for European cohort alignment.',
      createdAt: '2026-10-14T10:15:00.000Z',
    },
    {
      id: 'bmk_2',
      userId: 'usr_reed',
      publicationId: 'pub_framingham_2008',
      collection: 'Risk Equations',
      notes: 'Baseline covariate coefficients reference.',
      createdAt: '2026-10-18T15:30:00.000Z',
    },
  ];

  const cases: ClinicalCase[] = [
    {
      id: 'case_01',
      title: 'Atypical Mediastinal Lymphadenopathy & Bilateral Peribronchovascular Infiltrates in Non-Smoker',
      specialty: 'Pulmonology & Radiology',
      ageBracket: '45–54 years',
      sex: 'Female',
      region: 'Western Europe',
      presentingSummary:
        'Synthetic de-identified teaching case: 48-year-old non-smoking adult presenting with 10 weeks of exertional dyspnea, dry cough, and mild evening low-grade fever. No occupational silica or bird-antigen exposure reported.',
      diagnosticWorkup:
        'High-resolution thoracic CT demonstrates symmetric bilateral hilar and mediastinal lymphadenopathy with subtle perilymphatic micronodules. Spirometry shows mild restrictive pattern (FVC 78% predicted, DLCO 69%). Serum ACE mildly elevated; QuantiFERON-TB negative.',
      clinicalQuestion:
        'What differential workup sequence best distinguishes early stage pulmonary sarcoidosis from lymphoproliferative or atypical fungal etiology prior to EBUS-TBNA?',
      imageUrl: '/src/assets/images/case_neuro_imaging_1796651635888.jpg',
      imageCaption: 'De-identified dual-pane thoracic cross-sectional CT/MRI reference display (demonstration asset).',
      authorId: 'usr_patel',
      authorName: 'Dr. Roshni Patel, MD',
      authorInstitution: 'National University Hospital Singapore',
      consentConfirmed: true,
      deidentifiedConfirmed: true,
      moderationStatus: 'approved',
      isDemonstrationData: true,
      createdAt: '2026-11-12T08:45:00.000Z',
      comments: [
        {
          id: 'cmt_1',
          caseId: 'case_01',
          authorId: 'usr_mensah',
          authorName: 'Dr. Amara Mensah, MBChB, MSc',
          authorSpecialty: 'Pulmonology',
          authorInstitution: 'Korle Bu Clinical Research Consortium',
          content:
            'Given perilymphatic distribution and negative interferon-gamma release assay, EBUS-TBNA targeting station 7 and 4R nodes with parallel bronchoalveolar lavage CD4/CD8 ratio remains the highest-yield diagnostic step while ruling out mycobacterial granulomas.',
          evidenceReference: 'ATS/ERS Sarcoidosis Diagnostic Practice Guideline (DOI: 10.1164/rccm.202002-0251ST)',
          createdAt: '2026-11-13T11:20:00.000Z',
        },
      ],
    },
    {
      id: 'case_02',
      title: 'Refractory Resistant Hypertension with Rapidly Progressive Albuminuria in Young Adult',
      specialty: 'Cardiology & Nephrology',
      ageBracket: '30–39 years',
      sex: 'Male',
      region: 'Northern Europe',
      presentingSummary:
        'Synthetic de-identified teaching case: 34-year-old adult with blood pressure 168/102 mmHg despite three-agent antihypertensive regimen including a thiazide-like diuretic, ARB, and calcium channel blocker.',
      diagnosticWorkup:
        'Renal duplex ultrasound shows asymmetrical resistive indices; morning plasma aldosterone-to-renin ratio elevated at 38. Spot urine albumin-to-creatinine ratio 420 mg/g; serum potassium 3.3 mmol/L.',
      clinicalQuestion:
        'When evaluating concurrent primary aldosteronism and suspected fibromuscular dysplasia, which confirmatory suppression protocol minimizes confounding while antihypertensive therapy is maintained?',
      authorId: 'usr_reed',
      authorName: 'Dr. Elizabeth Reed, MD, PhD',
      authorInstitution: 'Zurich University Heart & Vascular Institute',
      consentConfirmed: true,
      deidentifiedConfirmed: true,
      moderationStatus: 'approved',
      isDemonstrationData: true,
      createdAt: '2026-11-20T14:10:00.000Z',
      comments: [
        {
          id: 'cmt_2',
          caseId: 'case_02',
          authorId: 'usr_lindqvist',
          authorName: 'Prof. Henrik Lindqvist, PhD',
          authorSpecialty: 'Endocrinology',
          authorInstitution: 'Karolinska Metabolic Discovery Lab',
          content:
            'Transitioning temporarily to verapamil SR plus doxazosin where hemodynamically safe allows reliable seated saline infusion testing and adrenal vein sampling lateralization without renin suppression interference.',
          evidenceReference: 'Endocrine Society Primary Aldosteronism Guideline',
          createdAt: '2026-11-21T09:05:00.000Z',
        },
      ],
    },
  ];

  const forumThreads: ForumThread[] = [
    {
      id: 'thr_01',
      title: 'Cross-Ancestry Calibration Drift in Pooled Cardiovascular Risk Equations',
      specialty: 'Cardiology',
      authorId: 'usr_reed',
      authorName: 'Dr. Elizabeth Reed, MD, PhD',
      authorInstitution: 'Zurich University Heart & Vascular Institute',
      body: 'Our multicenter consortium observed systematic overprediction (+2.8% absolute risk) in Mediterranean cohorts and underprediction in South Asian urban registries. Seeking collaborating centers with longitudinal lipid + Lp(a) datasets to test recalibrated intercepts.',
      moderationStatus: 'approved',
      createdAt: '2026-11-28T09:15:00.000Z',
      replies: [
        {
          id: 'rep_1',
          authorId: 'usr_lindqvist',
          authorName: 'Prof. Henrik Lindqvist, PhD',
          authorSpecialty: 'Endocrinology',
          content:
            'Karolinska metabolic biobank has 14,200 subjects with 10-year adjudicated MACE follow-up and baseline ApoB/Lp(a). Happy to run federated validation scripts.',
          createdAt: '2026-11-28T13:40:00.000Z',
        },
      ],
    },
    {
      id: 'thr_02',
      title: 'Standardizing Blood Culture Denominators for WHO GLASS Antimicrobial Resistance Reporting',
      specialty: 'Infectious Diseases & Epidemiology',
      authorId: 'usr_takahashi',
      authorName: 'Dr. Kenji Takahashi, MD, MPH',
      authorInstitution: 'Tokyo Center for Global Health Research',
      body: 'In tertiary hospitals with selective blood-culture ordering, carbapenem resistance proportions appear artificially inflated compared with universal fever-protocol hospitals. How are regional surveillance teams adjusting for testing intensity?',
      moderationStatus: 'approved',
      createdAt: '2026-12-01T07:50:00.000Z',
      replies: [
        {
          id: 'rep_2',
          authorId: 'usr_mensah',
          authorName: 'Dr. Amara Mensah, MBChB, MSc',
          authorSpecialty: 'Pulmonology',
          content:
            'Stratifying resistance rates per 1,000 patient-days alongside positivity fraction helped normalize cross-ward reporting in our West African network.',
          createdAt: '2026-12-02T10:12:00.000Z',
        },
      ],
    },
  ];

  const collaborations: CollaborationRequest[] = [
    {
      id: 'col_1',
      fromUserId: 'usr_lindqvist',
      fromUserName: 'Prof. Henrik Lindqvist, PhD',
      fromInstitution: 'Karolinska Metabolic Discovery Lab',
      toUserId: 'usr_reed',
      toUserName: 'Dr. Elizabeth Reed, MD, PhD',
      projectTitle: 'Nordic–Alpine Cardiometabolic Federated Cohort Validation',
      message:
        'Inviting your Zurich cardiology cohort to join our harmonized 10-year atherosclerotic event calibration study using anonymized summary-level statistics.',
      status: 'pending',
      createdAt: '2026-12-03T11:00:00.000Z',
    },
    {
      id: 'col_2',
      fromUserId: 'usr_takahashi',
      fromUserName: 'Dr. Kenji Takahashi, MD, MPH',
      fromInstitution: 'Tokyo Center for Global Health Research',
      toUserId: 'usr_reed',
      toUserName: 'Dr. Elizabeth Reed, MD, PhD',
      projectTitle: 'Post-Viral Vascular Inflammation Biomarker Registry',
      message:
        'Exploring shared endothelial dysfunction endpoints between Western Pacific and Swiss hospitalized viral pneumonia cohorts.',
      status: 'accepted',
      createdAt: '2026-11-24T16:15:00.000Z',
    },
  ];

  const knowledge: KnowledgeArticle[] = [
    {
      id: 'knw_1',
      title: 'Microfluidic Single-Cell Liquid Biopsy Assays for Minimal Residual Disease Detection',
      category: 'Medical Technology',
      specialty: 'Radiology & Oncology',
      summary:
        'Advances in label-free inertial microfluidics and ultra-deep circulating tumor DNA sequencing are accelerating post-resection surveillance precision.',
      fullText:
        'High-throughput microfluidic enrichment paired with error-corrected duplex sequencing enables detection of circulating tumor DNA down to variant allele fractions below 0.01%. Clinical trials are currently evaluating whether ctDNA-guided adjuvant therapy de-escalation preserves disease-free survival while sparing unnecessary chemotherapy toxicity. Standardized pre-analytical plasma handling and cross-assay calibration remain central requirements before broad guideline adoption.',
      sourceOrganization: 'Nature Biomedical Engineering / Translational Oncology Review',
      sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/',
      publishedDate: '2026-11-18',
      readTimeMinutes: 6,
      imageUrl: '/src/assets/images/knowledge_biotech_lab_1796651637355.jpg',
    },
    {
      id: 'knw_2',
      title: '2024 ESC Guidelines for the Management of Elevated Blood Pressure and Hypertension',
      category: 'Clinical Guidelines',
      specialty: 'Cardiology',
      summary:
        'European Society of Cardiology introduces an "Elevated BP" category (120–139 / 70–89 mmHg) and emphasizes risk-stratified pharmacologic initiation.',
      fullText:
        'The updated ESC hypertension framework highlights out-of-office blood pressure confirmation (ABPM or HBPM), routine assessment of hypertension-mediated organ damage, and earlier combination therapy for individuals with elevated 10-year cardiovascular risk or established target-organ injury. Target systolic BP of 120–129 mmHg is recommended when tolerated by the patient.',
      sourceOrganization: 'European Society of Cardiology (ESC)',
      sourceUrl: 'https://www.escardio.org/Guidelines',
      publishedDate: '2026-10-29',
      readTimeMinutes: 8,
    },
    {
      id: 'knw_3',
      title: 'WHO Global Influenza & Respiratory Pathogen Genomic Surveillance Protocol (GISRS+)',
      category: 'Latest Discoveries',
      specialty: 'Infectious Diseases & Epidemiology',
      summary:
        'Integrated sentinel surveillance combining multiplex RT-PCR testing with real-time wastewater and hospital admission genomic sequencing.',
      fullText:
        'The expanded WHO GISRS+ network coordinates national influenza centers across more than 125 countries to monitor co-circulating influenza A/B, RSV, and SARS-CoV-2 lineages. Coupling sentinel swab positivity rates with severe acute respiratory infection (SARI) admission denominators improves early warning lead times for seasonal vaccine strain selection.',
      sourceOrganization: 'World Health Organization (WHO)',
      sourceUrl: 'https://www.who.int/initiatives/global-influenza-surveillance-and-response-system',
      publishedDate: '2026-11-04',
      readTimeMinutes: 5,
    },
    {
      id: 'knw_4',
      title: 'Federated Learning & Differential Privacy in Multi-Hospital Clinical Trials',
      category: 'Educational Monograph',
      specialty: 'Health Informatics',
      summary:
        'Architectural blueprint for training multi-institutional prognostic models without centralizing patient-level electronic health records.',
      fullText:
        'Under HIPAA and GDPR data minimization mandates, federated learning keeps raw clinical records inside each hospital firewall while transmitting only cryptographically aggregated gradient updates. Adding calibrated differential privacy noise and formal membership-inference auditing protects against gradient inversion attacks while preserving statistical power across diverse patient populations.',
      sourceOrganization: 'MEDINEXUS Privacy & Informatics Consortium',
      sourceUrl: 'https://www.who.int/',
      publishedDate: '2026-11-25',
      readTimeMinutes: 7,
    },
  ];

  const conferences: ConferenceEvent[] = [
    {
      id: 'conf_esc_2027',
      title: 'European Society of Cardiology (ESC) Annual Congress 2027',
      organizer: 'European Society of Cardiology',
      specialty: 'Cardiology',
      location: 'Madrid, Spain',
      format: 'Hybrid',
      startDate: '2027-08-27',
      endDate: '2027-08-30',
      cmeCredits: 28,
      websiteUrl: 'https://www.escardio.org/Congresses-Events/ESC-Congress',
      description:
        'Late-breaking clinical trials, preventive cardiology guidelines updates, and translational cardiovascular genomics symposia.',
    },
    {
      id: 'conf_escmid_2027',
      title: 'ESCMID Global Congress of Clinical Microbiology & Infectious Diseases',
      organizer: 'ESCMID',
      specialty: 'Infectious Diseases',
      location: 'Vienna, Austria',
      format: 'Hybrid',
      startDate: '2027-04-17',
      endDate: '2027-04-20',
      cmeCredits: 24,
      websiteUrl: 'https://www.escmid.org/',
      description:
        'Antimicrobial stewardship benchmarks, rapid molecular diagnostics, and global pandemic preparedness sessions.',
    },
    {
      id: 'conf_ats_2027',
      title: 'American Thoracic Society (ATS) International Conference',
      organizer: 'American Thoracic Society',
      specialty: 'Pulmonology',
      location: 'San Francisco, USA',
      format: 'In-Person',
      startDate: '2027-05-15',
      endDate: '2027-05-20',
      cmeCredits: 32,
      websiteUrl: 'https://conference.thoracic.org/',
      description:
        'Pulmonary critical care, interstitial lung disease biomarkers, and quantitative thoracic imaging advances.',
    },
    {
      id: 'conf_medinexus_symp',
      title: 'MEDINEXUS Global Health AI & Federated Epidemiology Symposium',
      organizer: 'MEDINEXUS Research Consortium',
      specialty: 'Health Informatics & AI',
      location: 'Geneva, Switzerland (Global Virtual Stream)',
      format: 'Virtual',
      startDate: '2027-02-18',
      endDate: '2027-02-19',
      cmeCredits: 12,
      websiteUrl: 'https://www.who.int/',
      description:
        'International workshop on clinical AI validation standards, cross-border GDPR/HIPAA research compliance, and open epidemiological benchmarks.',
    },
  ];

  // ISO 3166-1 numeric codes matching world-atlas/countries-110m.json
  const makeTrend = (r: number, a: number, v: number, c: number) => [
    { year: '2020', respiratory: Number((r * 1.15).toFixed(1)), amr: Number((a * 0.88).toFixed(1)), vectorBorne: Number((v * 0.85).toFixed(1)), cardiovascular: Number((c * 1.04).toFixed(1)) },
    { year: '2021', respiratory: Number((r * 1.32).toFixed(1)), amr: Number((a * 0.92).toFixed(1)), vectorBorne: Number((v * 0.9).toFixed(1)), cardiovascular: Number((c * 1.03).toFixed(1)) },
    { year: '2022', respiratory: Number((r * 1.18).toFixed(1)), amr: Number((a * 0.96).toFixed(1)), vectorBorne: Number((v * 0.95).toFixed(1)), cardiovascular: Number((c * 1.02).toFixed(1)) },
    { year: '2023', respiratory: Number((r * 1.06).toFixed(1)), amr: Number((a * 0.98).toFixed(1)), vectorBorne: Number((v * 1.02).toFixed(1)), cardiovascular: Number((c * 1.01).toFixed(1)) },
    { year: '2024', respiratory: Number((r * 1.02).toFixed(1)), amr: Number((a * 0.99).toFixed(1)), vectorBorne: Number((v * 1.01).toFixed(1)), cardiovascular: Number((c * 1.0).toFixed(1)) },
    { year: '2025', respiratory: r, amr: a, vectorBorne: v, cardiovascular: c },
  ];

  const countryStats: CountryDiseaseStat[] = [
    {
      isoNumeric: '840',
      isoAlpha3: 'USA',
      countryName: 'United States',
      whoRegion: 'AMRO',
      respiratoryPositivityPct: 11.4,
      amrResistanceIndex: 24.6,
      vectorBornePer100k: 3.2,
      cardiovascularMortalityPer100k: 162.4,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'CDC FluView & WHO GHO',
      lastUpdated: '2026-11-30',
      historicalTrend: makeTrend(11.4, 24.6, 3.2, 162.4),
      notes: 'Baseline respiratory sentinel positivity across outpatient ILINet clinics; cardiovascular mortality normalized per 100k.',
    },
    {
      isoNumeric: '826',
      isoAlpha3: 'GBR',
      countryName: 'United Kingdom',
      whoRegion: 'EURO',
      respiratoryPositivityPct: 10.8,
      amrResistanceIndex: 18.2,
      vectorBornePer100k: 0.4,
      cardiovascularMortalityPer100k: 121.0,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'UKHSA & WHO EURO',
      lastUpdated: '2026-11-30',
      historicalTrend: makeTrend(10.8, 18.2, 0.4, 121.0),
      notes: 'Low vector-borne endemicity; strong hospital antibiotic stewardship tracking via ESPAUR.',
    },
    {
      isoNumeric: '276',
      isoAlpha3: 'DEU',
      countryName: 'Germany',
      whoRegion: 'EURO',
      respiratoryPositivityPct: 12.1,
      amrResistanceIndex: 16.4,
      vectorBornePer100k: 0.7,
      cardiovascularMortalityPer100k: 138.5,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'Robert Koch Institute & ECDC',
      lastUpdated: '2026-11-29',
      historicalTrend: makeTrend(12.1, 16.4, 0.7, 138.5),
      notes: 'Sentinel respiratory surveillance (AGI); low carbapenem resistance relative to European median.',
    },
    {
      isoNumeric: '250',
      isoAlpha3: 'FRA',
      countryName: 'France',
      whoRegion: 'EURO',
      respiratoryPositivityPct: 11.2,
      amrResistanceIndex: 19.5,
      vectorBornePer100k: 1.1,
      cardiovascularMortalityPer100k: 104.2,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'Santé Publique France & WHO',
      lastUpdated: '2026-11-28',
      historicalTrend: makeTrend(11.2, 19.5, 1.1, 104.2),
      notes: 'Among lowest age-standardized cardiovascular mortality rates in Western Europe.',
    },
    {
      isoNumeric: '756',
      isoAlpha3: 'CHE',
      countryName: 'Switzerland',
      whoRegion: 'EURO',
      respiratoryPositivityPct: 9.6,
      amrResistanceIndex: 13.8,
      vectorBornePer100k: 0.6,
      cardiovascularMortalityPer100k: 98.4,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'FOPH Sentinella & ANRESIS',
      lastUpdated: '2026-11-28',
      historicalTrend: makeTrend(9.6, 13.8, 0.6, 98.4),
      notes: 'ANRESIS national AMR monitoring with strict inpatient carbapenem stewardship.',
    },
    {
      isoNumeric: '752',
      isoAlpha3: 'SWE',
      countryName: 'Sweden',
      whoRegion: 'EURO',
      respiratoryPositivityPct: 8.9,
      amrResistanceIndex: 11.2,
      vectorBornePer100k: 0.5,
      cardiovascularMortalityPer100k: 112.0,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'Folkhälsomyndigheten & WHO',
      lastUpdated: '2026-11-29',
      historicalTrend: makeTrend(8.9, 11.2, 0.5, 112.0),
      notes: 'Strama national program maintains one of the lowest AMR resistance indices globally.',
    },
    {
      isoNumeric: '392',
      isoAlpha3: 'JPN',
      countryName: 'Japan',
      whoRegion: 'WPRO',
      respiratoryPositivityPct: 10.3,
      amrResistanceIndex: 15.1,
      vectorBornePer100k: 0.3,
      cardiovascularMortalityPer100k: 94.1,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'NIID Japan & WHO WPRO',
      lastUpdated: '2026-11-30',
      historicalTrend: makeTrend(10.3, 15.1, 0.3, 94.1),
      notes: 'Low ischemic heart disease mortality; active winter influenza & RSV sentinel reporting.',
    },
    {
      isoNumeric: '410',
      isoAlpha3: 'KOR',
      countryName: 'South Korea',
      whoRegion: 'WPRO',
      respiratoryPositivityPct: 11.0,
      amrResistanceIndex: 22.8,
      vectorBornePer100k: 0.5,
      cardiovascularMortalityPer100k: 96.8,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'KDCA & WHO WPRO',
      lastUpdated: '2026-11-29',
      historicalTrend: makeTrend(11.0, 22.8, 0.5, 96.8),
      notes: 'Comprehensive hospital-wide Kor-GLASS antimicrobial resistance tracking.',
    },
    {
      isoNumeric: '702',
      isoAlpha3: 'SGP',
      countryName: 'Singapore',
      whoRegion: 'WPRO',
      respiratoryPositivityPct: 9.4,
      amrResistanceIndex: 20.4,
      vectorBornePer100k: 185.0,
      cardiovascularMortalityPer100k: 108.5,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'MOH Singapore & NEA',
      lastUpdated: '2026-11-30',
      historicalTrend: makeTrend(9.4, 20.4, 185.0, 108.5),
      notes: 'Equatorial dengue surveillance active year-round; Wolbachia vector control program monitored.',
    },
    {
      isoNumeric: '356',
      isoAlpha3: 'IND',
      countryName: 'India',
      whoRegion: 'SEARO',
      respiratoryPositivityPct: 13.8,
      amrResistanceIndex: 49.2,
      vectorBornePer100k: 112.4,
      cardiovascularMortalityPer100k: 268.0,
      dataProvenance: 'Demonstration Surveillance Model',
      sourceAgency: 'ICMR AMR Network & WHO SEARO Baseline',
      lastUpdated: '2026-11-25',
      historicalTrend: makeTrend(13.8, 49.2, 112.4, 268.0),
      notes: 'High tertiary-hospital gram-negative resistance burden and elevated premature cardiovascular risk.',
    },
    {
      isoNumeric: '156',
      isoAlpha3: 'CHN',
      countryName: 'China',
      whoRegion: 'WPRO',
      respiratoryPositivityPct: 14.2,
      amrResistanceIndex: 34.5,
      vectorBornePer100k: 4.8,
      cardiovascularMortalityPer100k: 245.3,
      dataProvenance: 'Demonstration Surveillance Model',
      sourceAgency: 'China CDC & CHINET Baseline',
      lastUpdated: '2026-11-26',
      historicalTrend: makeTrend(14.2, 34.5, 4.8, 245.3),
      notes: 'Sentinel acute respiratory surveillance and CHINET hospital microbiology trends.',
    },
    {
      isoNumeric: '076',
      isoAlpha3: 'BRA',
      countryName: 'Brazil',
      whoRegion: 'AMRO',
      respiratoryPositivityPct: 10.6,
      amrResistanceIndex: 36.8,
      vectorBornePer100k: 420.5,
      cardiovascularMortalityPer100k: 194.0,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'PAHO & Ministry of Health Brazil',
      lastUpdated: '2026-11-27',
      historicalTrend: makeTrend(10.6, 36.8, 420.5, 194.0),
      notes: 'Elevated seasonal arboviral (Dengue/Chikungunya) burden monitored via PAHO PLISA.',
    },
    {
      isoNumeric: '124',
      isoAlpha3: 'CAN',
      countryName: 'Canada',
      whoRegion: 'AMRO',
      respiratoryPositivityPct: 10.1,
      amrResistanceIndex: 16.9,
      vectorBornePer100k: 1.8,
      cardiovascularMortalityPer100k: 118.2,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'PHAC FluWatch & CARSS',
      lastUpdated: '2026-11-29',
      historicalTrend: makeTrend(10.1, 16.9, 1.8, 118.2),
      notes: 'National respiratory and antimicrobial stewardship reporting via PHAC.',
    },
    {
      isoNumeric: '036',
      isoAlpha3: 'AUS',
      countryName: 'Australia',
      whoRegion: 'WPRO',
      respiratoryPositivityPct: 8.4,
      amrResistanceIndex: 17.5,
      vectorBornePer100k: 6.2,
      cardiovascularMortalityPer100k: 109.6,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'Australian CDC & AURA',
      lastUpdated: '2026-11-28',
      historicalTrend: makeTrend(8.4, 17.5, 6.2, 109.6),
      notes: 'Southern hemisphere off-season baseline for respiratory viruses; AURA AMR monitoring.',
    },
    {
      isoNumeric: '710',
      isoAlpha3: 'ZAF',
      countryName: 'South Africa',
      whoRegion: 'AFRO',
      respiratoryPositivityPct: 12.7,
      amrResistanceIndex: 38.4,
      vectorBornePer100k: 24.0,
      cardiovascularMortalityPer100k: 224.8,
      dataProvenance: 'Demonstration Surveillance Model',
      sourceAgency: 'NICD & WHO AFRO Baseline',
      lastUpdated: '2026-11-24',
      historicalTrend: makeTrend(12.7, 38.4, 24.0, 224.8),
      notes: 'GERMS-SA hospital laboratory network tracking invasive bacterial and respiratory pathogens.',
    },
    {
      isoNumeric: '566',
      isoAlpha3: 'NGA',
      countryName: 'Nigeria',
      whoRegion: 'AFRO',
      respiratoryPositivityPct: 13.4,
      amrResistanceIndex: 52.1,
      vectorBornePer100k: 610.0,
      cardiovascularMortalityPer100k: 238.5,
      dataProvenance: 'Demonstration Surveillance Model',
      sourceAgency: 'NCDC & WHO AFRO Baseline',
      lastUpdated: '2026-11-22',
      historicalTrend: makeTrend(13.4, 52.1, 610.0, 238.5),
      notes: 'Malaria endemicity and expanding GLASS-aligned tertiary microbiology surveillance.',
    },
    {
      isoNumeric: '404',
      isoAlpha3: 'KEN',
      countryName: 'Kenya',
      whoRegion: 'AFRO',
      respiratoryPositivityPct: 11.9,
      amrResistanceIndex: 44.0,
      vectorBornePer100k: 340.0,
      cardiovascularMortalityPer100k: 205.1,
      dataProvenance: 'Demonstration Surveillance Model',
      sourceAgency: 'KEMRI & WHO AFRO Baseline',
      lastUpdated: '2026-11-23',
      historicalTrend: makeTrend(11.9, 44.0, 340.0, 205.1),
      notes: 'Strong coastal and highland sentinel surveillance via KEMRI research stations.',
    },
    {
      isoNumeric: '380',
      isoAlpha3: 'ITA',
      countryName: 'Italy',
      whoRegion: 'EURO',
      respiratoryPositivityPct: 11.8,
      amrResistanceIndex: 31.2,
      vectorBornePer100k: 1.9,
      cardiovascularMortalityPer100k: 129.4,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'ISS Italy & ECDC',
      lastUpdated: '2026-11-28',
      historicalTrend: makeTrend(11.8, 31.2, 1.9, 129.4),
      notes: 'RespiVirNet sentinel respiratory tracking and AR-ISS hospital resistance registry.',
    },
    {
      isoNumeric: '724',
      isoAlpha3: 'ESP',
      countryName: 'Spain',
      whoRegion: 'EURO',
      respiratoryPositivityPct: 10.9,
      amrResistanceIndex: 23.1,
      vectorBornePer100k: 1.4,
      cardiovascularMortalityPer100k: 106.8,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'ISCIII & ECDC',
      lastUpdated: '2026-11-29',
      historicalTrend: makeTrend(10.9, 23.1, 1.4, 106.8),
      notes: 'SiVIRA primary care respiratory surveillance and low ischemic heart disease mortality.',
    },
    {
      isoNumeric: '528',
      isoAlpha3: 'NLD',
      countryName: 'Netherlands',
      whoRegion: 'EURO',
      respiratoryPositivityPct: 9.8,
      amrResistanceIndex: 12.6,
      vectorBornePer100k: 0.4,
      cardiovascularMortalityPer100k: 114.7,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'RIVM & NethMap',
      lastUpdated: '2026-11-29',
      historicalTrend: makeTrend(9.8, 12.6, 0.4, 114.7),
      notes: 'Search-and-destroy MRSA containment policy maintains low hospital resistance rates.',
    },
    {
      isoNumeric: '484',
      isoAlpha3: 'MEX',
      countryName: 'Mexico',
      whoRegion: 'AMRO',
      respiratoryPositivityPct: 12.2,
      amrResistanceIndex: 37.9,
      vectorBornePer100k: 165.0,
      cardiovascularMortalityPer100k: 214.0,
      dataProvenance: 'Demonstration Surveillance Model',
      sourceAgency: 'SINAVE & PAHO Baseline',
      lastUpdated: '2026-11-26',
      historicalTrend: makeTrend(12.2, 37.9, 165.0, 214.0),
      notes: 'Cardiometabolic mortality and coastal arboviral trends tracked via PAHO.',
    },
    {
      isoNumeric: '682',
      isoAlpha3: 'SAU',
      countryName: 'Saudi Arabia',
      whoRegion: 'EMRO',
      respiratoryPositivityPct: 10.5,
      amrResistanceIndex: 29.4,
      vectorBornePer100k: 12.6,
      cardiovascularMortalityPer100k: 229.0,
      dataProvenance: 'Demonstration Surveillance Model',
      sourceAgency: 'Saudi CDC & WHO EMRO Baseline',
      lastUpdated: '2026-11-25',
      historicalTrend: makeTrend(10.5, 29.4, 12.6, 229.0),
      notes: 'Mass-gathering respiratory pathogen surveillance and metabolic screening registries.',
    },
    {
      isoNumeric: '764',
      isoAlpha3: 'THA',
      countryName: 'Thailand',
      whoRegion: 'SEARO',
      respiratoryPositivityPct: 10.7,
      amrResistanceIndex: 35.2,
      vectorBornePer100k: 148.0,
      cardiovascularMortalityPer100k: 142.5,
      dataProvenance: 'WHO/CDC Reference Baseline',
      sourceAgency: 'DDC Thailand & WHO SEARO',
      lastUpdated: '2026-11-27',
      historicalTrend: makeTrend(10.7, 35.2, 148.0, 142.5),
      notes: 'Universal health coverage surveillance capturing dengue and hospital AMR trends.',
    },
    {
      isoNumeric: '818',
      isoAlpha3: 'EGY',
      countryName: 'Egypt',
      whoRegion: 'EMRO',
      respiratoryPositivityPct: 12.5,
      amrResistanceIndex: 46.8,
      vectorBornePer100k: 8.4,
      cardiovascularMortalityPer100k: 298.0,
      dataProvenance: 'Demonstration Surveillance Model',
      sourceAgency: 'WHO EMRO Baseline',
      lastUpdated: '2026-11-24',
      historicalTrend: makeTrend(12.5, 46.8, 8.4, 298.0),
      notes: 'Cardiovascular prevention initiatives alongside GLASS antimicrobial resistance reporting.',
    },
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: 'aud_1',
      timestamp: '2026-12-06T09:12:00.000Z',
      actorId: 'usr_admin',
      actorEmail: 'admin@medinexus.org',
      actorRole: 'admin',
      action: 'CREDENTIAL_VERIFIED',
      resource: 'Dr. Elizabeth Reed, MD, PhD (CH-FMH-849201)',
      complianceTag: 'CREDENTIALS',
      outcome: 'SUCCESS',
    },
    {
      id: 'aud_2',
      timestamp: '2026-12-06T14:40:00.000Z',
      actorId: 'usr_patel',
      actorEmail: 'r.patel@medinexus.org',
      actorRole: 'physician',
      action: 'CASE_STUDY_PHI_SCREENING',
      resource: 'case_01',
      complianceTag: 'PRIVACY_PHI_CHECK',
      outcome: 'SUCCESS',
    },
  ];

  return {
    users,
    publications,
    bookmarks,
    cases,
    forumThreads,
    collaborations,
    knowledge,
    conferences,
    conferenceRegistrations: [
      { userId: 'usr_reed', conferenceId: 'conf_esc_2027', registeredAt: '2026-11-15T10:00:00.000Z' },
    ],
    countryStats,
    auditLogs,
  };
}

let cachedStore: StoreData | null = null;

export function getStore(): StoreData {
  if (cachedStore) return cachedStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      cachedStore = JSON.parse(raw) as StoreData;
      return cachedStore;
    }
  } catch (err) {
    console.error('Failed to read existing store, initializing fresh seed:', err);
  }
  cachedStore = createInitialSeedData();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(data: StoreData): void {
  cachedStore = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store to disk:', err);
  }
}

export function sanitizeUser(u: StoredUser): UserProfile {
  const { passwordHash: _omitted, ...safe } = u;
  return safe;
}

export function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): void {
  const store = getStore();
  const fullEntry: AuditLogEntry = {
    id: `aud_${crypto.randomBytes(6).toString('hex')}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  store.auditLogs.unshift(fullEntry);
  if (store.auditLogs.length > 250) {
    store.auditLogs = store.auditLogs.slice(0, 250);
  }
  saveStore(store);
}
