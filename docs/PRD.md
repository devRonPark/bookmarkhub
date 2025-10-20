# BookmarkHub MVP - 제품 요구사항 명세서 (PRD)

## 1. 제품 개요

### 1.1 프로젝트 개요
**프로젝트명**: BookmarkHub
**목적**: 개발자를 위한 스마트 북마크 관리 시스템
**타겟 사용자**: 다양한 기술 리소스를 수집하고 관리하는 개발자

### 1.2 문제 정의
개발자들은 학습 과정에서 수많은 문서, 튜토리얼, 블로그 게시물을 북마크하지만, 브라우저 기본 북마크 기능은 체계적인 관리와 검색이 어렵습니다. BookmarkHub는 이러한 문제를 해결하기 위한 전문화된 북마크 관리 시스템입니다.

### 1.3 핵심 가치 제안
- 🔐 **안전한 개인 공간**: JWT 기반 인증으로 개인 북마크 보호
- 📁 **체계적 분류**: 카테고리와 태그를 활용한 이중 분류 체계
- 🔍 **빠른 검색**: 태그 기반 필터링으로 필요한 리소스를 즉시 찾기
- 🤖 **자동화**: URL 메타데이터 자동 추출로 수동 입력 최소화

### 1.4 성공 지표
- 주간 활성 사용자 수 (WAU)
- 사용자당 평균 북마크 수
- 검색 성공률 (검색 후 클릭률)
- 북마크 재방문율

---

## 2. 핵심 기능 명세 (우선순위별)

### P0 (필수 기능 - Phase 1)

#### 2.1 사용자 인증
**기능 설명**: JWT 기반 회원가입 및 로그인 시스템

**상세 요구사항**:
- 회원가입 (이메일, 비밀번호)
  - 이메일 형식 유효성 검사
  - 비밀번호 강도 검증 (최소 8자, 영문+숫자 조합)
  - 비밀번호 해싱 (bcrypt)
- 로그인
  - JWT 토큰 발급 (만료 시간: 7일)
  - Refresh token 미포함 (MVP 단순화)
- 인증 미들웨어
  - 보호된 라우트에 대한 토큰 검증
  - 만료된 토큰 처리

**API 엔드포인트**:
```
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me (현재 사용자 정보)
```

#### 2.2 북마크 CRUD
**기능 설명**: 북마크의 생성, 조회, 수정, 삭제 기능

**상세 요구사항**:
- 생성
  - 필수 필드: URL, 제목
  - 선택 필드: 설명, 카테고리, 태그
  - URL 중복 검사 (동일 사용자 내)
- 조회
  - 전체 목록 조회 (페이지네이션)
  - 단일 북마크 상세 조회
  - 카테고리별 필터링
  - 태그별 필터링
- 수정
  - 모든 필드 수정 가능
  - 본인 소유 북마크만 수정 가능
- 삭제
  - 소프트 삭제 (deleted_at 필드 사용)
  - 본인 소유 북마크만 삭제 가능

**API 엔드포인트**:
```
POST   /api/bookmarks
GET    /api/bookmarks?page=1&limit=20&category=&tag=
GET    /api/bookmarks/:id
PUT    /api/bookmarks/:id
DELETE /api/bookmarks/:id
```

#### 2.3 카테고리 관리
**기능 설명**: 북마크를 카테고리별로 분류

**상세 요구사항**:
- 사용자별 커스텀 카테고리 생성
- 기본 카테고리 제공: "Uncategorized", "Documentation", "Tutorial", "Article", "Tool"
- 카테고리 CRUD
- 북마크는 하나의 카테고리에만 속함
- 카테고리 삭제 시 해당 북마크는 "Uncategorized"로 이동

**API 엔드포인트**:
```
POST   /api/categories
GET    /api/categories
PUT    /api/categories/:id
DELETE /api/categories/:id
```

### P1 (중요 기능 - Phase 2)

#### 2.4 태그 시스템
**기능 설명**: 태그를 통한 다차원 분류 및 검색

**상세 요구사항**:
- 하나의 북마크에 여러 태그 추가 가능
- 태그 자동 완성 (기존 사용 태그 기반)
- 태그별 북마크 조회
- 사용 빈도 높은 태그 순위 표시
- 태그 이름 정규화 (소문자, 공백 제거)

