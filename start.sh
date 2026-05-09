#!/bin/bash
# AINterior 本地预览服务器
# 启动后访问 http://localhost:3001

cd /Users/a1/soros_futures_quant/ainterior

echo "===================================="
echo "  AINterior - AI室内设计大师"
echo "  本地预览服务器"
echo "===================================="
echo ""
echo "启动服务器中..."
echo "  首页:     http://localhost:3001"
echo "  功能介绍: http://localhost:3001/features/"
echo "  案例展示: http://localhost:3001/gallery/"
echo "  定价方案: http://localhost:3001/pricing/"
echo "  登录:     http://localhost:3001/login/"
echo ""
echo "按 Ctrl+C 停止服务器"
echo "===================================="

python3 -m http.server 3001
