const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Tag = sequelize.define(
    'Tag',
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
      name: {
        type: DataTypes.STRING,
        allowNull: false,
        set(value) {
          // 태그 이름 정규화: 소문자, 공백 제거
          this.setDataValue('name', value.toLowerCase().trim());
        },
      },
    },
    {
      tableName: 'tags',
      timestamps: true,
      underscored: true,
      indexes: [
        {
          fields: ['user_id'],
        },
        {
          fields: ['name'],
        },
        {
          unique: true,
          fields: ['user_id', 'name'],
        },
      ],
    }
  );

  Tag.associate = (models) => {
    Tag.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
      onDelete: 'CASCADE',
    });
    Tag.belongsToMany(models.Bookmark, {
      through: 'bookmark_tags',
      foreignKey: 'tag_id',
      otherKey: 'bookmark_id',
      as: 'bookmarks',
      timestamps: false,
    });
  };

  /**
   * Class method: Normalize tag name
   * @reference PRD 2.4 - Tag name normalization (lowercase, no spaces)
   * @param {string} name - Tag name to normalize
   * @returns {string} - Normalized tag name
   */
  Tag.normalizeName = function(name) {
    return name.toLowerCase().trim().replace(/\s+/g, '');
  };

  /**
   * Class method: Find or create tags for a user
   * @reference PRD 2.4 - Tag auto-completion based on existing tags
   * @param {number} userId - User ID
   * @param {Array<string>} tagNames - Array of tag names
   * @returns {Promise<Array<Tag>>} - Array of tag instances
   */
  Tag.findOrCreateTags = async function(userId, tagNames) {
    if (!tagNames || tagNames.length === 0) {
      return [];
    }

    const normalizedNames = tagNames.map(name => this.normalizeName(name));
    const tags = [];

    for (const name of normalizedNames) {
      const [tag] = await this.findOrCreate({
        where: { userId, name },
        defaults: { userId, name },
      });
      tags.push(tag);
    }

    return tags;
  };

  /**
   * Class method: Get all tags for a user with bookmark counts
   * @reference PRD 2.4 - Tag usage frequency display
   * @param {number} userId - User ID
   * @returns {Promise<Array<Object>>} - Array of tags with usage counts
   */
  Tag.findByUserIdWithCounts = async function(userId) {
    const { QueryTypes } = require('sequelize');

    const query = `
      SELECT
        t.id,
        t.name,
        t.created_at,
        COUNT(bt.bookmark_id) as usage_count
      FROM tags t
      LEFT JOIN bookmark_tags bt ON t.id = bt.tag_id
      WHERE t.user_id = ?
      GROUP BY t.id, t.name, t.created_at
      ORDER BY usage_count DESC, t.name ASC
    `;

    return await sequelize.query(query, {
      replacements: [userId],
      type: QueryTypes.SELECT,
    });
  };

  /**
   * Class method: Get popular tags for a user (most used)
   * @reference PRD 2.4 - Display tags ranked by usage frequency
   * @param {number} userId - User ID
   * @param {number} limit - Maximum number of tags to return (default: 10)
   * @returns {Promise<Array<Object>>} - Popular tags with counts
   */
  Tag.getPopularTags = async function(userId, limit = 10) {
    const tagsWithCounts = await this.findByUserIdWithCounts(userId);
    return tagsWithCounts.slice(0, limit);
  };

  /**
   * Class method: Search tags by name prefix for autocomplete
   * @reference PRD 2.4 - Tag autocomplete based on existing tags
   * @param {number} userId - User ID
   * @param {string} prefix - Search prefix
   * @param {number} limit - Maximum results (default: 10)
   * @returns {Promise<Array<Tag>>} - Matching tags
   */
  Tag.autocomplete = async function(userId, prefix, limit = 10) {
    const normalizedPrefix = this.normalizeName(prefix);
    const { Op } = require('sequelize');

    return await this.findAll({
      where: {
        userId,
        name: {
          [Op.like]: `${normalizedPrefix}%`,
        },
      },
      order: [['name', 'ASC']],
      limit,
    });
  };

  /**
   * Class method: Find tags by user ID
   * @reference PRD 2.4 - User-specific tags
   * @param {number} userId - User ID
   * @returns {Promise<Array<Tag>>} - Array of tag instances
   */
  Tag.findByUserId = async function(userId) {
    return await this.findAll({
      where: { userId },
      order: [['name', 'ASC']],
    });
  };

  /**
   * Instance method: Get bookmark count for this tag
   * @reference PRD 2.4 - Tag usage statistics
   * @returns {Promise<number>} - Number of bookmarks with this tag
   */
  Tag.prototype.getBookmarkCount = async function() {
    return await this.countBookmarks();
  };

  /**
   * Instance method: Check if user owns this tag
   * @reference PRD 2.4 - User can only use their own tags
   * @param {number} userId - User ID to check
   * @returns {boolean} - True if user owns this tag
   */
  Tag.prototype.isOwnedBy = function(userId) {
    return this.userId === userId;
  };

  /**
   * Instance method: Get all bookmarks with this tag
   * @reference PRD 2.4 - Tag-based bookmark filtering
   * @param {Object} options - Query options (limit, offset, etc.)
   * @returns {Promise<Array<Bookmark>>} - Array of bookmarks
   */
  Tag.prototype.getTaggedBookmarks = async function(options = {}) {
    return await this.getBookmarks({
      ...options,
      where: { deletedAt: null }, // Exclude soft-deleted bookmarks
      order: [['createdAt', 'DESC']],
    });
  };

  return Tag;
};
