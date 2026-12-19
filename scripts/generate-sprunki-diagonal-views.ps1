Add-Type -AssemblyName System.Drawing

$root = Join-Path $PSScriptRoot '..\assets\sprunki-views'
$specs = @(
    @{ Output = 'front-left'; Primary = 'front'; Side = 'left'; Direction = -1 },
    @{ Output = 'front-right'; Primary = 'front'; Side = 'right'; Direction = 1 },
    @{ Output = 'back-left'; Primary = 'back'; Side = 'left'; Direction = -1 },
    @{ Output = 'back-right'; Primary = 'back'; Side = 'right'; Direction = 1 }
)

foreach ($spec in $specs) {
    $outputDirectory = Join-Path $root $spec.Output
    [System.IO.Directory]::CreateDirectory($outputDirectory) | Out-Null
    foreach ($sourcePath in [System.IO.Directory]::GetFiles((Join-Path $root $spec.Primary), '*.png')) {
        $fileName = [System.IO.Path]::GetFileName($sourcePath)
        $sidePath = Join-Path (Join-Path $root $spec.Side) $fileName
        $primary = [System.Drawing.Bitmap]::FromFile($sourcePath)
        $side = [System.Drawing.Bitmap]::FromFile($sidePath)
        $result = New-Object System.Drawing.Bitmap $primary.Width, $primary.Height, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $graphics = [System.Drawing.Graphics]::FromImage($result)
        $graphics.Clear([System.Drawing.Color]::Transparent)
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $primaryWidth = [int]($primary.Width * .88)
        $primaryX = [int](($primary.Width - $primaryWidth) / 2 + $spec.Direction * $primary.Width * .035)
        $graphics.DrawImage($primary, (New-Object System.Drawing.Rectangle $primaryX, 0, $primaryWidth, $primary.Height))
        $sideWidth = [int]($side.Width * .82)
        $sideX = [int](($side.Width - $sideWidth) / 2 + $spec.Direction * $side.Width * .035)
        $clipWidth = [int]($side.Width * .34)
        $clipX = if ($spec.Direction -lt 0) { 0 } else { $side.Width - $clipWidth }
        $graphics.SetClip((New-Object System.Drawing.Rectangle $clipX, 0, $clipWidth, $side.Height))
        $matrix = New-Object System.Drawing.Imaging.ColorMatrix
        $matrix.Matrix33 = .42
        $attributes = New-Object System.Drawing.Imaging.ImageAttributes
        $attributes.SetColorMatrix($matrix)
        $destination = New-Object System.Drawing.Rectangle $sideX, 0, $sideWidth, $side.Height
        $graphics.DrawImage($side, $destination, 0, 0, $side.Width, $side.Height, [System.Drawing.GraphicsUnit]::Pixel, $attributes)
        $graphics.ResetClip()
        $outputPath = Join-Path $outputDirectory $fileName
        $result.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $attributes.Dispose(); $graphics.Dispose(); $result.Dispose(); $side.Dispose(); $primary.Dispose()
    }
}

Write-Output 'Generated four diagonal views for 20 characters.'
