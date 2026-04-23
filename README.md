# Discord 多功能機器人

這是一個多功能 Discord 機器人，包含以下功能：

*   **身分組領取 (Reaction Role)**: 允許使用者透過對特定訊息按反應 (Emoji) 來自動領取身分組。
*   **每週文章爬蟲**: 每週日固定時間爬取巴哈姆特指定文章的最新回覆，並將內容發布到指定頻道。

## 前置作業

1.  安裝 [Node.js](https://nodejs.org/) (建議安裝 LTS 版本)。
2.  建立一個 Discord Bot Application：
    *   前往 [Discord Developer Portal](https://discord.com/developers/applications)。
    *   點擊 "New Application"。
    *   進入 "Bot" 分頁，點擊 "Add Bot"。
    *   **重要：** 在 "Privileged Gateway Intents" 區塊，開啟以下選項：
        *   **Server Members Intent** (用於獲取成員並分配身分組)
        *   **Message Content Intent** (雖然此功能主要依賴反應，但開啟通常能避免一些權限問題，視情況而定)
    *   複製 Bot Token。

## 安裝與設定

1.  **安裝依賴套件**：
    在專案資料夾中開啟終端機 (Terminal)，執行以下指令：
    ```bash
    npm install
    ```

2.  **設定環境變數**：
    打開 `.env` 檔案，填入你的設定資訊：

    ```env
    DISCORD_TOKEN=你的_Bot_Token

    # --- 身分組領取功能 ---
    TARGET_CHANNEL_ID=目標訊息所在的頻道ID
    TARGET_MESSAGE_ID=要按反應的那則訊息ID
    ROLE_ID=要給予的身分組ID
    EMOJI=✅

    # --- 每週爬蟲功能 ---
    NEWS_CHANNEL_ID=要發布爬蟲資訊的頻道ID
    ```

    *   **如何獲取 ID？**
        *   在 Discord 設定 -> 進階 -> 開啟「開發者模式 (Developer Mode)」。
        *   右鍵點擊頻道/訊息/身分組，即可看到「複製 ID」的選項。
    *   **EMOJI 設定**：
        *   如果是預設 Emoji，直接貼上 Emoji 本身 (例如 `✅`)。
        *   如果是自定義 Emoji，請填入 Emoji 的名稱 (不含冒號)。

3.  **邀請機器人進入伺服器**：
    *   在 Developer Portal 的 "OAuth2" -> "URL Generator" 分頁。
    *   勾選 `bot`。
    *   勾選 `Manage Roles` (管理身分組) 權限 (必須，否則無法給予身分)。
    *   複製生成的 URL 並邀請機器人。
    *   **注意：** 機器人的身分組必須在「要給予的身分組」**之上**，否則會出現權限不足的錯誤。

## 啟動機器人

執行以下指令啟動：

```bash
node index.js
```

當看到 `Logged in as ...` 和 `Bot is ready to manage roles.` 表示啟動成功。

## 功能說明

### 身分組領取
1.  確保機器人已上線。
2.  確保 `.env` 中的 `TARGET_MESSAGE_ID` 是正確的訊息 ID。
3.  使用者在該訊息下按指定的 Emoji 反應，即可獲得身分組。
4.  使用者取消反應，身分組將被移除。

### 每週文章爬蟲
*   機器人會在**每週日中午 12:00** 自動執行。
*   它會爬取[巴哈姆特 FFXIV 版的時尚品鑑文章](https://forum.gamer.com.tw/C.php?bsn=17608&snA=20177&last=1#down)的最新一篇回覆。
*   爬取到的內容會被發送到你在 `.env` 中設定的 `NEWS_CHANNEL_ID` 頻道。

## Docker 部署 (推薦)

如果你想使用 Docker 來執行此機器人，請按照以下步驟操作：

### 1. 確保已安裝 Docker

請先安裝 [Docker Desktop](https://www.docker.com/products/docker-desktop/)。

### 2. 設定環境變數

確保專案根目錄下已有 `.env` 檔案，並填妥相關資訊 (參考上方「安裝與設定」章節)。

### 3. 使用 Docker Compose 啟動 (最簡單)

在終端機執行：

```bash
docker-compose up -d
```

*   `-d` 代表在背景執行。
*   若要查看日誌，請執行 `docker-compose logs -f`。
*   若要停止，請執行 `docker-compose down`。

### 4. 手動建置與執行 (進階)

如果你不想使用 Docker Compose，也可以手動建置映像檔：

```bash
# 建置映像檔
docker build -t discord-reaction-role-bot .

# 執行容器 (掛載 .env 檔案)
docker run -d --name my-discord-bot --env-file .env discord-reaction-role-bot
```
