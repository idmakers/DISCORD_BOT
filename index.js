require('dotenv').config();
const { Client, GatewayIntentBits, Partials } = require('discord.js');
const axios = require('axios');
const cheerio = require('cheerio');
const cron = require('node-cron');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildMembers, // 需要這個權限來管理身分組
    ],
    partials: [
        Partials.Message, // 允許處理未緩存的消息
        Partials.Channel,
        Partials.Reaction, // 允許處理未緩存的反應
    ],
});

const CONFIG = {
    token: process.env.DISCORD_TOKEN,
    channelId: process.env.TARGET_CHANNEL_ID,
    messageId: process.env.TARGET_MESSAGE_ID,
    roleId: process.env.ROLE_ID,
    newsChannelId: process.env.NEWS_CHANNEL_ID,
    emoji: process.env.EMOJI,
};

client.once('ready', () => {
    console.log(`Logged in as ${client.user.tag}!`);
    console.log('Bot is ready to manage roles.');

    // 設定每週日中午 12:00 執行爬蟲 (0 12 * * 0)
    cron.schedule('00 12  * * 6', () => {
        console.log('Running weekly crawler task...');
        crawlAndPost();
    },
        {
            timezone: "Asia/Taipei"
        });
});

async function crawlAndPost() {
    if (!CONFIG.newsChannelId) {
        console.log('News channel ID not set, skipping crawler.');
        return;
    }

    try {
        const url = 'https://forum.gamer.com.tw/C.php?bsn=17608&snA=20177&last=1#down';
        // 偽裝成瀏覽器 User-Agent 以避免被擋
        const { data } = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        });

        const $ = cheerio.load(data);

        // 尋找最後一個貼文 (巴哈姆特結構通常是 .c-section[id^="post_"])
        const lastPost = $('.c-section[id^="post_"]').last();

        if (lastPost.length > 0) {
            // 取得貼文內容
            const articleContent = lastPost.find('.c-article__content');

            // 將 <br> 標籤替換為換行符號
            articleContent.find('br').replaceWith('\n');

            let content = articleContent.text().trim();

            // 簡單清理多餘空白
            content = content.replace(/\n\s*\n/g, '\n\n');

            // 針對特定關鍵字增加換行，改善排版
            const keywords = [
                '頭:', '上衣：', '下著', '手：', '褲：', '鞋：',
                '帽', '衣', '褲', '鞋', '染劑',
                '參考攻略', '染色'
            ];

            keywords.forEach(keyword => {
                // 在關鍵字前加上換行 (如果前面不是換行)
                const regex = new RegExp(`(?<!\\n)${keyword}`, 'g');
                content = content.replace(regex, `\n\n${keyword}`);

                // 確保關鍵字前至少有兩個換行 (段落分明)
                const regex2 = new RegExp(`\\n\\s*${keyword}`, 'g');
                content = content.replace(regex2, `\n\n${keyword}`);
            });

            // 修正可能產生的過多換行
            content = content.replace(/\n{3,}/g, '\n\n');

            const channel = client.channels.cache.get(CONFIG.newsChannelId);
            if (channel) {
                let message = `**【每週時尚品鑑情報】**\n\n${content}\n\n來源: ${url}`;

                // Discord 訊息長度限制為 2000 字
                if (message.length > 2000) {
                    message = message.substring(0, 1900) + `...\n\n(內容過長，請點擊連結查看)\n來源: ${url}`;
                }

                await channel.send(message);
                console.log('Posted latest news to channel.');
            } else {
                console.error(`News channel with ID ${CONFIG.newsChannelId} not found.`);
            }
        } else {
            console.log('No posts found on the page.');
        }
    } catch (error) {
        console.error('Crawler error:', error);
    }
}

// 當有反應被新增時
client.on('messageReactionAdd', async (reaction, user) => {
    // 忽略機器人自己的反應
    if (user.bot) return;

    // 如果反應是 partial (未完全加載)，則獲取完整資訊
    if (reaction.partial) {
        try {
            await reaction.fetch();
        } catch (error) {
            console.error('Something went wrong when fetching the message:', error);
            return;
        }
    }

    // 檢查是否為目標訊息
    if (reaction.message.id !== CONFIG.messageId) return;

    // 檢查是否為目標 Emoji
    // 注意：如果是自定義 Emoji，這裡可能需要比較 ID 或 name
    if (reaction.emoji.name !== CONFIG.emoji && reaction.emoji.id !== CONFIG.emoji) return;

    const guild = reaction.message.guild;
    if (!guild) return;

    try {
        const member = await guild.members.fetch(user.id);
        const role = guild.roles.cache.get(CONFIG.roleId);

        if (!role) {
            console.error(`Role with ID ${CONFIG.roleId} not found.`);
            return;
        }

        await member.roles.add(role);
        console.log(`Added role ${role.name} to user ${user.tag}`);

        // 可選：發送私訊通知用戶
        // user.send(`你已成功領取身分組：${role.name}`).catch(() => {});

    } catch (error) {
        console.error('Error adding role:', error);
    }
});

// 當有反應被移除時 (如果需要移除反應就移除身分組，請保留此段)
client.on('messageReactionRemove', async (reaction, user) => {
    if (user.bot) return;

    if (reaction.partial) {
        try {
            await reaction.fetch();
        } catch (error) {
            console.error('Something went wrong when fetching the message:', error);
            return;
        }
    }

    if (reaction.message.id !== CONFIG.messageId) return;
    if (reaction.emoji.name !== CONFIG.emoji && reaction.emoji.id !== CONFIG.emoji) return;

    const guild = reaction.message.guild;
    if (!guild) return;

    try {
        const member = await guild.members.fetch(user.id);
        const role = guild.roles.cache.get(CONFIG.roleId);

        if (!role) return;

        await member.roles.remove(role);
        console.log(`Removed role ${role.name} from user ${user.tag}`);

    } catch (error) {
        console.error('Error removing role:', error);
    }
});

client.login(CONFIG.token);
