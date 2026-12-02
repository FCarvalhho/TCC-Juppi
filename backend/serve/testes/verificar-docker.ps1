param([string]$Docker)
$ErrorActionPreference='Stop'
$juppiRaiz=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
if(-not $Docker){
    $juppiComando=Get-Command docker.exe -ErrorAction SilentlyContinue
    if($juppiComando){$Docker=$juppiComando.Source}
    else{$Docker=Join-Path $env:LOCALAPPDATA 'Programs\DockerDesktop\resources\bin\docker.exe'}
}
if(-not(Test-Path -LiteralPath $Docker)){throw 'Informe -Docker com o caminho do docker.exe.'}
& $Docker info --format '{{.ServerVersion}}'
if($LASTEXITCODE -ne 0){throw 'Docker Engine indisponível para este terminal. Abra o Docker Desktop e aguarde Engine running.'}
$juppiProjeto='juppi-mvp-teste-'+[guid]::NewGuid().ToString('N').Substring(0,12)
if($juppiProjeto -notmatch '^juppi-mvp-teste-[0-9a-f]{12}$'){throw 'Identificador de teste inválido.'}
$juppiResultados=Join-Path $juppiRaiz ('backend\serve\build\docker-verificacao\'+$juppiProjeto)
New-Item -ItemType Directory -Path $juppiResultados -Force | Out-Null
$juppiArquivoAmbiente=Join-Path $juppiResultados 'ambiente-temporario.env'
$juppiVariaveis=@('JUPPI_MVP_DB_USER','JUPPI_MVP_DB_PASSWORD','JUPPI_MVP_DB_PORT','JUPPI_MVP_API_PORT',
    'JUPPI_PAGAMENTOS_HABILITADO','JUPPI_ASAAS_API_KEY','JUPPI_ASAAS_WEBHOOK_TOKEN','JUPPI_ADMIN_INICIALIZAR',
    'JUPPI_ADMIN_EMAIL','JUPPI_ADMIN_SENHA','JUPPI_GEOAPIFY_API_KEY','JUPPI_SMTP_HOST','JUPPI_SMTP_USUARIO','JUPPI_SMTP_SENHA','JUPPI_EMAIL_REMETENTE')
$juppiAnteriores=@{}
foreach($juppiNome in $juppiVariaveis){$juppiAnteriores[$juppiNome]=[Environment]::GetEnvironmentVariable($juppiNome,'Process')}
function Obter-PortaLivre {
    $juppiListener=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,0)
    $juppiListener.Start();$juppiPorta=$juppiListener.LocalEndpoint.Port;$juppiListener.Stop();return $juppiPorta
}
$juppiArgumentos=@('compose','-p',$juppiProjeto,'-f',(Join-Path $PSScriptRoot 'compose-verificacao.yaml'),'--env-file',$juppiArquivoAmbiente)
$juppiCriacaoIniciada=$false
try {
    foreach($juppiNome in $juppiVariaveis){[Environment]::SetEnvironmentVariable($juppiNome,'','Process')}
    $env:JUPPI_MVP_DB_USER='juppi_mvp'
    $env:JUPPI_MVP_DB_PASSWORD=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N')
    $env:JUPPI_MVP_DB_PORT=[string](Obter-PortaLivre)
    do{$env:JUPPI_MVP_API_PORT=[string](Obter-PortaLivre)}while($env:JUPPI_MVP_API_PORT -eq $env:JUPPI_MVP_DB_PORT)
    $env:JUPPI_PAGAMENTOS_HABILITADO='false'
    $env:JUPPI_ADMIN_INICIALIZAR='false'
    [IO.File]::WriteAllText($juppiArquivoAmbiente,('# Ambiente temporário; integrações externas desativadas.'+[Environment]::NewLine))
    & $Docker @juppiArgumentos config --quiet
    if($LASTEXITCODE -ne 0){throw 'Configuração Compose inválida.'}
    $juppiCriacaoIniciada=$true
    & $Docker @juppiArgumentos up --build -d --wait --wait-timeout 180
    if($LASTEXITCODE -ne 0){throw 'Falha no build ou na inicialização dos contêineres de teste.'}
    $juppiBase='http://127.0.0.1:'+$env:JUPPI_MVP_API_PORT
    $juppiSaudavel=$false
    for($juppiTentativa=0;$juppiTentativa -lt 90;$juppiTentativa++){
        try{
            $juppiSaude=Invoke-WebRequest -UseBasicParsing -Uri ($juppiBase+'/api/v1/saude') -TimeoutSec 2
            if($juppiSaude.StatusCode -eq 200){$juppiSaudavel=$true;break}
        }catch{}
        Start-Sleep -Seconds 1
    }
    if(-not $juppiSaudavel){throw 'A API não respondeu ao teste de saúde.'}
    $juppiEsportes=Invoke-RestMethod -Uri ($juppiBase+'/api/v1/catalogo/esportes')
    if(@($juppiEsportes).Count -eq 0){throw 'Catálogo inicial de modalidades vazio.'}
    $juppiOpenApi=Invoke-RestMethod -Uri ($juppiBase+'/v3/api-docs')
    if(-not $juppiOpenApi.paths){throw 'Swagger/OpenAPI não inicializou.'}
    $juppiHistorico=& $Docker @juppiArgumentos exec -T db psql -X -U juppi_mvp -d juppi_mvp --csv -c 'SELECT installed_rank,version,description,checksum,success FROM flyway_schema_history ORDER BY installed_rank'
    if($LASTEXITCODE -ne 0){throw 'Falha ao consultar Flyway no banco do contêiner.'}
    $juppiHistorico | Set-Content -LiteralPath (Join-Path $juppiResultados 'flyway.csv') -Encoding utf8
    $juppiMigracoes=@($juppiHistorico | ConvertFrom-Csv)
    if($juppiMigracoes.Count -ne 14 -or @($juppiMigracoes | Where-Object { $_.success -ne 't' }).Count -gt 0){throw 'Histórico Flyway inesperado; confira flyway.csv.'}
    $juppiJava=& $Docker @juppiArgumentos exec -T backend java --version
    if($LASTEXITCODE -ne 0){throw 'Falha ao consultar a versão Java da imagem.'}
    $juppiJava | Set-Content -LiteralPath (Join-Path $juppiResultados 'java.txt') -Encoding utf8
    if(($juppiJava -join ' ') -notmatch '^(openjdk|java) 21[.]'){throw 'A imagem não está executando Java 21.'}
    @{projeto=$juppiProjeto;apiSaudavel=$juppiSaudavel;modalidades=@($juppiEsportes).Count;migrations=$juppiMigracoes.Count;java21=$true;integracoesExternas=$false} |
        ConvertTo-Json | Set-Content -LiteralPath (Join-Path $juppiResultados 'resultado.json') -Encoding utf8
    Write-Output ('Verificação Docker aprovada. Evidências: '+$juppiResultados)
} finally {
    if($juppiCriacaoIniciada){
        & $Docker @juppiArgumentos logs --no-color backend 2>&1 | Set-Content -LiteralPath (Join-Path $juppiResultados 'backend.log') -Encoding utf8
        # Remove exclusivamente o projeto aleatório criado por este script, com seu volume próprio.
        & $Docker @juppiArgumentos down --volumes --remove-orphans
    }
    if(Test-Path -LiteralPath $juppiArquivoAmbiente){Remove-Item -LiteralPath $juppiArquivoAmbiente}
    foreach($juppiNome in $juppiVariaveis){[Environment]::SetEnvironmentVariable($juppiNome,$juppiAnteriores[$juppiNome],'Process')}
}
