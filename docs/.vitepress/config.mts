import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'GitPrompt - 提示词协作库',
  description: '基于Git的开放式提示词管理与测试平台',
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '提示词库', link: '/prompts/' }
    ],
    
    sidebar: [
      {
        text: '提示词分类',
        items: [
          { text: '全部提示词', link: '/prompts/' },
          { text: '文案写作', link: '/prompts/文案写作' },
          { text: '代码助手', link: '/prompts/代码助手' },
          { text: '翻译优化', link: '/prompts/翻译优化' }
        ]
      }
    ],
    
    socialLinks: [
      { icon: 'github', link: 'https://github.com/yourusername/GitPrompt' }
    ],
    
    // 内置搜索 - 无需配置，开箱即用
    search: {
      provider: 'local'
    }
  }
})