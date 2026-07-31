$ErrorActionPreference = "Stop"
$Version = "8.14.5"
$ExpectedHash = "6f74b601422d6d6fc4e1f9a1ab6522f642c2fdcbc15ae33ebd30ba3d7198e854"
$Url = "https://services.gradle.org/distributions/gradle-$Version-bin.zip"
$Home = if ($env:GRADLE_USER_HOME) { $env:GRADLE_USER_HOME } else { Join-Path $HOME ".gradle" }
$Cache = Join-Path $Home "wrapper\dists\study-builder-$Version"
$Zip = Join-Path $Cache "gradle-$Version-bin.zip"
$Gradle = Join-Path $Cache "gradle-$Version\bin\gradle.bat"
$Project = Resolve-Path (Join-Path $PSScriptRoot "..\..")

if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
    throw "Java 21 JDK가 필요합니다. Study Builder의 환경 점검을 실행해 주세요."
}
if (-not (Test-Path $Gradle)) {
    New-Item -ItemType Directory -Force -Path $Cache | Out-Null
    Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile $Zip
    $Actual = (Get-FileHash $Zip -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($Actual -ne $ExpectedHash) {
        Remove-Item -Force $Zip
        throw "Gradle 배포 파일의 SHA-256 검증에 실패했습니다."
    }
    Expand-Archive -Path $Zip -DestinationPath $Cache -Force
}
& $Gradle -p $Project @args
exit $LASTEXITCODE
