import { Router } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'devorbit-admin-secret-2026';

const router = Router();

function adminAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    req.admin = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

const DEFAULT_SECTIONS = [
  {
    title: 'Personal Information',
    description: 'Tell us about yourself',
    stepOrder: 1,
    questions: [
      { fieldName: 'fullName', questionText: 'Full Name', fieldType: 'text', required: true, displayOrder: 1 },
      { fieldName: 'fatherName', questionText: "Father's Name", fieldType: 'text', required: true, displayOrder: 2 },
      { fieldName: 'email', questionText: 'Email Address', fieldType: 'email', required: true, displayOrder: 3, validationRules: { pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' } },
      { fieldName: 'phone', questionText: 'Phone Number', fieldType: 'tel', required: true, displayOrder: 4, validationRules: { pattern: '^[\\d\\s\\-\\+\\(\\)]{7,20}$' } },
      { fieldName: 'address', questionText: 'Address', fieldType: 'text', required: false, displayOrder: 5 },
      { fieldName: 'dateOfBirth', questionText: 'Date of Birth', fieldType: 'date', required: false, displayOrder: 6 },
      { fieldName: 'gender', questionText: 'Gender', fieldType: 'select', required: false, displayOrder: 7, options: ['Male', 'Female', 'Other', 'Prefer not to say'] },
      { fieldName: 'category', questionText: 'Category', fieldType: 'text', required: false, displayOrder: 8 },
    ],
  },
  {
    title: 'Education',
    description: 'Your educational background',
    stepOrder: 2,
    questions: [
      { fieldName: 'degree', questionText: 'Degree / Qualification', fieldType: 'text', required: true, displayOrder: 1 },
      { fieldName: 'institution', questionText: 'Institution / University', fieldType: 'text', required: true, displayOrder: 2 },
      { fieldName: 'graduationDate', questionText: 'Year of Graduation', fieldType: 'text', required: true, displayOrder: 3, validationRules: { pattern: '^(19[5-9]\\d|20[0-3]\\d)$' } },
      { fieldName: 'otherEducation', questionText: 'Other Education Details', fieldType: 'textarea', required: false, displayOrder: 4 },
    ],
  },
  {
    title: 'Experience & Skills',
    description: 'Your professional experience and technical skills',
    stepOrder: 3,
    questions: [
      { fieldName: 'hasExperience', questionText: 'Do you have previous work experience?', fieldType: 'radio', required: true, displayOrder: 1, options: ['Yes', 'No'] },
      { fieldName: 'role', questionText: 'Which program are you applying for?', fieldType: 'select', required: true, displayOrder: 2, options: ['Web Development', 'Mobile Development', 'UI/UX Design', 'QA Testing', 'Data Science', 'AI/ML', 'Digital Marketing'] },
      { fieldName: 'technicalSkills', questionText: 'Technical Skills', fieldType: 'textarea', required: true, displayOrder: 3, placeholder: 'List your relevant technical skills...' },
      { fieldName: 'experienceDetail', questionText: 'Experience Details', fieldType: 'textarea', required: false, displayOrder: 4, placeholder: 'Describe your previous experience...' },
      { fieldName: 'projects', questionText: 'Projects', fieldType: 'textarea', required: false, displayOrder: 5, placeholder: 'Describe your projects...' },
    ],
  },
  {
    title: 'Additional Information',
    description: 'Any other details you would like to share',
    stepOrder: 4,
    questions: [
      { fieldName: 'portfolioLinks', questionText: 'Portfolio Links', fieldType: 'textarea', required: false, displayOrder: 1, placeholder: 'Links to your portfolio, GitHub, etc.' },
      { fieldName: 'githubUrl', questionText: 'GitHub Profile URL', fieldType: 'url', required: false, displayOrder: 2 },
      { fieldName: 'linkedinUrl', questionText: 'LinkedIn Profile URL', fieldType: 'url', required: false, displayOrder: 3 },
      { fieldName: 'workPreference', questionText: 'Work Preference', fieldType: 'select', required: true, displayOrder: 4, options: ['Remote', 'On-site', 'Hybrid'] },
      { fieldName: 'availability', questionText: 'Hours per week', fieldType: 'select', required: true, displayOrder: 5, options: ['10-15 hours', '15-20 hours', '20-30 hours', '30+ hours'] },
      { fieldName: 'startDate', questionText: 'Earliest Start Date', fieldType: 'date', required: true, displayOrder: 6 },
      { fieldName: 'proficiency', questionText: 'Overall Proficiency Level', fieldType: 'select', required: false, displayOrder: 7, options: ['Beginner', 'Intermediate', 'Advanced', 'Expert'] },
      { fieldName: 'extraInfo', questionText: 'Any other information', fieldType: 'textarea', required: false, displayOrder: 8 },
    ],
  },
];

// Seed default sections/questions
router.post('/seed', adminAuth, async (_req, res) => {
  try {
    const existing = await prisma.internFormSection.findFirst();
    if (existing) return res.json({ message: 'Already seeded' });

    for (const section of DEFAULT_SECTIONS) {
      const { questions, ...sectionData } = section;
      const created = await prisma.internFormSection.create({
        data: {
          ...sectionData,
          questions: {
            create: questions.map(q => ({
              ...q,
              options: q.options ? JSON.parse(JSON.stringify(q.options)) : null,
              validationRules: q.validationRules ? JSON.parse(JSON.stringify(q.validationRules)) : null,
            })),
          },
        },
        include: { questions: true },
      });
    }

    const sections = await prisma.internFormSection.findMany({
      include: { questions: { orderBy: { displayOrder: 'asc' } } },
      orderBy: { stepOrder: 'asc' },
    });
    res.status(201).json(sections);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public: active sections with active questions
router.get('/sections/active', async (_req, res) => {
  try {
    const sections = await prisma.internFormSection.findMany({
      where: { isActive: true },
      include: {
        questions: {
          where: { isActive: true },
          orderBy: { displayOrder: 'asc' },
        },
      },
      orderBy: { stepOrder: 'asc' },
    });
    res.json(sections);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: all sections with all questions
router.get('/sections', adminAuth, async (_req, res) => {
  try {
    const sections = await prisma.internFormSection.findMany({
      include: {
        questions: { orderBy: { displayOrder: 'asc' } },
      },
      orderBy: { stepOrder: 'asc' },
    });
    res.json(sections);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: create section
router.post('/sections', adminAuth, async (req, res) => {
  try {
    const { title, description, stepOrder, isActive } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ error: 'Title is required' });
    const section = await prisma.internFormSection.create({
      data: {
        title: title.trim(),
        description: description || null,
        stepOrder: stepOrder ?? 0,
        isActive: isActive ?? true,
      },
      include: { questions: true },
    });
    res.status(201).json(section);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: update section
router.put('/sections/:id', adminAuth, async (req, res) => {
  try {
    const { title, description, stepOrder, isActive } = req.body;
    const section = await prisma.internFormSection.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && { description }),
        ...(stepOrder !== undefined && { stepOrder }),
        ...(isActive !== undefined && { isActive }),
      },
      include: { questions: { orderBy: { displayOrder: 'asc' } } },
    });
    res.json(section);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: delete section (cascade questions)
router.delete('/sections/:id', adminAuth, async (req, res) => {
  try {
    await prisma.internFormSection.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: create question
router.post('/questions', adminAuth, async (req, res) => {
  try {
    const { sectionId, fieldName, questionText, fieldType, placeholder, helpText, required, displayOrder, options, validationRules, isActive } = req.body;
    if (!sectionId) return res.status(400).json({ error: 'sectionId is required' });
    if (!fieldName || !fieldName.trim()) return res.status(400).json({ error: 'fieldName is required' });
    if (!questionText || !questionText.trim()) return res.status(400).json({ error: 'questionText is required' });
    const question = await prisma.internFormQuestion.create({
      data: {
        sectionId,
        fieldName: fieldName.trim(),
        questionText: questionText.trim(),
        fieldType: fieldType || 'text',
        placeholder: placeholder || null,
        helpText: helpText || null,
        required: required ?? false,
        displayOrder: displayOrder ?? 0,
        options: options || null,
        validationRules: validationRules || null,
        isActive: isActive ?? true,
      },
    });
    res.status(201).json(question);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: update question
router.put('/questions/:id', adminAuth, async (req, res) => {
  try {
    const { sectionId, fieldName, questionText, fieldType, placeholder, helpText, required, displayOrder, options, validationRules, isActive } = req.body;
    const question = await prisma.internFormQuestion.update({
      where: { id: req.params.id },
      data: {
        ...(sectionId !== undefined && { sectionId }),
        ...(fieldName !== undefined && { fieldName: fieldName.trim() }),
        ...(questionText !== undefined && { questionText: questionText.trim() }),
        ...(fieldType !== undefined && { fieldType }),
        ...(placeholder !== undefined && { placeholder }),
        ...(helpText !== undefined && { helpText }),
        ...(required !== undefined && { required }),
        ...(displayOrder !== undefined && { displayOrder }),
        ...(options !== undefined && { options }),
        ...(validationRules !== undefined && { validationRules }),
        ...(isActive !== undefined && { isActive }),
      },
    });
    res.json(question);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: delete question
router.delete('/questions/:id', adminAuth, async (req, res) => {
  try {
    await prisma.internFormQuestion.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
