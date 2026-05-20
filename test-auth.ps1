$registerBody = @{
    email = "testuser@example.com"
    password = "Test1234"
    nickname = "Test User"
} | ConvertTo-Json -Compress

$loginBody = @{
    email = "testuser@example.com"
    password = "Test1234"
} | ConvertTo-Json -Compress

Write-Host "=== Testing Registration ==="
try {
    $r = Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/email-register' -Method Post -ContentType 'application/json' -Body $registerBody -TimeoutSec 5
    Write-Host "Status: $($r.StatusCode)"
    Write-Host "Content: $($r.Content)"
} catch {
    Write-Host "Register Error: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        $status = [int]$_.Exception.Response.StatusCode
        Write-Host "Status Code: $status"
        if ($status -eq 400) {
            $reader = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            $reader.Close()
            Write-Host "Response Body: $responseBody"
        }
    }
}

Write-Host ""
Write-Host "=== Testing Login ==="
try {
    $r = Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/email-login' -Method Post -ContentType 'application/json' -Body $loginBody -TimeoutSec 5
    Write-Host "Status: $($r.StatusCode)"
    Write-Host "Content: $($r.Content)"
} catch {
    Write-Host "Login Error: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        $status = [int]$_.Exception.Response.StatusCode
        Write-Host "Status Code: $status"
        if ($status -eq 400) {
            $reader = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            $reader.Close()
            Write-Host "Response Body: $responseBody"
        }
    }
}