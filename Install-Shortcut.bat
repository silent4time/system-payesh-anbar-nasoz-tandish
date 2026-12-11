@echo off
chcp 65001 >nul
setlocal

rem مسیرها و نام میانبر از طریق متغیرهای محیطی به PowerShell داده می‌شوند (نه درون رشته‌ی فرمان)،
rem تا نام پوشه‌هایی که آپوستروف، فاصله یا نویسه‌های ویژه دارند فرمان را نشکنند.
set "PAYESH_DIR=%~dp0"
set "PAYESH_TARGET=%~dp0index.html"
set "PAYESH_NAME=پایش انبار نسوز تاندیش.lnk"
set "PAYESH_DESC=پایش انبار نسوز تاندیش فولاد خوزستان"

if not exist "%PAYESH_TARGET%" (
  echo فایل index.html در این پوشه پیدا نشد. این فایل bat باید کنار index.html باشد.
  pause
  exit /b 1
)

rem مسیر واقعی دسکتاپ (حتی اگر به OneDrive یا مسیر دیگری منتقل شده باشد) از خود ویندوز گرفته می‌شود.
powershell -NoProfile -Command "try { $d = [Environment]::GetFolderPath('Desktop'); $p = Join-Path $d $env:PAYESH_NAME; $s = (New-Object -ComObject WScript.Shell).CreateShortcut($p); $s.TargetPath = $env:PAYESH_TARGET; $s.WorkingDirectory = $env:PAYESH_DIR; $s.Description = $env:PAYESH_DESC; $s.Save(); exit 0 } catch { Write-Host $_.Exception.Message; exit 1 }"

if errorlevel 1 goto failed
echo میانبر «پایش انبار نسوز تاندیش» روی دسکتاپ ساخته شد.
echo این برنامه پرتابل است؛ چیزی نصب نشد و هیچ تغییری در رجیستری یا سیستم داده نشد.
goto done

:failed
echo ساخت میانبر ناموفق بود. می‌توانید خودتان روی index.html کلیک راست کرده و «ایجاد میانبر» را بزنید.

:done
echo.
pause
