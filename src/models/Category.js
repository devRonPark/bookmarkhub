const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Category = sequelize.define(
    'Category',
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
      },
      color: {
        type: DataTypes.STRING,
        defaultValue: '#6B7280',
      },
    },
    {
      tableName: 'categories',
      timestamps: true,
      underscored: true,
      indexes: [
        {
          fields: ['user_id'],
        },
        {
          unique: true,
          fields: ['user_id', 'name'],
        },
      ],
    }
  );

  Category.associate = (models) => {
    Category.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
      onDelete: 'CASCADE',
    });
    Category.hasMany(models.Bookmark, {
      foreignKey: 'categoryId',
      as: 'bookmarks',
      onDelete: 'SET NULL',
    });
  };

  /**
   * Class method: Get default categories for a user
   * @reference PRD 2.3 - Default categories: Uncategorized, Documentation, Tutorial, Article, Tool
   * @returns {Array<Object>} - Array of default category objects
   */
  Category.getDefaultCategories = function() {
    return [
      { name: 'Uncategorized', color: '#6B7280' },
      { name: 'Documentation', color: '#3B82F6' },
      { name: 'Tutorial', color: '#10B981' },
      { name: 'Article', color: '#F59E0B' },
      { name: 'Tool', color: '#8B5CF6' },
    ];
  };

  /**
   * Class method: Initialize default categories for a new user
   * @reference PRD 2.3 - Basic categories provided on user creation
   * @param {number} userId - User ID to create categories for
   * @returns {Promise<Array<Category>>} - Created category instances
   */
  Category.initializeForUser = async function(userId) {
    const defaultCategories = this.getDefaultCategories();
    const categoriesToCreate = defaultCategories.map(cat => ({
      ...cat,
      userId,
    }));

    return await this.bulkCreate(categoriesToCreate);
  };

  /**
   * Class method: Find all categories for a user
   * @reference PRD 2.3 - User-specific custom categories
   * @param {number} userId - User ID
   * @returns {Promise<Array<Category>>} - Array of category instances
   */
  Category.findByUserId = async function(userId) {
    return await this.findAll({
      where: { userId },
      order: [['name', 'ASC']],
    });
  };

  /**
   * Class method: Find "Uncategorized" category for a user
   * @reference PRD 2.3 - When category is deleted, bookmarks move to Uncategorized
   * @param {number} userId - User ID
   * @returns {Promise<Category|null>} - Uncategorized category or null
   */
  Category.findUncategorized = async function(userId) {
    return await this.findOne({
      where: { userId, name: 'Uncategorized' },
    });
  };

  /**
   * Instance method: Get bookmark count for this category
   * @reference PRD 2.3 - Category management with bookmark counts
   * @returns {Promise<number>} - Number of bookmarks in this category
   */
  Category.prototype.getBookmarkCount = async function() {
    const Bookmark = sequelize.models.Bookmark;
    return await Bookmark.count({
      where: { categoryId: this.id },
    });
  };

  /**
   * Instance method: Move bookmarks to uncategorized before deleting
   * @reference PRD 2.3 - When category deleted, bookmarks move to Uncategorized
   * @returns {Promise<void>}
   */
  Category.prototype.moveBookmarksToUncategorized = async function() {
    const uncategorized = await Category.findUncategorized(this.userId);

    if (!uncategorized) {
      throw new Error('Uncategorized category not found for user');
    }

    const Bookmark = sequelize.models.Bookmark;
    await Bookmark.update(
      { categoryId: uncategorized.id },
      { where: { categoryId: this.id } }
    );
  };

  /**
   * Hook: Before category deletion, move bookmarks to Uncategorized
   * @reference PRD 2.3 - Category deletion handling
   */
  Category.beforeDestroy(async (category) => {
    // Don't move if this IS the Uncategorized category
    if (category.name !== 'Uncategorized') {
      await category.moveBookmarksToUncategorized();
    }
  });

  /**
   * Instance method: Check if user owns this category
   * @reference PRD 2.3 - User can only modify their own categories
   * @param {number} userId - User ID to check
   * @returns {boolean} - True if user owns this category
   */
  Category.prototype.isOwnedBy = function(userId) {
    return this.userId === userId;
  };

  return Category;
};
