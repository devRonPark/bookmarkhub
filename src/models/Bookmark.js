const { DataTypes, Op } = require('sequelize');

module.exports = (sequelize) => {
  const Bookmark = sequelize.define(
    'Bookmark',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'user_id',
      },
      categoryId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'category_id',
      },
      url: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          isUrl: true,
        },
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      favicon: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      deletedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'deleted_at',
      },
    },
    {
      tableName: 'bookmarks',
      timestamps: true,
      underscored: true,
      paranoid: true, // soft delete 활성화
      indexes: [
        {
          fields: ['user_id'],
        },
        {
          fields: ['category_id'],
        },
        {
          fields: [{ name: 'created_at', order: 'DESC' }],
        },
        {
          fields: ['deleted_at'],
        },
      ],
    }
  );

  Bookmark.associate = (models) => {
    Bookmark.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
      onDelete: 'CASCADE',
    });
    Bookmark.belongsTo(models.Category, {
      foreignKey: 'categoryId',
      as: 'category',
      onDelete: 'SET NULL',
    });
    Bookmark.belongsToMany(models.Tag, {
      through: 'bookmark_tags',
      foreignKey: 'bookmark_id',
      otherKey: 'tag_id',
      as: 'tags',
      timestamps: false,
    });
  };

  /**
   * Class method: Check if URL already exists for user
   * @reference PRD 2.2 - URL duplicate check within same user
   * @param {number} userId - User ID
   * @param {string} url - URL to check
   * @returns {Promise<Bookmark|null>} - Existing bookmark or null
   */
  Bookmark.checkDuplicate = async function(userId, url) {
    return await this.findOne({
      where: { userId, url },
    });
  };

  /**
   * Class method: Find bookmarks with filters and pagination
   * @reference PRD 2.2 - Bookmark list with category/tag filtering and pagination
   * @param {Object} options - Query options
   * @param {number} options.userId - User ID (required)
   * @param {number} options.page - Page number (default: 1)
   * @param {number} options.limit - Items per page (default: 20, max: 100)
   * @param {number} options.categoryId - Filter by category
   * @param {string} options.tag - Filter by tag name
   * @returns {Promise<Object>} - { bookmarks, pagination }
   */
  Bookmark.findWithFilters = async function(options = {}) {
    const {
      userId,
      page = 1,
      limit = 20,
      categoryId,
      tag,
    } = options;

    const offset = (page - 1) * Math.min(limit, 100);
    const actualLimit = Math.min(limit, 100);

    const where = { userId };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    const include = [
      {
        model: sequelize.models.Category,
        as: 'category',
        attributes: ['id', 'name', 'color'],
      },
      {
        model: sequelize.models.Tag,
        as: 'tags',
        attributes: ['id', 'name'],
        through: { attributes: [] },
      },
    ];

    // Tag filtering
    if (tag) {
      include[1].where = { name: tag };
      include[1].required = true;
    }

    const { count, rows } = await this.findAndCountAll({
      where,
      include,
      limit: actualLimit,
      offset,
      order: [['createdAt', 'DESC']],
      distinct: true,
    });

    return {
      bookmarks: rows,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / actualLimit),
        totalItems: count,
        itemsPerPage: actualLimit,
      },
    };
  };

  /**
   * Class method: Find bookmarks by user ID
   * @reference PRD 2.2 - User-specific bookmarks
   * @param {number} userId - User ID
   * @param {Object} options - Query options
   * @returns {Promise<Array<Bookmark>>} - Array of bookmarks
   */
  Bookmark.findByUserId = async function(userId, options = {}) {
    return await this.findAll({
      where: { userId },
      include: [
        {
          model: sequelize.models.Category,
          as: 'category',
          attributes: ['id', 'name', 'color'],
        },
        {
          model: sequelize.models.Tag,
          as: 'tags',
          attributes: ['id', 'name'],
          through: { attributes: [] },
        },
      ],
      order: [['createdAt', 'DESC']],
      ...options,
    });
  };

  /**
   * Class method: Find bookmark by ID with full details
   * @reference PRD 2.2 - Single bookmark detail view
   * @param {number} id - Bookmark ID
   * @param {number} userId - User ID (for ownership check)
   * @returns {Promise<Bookmark|null>} - Bookmark with relations
   */
  Bookmark.findByIdWithDetails = async function(id, userId) {
    return await this.findOne({
      where: { id, userId },
      include: [
        {
          model: sequelize.models.Category,
          as: 'category',
          attributes: ['id', 'name', 'color'],
        },
        {
          model: sequelize.models.Tag,
          as: 'tags',
          attributes: ['id', 'name'],
          through: { attributes: [] },
        },
      ],
    });
  };

  /**
   * Instance method: Check if user owns this bookmark
   * @reference PRD 2.2 - User can only modify/delete their own bookmarks
   * @param {number} userId - User ID to check
   * @returns {boolean} - True if user owns this bookmark
   */
  Bookmark.prototype.isOwnedBy = function(userId) {
    return this.userId === userId;
  };

  /**
   * Instance method: Add tags to bookmark
   * @reference PRD 2.4 - Multiple tags per bookmark
   * @param {Array<string>} tagNames - Array of tag names
   * @returns {Promise<Array<Tag>>} - Array of associated tags
   */
  Bookmark.prototype.addTagsByNames = async function(tagNames) {
    const Tag = sequelize.models.Tag;
    const tags = await Tag.findOrCreateTags(this.userId, tagNames);
    await this.setTags(tags);
    return tags;
  };

  /**
   * Instance method: Update tags for bookmark
   * @reference PRD 2.4 - Update bookmark tags
   * @param {Array<string>} tagNames - New array of tag names
   * @returns {Promise<Array<Tag>>} - Updated tags
   */
  Bookmark.prototype.updateTags = async function(tagNames) {
    return await this.addTagsByNames(tagNames);
  };

  /**
   * Instance method: Get bookmark with all relations
   * @reference PRD 2.2 - Complete bookmark data
   * @returns {Promise<Bookmark>} - Bookmark with category and tags
   */
  Bookmark.prototype.loadWithRelations = async function() {
    return await this.reload({
      include: [
        {
          model: sequelize.models.Category,
          as: 'category',
        },
        {
          model: sequelize.models.Tag,
          as: 'tags',
          through: { attributes: [] },
        },
      ],
    });
  };

  /**
   * Instance method: Soft delete bookmark
   * @reference PRD 2.2 - Soft delete using deletedAt field
   * @returns {Promise<Bookmark>} - Deleted bookmark instance
   */
  Bookmark.prototype.softDelete = async function() {
    return await this.destroy(); // Paranoid mode handles soft delete
  };

  /**
   * Instance method: Restore soft-deleted bookmark
   * @reference PRD 2.2 - Restore soft-deleted bookmarks
   * @returns {Promise<Bookmark>} - Restored bookmark instance
   */
  Bookmark.prototype.restore = async function() {
    return await this.restore();
  };

  /**
   * Class method: Count bookmarks by user
   * @reference PRD 4.1 - Performance requirement: support 10,000 bookmarks per user
   * @param {number} userId - User ID
   * @returns {Promise<number>} - Total bookmark count
   */
  Bookmark.countByUser = async function(userId) {
    return await this.count({ where: { userId } });
  };

  /**
   * Class method: Search bookmarks by category
   * @reference PRD 2.2 - Category-based filtering
   * @param {number} userId - User ID
   * @param {number} categoryId - Category ID
   * @param {Object} options - Query options
   * @returns {Promise<Array<Bookmark>>} - Filtered bookmarks
   */
  Bookmark.findByCategory = async function(userId, categoryId, options = {}) {
    return await this.findAll({
      where: { userId, categoryId },
      include: [
        {
          model: sequelize.models.Tag,
          as: 'tags',
          attributes: ['id', 'name'],
          through: { attributes: [] },
        },
      ],
      order: [['createdAt', 'DESC']],
      ...options,
    });
  };

  /**
   * Class method: Search bookmarks by tag
   * @reference PRD 2.4 - Tag-based filtering
   * @param {number} userId - User ID
   * @param {string} tagName - Tag name
   * @param {Object} options - Query options
   * @returns {Promise<Array<Bookmark>>} - Filtered bookmarks
   */
  Bookmark.findByTag = async function(userId, tagName, options = {}) {
    const Tag = sequelize.models.Tag;
    const normalizedTagName = Tag.normalizeName(tagName);

    return await this.findAll({
      where: { userId },
      include: [
        {
          model: sequelize.models.Category,
          as: 'category',
          attributes: ['id', 'name', 'color'],
        },
        {
          model: sequelize.models.Tag,
          as: 'tags',
          attributes: ['id', 'name'],
          where: { name: normalizedTagName },
          through: { attributes: [] },
        },
      ],
      order: [['createdAt', 'DESC']],
      ...options,
    });
  };

  return Bookmark;
};
