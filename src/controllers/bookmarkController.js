const { models } = require('../models');

const { Bookmark, Category, Tag } = models;

/**
 * @desc    Create a new bookmark
 * @route   POST /api/bookmarks
 * @access  Protected
 * @reference PRD 2.2 - Bookmark creation with URL, title, description, category, and tags
 * @reference GitHub Issue #3
 */
exports.createBookmark = async (req, res, next) => {
  try {
    const { url, title, description, categoryId, tags } = req.body;
    const userId = req.user.id;

    // Validate required fields
    if (!url || !title) {
      return res.status(400).json({
        success: false,
        error: 'URL and title are required',
      });
    }

    // Trim and validate URL
    const trimmedUrl = url.trim();
    if (trimmedUrl === '') {
      return res.status(400).json({
        success: false,
        error: 'URL cannot be empty',
      });
    }

    // Validate URL format
    try {
      new URL(trimmedUrl);
    } catch (urlError) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid URL',
      });
    }

    // Trim and validate title
    const trimmedTitle = title.trim();
    if (trimmedTitle === '') {
      return res.status(400).json({
        success: false,
        error: 'Title cannot be empty',
      });
    }

    // Check for duplicate URL for this user
    const existingBookmark = await Bookmark.checkDuplicate(userId, trimmedUrl);
    if (existingBookmark) {
      return res.status(400).json({
        success: false,
        error: 'URL already exists for this user',
      });
    }

    // Validate category if provided
    if (categoryId) {
      const category = await Category.findOne({
        where: {
          id: categoryId,
          userId: userId,
        },
      });

      if (!category) {
        return res.status(400).json({
          success: false,
          error: 'Category not found or does not belong to user',
        });
      }
    }

    // Validate tags format if provided
    if (tags !== undefined && !Array.isArray(tags)) {
      return res.status(400).json({
        success: false,
        error: 'Tags must be an array',
      });
    }

    // Create bookmark
    const bookmark = await Bookmark.create({
      userId,
      url: trimmedUrl,
      title: trimmedTitle,
      description: description || null,
      categoryId: categoryId || null,
    });

    // Handle tags if provided
    if (tags && Array.isArray(tags) && tags.length > 0) {
      // Filter out empty strings and normalize tag names
      const validTags = tags
        .filter(tag => typeof tag === 'string' && tag.trim() !== '')
        .map(tag => Tag.normalizeName(tag));

      // Remove duplicates
      const uniqueTags = [...new Set(validTags)];

      if (uniqueTags.length > 0) {
        await bookmark.addTagsByNames(uniqueTags);
      }
    }

    // Reload bookmark with all relations
    await bookmark.loadWithRelations();

    // Format response to match PRD specification
    const responseData = {
      id: bookmark.id,
      url: bookmark.url,
      title: bookmark.title,
      description: bookmark.description,
      categoryId: bookmark.categoryId,
      userId: bookmark.userId,
      tags: bookmark.tags ? bookmark.tags.map(tag => ({
        id: tag.id,
        name: tag.name,
      })) : [],
      createdAt: bookmark.createdAt,
      updatedAt: bookmark.updatedAt,
    };

    // Include category details if present
    if (bookmark.category) {
      responseData.category = {
        id: bookmark.category.id,
        name: bookmark.category.name,
        color: bookmark.category.color,
      };
    }

    res.status(201).json({
      success: true,
      data: responseData,
    });
  } catch (error) {
    console.error('Create bookmark error:', error);

    // Handle Sequelize validation errors
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        success: false,
        error: error.errors.map(e => e.message).join(', '),
      });
    }

    // Handle Sequelize database errors
    if (error.name === 'SequelizeDatabaseError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid data provided',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Server error while creating bookmark',
    });
  }
};
