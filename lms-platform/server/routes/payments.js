import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { prisma } from '../config/db.js';
import config from '../config/index.js';

const router = express.Router();

router.post('/create-checkout', authenticate, authorize('intern'), async (req, res) => {
  try {
    const enrollments = await prisma.enrollment.findMany({ where: { userId: req.user.id, status: 'active' } });
    const courseId = req.body.courseId || enrollments[0]?.courseId;
    if (!courseId) return res.status(400).json({ message: 'No course enrolled' });

    if (!config.stripeSecretKey || config.stripeSecretKey === 'sk_test_placeholder') {
      return res.json({ url: `${config.clientUrl}/certificate?paid=true&courseId=${courseId}` });
    }
    const stripe = await import('stripe').then(m => m.default(config.stripeSecretKey));
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: { name: 'Certificate of Completion' },
          unit_amount: config.certificatePriceCents || 999,
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${config.clientUrl}/certificate?paid=true&courseId=${courseId}`,
      cancel_url: `${config.clientUrl}/certificate`,
      metadata: { userId: req.user.id, courseId },
    });
    res.json({ url: session.url });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    if (!config.stripeSecretKey || config.stripeSecretKey === 'sk_test_placeholder') {
      return res.json({ received: true });
    }
    const stripe = await import('stripe').then(m => m.default(config.stripeSecretKey));
    const sig = req.headers['stripe-signature'];
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, config.stripeWebhookSecret);
    } catch { return res.status(400).json({ message: 'Invalid signature' }); }
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const { userId, courseId } = session.metadata;
      const existing = await prisma.certificate.findUnique({
        where: { userId_courseId: { userId, courseId } },
      });
      if (existing) {
        await prisma.certificate.update({
          where: { id: existing.id },
          data: { isPaid: true, issuedAt: new Date() },
        });
      } else {
        await prisma.certificate.create({
          data: { userId, courseId, isPaid: true, issuedAt: new Date(), certId: `CERT-${Date.now()}` },
        });
      }
    }
    res.json({ received: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
