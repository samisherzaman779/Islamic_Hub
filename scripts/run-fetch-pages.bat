@echo off
cd /d "%~dp0.."
npx tsx scripts/meta/fetch-pages-mapping.ts
pause
