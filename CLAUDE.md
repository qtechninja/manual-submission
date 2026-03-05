# CLAUDE.md — MVP Build Instructions

## Project
**Manual Submission**

## Tech Stack
- **Frontend**: React + Tailwind CSS
- **Backend**: Express
- **Database**: PostgreSQL

Read this file FIRST before writing any code. Follow all conventions below.

## File Structure

```
├── backend/
│   ├── server.js           # Express app entry point
│   ├── package.json        # Node dependencies
│   ├── routes/             # Express route files
│   ├── models/             # Database models / helpers
│   └── .env                # Environment variables
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Root component with routes
│   │   ├── main.jsx         # Entry point
│   │   ├── index.css        # Tailwind + custom classes
│   │   ├── pages/           # Page components
│   │   ├── components/      # Reusable UI components
│   │   └── lib/api.js       # API fetch helper
│   ├── index.html
│   ├── package.json
│   └── tailwind.config.js
├── render.yaml
└── mvp-info.json
```

## Design System

### Colors
- Primary: #2563EB (blue-600)
- Secondary: #7C3AED (violet-600)
- Accent: #F59E0B (amber-500)
- Success: #10B981 (emerald-500)
- Error: #EF4444 (red-500)
- Background: #F9FAFB (gray-50)
- Text: #111827 (gray-900)
- Muted: #6B7280 (gray-500)

### CSS Classes (pre-configured in index.css)
- Buttons: `btn-primary`, `btn-secondary`, `btn-danger`
- Cards: `card` (white rounded shadow container)
- Badges: `badge-primary`, `badge-success`, `badge-warning`, `badge-danger`
- Inputs: `input-field`, `select-field`
- Typography: `page-title`, `section-title`
- Stats: `stat-card`, `stat-value`, `stat-label`
- Use Tailwind utility classes for layout (flex, grid, gap, p-, m-, etc.)

### Font
`Inter, system-ui, -apple-system, sans-serif`

## Quality Standards

### Every page MUST have:
1. **Loading state** — Show skeleton or spinner while data loads
2. **Error state** — Show friendly error message if API call fails
3. **Empty state** — Show helpful message when no data exists yet
4. **Responsive design** — Must work on mobile (< 768px) and desktop
5. **Form validation** — Validate required fields, show inline errors

### Seed Data
- Every entity MUST have seed data (6-10 realistic items)
- Insert seed data on first run / database initialization
- Data must be domain-specific (real names, realistic values, varied statuses)
- Seed data makes the demo look professional and functional

### API Design
- RESTful routes: GET (list), GET/:id, POST, PUT/:id, DELETE/:id
- Return proper HTTP status codes (200, 201, 400, 404, 500)
- Validate request body on POST/PUT
- Include error messages in response JSON

### Navigation
- Sidebar or top nav with links to all pages
- Active page highlighted in navigation
- Mobile-responsive nav (hamburger menu on small screens)

## Build & Run Commands

```bash
# Frontend
cd frontend
npm install
npm run build     # Production build (creates dist/)
npm run dev       # Development server (port 5173)

# Backend
cd backend
npm install
npm run dev
```

**IMPORTANT**: Always run `npm install` (and `pip install -r requirements.txt` for Python backends) before building.
The frontend MUST build successfully (`npm run build` exits 0 and produces `dist/` or equivalent).

## Completion

When you finish ALL tasks successfully, print this EXACT line:
```
MVP_BUILD_SUCCESS
```

If you encounter an unrecoverable error, print:
```
MVP_BUILD_FAILED: <brief reason>
```

## Rules
- Do NOT ask questions — make reasonable decisions and proceed
- Do NOT install global packages (no `npm install -g`, no `pip install --user`)
- Do NOT create a git repository (no `git init`)
- Do NOT modify render.yaml or mvp-info.json
- Seed data is CRITICAL — the demo must look realistic on first load