const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

module.exports = (sequelize) => {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
        },
      },
      password: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    },
    {
      tableName: 'users',
      timestamps: true,
      underscored: true,
      indexes: [
        {
          unique: true,
          fields: ['email'],
        },
      ],
    }
  );

  User.associate = (models) => {
    User.hasMany(models.Bookmark, {
      foreignKey: 'userId',
      as: 'bookmarks',
      onDelete: 'CASCADE',
    });
    User.hasMany(models.Category, {
      foreignKey: 'userId',
      as: 'categories',
      onDelete: 'CASCADE',
    });
    User.hasMany(models.Tag, {
      foreignKey: 'userId',
      as: 'tags',
      onDelete: 'CASCADE',
    });
  };

  /**
   * Hash password before creating user
   * @reference PRD 2.1 - Password hashing with bcrypt (salt rounds: 10)
   */
  User.beforeCreate(async (user) => {
    if (user.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(user.password, salt);
    }
  });

  /**
   * Hash password before updating user
   * @reference PRD 2.1 - Password hashing with bcrypt
   */
  User.beforeUpdate(async (user) => {
    if (user.changed('password')) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(user.password, salt);
    }
  });

  /**
   * Instance method: Validate password strength
   * @reference PRD 2.1 - Password strength validation (minimum 8 characters, alphanumeric)
   * @param {string} password - Plain text password to validate
   * @returns {Object} - { valid: boolean, message: string }
   */
  User.prototype.validatePasswordStrength = function(password) {
    if (!password || password.length < 8) {
      return { valid: false, message: 'Password must be at least 8 characters long' };
    }

    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /\d/.test(password);

    if (!hasLetter || !hasNumber) {
      return { valid: false, message: 'Password must contain both letters and numbers' };
    }

    return { valid: true, message: 'Password is valid' };
  };

  /**
   * Instance method: Compare password with hashed password
   * @reference PRD 2.1 - User authentication with password verification
   * @param {string} candidatePassword - Plain text password to compare
   * @returns {Promise<boolean>} - True if password matches
   */
  User.prototype.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
  };

  /**
   * Instance method: Generate JWT token for user
   * @reference PRD 2.1 - JWT token generation with 7-day expiry
   * @returns {string} - JWT token
   */
  User.prototype.generateAuthToken = function() {
    const payload = {
      id: this.id,
      email: this.email,
    };

    const secret = process.env.JWT_SECRET || 'default-secret-change-in-production';
    const expiresIn = process.env.JWT_EXPIRY || '7d';

    return jwt.sign(payload, secret, { expiresIn });
  };

  /**
   * Instance method: Get safe user object (without password)
   * @reference PRD 2.1 - Secure user data serialization
   * @returns {Object} - User object without sensitive fields
   */
  User.prototype.toSafeObject = function() {
    const { password, ...userWithoutPassword } = this.toJSON();
    return userWithoutPassword;
  };

  /**
   * Class method: Find user by email
   * @reference PRD 2.1 - User login by email
   * @param {string} email - User email address
   * @returns {Promise<User|null>} - User instance or null
   */
  User.findByEmail = async function(email) {
    return await this.findOne({ where: { email } });
  };

  /**
   * Class method: Authenticate user with email and password
   * @reference PRD 2.1 - User authentication flow
   * @param {string} email - User email
   * @param {string} password - Plain text password
   * @returns {Promise<User|null>} - User instance if authenticated, null otherwise
   */
  User.authenticate = async function(email, password) {
    const user = await this.findByEmail(email);
    if (!user) {
      return null;
    }

    const isMatch = await user.comparePassword(password);
    return isMatch ? user : null;
  };

  return User;
};
