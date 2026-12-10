$BaseDir = "c:\New folder\htdocs\Mini project"

$Template = @"
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>{0}</title>
  <link rel="stylesheet" href="{1}">
</head>
<body>

<h1>📚 {0}</h1>

<div class="grid">
{2}
</div>

</body>
</html>
"@

$directories = Get-ChildItem -Path $BaseDir -Directory -Recurse

foreach ($dir in $directories) {
    if (-not ($dir.FullName -like "*standard*") -and ($dir.FullName -ne $BaseDir)) {
        continue
    }

    $htmlFiles = Get-ChildItem -Path $dir.FullName -Filter *.html -File | Where-Object { 
        $_.Name -ne 'index.html' -and 
        $_.Name -notlike '*standard*' -and
        $_.Name -notin @('dashboard.html', 'landing.html', 'lessons.html', 'welcome.html')
    }

    if ($htmlFiles.Count -eq 0) {
        continue
    }

    $folderName = (Get-Culture).TextInfo.ToTitleCase($dir.Name.ToLower())
    
    if ($folderName -like "*Standard") {
        $title = "Topics"
    } else {
        $title = $folderName.Replace("_", " ")
    }

    # calculate relative depth for css
    $relativePath = $dir.FullName.Replace($BaseDir, "").TrimStart('\')
    $depth = ($relativePath -split "\\").Count
    $cssPath = ("../" * $depth) + "style.css"

    $linksHtml = @()
    foreach ($file in $htmlFiles) {
        $displayName = $file.Name.Replace(".html", "").Replace("_", " ")
        $linksHtml += "  <a href=""$($file.Name)"">$displayName</a>"
    }
    
    $linksStr = $linksHtml -join "`n"
    
    $content = $Template -f $title, $cssPath, $linksStr
    
    $outPath = Join-Path -Path $dir.FullName -ChildPath "index.html"
    Set-Content -Path $outPath -Value $content -Encoding UTF8
    Write-Host "Created $outPath"
}