**API 엔드포인트**:
```
GET /api/tags (모든 태그 및 사용 횟수)
GET /api/bookmarks?tag=javascript
```

#### 2.5 URL 메타데이터 자동 추출
**기능 설명**: URL 입력 시 제목, 설명, 파비콘 자동 추출

**상세 요구사항**:
- Open Graph 태그 파싱
- HTML meta 태그 파싱
- 실패 시 기본값 사용 (URL을 제목으로)
- 타임아웃 설정 (5초)
- 사용자가 수동으로 덮어쓰기 가능

**API 엔드포인트**:
```
POST /api/bookmarks/fetch-metadata
Body: { "url": "https://..." }
Response: { "title": "...", "description": "...", "favicon": "..." }
```

### P2 (향후 기능)
- 전체 텍스트 검색 (제목, 설명, URL 통합 검색)
- 북마크 공유 기능
- 폴더 계층 구조
- 북마크 import/export
- 브라우저 확장 프로그램

---

## 3. API 엔드포인트 설계

### 3.1 인증 (Authentication)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | /api/auth/register | 회원가입 | No |
| POST | /api/auth/login | 로그인 | No |
| GET | /api/auth/me | 현재 사용자 정보 | Yes |

**Request/Response 예시**:

```javascript
// POST /api/auth/register
Request:
{
  "email": "user@example.com",
  "password": "SecurePass123",
  "name": "John Doe"
}

Response: 201
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "name": "John Doe",
      "createdAt": "2025-01-15T10:00:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}

// POST /api/auth/login
Request:
{
  "email": "user@example.com",
  "password": "SecurePass123"
}

Response: 200
{
  "success": true,
  "data": {
    "user": { "id": 1, "email": "user@example.com", "name": "John Doe" },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### 3.2 북마크 (Bookmarks)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | /api/bookmarks | 북마크 생성 | Yes |
| GET | /api/bookmarks | 북마크 목록 조회 | Yes |
| GET | /api/bookmarks/:id | 북마크 상세 조회 | Yes |
| PUT | /api/bookmarks/:id | 북마크 수정 | Yes |
| DELETE | /api/bookmarks/:id | 북마크 삭제 | Yes |
| POST | /api/bookmarks/fetch-metadata | URL 메타데이터 추출 | Yes |

**Request/Response 예시**:

```javascript
// POST /api/bookmarks
Request:
{
  "url": "https://nodejs.org/docs",
  "title": "Node.js Documentation",
  "description": "Official Node.js documentation",
  "categoryId": 2,
  "tags": ["nodejs", "backend", "documentation"]
}

Response: 201
{
  "success": true,
  "data": {
    "id": 1,
    "url": "https://nodejs.org/docs",
    "title": "Node.js Documentation",
    "description": "Official Node.js documentation",
    "categoryId": 2,
    "userId": 1,
    "tags": ["nodejs", "backend", "documentation"],
    "createdAt": "2025-01-15T10:00:00Z",
    "updatedAt": "2025-01-15T10:00:00Z"
  }
}

