const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 * @body    { email, password, name }
 * @returns { success, data: { user, token } }
 */
router.post('/register', authController.register);

/**
 * @route   POST /api/auth/login
 * @desc    Login existing user
 * @access  Public
 * @body    { email, password }
 * @returns { success, data: { user, token } }
 */
router.post('/login', authController.login);

/**
 * @route   GET /api/auth/me
 * @desc    Get current authenticated user
 * @access  Protected
 * @headers Authorization: Bearer <token>
 * @returns { success, data: { user } }
 */
router.get('/me', authenticate, authController.getCurrentUser);

module.exports = router;
