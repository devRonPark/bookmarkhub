const jwt = require('jsonwebtoken');

/**
 * Get JWT secret from environment variables
 * @reference PRD 5.2 - JWT secret managed via environment variables
 */
const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV == 'production') {
    throw new Error('JWT_SECRET must be set in production environment');
  }
  return secret || 'default-secret-change-in-production';
};

/**
 * Get JWT expiration time from environment variables
 * @reference PRD 2.1 - JWT token expiry: 7 days
 */
const getJwtExpiry = () => {
  return process.env.JWT_EXPIRY || '7d';
};

/**
 * Generate JWT token for user
 * @reference PRD 2.1 - JWT token generation with 7-day expiry
 * @param {Object} user - User object or user data
 * @param {number} user.id - User ID
 * @param {string} user.email - User email
 * @param {string} expiresIn - Token expiration time (default: 7d)
 * @returns {string} - JWT token
 */
function generateToken(user, expiresIn = null) {
  // Create payload with minimal user information
  const payload = {
    id: user.id,
    email: user.email,
  };

  // Use provided expiry or default from environment
  const expiry = expiresIn || getJwtExpiry();

  // Sign and return token
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: expiry,
  });
}

/**
 * Verify JWT token and extract payload
 * @reference PRD 2.1 - JWT token verification for protected routes
 * @param {string} token - JWT token to verify
 * @returns {Object} - Decoded token payload { id, email, iat, exp }
 * @throws {Error} - If token is invalid, expired, or malformed
 */
function verifyToken(token) {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    return decoded;
  } catch (error) {
    // Re-throw with more specific error messages
    if (error.name === 'TokenExpiredError') {
      const expiredError = new Error('Token has expired');
      expiredError.name = 'TokenExpiredError';
      throw expiredError;
    }

    if (error.name === 'JsonWebTokenError') {
      const invalidError = new Error('Invalid token');
      invalidError.name = 'JsonWebTokenError';
      throw invalidError;
    }

    // For any other error
    throw error;
  }
}

/**
 * Decode token without verification (useful for debugging)
 * @param {string} token - JWT token to decode
 * @returns {Object|null} - Decoded token payload or null if invalid
 */
function decodeToken(token) {
  try {
    return jwt.decode(token);
  } catch (error) {
    return null;
  }
}

/**
 * Extract token from Authorization header
 * @reference PRD 2.1 - Bearer token format in Authorization header
 * @param {string} authHeader - Authorization header value
 * @returns {string|null} - Extracted token or null
 */
function extractTokenFromHeader(authHeader) {
  if (!authHeader) {
    return null;
  }

  // Check if header starts with "Bearer "
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7); // Remove "Bearer " prefix
  }

  return null;
}

/**
 * Check if token is expired without throwing error
 * @param {string} token - JWT token to check
 * @returns {boolean} - True if expired, false otherwise
 */
function isTokenExpired(token) {
  try {
    const decoded = jwt.decode(token);
    if (!decoded || !decoded.exp) {
      return true;
    }

    // Check if expiration time is in the past
    const currentTime = Math.floor(Date.now() / 1000);
    return decoded.exp < currentTime;
  } catch (error) {
    return true;
  }
}

module.exports = {
  generateToken,
  verifyToken,
  decodeToken,
  extractTokenFromHeader,
  isTokenExpired,
  getJwtSecret,
  getJwtExpiry,
};
