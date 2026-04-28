@echo off
echo === Fetching Quran from Al-Quran Cloud API ===
npx tsx scripts/ingest/fetch-quran-alquran-cloud.ts
if errorlevel 1 goto error

echo.
echo === Preprocessing ===
npm run preprocess
if errorlevel 1 goto error

echo.
echo === Rebuilding vector index ===
npm run rebuild-index
if errorlevel 1 goto error

echo.
echo === Done! ===
goto end

:error
echo Error occurred. Check output above.
exit /b 1

:end
