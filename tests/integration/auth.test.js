const request = require('supertest');
const jwt = require('jsonwebtoken');
const { sequelize, models } = require('../../src/models');
const app = require('../../src/app');

const { User } = models;

describe('Authentication API Integration Tests', () => {
  // Test database setup and teardown
  beforeAll(async () => {
    // Sync database schema (creates tables)
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    // Close database connection
    await sequelize.close();
  });

  // Clean up before each test for isolation
  beforeEach(async () => {
    // Clear all users before each test
    await User.destroy({ where: {}, force: true });
  });

  describe('POST /api/auth/register', () => {
    const validUserData = {
      email: 'test@example.com',
      password: 'SecurePass123',
      name: 'Test User',
    };

    it('should register a new user successfully and return 201 with JWT token', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send(validUserData)
        .expect('Content-Type', /json/)
        .expect(201);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('token');

      // Verify user data (password should not be returned)
      const { user, token } = response.body.data;
      expect(user.email).toBe(validUserData.email);
      expect(user.name).toBe(validUserData.name);
      expect(user).toHaveProperty('id');
      expect(user).not.toHaveProperty('password');

      // Verify JWT token is valid
      expect(typeof token).toBe('string');
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'default-secret-change-in-production'
      );
      expect(decoded.id).toBe(user.id);
      expect(decoded.email).toBe(user.email);

      // Verify user exists in database
      const dbUser = await User.findByPk(user.id);
      expect(dbUser).toBeTruthy();
      expect(dbUser.email).toBe(validUserData.email);
    });

    it('should return 400 for duplicate email', async () => {
      // Create first user
      await request(app)
        .post('/api/auth/register')
        .send(validUserData)
        .expect(201);

      // Try to register with same email
      const response = await request(app)
        .post('/api/auth/register')
        .send(validUserData)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/email|already|exists|duplicate/i);
    });

    it('should return 400 for password less than 8 characters', async () => {
      const shortPasswordUser = {
        email: 'test@example.com',
        password: 'short1',
        name: 'Test User',
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(shortPasswordUser)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/password.*8|8.*characters/i);
    });

    it('should return 400 for password without letters', async () => {
      const noLetterPassword = {
        email: 'test@example.com',
        password: '12345678',
        name: 'Test User',
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(noLetterPassword)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/password.*letters.*numbers|alphanumeric/i);
    });

    it('should return 400 for password without numbers', async () => {
      const noNumberPassword = {
        email: 'test@example.com',
        password: 'SecurePassword',
        name: 'Test User',
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(noNumberPassword)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/password.*letters.*numbers|alphanumeric/i);
    });

    it('should return 400 for invalid email format', async () => {
      const invalidEmailUser = {
        email: 'invalid-email',
        password: 'SecurePass123',
        name: 'Test User',
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidEmailUser)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/email|valid/i);
    });

    it('should return 400 for missing required fields', async () => {
      const incompleteUser = {
        email: 'test@example.com',
        // Missing password and name
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(incompleteUser)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /api/auth/login', () => {
    const testUser = {
      email: 'test@example.com',
      password: 'SecurePass123',
      name: 'Test User',
    };

    beforeEach(async () => {
      // Register a user before each login test
      await request(app)
        .post('/api/auth/register')
        .send(testUser);
    });

    it('should login successfully and return 200 with JWT token', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
        })
        .expect('Content-Type', /json/)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('token');

      // Verify user data
      const { user, token } = response.body.data;
      expect(user.email).toBe(testUser.email);
      expect(user.name).toBe(testUser.name);
      expect(user).not.toHaveProperty('password');

      // Verify JWT token
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'default-secret-change-in-production'
      );
      expect(decoded.id).toBe(user.id);
      expect(decoded.email).toBe(user.email);
    });

    it('should return 401 for non-existent email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'SomePassword123',
        })
        .expect('Content-Type', /json/)
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/invalid|credentials|authentication/i);
    });

    it('should return 401 for password mismatch', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'WrongPassword123',
        })
        .expect('Content-Type', /json/)
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/invalid|credentials|password|authentication/i);
    });

    it('should return 400 for missing email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          password: testUser.password,
        })
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 for missing password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
        })
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('JWT Token Verification', () => {
    let validToken;
    let userId;

    beforeEach(async () => {
      // Register and get token
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'SecurePass123',
          name: 'Test User',
        });

      validToken = response.body.data.token;
      userId = response.body.data.user.id;
    });

    it('should access protected endpoint successfully with valid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${validToken}`)
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data.user.id).toBe(userId);
      expect(response.body.data.user.email).toBe('test@example.com');
      expect(response.body.data.user).not.toHaveProperty('password');
    });

    it('should return 401 if token is missing', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .expect('Content-Type', /json/)
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/token|authorization|required/i);
    });

    it('should return 401 if Authorization header is malformed', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', validToken) // Missing "Bearer " prefix
        .expect('Content-Type', /json/)
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 401 for invalid token', async () => {
      const invalidToken = 'invalid.token.here';

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${invalidToken}`)
        .expect('Content-Type', /json/)
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/token|invalid|malformed/i);
    });

    it('should return 401 for expired token', async () => {
      // Create an expired token (expired 1 hour ago)
      const expiredToken = jwt.sign(
        { id: userId, email: 'test@example.com' },
        process.env.JWT_SECRET || 'default-secret-change-in-production',
        { expiresIn: '-1h' }
      );

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect('Content-Type', /json/)
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/token|expired/i);
    });

    it('should return 401 for token with invalid signature', async () => {
      // Create token with different secret
      const tokenWithWrongSecret = jwt.sign(
        { id: userId, email: 'test@example.com' },
        'wrong-secret',
        { expiresIn: '7d' }
      );

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tokenWithWrongSecret}`)
        .expect('Content-Type', /json/)
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/token|invalid|signature/i);
    });

    it('should return 404 if token user no longer exists', async () => {
      // Delete the user
      await User.destroy({ where: { id: userId }, force: true });

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${validToken}`)
        .expect('Content-Type', /json/)
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/user.*not.*found|user.*does.*not.*exist/i);
    });
  });

  describe('Test Isolation Verification', () => {
    it('should have clean database state between tests', async () => {
      const userCount = await User.count();
      expect(userCount).toBe(0);
    });

    it('should not have users from previous tests', async () => {
      const users = await User.findAll();
      expect(users).toHaveLength(0);
    });

    it('should create and clean up users properly', async () => {
      // Create user
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'isolation@test.com',
          password: 'TestPass123',
          name: 'Isolation Test',
        });

      const userCount = await User.count();
      expect(userCount).toBe(1);

      // Next test will have clean state due to beforeEach hook
    });
  });
});
