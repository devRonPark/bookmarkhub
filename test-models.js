require('dotenv').config();
const { sequelize, testConnection, syncDatabase, models } = require('./src/models');

async function testModels() {
  console.log('=== Sequelize Models Test ===\n');

  // 1. 데이터베이스 연결 테스트
  console.log('1. Testing database connection...');
  const connected = await testConnection();
  if (!connected) {
    console.error('Connection failed. Exiting...');
    process.exit(1);
  }

  // 2. 데이터베이스 동기화 (force: true는 기존 테이블 삭제)
  console.log('\n2. Synchronizing database...');
  await syncDatabase({ force: true });

  // 3. 테스트 데이터 생성
  console.log('\n3. Creating test data...');

  try {
    // User 생성
    const user = await models.User.create({
      email: 'test@example.com',
      password: 'hashedpassword123',
      name: 'Test User',
    });
    console.log('✓ User created:', user.toJSON());

    // Category 생성
    const category = await models.Category.create({
      userId: user.id,
      name: 'Documentation',
      color: '#3B82F6',
    });
    console.log('✓ Category created:', category.toJSON());

    // Tag 생성
    const tag1 = await models.Tag.create({
      userId: user.id,
      name: 'JavaScript',
    });
    const tag2 = await models.Tag.create({
      userId: user.id,
      name: 'Node.js',
    });
    console.log('✓ Tags created:', [tag1.name, tag2.name]);

    // Bookmark 생성
    const bookmark = await models.Bookmark.create({
      userId: user.id,
      categoryId: category.id,
      url: 'https://nodejs.org/docs',
      title: 'Node.js Documentation',
      description: 'Official Node.js documentation',
      favicon: 'https://nodejs.org/favicon.ico',
    });
    console.log('✓ Bookmark created:', bookmark.toJSON());

    // Bookmark-Tag 관계 설정
    await bookmark.addTags([tag1, tag2]);
    console.log('✓ Tags added to bookmark');

    // 4. 관계 조회 테스트
    console.log('\n4. Testing relationships...');

    // User의 bookmarks 조회
    const userWithBookmarks = await models.User.findByPk(user.id, {
      include: [
        {
          model: models.Bookmark,
          as: 'bookmarks',
          include: [
            { model: models.Category, as: 'category' },
            { model: models.Tag, as: 'tags' },
          ],
        },
      ],
    });
    console.log('\n✓ User with bookmarks:');
    console.log(JSON.stringify(userWithBookmarks, null, 2));

    // Category의 bookmarks 조회
    const categoryWithBookmarks = await models.Category.findByPk(category.id, {
      include: [{ model: models.Bookmark, as: 'bookmarks' }],
    });
    console.log('\n✓ Category with bookmarks:');
    console.log(JSON.stringify(categoryWithBookmarks, null, 2));

    console.log('\n=== All tests passed! ===');
  } catch (error) {
    console.error('\n✗ Error during test:', error);
  } finally {
    await sequelize.close();
    console.log('\n✓ Database connection closed.');
  }
}

testModels();
