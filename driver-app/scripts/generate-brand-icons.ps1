$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent

function Write-BrandIcon([int]$size, [string]$path, [bool]$foreground = $false) {
    $bitmap = New-Object Drawing.Bitmap($size, $size)
    $graphics = [Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    if ($foreground) {
        $graphics.Clear([Drawing.Color]::Transparent)
        $extent = $size * 0.56
    } else {
        $graphics.Clear([Drawing.ColorTranslator]::FromHtml('#212124'))
        $extent = $size * 0.8
    }
    $offset = ($size - $extent) / 2
    $gold = New-Object Drawing.SolidBrush([Drawing.ColorTranslator]::FromHtml('#d2b477'))
    $pen = New-Object Drawing.Pen($gold, ($extent / 70))
    $graphics.DrawEllipse($pen, $offset, $offset, $extent, $extent)
    $font = New-Object Drawing.Font('Arial', ($extent * 0.4), [Drawing.FontStyle]::Bold, [Drawing.GraphicsUnit]::Pixel)
    $format = New-Object Drawing.StringFormat
    $format.Alignment = [Drawing.StringAlignment]::Center
    $format.LineAlignment = [Drawing.StringAlignment]::Center
    $rect = New-Object Drawing.RectangleF(0, 0, $size, $size)
    $graphics.DrawString('SF', $font, $gold, $rect, $format)
    $bitmap.Save($path, [Drawing.Imaging.ImageFormat]::Png)
    $format.Dispose()
    $font.Dispose()
    $pen.Dispose()
    $gold.Dispose()
    $graphics.Dispose()
    $bitmap.Dispose()
}

foreach ($size in @(192, 512)) {
    Write-BrandIcon $size (Join-Path $root "public\driver-icon-$size.png")
}
Write-BrandIcon 1024 (Join-Path $root 'ios\App\App\Assets.xcassets\AppIcon.appiconset\AppIcon-512@2x.png')
foreach ($density in @(
    @{Name='mdpi'; Size=48; Foreground=108},
    @{Name='hdpi'; Size=72; Foreground=162},
    @{Name='xhdpi'; Size=96; Foreground=216},
    @{Name='xxhdpi'; Size=144; Foreground=324},
    @{Name='xxxhdpi'; Size=192; Foreground=432}
)) {
    $folder = Join-Path $root ("android\app\src\main\res\mipmap-" + $density.Name)
    Write-BrandIcon $density.Size (Join-Path $folder 'ic_launcher.png')
    Write-BrandIcon $density.Size (Join-Path $folder 'ic_launcher_round.png')
    Write-BrandIcon $density.Foreground (Join-Path $folder 'ic_launcher_foreground.png') $true
}
