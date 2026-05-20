$body = @{
    email = "test@test.com"
    password = "Test1234"
} | ConvertTo-Json

try {
    $r = Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/email-login' -Method Post -ContentType 'application/json' -Body $body -TimeoutSec 5
    Write-Host "Status: $($r.StatusCode)"
    Write-Host "Content: $($r.Content)"
} catch {
    Write-Host "Error: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        Write-Host "Status Code: $($_.Exception.Response.StatusCode)"
    }
}