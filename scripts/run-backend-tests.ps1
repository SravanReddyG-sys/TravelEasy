<#
.SYNOPSIS
    Runs Maven backend tests against isolated *_test_db schemas using .env credentials.
.DESCRIPTION
    Loads environment variables from .env into the current process only, strips any
    SPRING_DATASOURCE_URL override so main databases cannot be targeted accidentally,
    and executes `mvn test` across one or all backend services.
.EXAMPLE
    .\scripts\run-backend-tests.ps1
    .\scripts\run-backend-tests.ps1 -Services @("auth-service", "hotel-service")
#>
param(
    [string[]]$Services = @(
        "api-gateway",
        "auth-service",
        "bus-service",
        "hotel-service",
        "booking-service",
        "payment-service",
        "notification-service",
        "review-service",
        "traveller-service"
    )
)

$ErrorActionPreference = "Stop"
$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$exportScript = Join-Path $PSScriptRoot "export-env.ps1"

if (Test-Path $exportScript) {
    . $exportScript
}

# Never allow runtime .env variables (main DB URL, live JWT secret, Resend, Razorpay) to override isolated test defaults.
Remove-Item Env:SPRING_DATASOURCE_URL, Env:JWT_SECRET, Env:RESEND_API_KEY, Env:RAZORPAY_KEY_ID, Env:RAZORPAY_KEY_SECRET, Env:RAZORPAY_WEBHOOK_SECRET -ErrorAction SilentlyContinue
if (-not $env:TEST_MYSQL_PASSWORD) {
    if ($env:MYSQL_ROOT_PASSWORD) {
        $env:TEST_MYSQL_PASSWORD = $env:MYSQL_ROOT_PASSWORD
    } elseif ($env:SPRING_DATASOURCE_PASSWORD) {
        $env:TEST_MYSQL_PASSWORD = $env:SPRING_DATASOURCE_PASSWORD
    }
}
$env:APP_SEED_DEMO_DATA_ENABLED = "false"

foreach ($svc in $Services) {
    $svcPath = Join-Path $repoRoot $svc
    if (-not (Test-Path (Join-Path $svcPath "pom.xml"))) {
        throw "Service pom.xml not found at $svcPath"
    }
    Write-Host "`n=== Running mvn test for $svc ===" -ForegroundColor Cyan
    Push-Location $svcPath
    try {
        $mvnw = Join-Path $svcPath "mvnw.cmd"
        if (Test-Path $mvnw) {
            & $mvnw test
        } else {
            mvn test
        }
        if ($LASTEXITCODE -ne 0) {
            throw "mvn test failed for $svc with exit code $LASTEXITCODE"
        }
    } finally {
        Pop-Location
    }
}

Write-Host "`nAll selected backend test suites passed against isolated test databases." -ForegroundColor Green
