"""Generate the DevOrbit Information Database PDF for DocBot."""
from fpdf import FPDF

pdf = FPDF()
pdf.add_page()

# Title
pdf.set_font("Helvetica", "B", 24)
pdf.cell(0, 15, "DevOrbit - Information Database", align="C", ln=True)
pdf.set_font("Helvetica", "", 12)
pdf.cell(0, 8, "Everything you need to know about our company, offerings, and impact", align="C", ln=True)
pdf.ln(8)

# Helper
def section(title, body):
    pdf.set_font("Helvetica", "B", 14)
    pdf.cell(0, 10, title, ln=True)
    pdf.set_font("Helvetica", "", 11)
    pdf.multi_cell(0, 6, body)
    pdf.ln(4)

def subsection(title, body):
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, title, ln=True)
    pdf.set_font("Helvetica", "", 11)
    pdf.multi_cell(0, 6, body)
    pdf.ln(3)

# 1. Company Overview
section("1. Company Overview - What is DevOrbit?",
    "Name: DevOrbit\n"
    "Tagline: Launching Digital Futures - Innovate at Light Speed.\n"
    "Founded: 2020\n"
    "Team Size: 50+ Orbiters (engineers, designers, thinkers) working across 3 continents.\n"
    "Core Mission: Bridge the gap between complex code and human-centric design. Build software that matters, at scale.\n"
    "Global Presence: Remote/hybrid teams with offices in London, New York, and remote hubs.\n"
    "Methodology: Agile development, user-centric design, 24/7 global support.\n\n"
    "Positive Highlights:\n"
    "- Human-centric innovation - every product is designed to solve real problems.\n"
    "- Global and inclusive - remote-first culture, open to talent worldwide.\n"
    "- Performance obsessed - latest tech stacks (React, Vue, Angular, Go, Rust, AI/ML).\n"
    "- Enterprise-grade security - built into every solution.")

# 2. Core Services
section("2. What DevOrbit Provides - Core Services",
    "Web Development: High-performance web apps using modern frameworks (React, Vue, Angular). Scalable, SEO-optimised, responsive. Key technologies: React, Vue, Angular, Node.js, Next.js.\n\n"
    "Mobile Apps: Native (iOS/Android) and cross-platform (Flutter, React Native) mobile solutions with smooth UX and offline support. Key technologies: Swift, Kotlin, Flutter, React Native.\n\n"
    "AI and Machine Learning: Intelligent algorithms for automation, predictive analytics, personalization, and computer vision. Key technologies: TensorFlow, PyTorch, scikit-learn, custom models.\n\n"
    "Cloud Solutions: Secure, scalable cloud architecture on AWS, Azure, and GCP. Services include migration, serverless, and DevOps pipelines. Key technologies: AWS, Azure, GCP, Kubernetes, Docker, Terraform.\n\n"
    "Why clients choose us:\n"
    "- End-to-end delivery - from ideation to deployment and maintenance.\n"
    "- Agile and transparent - regular sprints, demos, and client collaboration.\n"
    "- Performance SLAs - we guarantee fast load times and 99.9% uptime.")

# 3. Portfolio
section("3. Portfolio - Successful Projects",
    "We have delivered 150+ projects across industries. Selected recent launches:\n\n"
    "Nebula Market (E-Commerce): A digital asset marketplace handling 10k+ daily transactions. Built for speed and high concurrency.\n\n"
    "Orbit Wallet (FinTech): Secure mobile wallet with biometric authentication and real-time cryptocurrency tracking.\n\n"
    "LogiChain (Enterprise/Blockchain): Supply chain transparency using blockchain - reduces fraud and improves traceability.\n\n"
    "Positive metrics:\n"
    "- 40% reduction in latency after our optimisation (v2.0 engine).\n"
    "- Clients report average 35% increase in user engagement after launch.\n"
    "- 12 industry awards for design and technical excellence.")

# 4. Initiatives
section("4. Initiatives That Give Back - Beyond Profit",
    "Green Coding: Optimise algorithms to reduce energy consumption in data centers. Carbon-neutral code philosophy. Lower CO2 footprint; energy-efficient software.\n\n"
    "Open Source: Contribute to major frameworks and maintain public libraries. Free tools for the community. Thousands of developers benefit; faster innovation.\n\n"
    "Code Education: Free workshops, internships, and mentorship for underrepresented students in partnership with universities. 200+ students trained annually; diverse talent pipeline.\n\n"
    "Visitor note: We believe technology should be accessible and responsible. Ask us how your project can align with Green Coding principles.")

