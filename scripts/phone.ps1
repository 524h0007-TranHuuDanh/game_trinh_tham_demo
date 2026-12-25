# Mở game đang chạy ở cổng 8090 ra một địa chỉ https tạm bằng ngrok, có tên và mật khẩu mới mỗi lần chạy.
param([int]$Port = 8090)
$ErrorActionPreference = 'Stop'
if (-not (Get-Command ngrok -ErrorAction SilentlyContinue)) { Write-Output 'Chua co ngrok: cai tu https://ngrok.com/download roi dang nhap.'; exit 1 }

$bytes = New-Object byte[] 6
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$password = -join ($bytes | ForEach-Object { $_.ToString('x2') })

# Engine chi nhan Origin localhost, nen tram ngrok phai go Origin; truoc khi go thi tu choi moi trang web khac.
$policy = Join-Path $env:TEMP 'paperstage-ngrok.yml'
[IO.File]::WriteAllText($policy, @"
on_http_request:
  - expressions:
      - "'origin' in req.headers && req.headers['origin'][0] != 'https://' + req.host"
    actions:
      - type: deny
        config:
          status_code: 403
  - actions:
      - type: basic-auth
        config:
          realm: PaperStage
          credentials:
            - "khai:$password"
      - type: remove-headers
        config:
          headers:
            - origin
"@)
Write-Output "Ten: khai   Mat khau: $password"
Write-Output 'Dia chi hien o dong url=... ben duoi. Dong cua so nay (hoac Ctrl+C) la tat.'
try { & ngrok http $Port --host-header=rewrite --traffic-policy-file $policy --log stdout --log-format logfmt --log-level info }
finally { Remove-Item $policy -ErrorAction SilentlyContinue }
