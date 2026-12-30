# Skopíruje testy na váš účet GitHub a zapne GitHub Pages. Potrebuje GitHub CLI (gh).
$Source = 'adam-213/driving-test-kit'
$Name = 'driving-test-kit'
function Finish($Text) {
    Write-Host ''
    Write-Host $Text
    [void](Read-Host 'Stlačte Enter na zatvorenie')
    exit
}

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    Finish 'Chyba: Chýba GitHub CLI. Nainštalujte ho z https://cli.github.com a spustite skript znova.'
}
gh auth status --hostname github.com *> $null
if ($LASTEXITCODE -ne 0) {
    gh auth login --hostname github.com --git-protocol https --web
    if ($LASTEXITCODE -ne 0) { Finish 'Chyba: Prihlásenie sa nepodarilo.' }
}

$Login = gh api user --jq .login
if ($LASTEXITCODE -ne 0) { Finish 'Chyba: Nepodarilo sa zistiť váš účet.' }
if ($Login -eq $Source.Split('/')[0]) {
    Finish "Chyba: Ste prihlásení ako $Login, teda majiteľ pôvodnej verzie. Kópiu treba vytvoriť na inom účte."
}
$Repo = "$Login/$Name"
Write-Host "Vytvorím verejnú kópiu $Repo a zapnem pre ňu GitHub Pages."
if ((Read-Host 'Pokračovať? (a/n)') -notin 'a', 'ano', 'áno') { Finish 'Nič sa nezmenilo.' }

$Parent = gh api "repos/$Repo" --jq .parent.full_name 2> $null
if ($LASTEXITCODE -eq 0) {
    if ($Parent -ne $Source) { Finish "Chyba: Na účte už máte iný repozitár s názvom $Name. Skript ho nezmenil." }
    Write-Host 'Kópia už existuje, pokračujem.'
} else {
    gh repo fork $Source --clone=false
    if ($LASTEXITCODE -ne 0) { Finish 'Chyba: Kópiu sa nepodarilo vytvoriť.' }
}

Write-Host 'Čakám, kým GitHub kópiu pripraví...'
$Ready = $false
for ($i = 0; $i -lt 30 -and -not $Ready; $i++) {
    gh api "repos/$Repo/branches/main" *> $null
    if ($LASTEXITCODE -eq 0) { $Ready = $true } else { Start-Sleep -Seconds 3 }
}
if (-not $Ready) { Finish 'Chyba: Kópia ešte nie je pripravená. Skúste skript spustiť znova o pár minút.' }

gh api "repos/$Repo/pages" *> $null
if ($LASTEXITCODE -ne 0) {
    gh api -X POST "repos/$Repo/pages" -f build_type=legacy -f 'source[branch]=main' -f 'source[path]=/' | Out-Null
    if ($LASTEXITCODE -ne 0) { Finish "Chyba: Pages sa nepodarilo zapnúť. Zapnite ich ručne: https://github.com/$Repo/settings/pages" }
}

Write-Host 'Pages sú zapnuté, čakám na zverejnenie...'
$Built = $false
for ($i = 0; $i -lt 40 -and -not $Built; $i++) {
    if ((gh api "repos/$Repo/pages" --jq .status 2> $null) -eq 'built') { $Built = $true } else { Start-Sleep -Seconds 6 }
}
$Url = gh api "repos/$Repo/pages" --jq .html_url
if ($Built) { Finish "Hotovo! Vaša stránka: $Url" }
Finish "Pages sú zapnuté, ale stránka ešte nie je hotová. Skúste o pár minút: $Url"
