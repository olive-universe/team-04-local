# 하버로그 서버 이미지 (외부 패키지 없음)
FROM node:20-alpine
WORKDIR /app

COPY package.json serve.js index.html license-2.html site.css site.js privacy.html terms.html contact.html guide.html guide-diagram.js admin.html ./
COPY assets/ ./assets/

# 대기자·문의 데이터는 /data (영구 저장소로 연결해야 재배포해도 남습니다)
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    DATA_DIR=/data
RUN mkdir -p /data
VOLUME ["/data"]

EXPOSE 8080
CMD ["node", "serve.js"]
