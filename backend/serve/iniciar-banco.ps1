$ErrorActionPreference = 'Stop'
$compose = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\docker-compose.yml'))
docker info --format '{{.ServerVersion}}' 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
    docker desktop start --timeout 120
    if ($LASTEXITCODE -ne 0) { throw 'Não foi possível iniciar o Docker Desktop.' }
}
docker compose -f $compose up -d --wait --wait-timeout 120 db-mvp
if ($LASTEXITCODE -ne 0) { throw 'Falha ao iniciar o PostgreSQL do backend.' }
Write-Host 'Banco juppi_mvp disponível em localhost:5434. Execute Juppi Backend no IntelliJ.'
