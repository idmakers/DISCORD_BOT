const axios = require('axios');
const cheerio = require('cheerio');

async function testCrawl() {
    try {
        const url = 'https://forum.gamer.com.tw/Co.php?bsn=17608&sn=113687';
        console.log(`Fetching URL: ${url}`);
        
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
            // 處理 <br> 標籤轉換為換行
            const articleContent = lastPost.find('.c-article__content');
            articleContent.find('br').replaceWith('\n');
            
            // 取得貼文內容
            let content = articleContent.text().trim();
            
            // 簡單清理多餘空白
            content = content.replace(/\n\s*\n/g, '\n\n');

            // 針對特定關鍵字增加換行，改善排版
            const keywords = [
                '頭:','上衣：', '下著','手：', '褲：', '鞋：',  
                '參考攻略',  '染色'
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

            console.log('--- Content Found ---');
            console.log(content);
            console.log('---------------------');
        } else {
            console.log('No posts found on the page.');
        }
    } catch (error) {
        console.error('Crawler error:', error);
    }
}

testCrawl();
