# BookmarkHub

> Smart bookmark management system for developers

## Overview

BookmarkHub is a RESTful API service that helps developers organize and manage their bookmarks with features like categorization, tagging, and automatic URL metadata extraction.

## Features

- 🔐 **JWT Authentication**: Secure user registration and login
- 📚 **Bookmark Management**: Full CRUD operations for bookmarks
- 📁 **Categories**: Organize bookmarks into custom categories
- 🏷️ **Tags**: Multi-dimensional classification with tags
- 🤖 **Auto Metadata**: Automatic extraction of title, description, and favicon from URLs
- 🔍 **Filtering**: Search bookmarks by category and tags
- 📄 **Pagination**: Efficient handling of large bookmark collections

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: SQLite3
- **Authentication**: JWT (jsonwebtoken)
- **Testing**: Jest + Supertest
- **Linting**: ESLint + Prettier

## Prerequisites

- Node.js >= 18.0.0
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd demo
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and update the values:
   - `JWT_SECRET`: Use a strong random string for production
   - `PORT`: Server port (default: 3000)
   - `DB_PATH`: SQLite database file path

4. **Initialize the database**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

## Usage

### Development Mode

Start the server with auto-reload:
```bash
npm run dev
```

### Production Mode

Start the server:
```bash
npm start
```

The API will be available at `http://localhost:3000`

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user info |

### Bookmarks

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/bookmarks` | Create a bookmark |
| GET | `/api/bookmarks` | Get all bookmarks (with filters) |
| GET | `/api/bookmarks/:id` | Get bookmark by ID |
| PUT | `/api/bookmarks/:id` | Update bookmark |
| DELETE | `/api/bookmarks/:id` | Delete bookmark |
| POST | `/api/bookmarks/fetch-metadata` | Fetch URL metadata |

### Categories

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/categories` | Create a category |
| GET | `/api/categories` | Get all categories |
| PUT | `/api/categories/:id` | Update category |
| DELETE | `/api/categories/:id` | Delete category |

### Tags

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tags` | Get all tags with usage stats |

## Example Requests

### Register a User

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123",
    "name": "John Doe"
  }'
```

### Create a Bookmark

```bash
curl -X POST http://localhost:3000/api/bookmarks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "url": "https://nodejs.org/docs",
    "title": "Node.js Documentation",
    "description": "Official Node.js docs",
    "categoryId": 1,
    "tags": ["nodejs", "documentation"]
  }'
```

### Get Bookmarks with Filters

```bash
# Get all bookmarks
curl http://localhost:3000/api/bookmarks \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Filter by category
curl "http://localhost:3000/api/bookmarks?category=1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Filter by tag
curl "http://localhost:3000/api/bookmarks?tag=nodejs" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Pagination
curl "http://localhost:3000/api/bookmarks?page=2&limit=10" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Testing

Run all tests:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

Run only unit tests:
```bash
npm run test:unit
```

Run only integration tests:
```bash
npm run test:integration
```

## Project Structure

```
bookmarkhub/
├── src/
│   ├── config/
│   │   └── database.js          # Database connection
│   ├── middleware/
│   │   ├── auth.js               # JWT authentication
│   │   ├── errorHandler.js       # Error handling
│   │   └── validator.js          # Input validation
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── bookmark.routes.js
│   │   ├── category.routes.js
│   │   └── tag.routes.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── bookmark.controller.js
│   │   ├── category.controller.js
│   │   └── tag.controller.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── bookmark.service.js
│   │   ├── metadata.service.js
│   │   └── tag.service.js
│   ├── models/
│   │   ├── user.model.js
│   │   ├── bookmark.model.js
│   │   ├── category.model.js
│   │   └── tag.model.js
│   ├── utils/
│   │   ├── jwt.js
│   │   └── response.js
│   └── app.js
├── tests/
│   ├── unit/
│   └── integration/
├── database/
│   ├── migrations/
│   └── seeds/
├── docs/
│   └── PRD.md
├── .env.example
├── .gitignore
├── jest.config.js
├── package.json
├── README.md
└── server.js
```

## Development

### Code Style

This project uses ESLint and Prettier for code formatting:

```bash
# Check for linting errors
npm run lint

# Fix linting errors automatically
npm run lint:fix

# Format code
npm run format
```

### Database Migrations

To create a new migration:
1. Create a new SQL file in `database/migrations/`
2. Run migrations: `npm run db:migrate`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | Server port | `3000` |
| `DB_PATH` | SQLite database path | `./database/bookmarkhub.db` |
| `JWT_SECRET` | JWT signing secret | - |
| `JWT_EXPIRES_IN` | JWT expiration time | `7d` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window (ms) | `900000` |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `100` |
| `METADATA_FETCH_TIMEOUT` | URL fetch timeout (ms) | `5000` |

## Security

- Passwords are hashed using bcrypt (10 salt rounds)
- JWT tokens expire after 7 days (configurable)
- Rate limiting prevents brute force attacks
- Input validation on all endpoints
- Helmet.js for security headers
- CORS enabled for cross-origin requests

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT

## Roadmap

See [docs/PRD.md](docs/PRD.md) for the full product roadmap and feature specifications.

### Upcoming Features

- Full-text search
- Bookmark sharing
- Import/Export functionality
- Browser extension
- Mobile app

## Support

For issues and questions, please open an issue on GitHub.
