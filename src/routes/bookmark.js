const express = require('express');
const router = express.Router();
const bookmarkController = require('../controllers/bookmarkController');
const { authenticate } = require('../middleware/auth');

/**
 * @swagger
 * /api/bookmarks:
 *   post:
 *     summary: Create a new bookmark
 *     description: Create a new bookmark with URL, title, description, category, and tags
 *     tags: [Bookmarks]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - url
 *               - title
 *             properties:
 *               url:
 *                 type: string
 *                 format: uri
 *                 description: The URL to bookmark
 *                 example: https://nodejs.org/docs
 *               title:
 *                 type: string
 *                 description: Title of the bookmark
 *                 example: Node.js Documentation
 *               description:
 *                 type: string
 *                 description: Optional description
 *                 example: Official Node.js documentation
 *               categoryId:
 *                 type: integer
 *                 description: Optional category ID (must belong to user)
 *                 example: 2
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of tag names
 *                 example: ["nodejs", "backend", "documentation"]
 *     responses:
 *       201:
 *         description: Bookmark created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     url:
 *                       type: string
 *                       example: https://nodejs.org/docs
 *                     title:
 *                       type: string
 *                       example: Node.js Documentation
 *                     description:
 *                       type: string
 *                       example: Official Node.js documentation
 *                     categoryId:
 *                       type: integer
 *                       example: 2
 *                     userId:
 *                       type: integer
 *                       example: 1
 *                     tags:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                           name:
 *                             type: string
 *                       example: [{"id": 1, "name": "nodejs"}, {"id": 2, "name": "backend"}]
 *                     category:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: integer
 *                         name:
 *                           type: string
 *                         color:
 *                           type: string
 *                       example: {"id": 2, "name": "Documentation", "color": "#3B82F6"}
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Bad request - Validation error or duplicate URL
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             examples:
 *               missingFields:
 *                 value:
 *                   success: false
 *                   error: "URL and title are required"
 *               duplicateURL:
 *                 value:
 *                   success: false
 *                   error: "URL already exists for this user"
 *               invalidURL:
 *                 value:
 *                   success: false
 *                   error: "Please provide a valid URL"
 *               invalidCategory:
 *                 value:
 *                   success: false
 *                   error: "Category not found or does not belong to user"
 *               invalidTags:
 *                 value:
 *                   success: false
 *                   error: "Tags must be an array"
 *       401:
 *         description: Unauthorized - Missing or invalid JWT token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/', authenticate, bookmarkController.createBookmark);

module.exports = router;