// GET /api/bookmarks?page=1&limit=20&category=2&tag=nodejs
Response: 200
{
  "success": true,
  "data": {
    "bookmarks": [
      {
        "id": 1,
        "url": "https://nodejs.org/docs",
        "title": "Node.js Documentation",
        "description": "Official Node.js documentation",
        "category": { "id": 2, "name": "Documentation" },
        "tags": ["nodejs", "backend", "documentation"],
        "createdAt": "2025-01-15T10:00:00Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalItems": 95,
      "itemsPerPage": 20
    }
  }
}
```

### 3.3 카테고리 (Categories)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | /api/categories | 카테고리 생성 | Yes |
| GET | /api/categories | 카테고리 목록 | Yes |
| PUT | /api/categories/:id | 카테고리 수정 | Yes |
| DELETE | /api/categories/:id | 카테고리 삭제 | Yes |

### 3.4 태그 (Tags)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | /api/tags | 태그 목록 및 통계 | Yes |

---

## 4. 데이터 모델

### 4.1 ERD (Entity Relationship Diagram)

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│     Users       │         │    Bookmarks     │         │   Categories    │
├─────────────────┤         ├──────────────────┤         ├─────────────────┤
│ id (PK)         │1      ∞│ id (PK)          │∞      1│ id (PK)         │
│ email (unique)  │─────────│ userId (FK)      │─────────│ userId (FK)     │
│ password        │         │ categoryId (FK)  │         │ name            │
│ name            │         │ url              │         │ color           │
│ createdAt       │         │ title            │         │ createdAt       │
│ updatedAt       │         │ description      │         │ updatedAt       │
└─────────────────┘         │ favicon          │         └─────────────────┘
                            │ createdAt        │
                            │ updatedAt        │         ┌─────────────────┐
                            │ deletedAt        │         │      Tags       │
                            └──────────────────┘         ├─────────────────┤
                                    │ ∞                  │ id (PK)         │
                                    │                    │ userId (FK)     │
                                    │                    │ name (unique)   │
                                    │ ∞                  │ createdAt       │
                            ┌───────┴──────────┐         └─────────────────┘
                            │  BookmarkTags    │                 │1
                            ├──────────────────┤                 │
                            │ bookmarkId (FK)  │∞────────────────┘
                            │ tagId (FK)       │
                            └──────────────────┘
                            (PK: bookmarkId, tagId)
```

### 4.2 테이블 스키마 (SQLite)

#### Users
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
```

#### Categories
```sql
CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#6B7280',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(user_id, name)
);

CREATE INDEX idx_categories_user_id ON categories(user_id);
```

#### Tags
```sql
CREATE TABLE tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(user_id, name)
);

