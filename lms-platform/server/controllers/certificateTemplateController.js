import { prisma } from '../config/db.js'

export const getTemplates = async (req, res) => {
  try {
    const templates = await prisma.certificateTemplate.findMany({
      orderBy: { createdAt: 'desc' },
    })
    res.json(templates)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getTemplate = async (req, res) => {
  try {
    const template = await prisma.certificateTemplate.findUnique({
      where: { id: req.params.id },
    })
    if (!template) return res.status(404).json({ message: 'Template not found' })
    res.json(template)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const createTemplate = async (req, res) => {
  try {
    const { name, htmlContent, config } = req.body
    if (!name) return res.status(400).json({ message: 'Template name is required' })

    const existingActive = await prisma.certificateTemplate.findFirst({
      where: { isActive: true, isDraft: false },
    })

    const template = await prisma.certificateTemplate.create({
      data: {
        name,
        htmlContent: htmlContent || '',
        config: config || {},
        isDraft: true,
        isActive: !existingActive,
      },
    })

    res.status(201).json(template)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const updateTemplate = async (req, res) => {
  try {
    const { id } = req.params
    const { name, htmlContent, config } = req.body

    const existing = await prisma.certificateTemplate.findUnique({ where: { id } })
    if (!existing) return res.status(404).json({ message: 'Template not found' })

    const template = await prisma.certificateTemplate.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(htmlContent !== undefined && { htmlContent }),
        ...(config !== undefined && { config }),
      },
    })

    res.json(template)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const deleteTemplate = async (req, res) => {
  try {
    const { id } = req.params
    const existing = await prisma.certificateTemplate.findUnique({ where: { id } })
    if (!existing) return res.status(404).json({ message: 'Template not found' })

    await prisma.certificateTemplate.delete({ where: { id } })
    res.json({ message: 'Template deleted' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const activateTemplate = async (req, res) => {
  try {
    const { id } = req.params

    const template = await prisma.certificateTemplate.findUnique({ where: { id } })
    if (!template) return res.status(404).json({ message: 'Template not found' })

    await prisma.certificateTemplate.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    })

    const updated = await prisma.certificateTemplate.update({
      where: { id },
      data: { isActive: true, isDraft: false },
    })

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const publishTemplate = async (req, res) => {
  try {
    const { id } = req.params

    const template = await prisma.certificateTemplate.findUnique({ where: { id } })
    if (!template) return res.status(404).json({ message: 'Template not found' })

    await prisma.certificateTemplate.updateMany({
      where: { isActive: true, id: { not: id } },
      data: { isActive: false },
    })

    const updated = await prisma.certificateTemplate.update({
      where: { id },
      data: { isDraft: false, isActive: true },
    })

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
