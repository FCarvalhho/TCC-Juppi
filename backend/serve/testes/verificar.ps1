param(
    [string]$PostgresBin = $env:JUPPI_TEST_PG_BIN,
    [string]$JavaHome = $env:JAVA_HOME,
    [switch]$Offline
)

$ErrorActionPreference = 'Stop'
$juppiProjeto = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not $PostgresBin) {
    $juppiInitdb = Get-Command initdb.exe -ErrorAction SilentlyContinue
    if ($juppiInitdb) { $PostgresBin = Split-Path -Path $juppiInitdb.Source -Parent }
    else {
        $juppiInstalacao = Get-ChildItem -LiteralPath (Join-Path $env:ProgramFiles 'PostgreSQL') -Directory -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -match '^\d+(\.\d+){0,3}$' } |
            Sort-Object {
                $juppiVersaoInstalacao = $_.Name
                if ($juppiVersaoInstalacao -notmatch '\.') { $juppiVersaoInstalacao += '.0' }
                [version]$juppiVersaoInstalacao
            } -Descending | Select-Object -First 1
        if ($juppiInstalacao) { $PostgresBin = Join-Path $juppiInstalacao.FullName 'bin' }
    }
}
if (-not $PostgresBin -or -not (Test-Path -LiteralPath (Join-Path $PostgresBin 'initdb.exe'))) {
    throw 'Informe -PostgresBin com a pasta bin da instalação PostgreSQL. O script cria uma instância isolada; não usa o banco atual.'
}
# O projeto exige compatibilidade com Java 21. O Gradle também pode rodar com JDK 26.
if (-not $JavaHome) {
    $juppiCompilador = Get-Command javac.exe -ErrorAction SilentlyContinue
    if ($juppiCompilador) { $JavaHome = Split-Path -Parent (Split-Path -Parent $juppiCompilador.Source) }
}
if (-not $JavaHome -and (Test-Path -LiteralPath (Join-Path $env:ProgramFiles 'Apache NetBeans\jdk\bin\java.exe'))) {
    $JavaHome = Join-Path $env:ProgramFiles 'Apache NetBeans\jdk'
}
if (-not $JavaHome -or -not (Test-Path -LiteralPath (Join-Path $JavaHome 'bin\java.exe')) -or
    -not (Test-Path -LiteralPath (Join-Path $JavaHome 'bin\javac.exe'))) {
    throw 'Informe -JavaHome com a pasta de um JDK 21 ou mais recente compatível com o Gradle do projeto.'
}
$juppiArquivoJava = Join-Path $JavaHome 'release'
if (-not (Test-Path -LiteralPath $juppiArquivoJava)) { throw 'A pasta informada não contém a identificação de versão do JDK.' }
$juppiIdentificacaoJava = Get-Content -LiteralPath $juppiArquivoJava -Raw
$juppiVersaoJava = [regex]::Match($juppiIdentificacaoJava, '(?m)^JAVA_VERSION="(?<principal>\d+)')
if (-not $juppiVersaoJava.Success -or [int]$juppiVersaoJava.Groups['principal'].Value -lt 21) {
    throw 'Use JDK 21 ou mais recente compatível com o Gradle. A compilação do projeto é limitada ao Java 21.'
}
Write-Output ('Java da verificação: '+$juppiVersaoJava.Groups['principal'].Value+'; compatibilidade do projeto: Java 21.')

$juppiVariaveis = @('JAVA_HOME','PGPASSWORD','PGUSER','PGCONNECT_TIMEOUT','JUPPI_TEST_JDBC_URL',
    'JUPPI_TEST_UPGRADE_JDBC_URL','JUPPI_TEST_DB_USER','JUPPI_TEST_DB_PASSWORD')
