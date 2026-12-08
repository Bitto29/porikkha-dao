# Porikkha Dao

An AI-assisted HSC practice platform built with Next.js, Neon Postgres, Vercel Blob private storage, and Gemini.

## Stack

- Next.js App Router + TypeScript
- Neon Postgres provisioned through the Vercel Marketplace
- Private Vercel Blob for question and answer-sheet images
- Gemini 3.8 Flash for question OCR and preliminary answer evaluation
- Email/password authentication with httpOnly signed sessions

## Required environment variables

Copy .env.example to .env.local for local development.

- DATABASE_URL: Neon pooled Postgres connection string
- SESSION_SECRET: random secret, at least 32 characters
- GEMINI_API_KEY: Google AI Studio API key
- GEMINI_MODEL: defaults to gemini-3.8-flash
- BLOB_READ_WRITE_TOKEN: automatically added when a private Blob store is connected to the Vercel project

## Database setup

1. Provision Neon Postgres from the Vercel Marketplace and connect it to this project.
2. Open the Neon SQL Editor.
3. Run the complete contents of db/schema.sql once.

## Private image storage

Create a **Private** Vercel Blob store and connect it to this project. The app only serves a private file after checking the signed-in user's ID and the file path prefix.

## Local development

```bash
npm install
npm run dev
```

## Important grading note

Question and model-answer extraction is AI-generated and unverified. AI evaluation is a study aid, not an official HSC board result. Unclear handwriting is flagged for review. Keep student data minimal; do not include sensitive personal details in prompts.
