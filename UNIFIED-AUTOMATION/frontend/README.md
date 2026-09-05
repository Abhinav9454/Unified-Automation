# Unified Automation Frontend

The frontend is a React and TypeScript single-page application for managing Unified Automation workflows.

## Features

- Login, registration, protected routes, and role-based admin screens.
- Dashboard, analytics, reports, approvals, credentials, and audit logs.
- Visual workflow designer and live execution updates.
- Organization, user, profile, API key, and custom-tool management.
- Responsive navigation and command palette.

## Technology Stack

- React 18 and TypeScript
- Vite
- Redux Toolkit and RTK Query
- React Router
- Ant Design
- React Flow, Recharts, and STOMP/WebSocket

## Requirements

- Node.js 20+
- npm
- Backend available at `http://localhost:8080`

## Start Development Server

```bash
npm ci
npm run dev
```

Open `http://localhost:5173` in the browser. Vite forwards `/api` and WebSocket traffic to the backend.

## Production Build

```bash
npm run build
```

This validates TypeScript and generates production assets in `dist/`. The directory is generated and should not be committed.

Preview a production build locally:

```bash
npm run preview
```

## Docker

From the repository root:

```bash
docker compose up --build -d frontend
```

The production container uses Nginx to serve the application and proxy `/api` requests to the backend container.

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build |
| `npm run generate:api` | Generate API client code from OpenAPI |

## Folder Structure

```text
src/
├── assets/       Images and SVG files
├── components/   Reusable UI and layout components
├── hooks/        Reusable React hooks
├── pages/        Route-level screens
├── routes/       Route and access-control definitions
├── services/     RTK Query API services
├── store/        Redux store and state slices
├── styles/       Theme configuration
├── types/        TypeScript types
└── utils/        Shared helpers and constants
```

## Development Guidelines

- Add API calls in `src/services/`.
- Add pages in `src/pages/`, then register them in `src/routes/AppRoutes.tsx`.
- Use the shared API layer so authentication and token refresh behavior remain consistent.
- Run `npm run build` before deployment.

