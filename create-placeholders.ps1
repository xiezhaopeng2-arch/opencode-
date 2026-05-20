Add-Type -AssemblyName System.Drawing

$uploadDir = "D:\规划馆实习\文创商城开发\opencode开发6\creative-mall-server\uploads\products"
$serverRoot = "D:\规划馆实习\文创商城开发\opencode开发6\creative-mall-server"

# Create placeholder product images
$images = @{
    "notebook.jpg" = @{Width=200; Height=200; Color=[System.Drawing.Color]::LightBlue}
    "bookmark.jpg" = @{Width=200; Height=200; Color=[System.Drawing.Color]::LightGreen}
    "test.jpg" = @{Width=200; Height=200; Color=[System.Drawing.Color]::LightPink}
    "bag.jpg" = @{Width=200; Height=200; Color=[System.Drawing.Color]::Wheat}
    "model.jpg" = @{Width=200; Height=200; Color=[System.Drawing.Color]::Bisque}
}

foreach ($img in $images.GetEnumerator()) {
    $bmp = New-Object System.Drawing.Bitmap($img.Value.Width, $img.Value.Height)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.Clear($img.Value.Color)

    # Add text label
    $font = New-Object System.Drawing.Font("Arial", 16)
    $brush = [System.Drawing.Brushes]::Black
    $g.DrawString($img.Key, $font, $brush, 20, 90)

    $g.Dispose()

    # Save to uploads/products (backend serves from cwd)
    $bmp.Save("$uploadDir\$($img.Key)", [System.Drawing.Imaging.ImageFormat]::Jpeg)

    # Also save to server root for direct access
    $bmp.Save("$serverRoot\$($img.Key)", [System.Drawing.Imaging.ImageFormat]::Jpeg)

    $bmp.Dispose()
    Write-Host "Created $($img.Key)"
}

Write-Host "Done! Placeholder images created."
