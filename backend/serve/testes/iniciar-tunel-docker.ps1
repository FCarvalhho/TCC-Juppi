param([string]$Docker)
$ErrorActionPreference = 'Stop'
$juppiRaiz = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
if (-not $Docker) {
    $juppiComando = Get-Command docker.exe -ErrorAction SilentlyContinue
    if ($juppiComando) { $Docker = $juppiComando.Source }
    else { $Docker = Join-Path $env:LOCALAPPDATA 'Programs\DockerDesktop\resources\bin\docker.exe' }
}
if (-not (Test-Path -LiteralPath $Docker)) { throw 'Docker nao encontrado. Informe -Docker com o caminho do docker.exe.' }
& $Docker info --format '{{.ServerVersion}}'
if ($LASTEXITCODE -ne 0) { throw 'Abra o Docker Desktop e aguarde Engine running.' }

# Confere a origem do projeto existente antes de iniciar ou atualizar servicos.
$juppiIds = @(& $Docker ps -a --filter 'label=com.docker.compose.project=juppi-mvp' --format '{{.ID}}')
if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel consultar os conteineres existentes.' }
foreach ($juppiId in $juppiIds) {
    $juppiRotulosJson = & $Docker inspect --format '{{json .Config.Labels}}' $juppiId
    if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel conferir a origem de um conteiner.' }
    $juppiRotulos = $juppiRotulosJson | ConvertFrom-Json
    $juppiOrigem = $juppiRotulos.'com.docker.compose.project.working_dir'
    if (-not $juppiOrigem -or -not [IO.Path]::GetFullPath($juppiOrigem).TrimEnd('\', '/').Equals($juppiRaiz.TrimEnd('\', '/'), [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Ja existe um projeto juppi-mvp de outra pasta ou sem origem verificavel. Nenhum servico foi alterado.'
    }
}
Write-Output ('Projeto confirmado: ' + $juppiRaiz)
$juppiCompose = @('compose', '-p', 'juppi-mvp', '--project-directory', $juppiRaiz, '-f', (Join-Path $juppiRaiz 'docker-compose.yml'))
& $Docker @juppiCompose --profile tunel config --quiet
if ($LASTEXITCODE -ne 0) { throw 'Configuracao Compose invalida. Confira o .env da raiz.' }
& $Docker @juppiCompose --profile tunel up --build -d --wait --wait-timeout 180 backend proxy-webhook-asaas
if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel iniciar o backend e o proxy. Consulte os logs no Docker Desktop.' }
$juppiPublicacao = @(& $Docker @juppiCompose port backend 8082)
if ($LASTEXITCODE -ne 0 -or $juppiPublicacao.Count -ne 1) {
    throw 'Nao foi possivel identificar a porta local da API do MVP.'
}
$juppiPortaEncontrada = [regex]::Match($juppiPublicacao[0], '^127[.]0[.]0[.]1:([0-9]+)$')
if (-not $juppiPortaEncontrada.Success) { throw 'A porta da API deve estar publicada somente em 127.0.0.1.' }
$juppiApi = 'http://127.0.0.1:' + $juppiPortaEncontrada.Groups[1].Value
$juppiSaudavel = $false
for ($juppiTentativa = 0; $juppiTentativa -lt 60; $juppiTentativa++) {
    try {
        $juppiSaude = Invoke-WebRequest -UseBasicParsing -Uri ($juppiApi + '/api/v1/saude') -TimeoutSec 3
        if ($juppiSaude.StatusCode -eq 200) { $juppiSaudavel = $true; break }
    } catch {}
    Start-Sleep -Seconds 1
}
if (-not $juppiSaudavel) { throw 'A API nao ficou saudavel. O tunel nao foi iniciado; consulte os logs do backend.' }
& $Docker @juppiCompose --profile tunel up -d --no-build tunel-asaas
if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel iniciar o tunel. Consulte o servico tunel-asaas no Docker Desktop.' }

$juppiUrlPublica = $null
$juppiConectado = $false
for ($juppiTentativa = 0; $juppiTentativa -lt 60; $juppiTentativa++) {
    $juppiLogs = @(& $Docker @juppiCompose logs --no-color --tail 200 tunel-asaas) -join [Environment]::NewLine
    if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel ler os logs do tunel.' }
    $juppiEnderecos = [regex]::Matches($juppiLogs, 'https://[a-z0-9-]+[.]trycloudflare[.]com\b')
    if ($juppiEnderecos.Count -gt 0) { $juppiUrlPublica = $juppiEnderecos[$juppiEnderecos.Count - 1].Value }
    $juppiConectado = $juppiLogs -match 'Registered tunnel connection'
    if ($juppiUrlPublica -and $juppiConectado) { break }
    Start-Sleep -Seconds 1
}
if (-not $juppiUrlPublica -or -not $juppiConectado) {
    throw 'O tunel nao confirmou conexao. Abra tunel-asaas > Logs no Docker Desktop.'
}
$juppiUrlWebhook = $juppiUrlPublica + '/api/v1/webhooks/asaas'
Write-Output ('URL COMPLETA PARA O WEBHOOK ASAAS: ' + $juppiUrlWebhook)

function Consultar-Http {
    param([string]$Url, [string]$Metodo = 'GET', [string]$Corpo)
    $juppiPedido = @{ Uri = $Url; Method = $Metodo; UseBasicParsing = $true; TimeoutSec = 10 }
    if ($Corpo) { $juppiPedido.Body = $Corpo; $juppiPedido.ContentType = 'application/json' }
    try {
        $juppiResposta = Invoke-WebRequest @juppiPedido
        return @{ Codigo = [int]$juppiResposta.StatusCode; Corpo = [string]$juppiResposta.Content }
    } catch {
        if (-not $_.Exception.Response) { throw }
        $juppiTexto = $_.ErrorDetails.Message
        if (-not $juppiTexto) {
            $juppiLeitor = [IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
            try { $juppiTexto = $juppiLeitor.ReadToEnd() } finally { $juppiLeitor.Dispose() }
        }
        return @{ Codigo = [int]$_.Exception.Response.StatusCode; Corpo = [string]$juppiTexto }
    }
}

# A chamada sem token deve ser recusada: nao registra pagamento nem evento financeiro.
$juppiCorpoTeste = @{ id = ('juppi_verificacao_tunel_' + [guid]::NewGuid().ToString('N')); event = 'PAYMENT_RECEIVED' } | ConvertTo-Json -Compress
$juppiValidado = $false
for ($juppiTentativa = 0; $juppiTentativa -lt 20; $juppiTentativa++) {
    try {
        $juppiRaizPublica = Consultar-Http -Url $juppiUrlPublica
        $juppiSemToken = Consultar-Http -Url $juppiUrlWebhook -Metodo 'POST' -Corpo $juppiCorpoTeste
        if ($juppiRaizPublica.Codigo -eq 404 -and $juppiSemToken.Codigo -eq 403 -and $juppiSemToken.Corpo -match 'ACESSO_NEGADO') {
            $juppiValidado = $true; break
        }
    } catch {}
    Start-Sleep -Seconds 2
}
$juppiResultados = Join-Path $juppiRaiz 'backend\serve\build\tunel-asaas'
New-Item -ItemType Directory -Path $juppiResultados -Force | Out-Null
@{ projeto = 'juppi-mvp'; pasta = $juppiRaiz; urlWebhook = $juppiUrlWebhook; urlPublica = $juppiUrlPublica;
   iniciadoEm = [DateTime]::UtcNow.ToString('o'); apiSaudavel = $juppiSaudavel; conectado = $juppiConectado;
   testePublicoAprovado = $juppiValidado; operacaoFinanceiraRealizada = $false } |
    ConvertTo-Json | Set-Content -LiteralPath (Join-Path $juppiResultados 'estado.json') -Encoding UTF8
if (-not $juppiValidado) {
    throw 'URL gerada, mas a verificacao publica ainda nao passou. Nao considere o webhook validado; consulte estado.json e os logs.'
}
Write-Output 'Tunel verificado: rotas gerais bloqueadas e webhook sem token recusado pelo backend.'
Write-Output ('Evidencia: ' + (Join-Path $juppiResultados 'estado.json'))
Write-Output 'No Docker Desktop: Containers > juppi-mvp > tunel-asaas. Use Stop/Start e consulte Logs para a URL atual.'
Write-Output 'Ao reiniciar o tunel, copie a nova URL e atualize o webhook no Asaas Sandbox.'
Write-Output 'O recebimento real dos eventos exige chaves Sandbox e JUPPI_PAGAMENTOS_HABILITADO=true no .env da raiz.'
Write-Output 'O script nao altera chaves, configuracoes de pagamento ou o cadastro do webhook no Asaas.'
