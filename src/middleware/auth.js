const { verifyToken, extractTokenFromHeader } = require('../utils/jwt');
const { models } = require('../models');

const { User } = models;

/**
 * Authentication middleware - Protects routes by verifying JWT token
 * @reference PRD 2.1 - JWT authentication middleware for protected routes
 * @reference PRD 5.2 - Token verification and security
 */
const authenticate = async (req, res, next) => {
  try {
    // Extract Authorization header
    const authHeader = req.headers.authorization || req.headers.Authorization;

    // Check if Authorization header exists
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        error: 'Authorization token required',
      });
    }

    // Extract token from "Bearer <token>" format
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Invalid authorization format. Use: Bearer <token>',
      });
    }

    // Verify token
    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (error) {
      // Handle specific JWT errors
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Token has expired',
        });
      }

      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          error: 'Invalid token',
        });
      }

      // Generic token verification error
      return res.status(401).json({
        success: false,
        error: 'Token verification failed',
      });
    }

    // Verify user still exists in database
    const user = await User.findByPk(decoded.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    // Attach user information to request object
    req.user = {
      id: user.id,
      email: user.email,
    };

    // Proceed to next middleware/controller
    next();
  } catch (error) {
    console.error('Authentication middleware error:', error);

    return res.status(500).json({
      success: false,
      error: 'Server error during authentication',
    });
  }
};

/**
 * Optional authentication middleware - Attaches user if token present, but doesn't block
 * Useful for routes that have optional authentication
 * @reference PRD 2.1 - Optional authentication for public/private content
 */
const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;

    // If no token, just proceed without user
    if (!authHeader) {
      return next();
    }

    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return next();
    }

    // Try to verify token, but don't fail if invalid
    try {
      const decoded = verifyToken(token);
      const user = await User.findByPk(decoded.id);

      if (user) {
        req.user = {
          id: user.id,
          email: user.email,
        };
      }
    } catch (error) {
      // Silently fail - token invalid/expired, just don't attach user
      console.warn('Optional auth - Invalid token:', error.message);
    }

    next();
  } catch (error) {
    console.error('Optional authentication middleware error:', error);
    // Don't block the request, just proceed
    next();
  }
};

/**
 * Middleware to check if authenticated user owns a resource
 * Use after authenticate middleware
 * @param {Function} getResourceUserId - Function to extract userId from resource
 * @returns {Function} Middleware function
 * @reference PRD 2.2 - User can only modify their own resources
 */
const checkOwnership = (getResourceUserId) => {
  return async (req, res, next) => {
    try {
      // Ensure user is authenticated (should be set by authenticate middleware)
      if (!req.user || !req.user.id) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
      }

      // Extract resource userId
      const resourceUserId = await getResourceUserId(req);

      // Check ownership
      if (resourceUserId !== req.user.id) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to access this resource',
        });
      }

      next();
    } catch (error) {
      console.error('Ownership check error:', error);

      return res.status(500).json({
        success: false,
        error: 'Error checking resource ownership',
      });
    }
  };
};

module.exports = {
  authenticate,
  optionalAuthenticate,
  checkOwnership,
};
