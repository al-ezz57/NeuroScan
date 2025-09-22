@echo off
echo ========================================
echo       NeuroScan - Brain Tumor Detection
echo ========================================
echo.
echo جاري بدء تشغيل الخادم...
echo.

REM تحقق من وجود Python
python --version >nul 2>&1
if errorlevel 1 (
    echo خطأ: Python غير مثبت على النظام
    echo يرجى تثبيت Python أولاً
    pause
    exit /b 1
)

REM تحقق من وجود ملف النموذج
if not exist "CNN.keras" (
    if not exist "Model\CNN.keras" (
        echo تحذير: لم يتم العثور على ملف النموذج CNN.keras
        echo تأكد من وضع الملف في المجلد الحالي أو مجلد Model\
        echo.
    )
)

REM تشغيل الخادم
echo بدء تشغيل NeuroScan...
echo الواجهة ستكون متاحة على: http://localhost:8000
echo اضغط Ctrl+C لإيقاف الخادم
echo.
python main.py

pause
