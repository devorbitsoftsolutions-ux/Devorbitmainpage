import express from 'express';
import { register, login, loginWithId, refresh, getMe, updateProfile, assignPassword, adminAssignPassword, requestOtp, verifyOtp, resetPassword, prepareInvite, deliverInvite, changePassword, setupMfa, verifyMfaSetup, disableMfa, verifyMfaToken, getMfaStatus } from '../controllers/authController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import upload from '../utils/upload.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/login-with-id', loginWithId);
router.post('/assign-password', assignPassword);
router.post('/admin-assign-password', adminAssignPassword);
router.post('/request-otp', requestOtp);
router.post('/verify-otp', verifyOtp);
router.post('/reset-password', resetPassword);
router.post('/prepare-invite', prepareInvite);
router.post('/deliver-invite', deliverInvite);
router.post('/refresh', refresh);
router.post('/change-password', authenticate, changePassword);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, upload.single('profilePhoto'), updateProfile);

// MFA routes
router.post('/mfa/setup', authenticate, setupMfa);
router.post('/mfa/verify-setup', authenticate, verifyMfaSetup);
router.post('/mfa/disable', authenticate, disableMfa);
router.post('/mfa/verify', authenticate, verifyMfaToken);
router.get('/mfa/status', authenticate, getMfaStatus);

export default router;
