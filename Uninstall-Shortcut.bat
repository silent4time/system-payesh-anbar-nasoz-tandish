@echo off
chcp 65001 >nul
setlocal

set "PAYESH_NAME=پایش انبار نسوز تاندیش.lnk"

rem مسیر دسکتاپ از خود ویندوز گرفته می‌شود (نه مسیر ثابت USERPROFILE\Desktop).
powershell -NoProfile -Command "$d = [Environment]::GetFolderPath('Desktop'); $p = Join-Path $d $env:PAYESH_NAME; if (Test-Path -LiteralPath $p) { try { Remove-Item -LiteralPath $p -ErrorAction Stop; exit 0 } catch { Write-Host $_.Exception.Message; exit 2 } } else { exit 3 }"

if errorlevel 3 goto missing
if errorlevel 2 goto failed
echo میانبر از روی دسکتاپ حذف شد.
goto done

:missing
echo میانبری با این نام روی دسکتاپ پیدا نشد.
goto done

:failed
echo حذف میانبر ناموفق بود.

:done
echo.
pause
