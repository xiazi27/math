FROM leanprover/lean4:latest

# 安装 Python 用于 Flask 微服务
RUN apt-get update && apt-get install -y python3 python3-pip && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Python 依赖
COPY requirements.txt .
RUN pip3 install --no-cache-dir -r requirements.txt

# Lean mathlib4 模板
COPY MathlibTemplate/ /app/MathlibTemplate/

# Flask 服务
COPY server.py .

EXPOSE 5000
CMD ["python3", "server.py"]
