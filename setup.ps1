$ErrorActionPreference = "Stop"
if (Test-Path .env) {
    Write-Host "Existing .env kept. Use its passwords."
    return
}
$generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
try {
    $lines = foreach ($key in "DB_PASS","ADMIN","DOCTOR","NURSE","SENIOR") {
        $bytes = New-Object byte[] 24
        $generator.GetBytes($bytes)
        "$key=" + [BitConverter]::ToString($bytes).Replace("-","")
    }
    $lines | Set-Content -Encoding ascii .env
    Write-Host "Created .env. Open it privately in VS Code."
} finally { $generator.Dispose() }
