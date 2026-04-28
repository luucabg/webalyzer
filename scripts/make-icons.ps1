$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $root "assets/icons"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

Add-Type -AssemblyName System.Drawing

function New-WebalyzerIcon {
  param([int]$IconSize)

  $bmp = [System.Drawing.Bitmap]::new($IconSize, $IconSize)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

  $bg = [System.Drawing.Color]::FromArgb(24, 31, 29)
  $accent = [System.Drawing.Color]::FromArgb(54, 166, 130)
  $accent2 = [System.Drawing.Color]::FromArgb(222, 180, 74)
  $line = [System.Drawing.Color]::FromArgb(58, 74, 70)
  $text = [System.Drawing.Color]::FromArgb(245, 248, 244)

  $g.Clear($bg)
  $pad = [Math]::Max(1, [int]($IconSize * 0.09))
  $radius = [Math]::Max(3, [int]($IconSize * 0.18))
  $rect = [System.Drawing.RectangleF]::new([single]$pad, [single]$pad, [single]($IconSize - ($pad * 2)), [single]($IconSize - ($pad * 2)))
  $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $diam = $radius * 2
  $path.AddArc($rect.X, $rect.Y, $diam, $diam, 180, 90)
  $path.AddArc($rect.Right - $diam, $rect.Y, $diam, $diam, 270, 90)
  $path.AddArc($rect.Right - $diam, $rect.Bottom - $diam, $diam, $diam, 0, 90)
  $path.AddArc($rect.X, $rect.Bottom - $diam, $diam, $diam, 90, 90)
  $path.CloseFigure()

  $pen = [System.Drawing.Pen]::new($line, [Math]::Max(1, [int]($IconSize * 0.035)))
  $g.DrawPath($pen, $path)

  $ringPen = [System.Drawing.Pen]::new($accent, [Math]::Max(1, [int]($IconSize * 0.055)))
  $ringRect = [System.Drawing.RectangleF]::new([single]($IconSize * 0.22), [single]($IconSize * 0.20), [single]($IconSize * 0.56), [single]($IconSize * 0.56))
  $g.DrawArc($ringPen, $ringRect, 205, 285)

  $dotBrush = [System.Drawing.SolidBrush]::new($accent2)
  $dot = [Math]::Max(2, [int]($IconSize * 0.13))
  $g.FillEllipse($dotBrush, [single]($IconSize * 0.64), [single]($IconSize * 0.20), [single]$dot, [single]$dot)

  $fontSize = [Math]::Max(8, [int]($IconSize * 0.43))
  $font = [System.Drawing.Font]::new("Segoe UI", $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $brush = [System.Drawing.SolidBrush]::new($text)
  $format = [System.Drawing.StringFormat]::new()
  $format.Alignment = [System.Drawing.StringAlignment]::Center
  $format.LineAlignment = [System.Drawing.StringAlignment]::Center
  $textRect = [System.Drawing.RectangleF]::new(0, [single]($IconSize * 0.14), [single]$IconSize, [single]($IconSize * 0.78))
  $g.DrawString("W", $font, $brush, $textRect, $format)

  $file = Join-Path $outDir ("icon-{0}.png" -f $IconSize)
  $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)

  $format.Dispose()
  $brush.Dispose()
  $font.Dispose()
  $dotBrush.Dispose()
  $ringPen.Dispose()
  $pen.Dispose()
  $path.Dispose()
  $g.Dispose()
  $bmp.Dispose()
}

16, 32, 48, 128 | ForEach-Object { New-WebalyzerIcon -IconSize $_ }
Write-Host "Generated icons in $outDir"
