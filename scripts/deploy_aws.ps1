param(
  [ValidateSet('dev', 'prod', 'all')]
  [string]$Env = 'dev'
)

$ErrorActionPreference = 'Stop'

$service = switch ($Env) {
  'dev'  { 'web-dev' }
  'prod' { 'web-prod' }
  'all'  { 'web-dev web-prod caddy' }
}

Write-Host "=== Desplegando entorno [$Env] en AWS (lanahora-aws) ===" -ForegroundColor Cyan
ssh -o BatchMode=yes lanahora-aws "cd ~/SystemCore_LH && git fetch origin && git checkout develop && git pull origin develop --ff-only && docker compose -f docker-compose.prod.yml --env-file .env.production --profile local-db pull $service && docker compose -f docker-compose.prod.yml --env-file .env.production --profile local-db up -d --no-build $service && docker image prune -f"
Write-Host "=== Despliegue [$Env] completado ===" -ForegroundColor Green
