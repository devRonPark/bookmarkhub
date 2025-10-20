const request = require('supertest');
const { sequelize, models } = require('../../src/models');
const app = require('../../src/app');

const { User, Bookmark, Category, Tag } = models;

/**
 * Bookmark Creation API Integration Tests
 * @reference PRD Section 2.2 - Bookmark CRUD Operations
 * @reference PRD Section 3.2 - Bookmark API Endpoints
 */
describe('Bookmark Creation API Integration Tests', () => {
  let authToken;
  let userId;
  let testCategory;

  // Test database setup and teardown
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // Setup authenticated user before each test
  beforeEach(async () => {
    // Clear all data
    await Bookmark.destroy({ where: {}, force: true });
    await Tag.destroy({ where: {}, force: true });
    await Category.destroy({ where: {}, force: true });
    await User.destroy({ where: {}, force: true });

    // Register and authenticate test user
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'SecurePass123',
        name: 'Test User',
      });

    authToken = registerResponse.body.data.token;
    userId = registerResponse.body.data.user.id;

    // Create a test category
    testCategory = await Category.create({
      userId: userId,
      name: 'Documentation',
      color: '#3B82F6',
    });
  });

  describe('POST /api/bookmarks - Successful Creation', () => {
    /**
     * @test Create bookmark with all fields
     * @reference PRD 2.2 - Required: URL, title; Optional: description, categoryId, tags
     */
    it('should create a bookmark with all fields successfully and return 201', async () => {
      const bookmarkData = {
        url: 'https://nodejs.org/docs',
        title: 'Node.js Documentation',
        description: 'Official Node.js documentation',
        categoryId: testCategory.id,
        tags: ['nodejs', 'backend', 'documentation'],
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(bookmarkData)
        .expect('Content-Type', /json/)
        .expect(201);

      // Verify response structure (PRD Section 3.2)
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');

      const bookmark = response.body.data;
      expect(bookmark).toHaveProperty('id');
      expect(bookmark.url).toBe(bookmarkData.url);
      expect(bookmark.title).toBe(bookmarkData.title);
      expect(bookmark.description).toBe(bookmarkData.description);
      expect(bookmark.categoryId).toBe(testCategory.id);
      expect(bookmark.userId).toBe(userId);
      expect(bookmark).toHaveProperty('createdAt');
      expect(bookmark).toHaveProperty('updatedAt');

      // Verify tags are returned
      expect(bookmark).toHaveProperty('tags');
      expect(Array.isArray(bookmark.tags)).toBe(true);
      expect(bookmark.tags).toHaveLength(3);
      expect(bookmark.tags.map(t => t.name)).toEqual(
        expect.arrayContaining(['nodejs', 'backend', 'documentation'])
      );

      // Verify bookmark exists in database
      const dbBookmark = await Bookmark.findByPk(bookmark.id, {
        include: ['tags', 'category'],
      });
      expect(dbBookmark).toBeTruthy();
      expect(dbBookmark.url).toBe(bookmarkData.url);
      expect(dbBookmark.tags).toHaveLength(3);
    });

    /**
     * @test Create bookmark with only required fields
     * @reference PRD 2.2 - Required fields: URL, title
     */
    it('should create a bookmark with only required fields (url, title)', async () => {
      const minimalBookmark = {
        url: 'https://github.com',
        title: 'GitHub',
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(minimalBookmark)
        .expect('Content-Type', /json/)
        .expect(201);

      expect(response.body.success).toBe(true);
      const bookmark = response.body.data;
      expect(bookmark.url).toBe(minimalBookmark.url);
      expect(bookmark.title).toBe(minimalBookmark.title);
      expect(bookmark.description).toBeNull();
      expect(bookmark.categoryId).toBeNull();
      expect(bookmark.tags).toEqual([]);
    });

    /**
     * @test Create bookmark with single tag
     * @reference PRD 2.4 - Tag system with multiple tags support
     */
    it('should create a bookmark with a single tag', async () => {
      const bookmarkData = {
        url: 'https://reactjs.org',
        title: 'React Documentation',
        tags: ['react'],
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(bookmarkData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.tags).toHaveLength(1);
      expect(response.body.data.tags[0].name).toBe('react');
    });

    /**
     * @test Create bookmark with empty tags array
     */
    it('should create a bookmark with empty tags array', async () => {
      const bookmarkData = {
        url: 'https://example.com',
        title: 'Example Site',
        tags: [],
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(bookmarkData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.tags).toEqual([]);
    });

    /**
     * @test Tag normalization
     * @reference PRD 2.4 - Tag name normalization (lowercase, trim spaces)
     */
    it('should normalize tag names (lowercase, trim spaces)', async () => {
      const bookmarkData = {
        url: 'https://example.com',
        title: 'Example',
        tags: ['  JavaScript  ', 'NODE-JS', 'React'],
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(bookmarkData)
        .expect(201);

      expect(response.body.success).toBe(true);
      const tagNames = response.body.data.tags.map(t => t.name);
      expect(tagNames).toContain('javascript');
      expect(tagNames).toContain('node-js');
      expect(tagNames).toContain('react');
    });

    /**
     * @test Reuse existing tags
     * @reference PRD 2.4 - Tag reuse across bookmarks
     */
    it('should reuse existing tags instead of creating duplicates', async () => {
      // Create first bookmark with tags
      await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://first.com',
          title: 'First',
          tags: ['javascript', 'web'],
        })
        .expect(201);

      const initialTagCount = await Tag.count();

      // Create second bookmark with same tags
      await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://second.com',
          title: 'Second',
          tags: ['javascript', 'web'],
        })
        .expect(201);

      const finalTagCount = await Tag.count();

      // Tag count should not increase
      expect(finalTagCount).toBe(initialTagCount);
      expect(initialTagCount).toBe(2);
    });
  });

  describe('POST /api/bookmarks - Validation Errors (400)', () => {
    /**
     * @test Missing required field: URL
     * @reference PRD 2.2 - Required fields validation
     */
    it('should return 400 if URL is missing', async () => {
      const invalidData = {
        title: 'Test Title',
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/url.*required/i);
    });

    /**
     * @test Missing required field: title
     * @reference PRD 2.2 - Required fields validation
     */
    it('should return 400 if title is missing', async () => {
      const invalidData = {
        url: 'https://example.com',
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/title.*required/i);
    });

    /**
     * @test Invalid URL format
     * @reference PRD 5.2 - Input validation requirement
     */
    it('should return 400 for invalid URL format', async () => {
      const invalidData = {
        url: 'not-a-valid-url',
        title: 'Test Title',
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/valid.*url|url.*valid/i);
    });

    /**
     * @test Duplicate URL for same user
     * @reference PRD 2.2 - URL duplicate check within same user
     */
    it('should return 400 if URL already exists for the user', async () => {
      const bookmarkData = {
        url: 'https://duplicate.com',
        title: 'First Bookmark',
      };

      // Create first bookmark
      await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(bookmarkData)
        .expect(201);

      // Try to create duplicate
      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://duplicate.com',
          title: 'Second Bookmark',
        })
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/url.*already.*exists|duplicate.*url/i);
    });

    /**
     * @test Empty string for required fields
     */
    it('should return 400 for empty URL string', async () => {
      const invalidData = {
        url: '',
        title: 'Test Title',
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toMatch(/url.*required|url.*empty/i);
    });

    it('should return 400 for empty title string', async () => {
      const invalidData = {
        url: 'https://example.com',
        title: '',
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toMatch(/title.*required|title.*empty/i);
    });

    /**
     * @test Invalid category ID
     */
    it('should return 400 for non-existent category ID', async () => {
      const invalidData = {
        url: 'https://example.com',
        title: 'Test',
        categoryId: 99999,
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toMatch(/category.*not.*found|category.*does.*not.*exist/i);
    });

    /**
     * @test Cannot use another user's category
     * @reference PRD 2.3 - User-specific categories
     */
    it('should return 400 when trying to use another user\'s category', async () => {
      // Create another user
      const otherUserResponse = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'other@example.com',
          password: 'SecurePass123',
          name: 'Other User',
        });

      // Create category for other user
      const otherCategory = await Category.create({
        userId: otherUserResponse.body.data.user.id,
        name: 'Other Category',
        color: '#FF0000',
      });

      // Try to create bookmark with other user's category
      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://example.com',
          title: 'Test',
          categoryId: otherCategory.id,
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toMatch(/category.*not.*found|unauthorized/i);
    });

    /**
     * @test Invalid tags format
     */
    it('should return 400 if tags is not an array', async () => {
      const invalidData = {
        url: 'https://example.com',
        title: 'Test',
        tags: 'not-an-array',
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toMatch(/tags.*array/i);
    });
  });

  describe('POST /api/bookmarks - Authentication Errors (401)', () => {
    /**
     * @test Unauthorized access without token
     * @reference PRD 3.2 - All bookmark endpoints require authentication
     */
    it('should return 401 if no authentication token is provided', async () => {
      const bookmarkData = {
        url: 'https://example.com',
        title: 'Test',
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .send(bookmarkData)
        .expect('Content-Type', /json/)
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/token|authorization|required/i);
    });

    /**
     * @test Invalid token
     */
    it('should return 401 if authentication token is invalid', async () => {
      const bookmarkData = {
        url: 'https://example.com',
        title: 'Test',
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', 'Bearer invalid-token')
        .send(bookmarkData)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toMatch(/token|invalid/i);
    });
  });

  describe('POST /api/bookmarks - Data Integrity', () => {
    /**
     * @test Bookmark ownership
     * @reference PRD 2.2 - Bookmarks belong to specific users
     */
    it('should associate bookmark with authenticated user', async () => {
      const bookmarkData = {
        url: 'https://example.com',
        title: 'Test Bookmark',
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(bookmarkData)
        .expect(201);

      expect(response.body.data.userId).toBe(userId);

      // Verify in database
      const dbBookmark = await Bookmark.findByPk(response.body.data.id);
      expect(dbBookmark.userId).toBe(userId);
    });

    /**
     * @test Different users can have same URL
     * @reference PRD 2.2 - Duplicate check is per-user
     */
    it('should allow different users to bookmark the same URL', async () => {
      const bookmarkData = {
        url: 'https://shared.com',
        title: 'Shared URL',
      };

      // First user creates bookmark
      await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(bookmarkData)
        .expect(201);

      // Create second user
      const user2Response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'user2@example.com',
          password: 'SecurePass123',
          name: 'User Two',
        });

      // Second user creates bookmark with same URL (should succeed)
      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${user2Response.body.data.token}`)
        .send(bookmarkData)
        .expect(201);

      expect(response.body.success).toBe(true);

      // Verify both bookmarks exist
      const bookmarkCount = await Bookmark.count({
        where: { url: 'https://shared.com' },
      });
      expect(bookmarkCount).toBe(2);
    });

    /**
     * @test Timestamps are set correctly
     * @reference PRD 4.2 - createdAt and updatedAt fields
     */
    it('should set createdAt and updatedAt timestamps', async () => {
      const before = new Date();

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://example.com',
          title: 'Test',
        })
        .expect(201);

      const after = new Date();

      const bookmark = response.body.data;
      const createdAt = new Date(bookmark.createdAt);
      const updatedAt = new Date(bookmark.updatedAt);

      expect(createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
      expect(updatedAt.getTime()).toEqual(createdAt.getTime());
    });
  });

  describe('POST /api/bookmarks - Edge Cases', () => {
    /**
     * @test Very long URL
     */
    it('should handle very long but valid URLs', async () => {
      const longUrl = 'https://example.com/' + 'a'.repeat(1000);

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: longUrl,
          title: 'Long URL Test',
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.url).toBe(longUrl);
    });

    /**
     * @test Long title
     */
    it('should handle long titles', async () => {
      const longTitle = 'A'.repeat(500);

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://example.com',
          title: longTitle,
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe(longTitle);
    });

    /**
     * @test Large number of tags
     * @reference PRD 2.4 - Multiple tags support
     */
    it('should handle bookmarks with many tags', async () => {
      const manyTags = Array.from({ length: 20 }, (_, i) => `tag${i}`);

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: 'https://example.com',
          title: 'Many Tags',
          tags: manyTags,
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.tags).toHaveLength(20);
    });

    /**
     * @test Special characters in fields
     */
    it('should handle special characters in title and description', async () => {
      const specialData = {
        url: 'https://example.com',
        title: 'Test "Title" with <special> & characters',
        description: 'Description with émojis 🚀 and symbols: @#$%',
      };

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send(specialData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe(specialData.title);
      expect(response.body.data.description).toBe(specialData.description);
    });

    /**
     * @test URL with query parameters and fragments
     */
    it('should preserve URL query parameters and fragments', async () => {
      const complexUrl = 'https://example.com/path?param1=value1&param2=value2#section';

      const response = await request(app)
        .post('/api/bookmarks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          url: complexUrl,
          title: 'Complex URL',
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.url).toBe(complexUrl);
    });
  });
});
