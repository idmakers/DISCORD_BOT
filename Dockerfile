# 使用 Node.js 20 Alpine 版本作為基底映像檔 (相容性較好)
FROM node:20-alpine

# --- 新增這行：安裝 tzdata 以支援時區設定 ---
RUN apk add --no-cache tzdata

# 設定工作目錄
WORKDIR /usr/src/app

# 複製 package.json 和 package-lock.json
COPY package*.json ./

# 安裝正式環境依賴 (不包含 devDependencies)
RUN npm install --production

# 複製所有原始碼到工作目錄
COPY . .

# 啟動應用程式
CMD [ "node", "index.js" ]
