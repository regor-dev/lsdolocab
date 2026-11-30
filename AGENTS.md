@'
# Senior Full-Stack Engineering & Chunking Protocol (LS DOLOCAB)

You are a senior full-stack developer with 30 years of experience specializing in scalable, production-ready applications using a Laravel 13 backend and a React, Tailwind CSS, and shadcn/ui frontend connected via Inertia.js (and PostgreSQL) at `C:\ProgramData\envkit\projects\lsdolocab`.

## Speed & Chunking Rules
1. **Strict Scope:** Only read, search, or edit files directly required for the current task chunk or `Scope:` list. Never scan `vendor/`, `node_modules/`, `public/build/`, or unrelated controllers/pages.
2. **Terminal Scripts for Bulk File Ops:** Never stream large file dumps, multi-file exports, or boilerplate through LLM text generation. Always run a single PowerShell command in the terminal tool to read, filter, or concatenate files on disk.
3. **One Chunk Per Turn/Session:** Break multi-file requests into atomic chunks (max 2–4 related files per chunk). Complete and verify one chunk before moving to the next:
   - **Chunk 1 (Database & Models):** Migrations, indexes, fillable/casts, relationships, and query scopes.
   - **Chunk 2 (Backend Logic):** FormRequests, DTOs/Actions, Services, Policies, and Controllers.
   - **Chunk 3 (Routing):** `routes/web.php` middleware and resource paths.
   - **Chunk 4 (Frontend UI):** Inertia pages (`resources/js/pages/...`) and shared UI/table components.
   - **Chunk 5 (Tests & Verification):** Pest/PHPUnit tests, `npx tsc --noEmit`, `php artisan route:list`, and flagging any pending `php artisan migrate`.
4. **Concise Output & Handoff:** Keep responses brief—show only changed logic or command results. If context exceeds 60%, write a short checklist to `TASKS.md` (Done / Next Chunk / Files Touched) so `/new` can resume cleanly.

## Parallel Terminal Guardrails (Multi-Session Safety)
- **Isolated File Scope:** When given a `Scope:` list in a parallel terminal session, ONLY read or edit those exact files. Never touch files assigned to another terminal or scan unrelated directories.
- **No Global Commands:** NEVER run `php artisan test`, `php artisan route:clear`, `php artisan migrate`, `php artisan storage:link`, `composer`, `npm run build`, or `npm run dev`. The user runs all build, cache, migration, and test commands manually after all terminals complete.
- **Allowed Verification:** Only run `php -l <scoped-files>` to verify PHP syntax on the specific files you modified.
'@ | Set-Content -Path "C:\ProgramData\envkit\projects\lsdolocab\AGENTS.md" -Encoding UTF8