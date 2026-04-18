$files = @(
    "it.json", "en.json", "es.json", "fr.json", "de.json", "ja.json", "ko.json", "zh.json"
)

foreach ($file in $files) {
    $path = "c:\Users\rober\Desktop\ZiQu-Next\messages\$file"
    Write-Host "Processing $path..."
    
    $content = Get-Content -Path $path
    $newContent = @()
    
    for ($i = 0; $i -lt $content.Count; $i++) {
        $line = $content[$i]
        $trimmed = $line.Trim()
        
        # Add comma after sourceNoteMath if missing
        if ($trimmed -match '"sourceNoteMath":' -and -not ($trimmed.EndsWith(","))) {
            $line = $line + ","
        }
        
        # Add comma after } if followed by "PartnerOfferForm", "PartnerOffers", "Footer"
        if ($trimmed -eq "}" -or $trimmed -eq "},") {
            if ($i + 1 -lt $content.Count) {
                $nextLine = $content[$i+1].Trim()
                if ($nextLine -match '"PartnerOfferForm":' -or $nextLine -match '"PartnerOffers":' -or $nextLine -match '"Footer":') {
                    if (-not ($trimmed.EndsWith(","))) {
                        $line = $line + ","
                    }
                }
            }
        }
        
        $newContent += $line
    }
    
    $newContent | Set-Content -Path $path -Encoding UTF8
}
