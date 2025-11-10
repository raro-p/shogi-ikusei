@echo off
chcp 65001 > nul
cd /d %~dp0
echo ===================================
echo 将棋プレイヤー育成ゲーム サーバー起動
echo ===================================
echo.
echo サーバーを起動しています...
echo.
py app.py
if errorlevel 1 (
    echo.
    echo エラーが発生しました。
    echo 上記のエラーメッセージを確認してください。
    echo.
    pause
)