CREATE INDEX idx_tags_user_id ON tags(user_id);
CREATE INDEX idx_tags_name ON tags(name);
```

#### Bookmarks
```sql
CREATE TABLE bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  category_id INTEGER,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  favicon TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE INDEX idx_bookmarks_user_id ON bookmarks(user_id);
CREATE INDEX idx_bookmarks_category_id ON bookmarks(category_id);
CREATE INDEX idx_bookmarks_created_at ON bookmarks(created_at DESC);
CREATE INDEX idx_bookmarks_deleted_at ON bookmarks(deleted_at);
```

#### Bookmark_Tags (Junction Table)
```sql
CREATE TABLE bookmark_tags (
  bookmark_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (bookmark_id, tag_id),
  FOREIGN KEY (bookmark_id) REFERENCES bookmarks(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

CREATE INDEX idx_bookmark_tags_tag_id ON bookmark_tags(tag_id);
```

---

## 5. 비기능적 요구사항

### 5.1 성능 요구사항
- **응답 시간**: API 응답 시간 < 500ms (95 percentile)
- **동시 사용자**: 최소 100명의 동시 사용자 지원
- **데이터베이스**: 사용자당 최대 10,000개 북마크 지원
- **페이지네이션**: 기본 20개, 최대 100개 항목/페이지

### 5.2 보안 요구사항
- **비밀번호**: bcrypt 해싱 (salt rounds: 10)
- **JWT**: HS256 알고리즘, 환경 변수로 secret 관리
- **입력 검증**: 모든 사용자 입력에 대한 유효성 검사
- **SQL Injection 방지**: ORM 또는 Parameterized Query 사용
- **XSS 방지**: 사용자 입력 이스케이프 처리
- **Rate Limiting**: API 요청 제한 (동일 IP 기준 100req/15min)

### 5.3 가용성 및 신뢰성
- **업타임**: 99% 이상 (MVP 단계)
- **에러 처리**: 모든 에러에 대한 적절한 HTTP 상태 코드 반환
- **로깅**: 에러 및 중요 이벤트 로깅
- **백업**: 일일 데이터베이스 백업 (수동)

### 5.4 확장성
- **모듈화**: 기능별 모듈 분리 (routes, controllers, services, models)
- **설정 관리**: 환경 변수를 통한 설정 관리 (.env)
- **API 버저닝**: `/api/v1/...` 형태로 버전 관리 준비

### 5.5 유지보수성
- **코드 스타일**: ESLint + Prettier 사용
- **문서화**:
  - API 문서 (Swagger/OpenAPI 또는 Postman Collection)
  - README.md (설치 및 실행 방법)
  - 주요 함수에 JSDoc 주석
- **테스트 커버리지**: 최소 70% 이상
  - Unit Tests: 핵심 비즈니스 로직
  - Integration Tests: API 엔드포인트

### 5.6 호환성
- **Node.js**: v18.x 이상
- **브라우저**: 최신 Chrome, Firefox, Safari, Edge

---

## 6. MVP 범위 정의

### 6.1 MVP에 포함되는 기능 (In Scope)

#### Phase 1 (Week 1-2) - 핵심 기능
✅ 사용자 인증 (회원가입, 로그인)
✅ 북마크 CRUD (생성, 조회, 수정, 삭제)
✅ 카테고리 관리
✅ 기본 API 에러 처리
✅ JWT 인증 미들웨어

**완료 조건**:
- 사용자가 계정을 생성하고 로그인할 수 있음
- 로그인한 사용자가 북마크를 추가/조회/수정/삭제할 수 있음
- 북마크를 카테고리별로 분류할 수 있음

#### Phase 2 (Week 3-4) - 향상된 기능
✅ 태그 시스템 (북마크에 태그 추가, 태그별 필터링)
✅ URL 메타데이터 자동 추출
✅ 페이지네이션
✅ 테스트 코드 작성 (Jest + Supertest)
✅ API 문서화

**완료 조건**:
- 북마크에 여러 태그를 추가하고 태그로 검색 가능
- URL 입력 시 제목과 설명이 자동으로 채워짐
- 모든 주요 API 엔드포인트에 대한 테스트 존재
- API 문서가 완성되어 제3자가 사용 가능

### 6.2 MVP에 포함되지 않는 기능 (Out of Scope)

❌ 프론트엔드 UI (MVP는 API 서버만 개발)
❌ 전체 텍스트 검색 (SQLite FTS)
❌ 북마크 공유 기능
❌ 이메일 인증
❌ 비밀번호 재설정
❌ OAuth 소셜 로그인
❌ 북마크 즐겨찾기
❌ 북마크 아카이빙
❌ 브라우저 확장 프로그램
❌ 모바일 앱
❌ Import/Export 기능
❌ 북마크 스크린샷 저장
❌ 데드 링크 자동 감지

### 6.3 기술 스택 명세

#### Backend
```json
{
  "runtime": "Node.js 18+",
  "framework": "Express 4.x",
  "database": "SQLite 3.x",
  "orm": "None (직접 SQL 또는 sqlite3 패키지)",
  "authentication": "jsonwebtoken + bcryptjs",
  "validation": "express-validator",
  "testing": "Jest + Supertest",
  "utilities": [
    "dotenv (환경 변수)",
    "morgan (HTTP 로깅)",
    "cors (CORS 처리)",
    "helmet (보안 헤더)",
    "axios (메타데이터 fetch)",
    "cheerio (HTML 파싱)"
  ]
}
```

#### Development Tools
- **Linting**: ESLint
- **Formatting**: Prettier
- **API Testing**: Postman 또는 Thunder Client
- **Version Control**: Git

### 6.4 프로젝트 구조

```
bookmarkhub/
├── src/
│   ├── config/
│   │   └── database.js          # DB 연결 설정
│   ├── middleware/
│   │   ├── auth.js               # JWT 인증 미들웨어
│   │   ├── errorHandler.js       # 에러 핸들링
│   │   └── validator.js          # 입력 검증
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
│   │   ├── metadata.service.js   # URL 메타데이터 추출
│   │   └── tag.service.js
│   ├── models/
│   │   ├── user.model.js
│   │   ├── bookmark.model.js
│   │   ├── category.model.js
│   │   └── tag.model.js
│   ├── utils/
│   │   ├── jwt.js                # JWT 유틸리티
│   │   └── response.js           # 표준 응답 포맷
│   └── app.js                     # Express 앱 설정
├── tests/
│   ├── integration/
│   │   ├── auth.test.js
│   │   ├── bookmark.test.js
│   │   └── category.test.js
│   └── unit/
│       └── metadata.service.test.js
├── database/
│   ├── migrations/                # DB 마이그레이션 스크립트
│   │   └── 001_initial_schema.sql
│   └── seeds/                     # 테스트 데이터
│       └── default_categories.sql
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js                      # 서버 진입점
```

### 6.5 개발 일정

| Week | 주요 작업 | 산출물 |
|------|----------|--------|
| 1 | 프로젝트 셋업, DB 스키마, 인증 시스템 | 회원가입/로그인 API |
| 2 | 북마크 CRUD, 카테고리 관리 | 북마크/카테고리 API |
| 3 | 태그 시스템, 메타데이터 추출 | 태그 API, 자동 메타데이터 |
| 4 | 테스트 작성, 문서화, 버그 수정 | 완성된 MVP + 문서 |

### 6.6 성공 기준 (Definition of Done)

MVP가 완료되었다고 판단하는 기준:

1. ✅ **기능 완성도**
   - 모든 P0 기능이 정상 작동
   - 모든 API 엔드포인트가 정의된 스펙대로 동작

2. ✅ **테스트**
   - 모든 주요 API에 대한 통합 테스트 존재
   - 테스트 커버리지 70% 이상
   - 모든 테스트 통과

3. ✅ **문서화**
   - README.md (설치 및 실행 방법)
   - API 문서 (엔드포인트, 요청/응답 예시)
   - 환경 변수 설정 가이드

4. ✅ **코드 품질**
   - ESLint 에러 없음
   - 일관된 코드 스타일
   - 적절한 에러 처리

5. ✅ **보안**
   - 비밀번호 해싱 적용
   - JWT 인증 적용
   - 기본적인 입력 검증

### 6.7 향후 로드맵 (Post-MVP)

**Version 1.1** (1-2개월 후)
- 전체 텍스트 검색
- 북마크 공유 기능
- 북마크 import/export

**Version 1.2** (3-4개월 후)
- 프론트엔드 웹 UI (React)
- OAuth 소셜 로그인
- 이메일 인증

**Version 2.0** (6개월 후)
- 브라우저 확장 프로그램
- 북마크 협업 기능
- 고급 분석 및 인사이트

---

## 7. 리스크 및 완화 전략

### 7.1 기술적 리스크

| 리스크 | 영향 | 확률 | 완화 전략 |
|--------|------|------|----------|
| URL 메타데이터 추출 실패 | 중 | 고 | 타임아웃 설정, fallback 로직, 사용자 수동 입력 허용 |
| SQLite 성능 이슈 (대용량 데이터) | 중 | 중 | 적절한 인덱싱, 페이지네이션, 추후 PostgreSQL 마이그레이션 고려 |
| JWT 토큰 탈취 | 고 | 저 | HTTPS 사용, 짧은 만료 시간, HttpOnly 쿠키 (추후) |

### 7.2 일정 리스크

| 리스크 | 영향 | 확률 | 완화 전략 |
|--------|------|------|----------|
| 기능 범위 증가 (Scope Creep) | 고 | 중 | 엄격한 MVP 범위 준수, 추가 기능은 백로그로 |
| 테스트 작성 지연 | 중 | 중 | TDD 또는 동시 개발, 핵심 기능 우선 테스트 |

---

## 8. 부록

### 8.1 용어 정의

- **북마크 (Bookmark)**: 사용자가 저장한 웹 페이지 URL과 관련 메타데이터
- **카테고리 (Category)**: 북마크를 그룹화하는 단일 분류 체계
- **태그 (Tag)**: 북마크에 다중 적용 가능한 키워드 레이블
- **메타데이터 (Metadata)**: URL에서 추출한 제목, 설명, 파비콘 등의 정보
- **JWT (JSON Web Token)**: 사용자 인증을 위한 토큰 기반 인증 방식

### 8.2 참고 자료

- Express.js 공식 문서: https://expressjs.com/
- JWT 모범 사례: https://tools.ietf.org/html/rfc7519
- SQLite 문서: https://www.sqlite.org/docs.html
- REST API 설계 가이드: https://restfulapi.net/

### 8.3 변경 이력

| 버전 | 날짜 | 변경 내용 | 작성자 |
|------|------|----------|--------|
| 1.0 | 2025-10-20 | 초안 작성 | Claude |

---

**문서 승인**:
이 문서는 BookmarkHub MVP 개발의 기준이 되는 공식 요구사항 명세서입니다.
