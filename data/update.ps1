# Scans the Music folder and prepares data/songs.js + data/song-N.js for the page.
# Browsers cannot list folders or analyse local mp3 files directly, so each song
# is stored as text inside a .js file. Keep this file ASCII (Windows PowerShell 5.1).
$ErrorActionPreference = 'Stop'
$data = $PSScriptRoot
$music = Join-Path (Split-Path $data) 'Music'
$utf8 = New-Object System.Text.UTF8Encoding($false)

$files = @(Get-ChildItem -LiteralPath $music -File | Where-Object { $_.Extension -eq '.mp3' } | Sort-Object Name)
Get-ChildItem -LiteralPath $data -File | Where-Object { $_.Name -match '^song-\d+\.js$' } | Remove-Item -Confirm:$false

$list = @()
for ($i = 0; $i -lt $files.Count; $i++) {
  $src = "data/song-$($i + 1).js"
  $base64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($files[$i].FullName))
  [IO.File]::WriteAllText((Join-Path $data "song-$($i + 1).js"), "window.SONG_DATA = `"$base64`";", $utf8)
  $title = ConvertTo-Json -Compress $files[$i].BaseName
  $list += "  { `"title`": $title, `"src`": `"$src`" }"
  Write-Host "  + $($files[$i].BaseName)"
}
[IO.File]::WriteAllText((Join-Path $data 'songs.js'), "window.SONGS = [`n$($list -join ",`n")`n];`n", $utf8)
Write-Host "`nXong: $($files.Count) bai. Hay tai lai trang (F5)."
