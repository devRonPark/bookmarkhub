const { Sequelize } = require('sequelize');
const path = require('path');

// 환경 변수 또는 기본값
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../database/bookmarkhub.db');
const NODE_ENV = process.env.NODE_ENV || 'development';

// Sequelize 인스턴스 생성
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: DB_PATH,
  logging: NODE_ENV === 'development' ? console.log : false,
  define: {
    charset: 'utf8',
    collate: 'utf8_general_ci',
  },
});

// 모델 로딩
const User = require('./User')(sequelize);
const Category = require('./Category')(sequelize);
const Tag = require('./Tag')(sequelize);
const Bookmark = require('./Bookmark')(sequelize);

// 모델 객체
const models = {
  User,
  Category,
  Tag,
  Bookmark,
};

// 관계 설정
Object.keys(models).forEach((modelName) => {
  if (models[modelName].associate) {
    models[modelName].associate(models);
  }
});

// DB 연결 테스트 함수
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✓ Database connection established successfully.');
    return true;
  } catch (error) {
    console.error('✗ Unable to connect to the database:', error);
    return false;
  }
};

// DB 동기화 함수 (개발 환경용)
const syncDatabase = async (options = {}) => {
  try {
    await sequelize.sync(options);
    console.log('✓ Database synchronized successfully.');
    return true;
  } catch (error) {
    console.error('✗ Database synchronization failed:', error);
    return false;
  }
};

module.exports = {
  sequelize,
  Sequelize,
  models,
  testConnection,
  syncDatabase,
  // 개별 모델 export
  User,
  Category,
  Tag,
  Bookmark,
};
