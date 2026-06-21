import puppeteer from 'puppeteer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import config from '../config/index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export async function generateCertificatePdf(certData, qrDataUrl) {
  const template = await getActiveTemplate(certData)

  const html = template || buildDefaultHtml(certData, qrDataUrl)

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  })
  const page = await browser.newPage()
  await page.setContent(html, { waitUntil: 'networkidle0' })

  const dir = path.join(__dirname, '..', 'uploads', 'certificates')
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })

  const filename = `cert-${certData.certId}.pdf`
  const filepath = path.join(dir, filename)
  await page.pdf({ path: filepath, width: '1100px', height: '780px', printBackground: true })
  await browser.close()

  return `/uploads/certificates/${filename}`
}

async function getActiveTemplate(certData) {
  const { prisma } = await import('../config/db.js')
  const template = await prisma.certificateTemplate.findFirst({
    where: { isActive: true, isDraft: false },
  })
  if (!template || !template.htmlContent) return null

  return template.htmlContent
    .replace(/\{\{student_name\}\}/g, certData.internName)
    .replace(/\{\{student_id\}\}/g, certData.certId)
    .replace(/\{\{course_name\}\}/g, certData.courseName)
    .replace(/\{\{mentor_name\}\}/g, certData.mentorName)
    .replace(/\{\{completion_date\}\}/g, certData.issueDate)
    .replace(/\{\{certificate_id\}\}/g, certData.certId)
}

function buildDefaultHtml(certData, qrDataUrl) {
  return `<!DOCTYPE html>
<html>
<head>
  <style>
    @page { margin: 0; size: landscape; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Georgia', serif; }
    .certificate {
      width: 1100px; height: 780px; margin: auto;
      background: linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%);
      border: 20px solid #1a365d; position: relative;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 60px;
    }
    .border-inner { position: absolute; inset: 15px; border: 2px solid #c5a55a; }
    h1 { font-size: 48px; color: #1a365d; letter-spacing: 6px; margin-bottom: 10px; font-weight: 700; }
    .subtitle { font-size: 20px; color: #6b7280; letter-spacing: 3px; margin-bottom: 30px; }
    .seal { font-size: 72px; margin-bottom: 20px; }
    .presented { font-size: 16px; color: #6b7280; margin-bottom: 10px; }
    .name { font-size: 42px; color: #1a365d; font-weight: bold; margin-bottom: 10px; border-bottom: 2px solid #c5a55a; padding-bottom: 10px; }
    .statement { font-size: 16px; color: #4b5563; margin-bottom: 20px; max-width: 700px; text-align: center; line-height: 1.6; }
    .course-name { font-size: 24px; color: #1a365d; font-weight: bold; margin-bottom: 25px; }
    .details { display: flex; gap: 60px; font-size: 14px; color: #4b5563; margin-bottom: 30px; }
    .details div { text-align: center; }
    .details .label { font-weight: bold; color: #1a365d; }
    .cert-id { font-size: 12px; color: #9ca3af; margin-top: 20px; }
    .qr-section { display: flex; align-items: center; gap: 20px; margin-top: 15px; }
    .qr-section img { width: 80px; height: 80px; }
    .verify-text { font-size: 10px; color: #9ca3af; max-width: 200px; word-break: break-all; }
    .org-logo { font-size: 14px; color: #1a365d; font-weight: bold; letter-spacing: 2px; margin-bottom: 5px; }
  </style>
</head>
<body>
  <div class="certificate">
    <div class="border-inner"></div>
    <div class="org-logo">DEVORBIT</div>
    <div class="seal">&#127891;</div>
    <h1>CERTIFICATE</h1>
    <div class="subtitle">OF COMPLETION</div>
    <div class="presented">Presented to</div>
    <div class="name">${certData.internName}</div>
    <div class="statement">For successfully completing the comprehensive internship program</div>
    <div class="course-name">${certData.courseName}</div>
    <div class="details">
      <div><div class="label">Mentor</div>${certData.mentorName}</div>
      <div><div class="label">Date</div>${certData.issueDate}</div>
    </div>
    <div class="cert-id">Certificate ID: ${certData.certId}</div>
    ${qrDataUrl ? `<div class="qr-section"><img src="${qrDataUrl}" alt="QR" /><div class="verify-text">Verify at: ${certData.verificationUrl || ''}</div></div>` : ''}
  </div>
</body>
</html>`
}
