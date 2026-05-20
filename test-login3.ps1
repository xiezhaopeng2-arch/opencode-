$body = @{
    email = "test@test.com"
    password = "Test1234"
} | ConvertTo-Json -Compress

try {
    $r = Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/email-login' -Method Post -ContentType 'application/json' -Body $body -TimeoutSec 5
    Write-Host "Status: $($r.StatusCode)"
    Write-Host "Content: $($r.Content)"
} catch {
    Write-Host "Error: $($_.Exception.Message)"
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