# 5. Consulting
section("5. Consulting Services - Expert Guidance",
    "Digital Strategy: Roadmap aligning technology with business goals for maximum ROI. Clear 12-24 month tech plan; prioritised initiatives.\n\n"
    "Tech Audit: Comprehensive codebase, infrastructure, and security posture analysis. Actionable report with fixes, optimisations, and risk mitigation.\n\n"
    "Cloud Migration: Seamless transition from legacy systems to modern cloud environments. Lower costs, higher scalability, and improved security.\n\n"
    "Positive feedback: 98% client satisfaction rating across all consulting engagements.")

# 6. Careers
section("6. Careers and Opportunities - Join the Crew",
    "DevOrbit is actively hiring globally. We offer remote, hybrid, and on-site roles.\n\n"
    "Current openings (sample):\n"
    "- Senior Frontend Engineer - Engineering - Remote/Hybrid - Full-time\n"
    "- Product Designer (UI/UX) - Design - London (On-site) - Full-time\n"
    "- Backend Developer (Go/Rust) - Engineering - Remote - Contract\n"
    "- Growth Marketing Manager - Marketing - New York - Full-time\n\n"
    "Why work with DevOrbit?\n"
    "- Remote-first culture - work from anywhere with flexible hours.\n"
    "- Learning budget - certifications, conferences, and courses paid.\n"
    "- Impactful projects - build products used by millions.\n"
    "- Inclusive environment - women in tech, LGBTQ+ friendly, mental health support.\n\n"
    "How to apply: Visit our Careers section on the website or click Join Us to send your resume.")

# 7. Achievements
section("7. Company Achievements and Stats",
    "Projects delivered: 150+\n"
    "Team members: 50+\n"
    "Awards won: 12\n"
    "Client satisfaction rate: 98%\n"
    "Global uptime guarantee: 99.9%\n\n"
    "Recent milestones:\n"
    "- v2.0 Engine Deployed - 40% system performance boost.\n"
    "- AI Module Alpha - predictive models now available for testing.\n"
    "- ISO 27001 certification (in progress) - security compliance.")

# 8. FAQs
section("8. Visitor Queries - FAQs",
    'Q: "What makes DevOrbit different from other agencies?"\n'
    "A: We combine deep technical expertise with human-centric design and a mission-driven culture (green coding, open source). Clients get a true partnership, not just a vendor.\n\n"
    'Q: "Do you work with startups or only enterprises?"\n'
    "A: Both! We love helping startups launch MVPs and scale, and we have the enterprise-grade experience (security, compliance, high throughput) for large organisations.\n\n"
    'Q: "How do you ensure project success?"\n'
    "A: Agile sprints, weekly demos, dedicated project managers, and a 98% client satisfaction track record. We also offer post-launch maintenance and support.\n\n"
    'Q: "Is my data secure with DevOrbit?"\n'
    "A: Absolutely. We follow OWASP guidelines, perform regular security audits, and can sign NDAs and GDPR/CCPA compliance agreements.\n\n"
    'Q: "Can you help if I already have a legacy system?"\n'
    "A: Yes - our Tech Audit and Cloud Migration services are designed to modernise legacy systems with minimal disruption.\n\n"
    'Q: "What social impact do you create?"\n'
    "A: Through our Code Education programme, we have trained 200+ underrepresented students. Green Coding reduces carbon footprint, and Open Source gives back to the community.\n\n"
    'Q: "How do I contact someone quickly?"\n'
    "A: Use the Join Us modal on the website to chat on WhatsApp, connect on LinkedIn, or send a message. We reply within 24 hours.")

# 9. Contact
section("9. Contact and Engagement",
    "WhatsApp: Click the WhatsApp button on our site - chat instantly. Response time: under 1 hour.\n\n"
    "LinkedIn: Follow our company page and send a message. Response time: within 24 hours.\n\n"
    "Contact Form: Use the Leave a Message option - describe your project. Response time: within 24 hours.\n\n"
    "Email: (On request - shown after form submission) hello@devorbit.com. Response time: within 12 hours.\n\n"
    "Our commitment: Every inquiry receives a personal, thoughtful response. No automated nonsense.")

# 10. Trust Summary
section("10. Why Visitors Should Trust DevOrbit - Final Summary",
    "- Proven results - 150+ projects, 98% satisfaction, 12 awards.\n"
    "- Cutting-edge technology - AI, cloud, web, mobile - we master modern stacks.\n"
    "- Social responsibility - green coding, open source, free education.\n"
    "- Global and inclusive - remote teams, diverse hiring, 24/7 support.\n"
    "- Transparent process - agile, regular updates, no hidden costs.\n\n"
    '"We don\'t just build software. We engineer impact." - DevOrbit Manifesto')

pdf.output("devorbit-database.pdf")
print("Created: devorbit-database.pdf")
