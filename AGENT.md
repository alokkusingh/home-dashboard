# Agent Guide

## Scope
- This is the Home Stack React dashboard, built with Create React App (`react-scripts`). It calls the authentication, API, and ETL services.
- Follow the existing React component and styling conventions; keep frontend API paths and payloads compatible with their backend services.

## Development
- Use `npm start` for local development, `npm test -- --watchAll=false` for a non-watch test run, and `npm run build` for a production build.
- Do not read, print, or commit `.env` contents or other credentials. Use placeholders in documentation and tests.
- Avoid changing authentication, cookie, or request handling without checking the existing flow and covering the behavior with tests.