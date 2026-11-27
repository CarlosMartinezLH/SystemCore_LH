# Script auxiliar para iniciar o verificar PostgreSQL 16 local (C:\DevTools\pgsql)
$pgBin = "C:\DevTools\pgsql\bin"
$pgData = "C:\DevTools\pgdata"
$pgLog = "C:\DevTools\pgdata\postgresql.log"

if (!(Test-Path (Join-Path $pgBin "pg_ctl.exe"))) {
  Write-Error "No se encontró PostgreSQL en $pgBin"
  exit 1
}

$status = & (Join-Path $pgBin "pg_ctl.exe") -D $pgData status 2>&1
if ($LASTEXITCODE -eq 0) {
  Write-Output "PostgreSQL 16 ya está corriendo en 127.0.0.1:5432."
} else {
  Write-Output "Iniciando PostgreSQL 16..."
  & (Join-Path $pgBin "pg_ctl.exe") -D $pgData -l $pgLog start
}
