$ErrorActionPreference = 'Stop'

function Set-Val([string]$path, [string]$key, [string]$value) {
  $t = Get-Content $path -Raw -Encoding UTF8
  $r = [regex]('(\b' + $key + ':\s*)([''"])(?:[^''"]*)\2')
  if (-not $r.IsMatch($t)) { Write-Host "MISS $path :: $key"; return }
  $t = $r.Replace($t, ('$1${2}' + $value + '${2}'), 1)
  Set-Content $path -Value $t -NoNewline -Encoding UTF8
  Write-Host "ok   $path :: $key"
}

Set-Val 'i18n/en.mjs' 'res_intro' 'Alongside the five rooms of the house, Legasea has two private options: Blue Tide, an apartment, and Casa Rosario, a house. Each is booked separately and independently of the rooms.'
Set-Val 'i18n/pt.mjs' 'res_intro' 'A par dos cinco quartos da casa, o Legasea dispoe de duas opcoes privadas: o Blue Tide, um apartamento, e a Casa Rosario, uma casa. Cada uma e reservada de forma separada e independente dos quartos.'
Set-Val 'i18n/fr.mjs' 'res_intro' 'Aux cotes des cinq chambres de la maison, Legasea propose deux options privees: Blue Tide, un appartement, et Casa Rosario, une maison. Chacune se reserve separement et independamment des chambres.'
Set-Val 'i18n/es.mjs' 'res_intro' 'Junto a las cinco habitaciones de la casa, Legasea ofrece dos opciones privadas: Blue Tide, un apartamento, y Casa Rosario, una casa. Cada una se reserva de forma separada e independiente de las habitaciones.'