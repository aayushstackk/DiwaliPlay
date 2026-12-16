# Asks for the two secrets without showing them, counts the old photos, then copies if you agree.
# Nothing is written to disk and no original photo is changed.
function Read-Secret($label) {
  $s = Read-Host $label -AsSecureString
  [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))
}
Set-Location (Split-Path $PSScriptRoot)
try {
  $env:MONGODB_URI = Read-Secret 'Paste MONGODB_URI (from Render > Environment)'
  $env:CLOUDINARY_URL = Read-Secret 'Paste CLOUDINARY_URL (starts with cloudinary://)'
  npx tsx scripts/copy-photos-to-cloudinary.ts
  if ($LASTEXITCODE -eq 0 -and (Read-Host 'Type COPY to copy them now') -ceq 'COPY') {
    npx tsx scripts/copy-photos-to-cloudinary.ts --run
  }
} finally {
  Remove-Item Env:MONGODB_URI, Env:CLOUDINARY_URL -ErrorAction SilentlyContinue
}