$juppiValoresAnteriores = @{}
foreach ($juppiNome in $juppiVariaveis) { $juppiValoresAnteriores[$juppiNome] = [Environment]::GetEnvironmentVariable($juppiNome,'Process') }
$juppiIdentificador = [guid]::NewGuid().ToString('N')
$juppiPasta = Join-Path $juppiProjeto ('build\ambiente-integracao\'+$juppiIdentificador)
New-Item -ItemType Directory -Path $juppiPasta -Force | Out-Null
$juppiDados = Join-Path $juppiPasta 'postgres'
$juppiArquivoSenha = Join-Path $juppiPasta 'senha-temporaria.txt'
$juppiSenha = [guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N')
[System.IO.File]::WriteAllText($juppiArquivoSenha,$juppiSenha)
$juppiListener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,0)
$juppiListener.Start()
$juppiPorta = $juppiListener.LocalEndpoint.Port
$juppiListener.Stop()
$juppiProcesso = $null

try {
    $env:JAVA_HOME = $JavaHome
    $env:PGPASSWORD = $juppiSenha
    $env:PGUSER = 'juppi_test'
    $env:PGCONNECT_TIMEOUT = '3'
    $juppiArgumentosInicializacao = @('-D',$juppiDados,'-U','juppi_test','--auth=scram-sha-256','--encoding=UTF8','--locale=C','--no-sync',('--pwfile='+$juppiArquivoSenha))
    $juppiAjudaInicializacao = & (Join-Path $PostgresBin 'initdb.exe') --help
    if (($juppiAjudaInicializacao -join "`n") -match '--set') {
        $juppiArgumentosInicializacao += @('-c','max_connections=30','-c','shared_buffers=16MB')
    }
    & (Join-Path $PostgresBin 'initdb.exe') @juppiArgumentosInicializacao
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao preparar PostgreSQL de teste.' }
    Remove-Item -LiteralPath $juppiArquivoSenha
    $juppiProcesso = Start-Process -FilePath (Join-Path $PostgresBin 'postgres.exe') -ArgumentList @('-D',('"'+$juppiDados+'"'),'-h','127.0.0.1','-p',$juppiPorta,'-c','max_connections=30','-c','shared_buffers=16MB') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $juppiPasta 'postgres-out.log') -RedirectStandardError (Join-Path $juppiPasta 'postgres-error.log')
    $juppiPronto = $false
    for ($juppiTentativa=0; $juppiTentativa -lt 20; $juppiTentativa++) {
        & (Join-Path $PostgresBin 'pg_isready.exe') -h 127.0.0.1 -p $juppiPorta -d postgres -t 1 | Out-Null
        if ($LASTEXITCODE -eq 0) { $juppiPronto=$true; break }
        if ($juppiProcesso.HasExited) { break }
        Start-Sleep -Milliseconds 500
    }
    if (-not $juppiPronto) { throw ('PostgreSQL de teste não iniciou. Consulte '+$juppiPasta) }
    $juppiBanco = 'juppi_test_'+$juppiIdentificador
    $juppiUpgrade = 'juppi_test_upgrade_'+$juppiIdentificador
    foreach ($juppiNomeBanco in @($juppiBanco,$juppiUpgrade)) {
        & (Join-Path $PostgresBin 'createdb.exe') -h 127.0.0.1 -p $juppiPorta $juppiNomeBanco
        if ($LASTEXITCODE -ne 0) { throw 'Falha ao criar banco de teste.' }
    }
    $env:JUPPI_TEST_JDBC_URL = 'jdbc:postgresql://127.0.0.1:'+$juppiPorta+'/'+$juppiBanco
    $env:JUPPI_TEST_UPGRADE_JDBC_URL = 'jdbc:postgresql://127.0.0.1:'+$juppiPorta+'/'+$juppiUpgrade
    $env:JUPPI_TEST_DB_USER = 'juppi_test'
    $env:JUPPI_TEST_DB_PASSWORD = $juppiSenha
    $juppiResultados = Join-Path $juppiPasta 'resultados'
    $juppiCacheProjeto = Join-Path $juppiPasta 'cache-gradle'
    $juppiArgumentos = @('--no-daemon','--project-cache-dir',$juppiCacheProjeto,
        ('-PjuppiTestBuildDir='+$juppiResultados),'check','bootJar')
    if ($Offline) { $juppiArgumentos += '--offline' }
    Push-Location -LiteralPath $juppiProjeto
    try {
        & (Join-Path $juppiProjeto 'gradlew.bat') @juppiArgumentos
        $juppiCodigoGradle = $LASTEXITCODE
        foreach ($juppiDestinoBanco in @($juppiBanco,$juppiUpgrade)) {
            $juppiHistorico = Join-Path $juppiResultados ($juppiDestinoBanco+'-flyway.csv')
            & (Join-Path $PostgresBin 'psql.exe') -X -h 127.0.0.1 -p $juppiPorta -d $juppiDestinoBanco --csv -c 'SELECT installed_rank,version,description,script,checksum,success FROM public.flyway_schema_history ORDER BY installed_rank' | Set-Content -LiteralPath $juppiHistorico -Encoding utf8
            if ($LASTEXITCODE -ne 0 -and $juppiCodigoGradle -eq 0) { throw 'Não foi possível conferir o histórico Flyway do banco de teste.' }
        }
        $juppiRelatorios = Join-Path $juppiResultados 'reports\tests'
        [System.IO.File]::WriteAllText((Join-Path $juppiProjeto 'build\ultima-verificacao.txt'),$juppiRelatorios)
        Write-Output ('Relatórios da verificação: '+$juppiRelatorios)
        if ($juppiCodigoGradle -ne 0) { throw ('A verificação falhou. Consulte '+$juppiRelatorios) }
    } finally { Pop-Location }
} finally {
    if ($juppiProcesso -and -not $juppiProcesso.HasExited) {
        & (Join-Path $PostgresBin 'pg_ctl.exe') -D $juppiDados -m fast -w stop
    }
    if (Test-Path -LiteralPath $juppiArquivoSenha) { Remove-Item -LiteralPath $juppiArquivoSenha }
    foreach ($juppiNome in $juppiVariaveis) { [Environment]::SetEnvironmentVariable($juppiNome,$juppiValoresAnteriores[$juppiNome],'Process') }
}
