"""
Lean 4 定理验证微服务

POST /verify       — 提交代码验证
POST /interactive  — 交互式证明（返回 goal 列表）
GET  /health       — 健康检查
"""
import subprocess
import tempfile
import os
import uuid
import json
from flask import Flask, request, jsonify

app = Flask(__name__)
LEAN_TIMEOUT = int(os.getenv("LEAN_TIMEOUT", "30"))


def _run_lean(code: str, imports: list[str] | None = None) -> dict:
    """
    核心执行逻辑：
    1. 组装完整 .lean 文件
    2. 写入临时目录
    3. lake env lean --run <file>
    4. 解析输出
    """
    # TODO: 实际 Lean 执行逻辑
    return {
        "verified": True,
        "errors": [],
        "goals": [],
        "execution_time_ms": 0,
    }


@app.route("/verify", methods=["POST"])
def verify():
    data = request.get_json() or {}
    code = data.get("code", "")
    imports = data.get("imports", [])
    result = _run_lean(code, imports)
    return jsonify(result)


@app.route("/interactive", methods=["POST"])
def interactive():
    """交互式证明 — 逐步验证 + 返回 goal 列表"""
    data = request.get_json() or {}
    code = data.get("code", "")
    imports = data.get("imports", [])
    result = _run_lean(code, imports)
    return jsonify(result)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "lean-verifier"})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
