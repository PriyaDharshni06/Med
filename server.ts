import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type { PredictionInput, UserRole } from './src/types.ts';
import {
  type AuthenticatedRequest,
  hashPassword,
  optionalAuth,
  requireAdmin,
  requireAuth,
  signAuthToken,
  verifyPassword,
} from './server/auth.ts';
import { analyzeMedicalResearch, askResearchFollowUp } from './server/gemini.ts';
import { runDiseaseRiskModel } from './server/ml.ts';
import { appendAuditLog, getStore, sanitizeUser, saveStore } from './server/store.ts';

dotenv.config();

const PHI_PATTERN =
  /\b\d{3}-\d{2}-\d{4}\b|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|\b(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/i;

function isNonEmptyString(val: unknown, maxLen = 4000): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.length <= maxLen;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Allow the GitHub Pages frontend (different origin) to call this API
  app.use((req, res, next) => {
    const allowed = process.env.CORS_ORIGIN || '*';
    res.setHeader('Access-Control-Allow-Origin', allowed);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'MEDINEXUS API', timestamp: new Date().toISOString() });
  });

  // ---------------------------------------------------------------------------
  // Authentication & Registration
  // ---------------------------------------------------------------------------
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (!isNonEmptyString(email, 200) || !isNonEmptyString(password, 200)) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }
    const store = getStore();
    const user = store.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      appendAuditLog({
        actorId: 'anonymous',
        actorEmail: email.trim().toLowerCase(),
        actorRole: 'anonymous',
        action: 'LOGIN_FAILED',
        resource: 'auth',
        complianceTag: 'AUTH',
        outcome: 'BLOCKED',
      });
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const token = signAuthToken({ sub: user.id, email: user.email, role: user.role });
    appendAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'LOGIN_SUCCESS',
      resource: 'session',
      complianceTag: 'AUTH',
      outcome: 'SUCCESS',
    });
    res.json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/register', (req, res) => {
    const {
      email,
      password,
      fullName,
      title,
      specialty,
      institution,
      country,
      orcid,
      licenseNumber,
      role,
    } = req.body ?? {};

    if (
      !isNonEmptyString(email, 200) ||
      !isNonEmptyString(password, 200) ||
      password.length < 8 ||
      !isNonEmptyString(fullName, 160) ||
      !isNonEmptyString(specialty, 120) ||
      !isNonEmptyString(institution, 200) ||
      !isNonEmptyString(country, 100)
    ) {
      res.status(400).json({
        error:
          'All required registration fields (valid email, password >= 8 chars, full name, specialty, institution, country) must be provided.',
      });
      return;
    }

    const store = getStore();
    const normalizedEmail = email.trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const safeRole: UserRole = role === 'physician' ? 'physician' : 'researcher';
    const newUser = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      fullName: fullName.trim(),
      title: isNonEmptyString(title, 160) ? title.trim() : `${specialty.trim()} Specialist`,
      specialty: specialty.trim(),
      institution: institution.trim(),
      country: country.trim(),
      orcid: typeof orcid === 'string' ? orcid.trim().slice(0, 40) : '',
      licenseNumber: typeof licenseNumber === 'string' ? licenseNumber.trim().slice(0, 60) : '',
      role: safeRole,
      verificationStatus: 'pending' as const,
      bio: `Medical specialist in ${specialty.trim()} affiliated with ${institution.trim()}.`,
      publicationsCount: 0,
      hIndex: 0,
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    saveStore(store);

    const token = signAuthToken({ sub: newUser.id, email: newUser.email, role: newUser.role });
    appendAuditLog({
      actorId: newUser.id,
      actorEmail: newUser.email,
      actorRole: newUser.role,
      action: 'USER_REGISTERED_PENDING_VERIFICATION',
      resource: newUser.id,
      complianceTag: 'CREDENTIALS',
      outcome: 'SUCCESS',
    });

    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.authUser?.sub);
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  // ---------------------------------------------------------------------------
  // Medical Research Hub & AI Research Assistant
  // ---------------------------------------------------------------------------
  app.get('/api/research/publications', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const specialty = typeof req.query.specialty === 'string' ? req.query.specialty.trim() : 'All';
    const studyType = typeof req.query.studyType === 'string' ? req.query.studyType.trim() : 'All';

    const store = getStore();
    const filtered = store.publications.filter((pub) => {
      if (pub.moderationStatus !== 'approved') return false;
      if (specialty !== 'All' && !pub.specialty.toLowerCase().includes(specialty.toLowerCase())) {
        return false;
      }
      if (studyType !== 'All' && pub.studyType !== studyType) return false;
      if (q) {
        const hay = `${pub.title} ${pub.abstract} ${pub.journal} ${pub.authors.join(' ')} ${pub.specialty}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    res.json({ publications: filtered });
  });

  app.post('/api/research/ai-analyze', optionalAuth, async (req: AuthenticatedRequest, res) => {
    const { query } = req.body ?? {};
    if (!isNonEmptyString(query, 800)) {
      res.status(400).json({ error: 'Please provide a medical research query (max 800 characters).' });
      return;
    }

    const store = getStore();
    const terms = query
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 2);

    const scored = store.publications
      .filter((p) => p.moderationStatus === 'approved')
      .map((p) => {
        const hay = `${p.title} ${p.abstract} ${p.specialty} ${p.keyFindings.join(' ')}`.toLowerCase();
        const score = terms.reduce((acc, term) => (hay.includes(term) ? acc + 1 : acc), 0);
        return { pub: p, score };
      })
      .sort((a, b) => b.score - a.score);

    const matched = scored.filter((s) => s.score > 0).map((s) => s.pub);
    const contextPubs = matched.length > 0 ? matched.slice(0, 5) : scored.slice(0, 3).map((s) => s.pub);

    try {
      const synthesis = await analyzeMedicalResearch(query.trim(), contextPubs);
      appendAuditLog({
        actorId: req.authUser?.sub ?? 'anonymous',
        actorEmail: req.authUser?.email ?? 'guest',
        actorRole: req.authUser?.role ?? 'anonymous',
        action: 'AI_RESEARCH_SYNTHESIS',
        resource: query.trim().slice(0, 80),
        complianceTag: 'AI_QUERY',
        outcome: 'SUCCESS',
      });
      res.json(synthesis);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'AI synthesis failed.';
      console.error('Gemini research synthesis error:', error);
      res.status(502).json({
        error: `AI synthesis unavailable: ${message}`,
      });
    }
  });

  app.post('/api/research/ai-chat', optionalAuth, async (req: AuthenticatedRequest, res) => {
    const { question, history } = req.body ?? {};
    if (!isNonEmptyString(question, 1000)) {
      res.status(400).json({ error: 'Question is required (max 1000 characters).' });
      return;
    }
    const safeHistory = Array.isArray(history)
      ? history
          .filter(
            (m): m is { role: 'user' | 'assistant'; text: string } =>
              m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string'
          )
          .slice(-8)
      : [];

    const store = getStore();
    const terms = question.toLowerCase().split(/\s+/).filter((t) => t.length > 3);
    const matched = store.publications
      .filter((p) => p.moderationStatus === 'approved')
      .filter((p) => {
        const hay = `${p.title} ${p.abstract} ${p.specialty}`.toLowerCase();
        return terms.some((t) => hay.includes(t));
      })
      .slice(0, 4);

    try {
      const answer = await askResearchFollowUp(question.trim(), safeHistory, matched);
      res.json({ answer, referencedPublications: matched });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'AI assistant error.';
      console.error('Gemini follow-up error:', error);
      res.status(502).json({ error: `AI assistant error: ${message}` });
    }
  });

  app.get('/api/research/bookmarks', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const userBookmarks = store.bookmarks.filter((b) => b.userId === req.authUser?.sub);
    res.json({ bookmarks: userBookmarks });
  });

  app.post('/api/research/bookmarks', requireAuth, (req: AuthenticatedRequest, res) => {
    const { publicationId, collection, notes } = req.body ?? {};
    if (!isNonEmptyString(publicationId, 100)) {
      res.status(400).json({ error: 'publicationId is required.' });
      return;
    }
    const store = getStore();
    const pubExists = store.publications.some((p) => p.id === publicationId);
    if (!pubExists) {
      res.status(404).json({ error: 'Publication not found.' });
      return;
    }

    const existingIdx = store.bookmarks.findIndex(
      (b) => b.userId === req.authUser?.sub && b.publicationId === publicationId
    );

    if (existingIdx >= 0) {
      store.bookmarks.splice(existingIdx, 1);
      saveStore(store);
      res.json({ saved: false, bookmarks: store.bookmarks.filter((b) => b.userId === req.authUser?.sub) });
      return;
    }

    store.bookmarks.unshift({
      id: `bmk_${crypto.randomBytes(6).toString('hex')}`,
      userId: req.authUser!.sub,
      publicationId,
      collection: isNonEmptyString(collection, 80) ? collection.trim() : 'General Research',
      notes: typeof notes === 'string' ? notes.trim().slice(0, 500) : '',
      createdAt: new Date().toISOString(),
    });
    saveStore(store);
    res.status(201).json({ saved: true, bookmarks: store.bookmarks.filter((b) => b.userId === req.authUser?.sub) });
  });

  // ---------------------------------------------------------------------------
  // Disease Prediction Engine
  // ---------------------------------------------------------------------------
  app.post('/api/predict', optionalAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body as Partial<PredictionInput> | undefined;
    if (!body || !['cvd_10yr', 't2d_metabolic', 'copd_exacerbation'].includes(String(body.modelId))) {
      res.status(400).json({ error: 'Valid modelId (cvd_10yr, t2d_metabolic, or copd_exacerbation) is required.' });
      return;
    }

    const input: PredictionInput = {
      modelId: body.modelId as PredictionInput['modelId'],
      age: Number(body.age ?? 54),
      sex: body.sex === 'female' ? 'female' : 'male',
      systolicBp: Number(body.systolicBp ?? 128),
      totalCholesterolMgDl: Number(body.totalCholesterolMgDl ?? 200),
      hdlCholesterolMgDl: Number(body.hdlCholesterolMgDl ?? 50),
      bmi: Number(body.bmi ?? 26.8),
      fastingGlucoseMgDl: Number(body.fastingGlucoseMgDl ?? 98),
      fev1PercentPredicted: Number(body.fev1PercentPredicted ?? 82),
      priorExacerbationsPerYear: Number(body.priorExacerbationsPerYear ?? 0),
      smoker: Boolean(body.smoker),
      hypertensionTreatment: Boolean(body.hypertensionTreatment),
      familyHistoryMetabolic: Boolean(body.familyHistoryMetabolic),
    };

    const result = runDiseaseRiskModel(input);
    appendAuditLog({
      actorId: req.authUser?.sub ?? 'anonymous',
      actorEmail: req.authUser?.email ?? 'guest',
      actorRole: req.authUser?.role ?? 'anonymous',
      action: `RUN_PREDICTION_MODEL_${input.modelId.toUpperCase()}`,
      resource: 'ml_research_engine',
      complianceTag: 'PREDICTION',
      outcome: 'SUCCESS',
    });
    res.json(result);
  });

  // ---------------------------------------------------------------------------
  // Global Disease Monitoring
  // ---------------------------------------------------------------------------
  app.get('/api/global-monitoring', (req, res) => {
    const region = typeof req.query.region === 'string' ? req.query.region.trim() : 'ALL';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const store = getStore();
    const countries = store.countryStats.filter((c) => {
      if (region !== 'ALL' && c.whoRegion !== region) return false;
      if (q && !c.countryName.toLowerCase().includes(q) && !c.isoAlpha3.toLowerCase().includes(q)) return false;
      return true;
    });
    res.json({ countries, totalCountriesIndexed: store.countryStats.length });
  });

  // ---------------------------------------------------------------------------
  // Doctor Network, Collaboration & Forum
  // ---------------------------------------------------------------------------
  app.get('/api/network/doctors', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const specialty = typeof req.query.specialty === 'string' ? req.query.specialty.trim() : 'All';
    const store = getStore();
    const doctors = store.users
      .filter((u) => u.role !== 'admin')
      .filter((u) => {
        if (specialty !== 'All' && !u.specialty.toLowerCase().includes(specialty.toLowerCase())) return false;
        if (q) {
          const hay = `${u.fullName} ${u.specialty} ${u.institution} ${u.country}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .map(sanitizeUser);
    res.json({ doctors });
  });

  app.get('/api/network/threads', (_req, res) => {
    const store = getStore();
    const threads = store.forumThreads.filter((t) => t.moderationStatus === 'approved');
    res.json({ threads });
  });

  app.post('/api/network/threads', requireAuth, (req: AuthenticatedRequest, res) => {
    const { title, specialty, body } = req.body ?? {};
    if (!isNonEmptyString(title, 200) || !isNonEmptyString(specialty, 100) || !isNonEmptyString(body, 3000)) {
      res.status(400).json({ error: 'Title, specialty, and discussion body are required.' });
      return;
    }
    const store = getStore();
    const author = store.users.find((u) => u.id === req.authUser?.sub);
    if (!author) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const thread = {
      id: `thr_${crypto.randomBytes(6).toString('hex')}`,
      title: title.trim(),
      specialty: specialty.trim(),
      authorId: author.id,
      authorName: author.fullName,
      authorInstitution: author.institution,
      body: body.trim(),
      moderationStatus: 'approved' as const,
      createdAt: new Date().toISOString(),
      replies: [],
    };
    store.forumThreads.unshift(thread);
    saveStore(store);
    res.status(201).json({ thread });
  });

  app.post('/api/network/threads/:id/replies', requireAuth, (req: AuthenticatedRequest, res) => {
    const { content } = req.body ?? {};
    if (!isNonEmptyString(content, 2000)) {
      res.status(400).json({ error: 'Reply content is required.' });
      return;
    }
    const store = getStore();
    const thread = store.forumThreads.find((t) => t.id === req.params.id);
    if (!thread) {
      res.status(404).json({ error: 'Discussion thread not found.' });
      return;
    }
    const author = store.users.find((u) => u.id === req.authUser?.sub);
    if (!author) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const reply = {
      id: `rep_${crypto.randomBytes(6).toString('hex')}`,
      authorId: author.id,
      authorName: author.fullName,
      authorSpecialty: author.specialty,
      content: content.trim(),
      createdAt: new Date().toISOString(),
    };
    thread.replies.push(reply);
    saveStore(store);
    res.status(201).json({ thread });
  });

  app.post('/api/network/collaborations', requireAuth, (req: AuthenticatedRequest, res) => {
    const { toUserId, projectTitle, message } = req.body ?? {};
    if (!isNonEmptyString(toUserId, 80) || !isNonEmptyString(projectTitle, 200) || !isNonEmptyString(message, 1500)) {
      res.status(400).json({ error: 'Target specialist, project title, and proposal message are required.' });
      return;
    }
    const store = getStore();
    const fromUser = store.users.find((u) => u.id === req.authUser?.sub);
    const toUser = store.users.find((u) => u.id === toUserId);
    if (!fromUser || !toUser) {
      res.status(404).json({ error: 'Researcher profile not found.' });
      return;
    }
    if (fromUser.id === toUser.id) {
      res.status(400).json({ error: 'Cannot send a collaboration request to yourself.' });
      return;
    }

    const reqItem = {
      id: `col_${crypto.randomBytes(6).toString('hex')}`,
      fromUserId: fromUser.id,
      fromUserName: fromUser.fullName,
      fromInstitution: fromUser.institution,
      toUserId: toUser.id,
      toUserName: toUser.fullName,
      projectTitle: projectTitle.trim(),
      message: message.trim(),
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    store.collaborations.unshift(reqItem);
    saveStore(store);
    res.status(201).json({ collaboration: reqItem });
  });

  app.patch('/api/network/collaborations/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const { status } = req.body ?? {};
    if (status !== 'accepted' && status !== 'declined') {
      res.status(400).json({ error: 'Status must be accepted or declined.' });
      return;
    }
    const store = getStore();
    const collab = store.collaborations.find((c) => c.id === req.params.id);
    if (!collab) {
      res.status(404).json({ error: 'Collaboration request not found.' });
      return;
    }
    if (collab.toUserId !== req.authUser?.sub && req.authUser?.role !== 'admin') {
      res.status(403).json({ error: 'Only the recipient can respond to this collaboration request.' });
      return;
    }
    collab.status = status;
    saveStore(store);
    res.json({ collaboration: collab });
  });

  // ---------------------------------------------------------------------------
  // Clinical Case Study Hub (with PHI & Consent Guardrails)
  // ---------------------------------------------------------------------------
  app.get('/api/cases', (req, res) => {
    const specialty = typeof req.query.specialty === 'string' ? req.query.specialty.trim() : 'All';
    const store = getStore();
    const cases = store.cases.filter((c) => {
      if (c.moderationStatus !== 'approved') return false;
      if (specialty !== 'All' && !c.specialty.toLowerCase().includes(specialty.toLowerCase())) return false;
      return true;
    });
    res.json({ cases });
  });

  app.post('/api/cases', requireAuth, (req: AuthenticatedRequest, res) => {
    const {
      title,
      specialty,
      ageBracket,
      sex,
      region,
      presentingSummary,
      diagnosticWorkup,
      clinicalQuestion,
      imageDataUrl,
      imageCaption,
      consentConfirmed,
      deidentifiedConfirmed,
    } = req.body ?? {};

    if (consentConfirmed !== true || deidentifiedConfirmed !== true) {
      appendAuditLog({
        actorId: req.authUser!.sub,
        actorEmail: req.authUser!.email,
        actorRole: req.authUser!.role,
        action: 'CASE_UPLOAD_MISSING_CONSENT',
        resource: 'clinical_cases',
        complianceTag: 'PRIVACY_PHI_CHECK',
        outcome: 'BLOCKED',
      });
      res.status(400).json({
        error: 'Explicit patient informed consent and HIPAA/GDPR de-identification confirmation are mandatory.',
      });
      return;
    }

    if (
      !isNonEmptyString(title, 200) ||
      !isNonEmptyString(specialty, 100) ||
      !isNonEmptyString(ageBracket, 40) ||
      !isNonEmptyString(presentingSummary, 3000) ||
      !isNonEmptyString(diagnosticWorkup, 3000) ||
      !isNonEmptyString(clinicalQuestion, 1200)
    ) {
      res.status(400).json({ error: 'All required clinical case study fields must be completed.' });
      return;
    }

    const combinedText = `${title} ${presentingSummary} ${diagnosticWorkup} ${clinicalQuestion}`;
    if (PHI_PATTERN.test(combinedText)) {
      appendAuditLog({
        actorId: req.authUser!.sub,
        actorEmail: req.authUser!.email,
        actorRole: req.authUser!.role,
        action: 'CASE_UPLOAD_PHI_DETECTED',
        resource: 'clinical_cases',
        complianceTag: 'PRIVACY_PHI_CHECK',
        outcome: 'BLOCKED',
      });
      res.status(400).json({
        error:
          'Potential direct patient identifier (email, phone number, or SSN pattern) detected. Remove all identifiers before uploading.',
      });
      return;
    }

    let safeImageUrl: string | undefined;
    if (typeof imageDataUrl === 'string' && imageDataUrl.trim().length > 0) {
      if (
        imageDataUrl.startsWith('data:image/png;base64,') ||
        imageDataUrl.startsWith('data:image/jpeg;base64,') ||
        imageDataUrl.startsWith('data:image/webp;base64,')
      ) {
        if (imageDataUrl.length <= 2_500_000) {
          safeImageUrl = imageDataUrl;
        } else {
          res.status(400).json({ error: 'Medical image upload exceeds 1.8 MB limit.' });
          return;
        }
      } else {
        res.status(400).json({ error: 'Medical image must be PNG, JPEG, or WebP format.' });
        return;
      }
    }

    const store = getStore();
    const author = store.users.find((u) => u.id === req.authUser?.sub);
    if (!author) {
      res.status(404).json({ error: 'Author profile not found.' });
      return;
    }

    const newCase = {
      id: `case_${crypto.randomBytes(6).toString('hex')}`,
      title: title.trim(),
      specialty: specialty.trim(),
      ageBracket: ageBracket.trim(),
      sex: (sex === 'Female' || sex === 'Male' ? sex : 'Unspecified') as 'Female' | 'Male' | 'Unspecified',
      region: isNonEmptyString(region, 80) ? region.trim() : author.country,
      presentingSummary: presentingSummary.trim(),
      diagnosticWorkup: diagnosticWorkup.trim(),
      clinicalQuestion: clinicalQuestion.trim(),
      imageUrl: safeImageUrl,
      imageCaption: typeof imageCaption === 'string' ? imageCaption.trim().slice(0, 200) : undefined,
      authorId: author.id,
      authorName: author.fullName,
      authorInstitution: author.institution,
      consentConfirmed: true,
      deidentifiedConfirmed: true,
      moderationStatus: 'approved' as const,
      isDemonstrationData: true,
      createdAt: new Date().toISOString(),
      comments: [],
    };

    store.cases.unshift(newCase);
    saveStore(store);

    appendAuditLog({
      actorId: author.id,
      actorEmail: author.email,
      actorRole: author.role,
      action: 'CASE_STUDY_CREATED',
      resource: newCase.id,
      complianceTag: 'PRIVACY_PHI_CHECK',
      outcome: 'SUCCESS',
    });

    res.status(201).json({ caseStudy: newCase });
  });

  app.post('/api/cases/:id/comments', requireAuth, (req: AuthenticatedRequest, res) => {
    const { content, evidenceReference } = req.body ?? {};
    if (!isNonEmptyString(content, 2000)) {
      res.status(400).json({ error: 'Specialist comment content is required.' });
      return;
    }
    const store = getStore();
    const caseItem = store.cases.find((c) => c.id === req.params.id);
    if (!caseItem) {
      res.status(404).json({ error: 'Clinical case not found.' });
      return;
    }
    const author = store.users.find((u) => u.id === req.authUser?.sub);
    if (!author) {
      res.status(404).json({ error: 'Author profile not found.' });
      return;
    }

    caseItem.comments.push({
      id: `cmt_${crypto.randomBytes(6).toString('hex')}`,
      caseId: caseItem.id,
      authorId: author.id,
      authorName: author.fullName,
      authorSpecialty: author.specialty,
      authorInstitution: author.institution,
      content: content.trim(),
      evidenceReference: typeof evidenceReference === 'string' ? evidenceReference.trim().slice(0, 250) : undefined,
      createdAt: new Date().toISOString(),
    });
    saveStore(store);
    res.status(201).json({ caseStudy: caseItem });
  });

  // ---------------------------------------------------------------------------
  // Knowledge Center & Conferences
  // ---------------------------------------------------------------------------
  app.get('/api/knowledge', (_req, res) => {
    const store = getStore();
    res.json({ articles: store.knowledge });
  });

  app.get('/api/conferences', optionalAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const registeredIds = req.authUser
      ? store.conferenceRegistrations
          .filter((r) => r.userId === req.authUser?.sub)
          .map((r) => r.conferenceId)
      : [];
    res.json({ conferences: store.conferences, registeredIds });
  });

  app.post('/api/conferences/:id/register', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const conf = store.conferences.find((c) => c.id === req.params.id);
    if (!conf) {
      res.status(404).json({ error: 'Conference not found.' });
      return;
    }
    const idx = store.conferenceRegistrations.findIndex(
      (r) => r.userId === req.authUser?.sub && r.conferenceId === conf.id
    );
    if (idx >= 0) {
      store.conferenceRegistrations.splice(idx, 1);
      saveStore(store);
      res.json({
        registered: false,
        registeredIds: store.conferenceRegistrations
          .filter((r) => r.userId === req.authUser?.sub)
          .map((r) => r.conferenceId),
      });
      return;
    }
    store.conferenceRegistrations.push({
      userId: req.authUser!.sub,
      conferenceId: conf.id,
      registeredAt: new Date().toISOString(),
    });
    saveStore(store);
    res.status(201).json({
      registered: true,
      registeredIds: store.conferenceRegistrations
        .filter((r) => r.userId === req.authUser?.sub)
        .map((r) => r.conferenceId),
    });
  });

  // ---------------------------------------------------------------------------
  // Professional Personalized Dashboard
  // ---------------------------------------------------------------------------
  app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.authUser?.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const userBookmarks = store.bookmarks.filter((b) => b.userId === user.id);
    const savedPublications = userBookmarks
      .map((b) => ({
        bookmark: b,
        publication: store.publications.find((p) => p.id === b.publicationId),
      }))
      .filter((item) => Boolean(item.publication));

    const collaborations = store.collaborations.filter(
      (c) => c.toUserId === user.id || c.fromUserId === user.id
    );

    const registeredConferenceIds = store.conferenceRegistrations
      .filter((r) => r.userId === user.id)
      .map((r) => r.conferenceId);

    const upcomingConferences = store.conferences.filter((c) => registeredConferenceIds.includes(c.id));

    const recommendedPublications = store.publications
      .filter((p) => p.moderationStatus === 'approved')
      .sort((a, b) => {
        const aMatch = a.specialty.toLowerCase().includes(user.specialty.toLowerCase().split(' ')[0]) ? 1 : 0;
        const bMatch = b.specialty.toLowerCase().includes(user.specialty.toLowerCase().split(' ')[0]) ? 1 : 0;
        return bMatch - aMatch || b.citationCount - a.citationCount;
      })
      .slice(0, 4);

    const userLogs = store.auditLogs.filter((l) => l.actorId === user.id).slice(0, 8);

    res.json({
      profile: sanitizeUser(user),
      savedPublications,
      collaborations,
      upcomingConferences,
      allConferencesCount: store.conferences.length,
      recommendedPublications,
      recentActivity: userLogs,
      diseaseTrendHighlights: store.countryStats.slice(0, 4),
    });
  });

  // ---------------------------------------------------------------------------
  // Administrator Governance & Moderation Endpoints (RBAC Protected)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/overview', requireAdmin, (_req: AuthenticatedRequest, res) => {
    const store = getStore();
    res.json({
      users: store.users.map(sanitizeUser),
      publications: store.publications,
      cases: store.cases,
      threads: store.forumThreads,
      auditLogs: store.auditLogs.slice(0, 60),
      metrics: {
        totalUsers: store.users.length,
        verifiedDoctors: store.users.filter((u) => u.verificationStatus === 'verified').length,
        pendingVerification: store.users.filter((u) => u.verificationStatus === 'pending').length,
        approvedPublications: store.publications.filter((p) => p.moderationStatus === 'approved').length,
        activeCases: store.cases.filter((c) => c.moderationStatus === 'approved').length,
        auditEventsCount: store.auditLogs.length,
      },
    });
  });

  app.patch('/api/admin/users/:id/verify', requireAdmin, (req: AuthenticatedRequest, res) => {
    const { verificationStatus } = req.body ?? {};
    if (!['verified', 'pending', 'flagged'].includes(verificationStatus)) {
      res.status(400).json({ error: 'Invalid verificationStatus.' });
      return;
    }
    const store = getStore();
    const target = store.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    target.verificationStatus = verificationStatus;
    saveStore(store);

    appendAuditLog({
      actorId: req.authUser!.sub,
      actorEmail: req.authUser!.email,
      actorRole: 'admin',
      action: `CREDENTIAL_STATUS_${verificationStatus.toUpperCase()}`,
      resource: `${target.fullName} (${target.id})`,
      complianceTag: 'CREDENTIALS',
      outcome: 'SUCCESS',
    });

    res.json({ user: sanitizeUser(target) });
  });

  app.patch('/api/admin/cases/:id/moderate', requireAdmin, (req: AuthenticatedRequest, res) => {
    const { moderationStatus } = req.body ?? {};
    if (!['approved', 'pending', 'flagged'].includes(moderationStatus)) {
      res.status(400).json({ error: 'Invalid moderationStatus.' });
      return;
    }
    const store = getStore();
    const target = store.cases.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Case study not found.' });
      return;
    }
    target.moderationStatus = moderationStatus;
    saveStore(store);

    appendAuditLog({
      actorId: req.authUser!.sub,
      actorEmail: req.authUser!.email,
      actorRole: 'admin',
      action: `CASE_MODERATION_${moderationStatus.toUpperCase()}`,
      resource: target.id,
      complianceTag: 'MODERATION',
      outcome: 'SUCCESS',
    });

    res.json({ caseStudy: target });
  });

  app.patch('/api/admin/threads/:id/moderate', requireAdmin, (req: AuthenticatedRequest, res) => {
    const { moderationStatus } = req.body ?? {};
    if (moderationStatus !== 'approved' && moderationStatus !== 'flagged') {
      res.status(400).json({ error: 'Invalid moderationStatus.' });
      return;
    }
    const store = getStore();
    const target = store.forumThreads.find((t) => t.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Forum thread not found.' });
      return;
    }
    target.moderationStatus = moderationStatus;
    saveStore(store);

    appendAuditLog({
      actorId: req.authUser!.sub,
      actorEmail: req.authUser!.email,
      actorRole: 'admin',
      action: `THREAD_MODERATION_${moderationStatus.toUpperCase()}`,
      resource: target.id,
      complianceTag: 'MODERATION',
      outcome: 'SUCCESS',
    });

    res.json({ thread: target });
  });

  app.post('/api/admin/publications', requireAdmin, (req: AuthenticatedRequest, res) => {
    const { title, authors, journal, year, specialty, studyType, doi, pubmedUrl, abstract, evidenceLevel } =
      req.body ?? {};
    if (
      !isNonEmptyString(title, 300) ||
      !isNonEmptyString(journal, 160) ||
      !isNonEmptyString(specialty, 100) ||
      !isNonEmptyString(doi, 120) ||
      !isNonEmptyString(abstract, 2500)
    ) {
      res.status(400).json({ error: 'Title, journal, specialty, DOI, and abstract are required.' });
      return;
    }
    const store = getStore();
    const newPub = {
      id: `pub_${crypto.randomBytes(6).toString('hex')}`,
      title: title.trim(),
      authors: Array.isArray(authors)
        ? authors.map((a) => String(a).trim()).filter(Boolean)
        : String(authors || 'Curated Consortium').split(',').map((s) => s.trim()),
      journal: journal.trim(),
      year: Number(year) || 2026,
      specialty: specialty.trim(),
      studyType: (studyType || 'Cohort Study') as 'Cohort Study',
      doi: doi.trim(),
      pubmedUrl:
        typeof pubmedUrl === 'string' && pubmedUrl.startsWith('https://')
          ? pubmedUrl.trim()
          : `https://doi.org/${encodeURIComponent(doi.trim())}`,
      abstract: abstract.trim(),
      keyFindings: ['Added via MEDINEXUS editorial curation desk.'],
      evidenceLevel: (evidenceLevel || 'Level II') as 'Level II',
      citationCount: 0,
      dataSourceLabel: 'Editorial Curated Record',
      moderationStatus: 'approved' as const,
    };
    store.publications.unshift(newPub);
    saveStore(store);

    appendAuditLog({
      actorId: req.authUser!.sub,
      actorEmail: req.authUser!.email,
      actorRole: 'admin',
      action: 'PUBLICATION_ADDED',
      resource: newPub.doi,
      complianceTag: 'MODERATION',
      outcome: 'SUCCESS',
    });

    res.status(201).json({ publication: newPub });
  });

  app.patch('/api/admin/publications/:id/moderate', requireAdmin, (req: AuthenticatedRequest, res) => {
    const { moderationStatus } = req.body ?? {};
    if (!['approved', 'pending', 'archived'].includes(moderationStatus)) {
      res.status(400).json({ error: 'Invalid moderationStatus.' });
      return;
    }
    const store = getStore();
    const pub = store.publications.find((p) => p.id === req.params.id);
    if (!pub) {
      res.status(404).json({ error: 'Publication not found.' });
      return;
    }
    pub.moderationStatus = moderationStatus;
    saveStore(store);

    appendAuditLog({
      actorId: req.authUser!.sub,
      actorEmail: req.authUser!.email,
      actorRole: 'admin',
      action: `PUBLICATION_${moderationStatus.toUpperCase()}`,
      resource: pub.doi,
      complianceTag: 'MODERATION',
      outcome: 'SUCCESS',
    });

    res.json({ publication: pub });
  });

  // ---------------------------------------------------------------------------
  // Vite / Static Frontend Serving
  // ---------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`MEDINEXUS platform listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MEDINEXUS server:', err);
  process.exit(1);
});
