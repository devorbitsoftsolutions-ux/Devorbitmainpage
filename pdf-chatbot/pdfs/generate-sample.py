"""Run this AFTER installing requirements to create a sample PDF."""
from fpdf import FPDF

pdf = FPDF()
pdf.add_page()
pdf.set_font("Helvetica", "B", 20)
pdf.cell(0, 15, "DevOrbit Services", align="C", ln=True)
pdf.ln(10)

sections = [
    ("About DevOrbit",
     "DevOrbit is a digital innovation studio specializing in web development, "
     "mobile apps, AI solutions, and cloud infrastructure. Founded in 2020, "
     "we have delivered 200+ projects across 15 industries."),
    ("Web Development",
     "We build modern web applications using React, Next.js, Vue.js, Node.js, "
     "Python, and Go. Our team follows agile methodologies with weekly sprints "
     "and continuous deployment. Each project includes automated testing and CI/CD."),
    ("Mobile Apps",
     "We develop native iOS apps with Swift, Android apps with Kotlin, and "
     "cross-platform solutions with React Native and Flutter. All apps include "
     "push notifications, offline mode, analytics, and biometric authentication."),
    ("AI & ML Solutions",
     "Our AI services include custom ML models, NLP chatbots, computer vision "
     "systems, predictive analytics, and intelligent automation using TensorFlow, "
     "PyTorch, and Hugging Face Transformers."),
    ("Cloud & DevOps",
     "We provide AWS/Azure/GCP architecture, CI/CD pipelines with GitHub Actions, "
     "Docker and Kubernetes containerization, Terraform infrastructure as code, "
     "and 24/7 monitoring with Datadog and Grafana."),
    ("Pricing",
     "Landing pages start at $2,000. Web applications range from $10,000 to "
     "$50,000+. Enterprise solutions start at $50,000. All projects include a "
     "free consultation and detailed proposal with timeline and milestones."),
    ("Post-Launch Support",
     "We offer bug fixes, feature updates, performance monitoring, security "
     "patches, and 24/7 emergency support. Support plans start at $500/month "
     "with response times as fast as 2 hours."),
    ("Contact Information",
     "Email: hello@devorbit.com. Phone: +1 (555) 123-4567. Office: 123 Tech "
     "Street, San Francisco, CA 94105. We typically respond within 24 hours."),
]

for title, body in sections:
    pdf.set_font("Helvetica", "B", 14)
    pdf.cell(0, 10, title, ln=True)
    pdf.set_font("Helvetica", "", 11)
    pdf.multi_cell(0, 6, body)
    pdf.ln(4)

pdf.output("devorbit-services.pdf")
print("Created: devorbit-services.pdf")
