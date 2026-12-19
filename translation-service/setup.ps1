$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (!(Get-Command uv -ErrorAction SilentlyContinue)) { throw 'Install uv with winget install astral-sh.uv' }
uv python install 3.11
if ($LASTEXITCODE) { throw 'Python installation failed' }
if (!(Test-Path .venv/Scripts/python.exe)) {
  uv venv --python 3.11
  if ($LASTEXITCODE) { throw 'Cannot create environment' }
}
uv pip install --python .venv/Scripts/python.exe --torch-backend cpu -r requirements-dev.txt
if ($LASTEXITCODE) { throw 'Check dependency installation' }
if (!(Test-Path .env)) { Copy-Item .env.example .env; throw 'Set HF_TOKEN and TRANSLATION_SERVICE_API_KEY in .env and rerun.' }
.venv/Scripts/python.exe -m pytest -q
if ($LASTEXITCODE) { throw 'Service tests failed' }
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1
