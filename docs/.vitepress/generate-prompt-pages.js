import fs from 'fs'
import path from 'path'
import yaml from 'js-yaml'
import { fileURLToPath } from 'url'

// ES Module 中获取 __dirname 的等效方式
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 增强的Front Matter解析函数
function parseFrontMatter(content) {
  // 更健壮的正则，处理各种边界情况
  const match = content.match(/^---\s*\n([\s\S]*?)\n---\s*\n?\s*([\s\S]*)$/)
  if (match) {
    try {
      const frontMatter = yaml.load(match[1])
      const promptContent = match[2].trim()
      return { frontMatter, promptContent }
    } catch (error) {
      console.error(`❌ YAML解析错误:`, error.message)
      return null
    }
  }
  return null
}

// 分步解析（备用方案）
function parseFrontMatterSafe(content) {
  const lines = content.split('\n')
  
  // 查找第一个 ---
  const startIndex = lines.findIndex(line => line.trim() === '---')
  if (startIndex === -1) return null
  
  // 查找第二个 ---
  let endIndex = -1
  for (let i = startIndex + 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') {
      endIndex = i
      break
    }
  }
  
  if (endIndex === -1) return null
  
  // 提取Front Matter内容
  const frontMatterLines = lines.slice(startIndex + 1, endIndex)
  const contentLines = lines.slice(endIndex + 1)
  
  try {
    const frontMatter = yaml.load(frontMatterLines.join('\n'))
    const promptContent = contentLines.join('\n').trim()
    
    return { frontMatter, promptContent }
  } catch (error) {
    console.error(`❌ YAML解析错误:`, error.message)
    return null
  }
}

// 带容错的混合解析
function robustFrontMatterParser(content, fileName) {
  // 尝试多种解析方式
  const parsers = [parseFrontMatter, parseFrontMatterSafe]
  
  for (const parser of parsers) {
    const result = parser(content)
    if (result) return result
  }
  
  // 如果都失败，尝试宽松解析
  console.log(`⚠️ 标准解析失败，尝试宽松解析: ${fileName}`)
  return lenientParser(content, fileName)
}

function lenientParser(content, fileName) {
  // 宽松解析：查找任何YAML格式的内容
  const yamlMatch = content.match(/^([\s-]*\w+:\s*.+?\n)+---?\s*\n([\s\S]*)$/m)
  if (yamlMatch) {
    try {
      const frontMatter = yaml.load(yamlMatch[1])
      const promptContent = yamlMatch[2].trim()
      return { frontMatter, promptContent }
    } catch (error) {
      console.log('宽松解析也失败，使用纯内容')
    }
  }
  
  // 最后手段：整个文件作为内容
  console.log(`📝 使用文件名作为默认名称: ${fileName}`)
  return {
    frontMatter: {
      name: fileName.replace('.md', ''),
      status: 'unknown',
      created: new Date().toISOString().split('T')[0],
      description: '自动生成的提示词'
    },
    promptContent: content.trim()
  }
}

// 读取原始提示词文件
function generatePromptPages() {
  const promptsDir = path.join(__dirname, '../../prompts')
  const outputDir = path.join(__dirname, '../prompts')
  
  // 确保输出目录存在
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true })
  }
  
  let allPrompts = []
  let parseErrors = []
  
  // 遍历所有分类目录
  const categories = fs.readdirSync(promptsDir)
  
  categories.forEach(category => {
    const categoryPath = path.join(promptsDir, category)
    if (!fs.statSync(categoryPath).isDirectory()) return
    
    const promptFiles = fs.readdirSync(categoryPath).filter(f => f.endsWith('.md'))
    
    console.log(`\n📁 处理分类: ${category} (${promptFiles.length}个文件)`)
    
    const categoryPrompts = promptFiles.map(file => {
      const filePath = path.join(categoryPath, file)
      
      try {
        const content = fs.readFileSync(filePath, 'utf8')
        console.log(`\n📄 解析文件: ${file}`)
        
        // 使用增强的解析器
        const result = robustFrontMatterParser(content, file)
        if (!result) {
          parseErrors.push({ file: filePath, reason: 'Front Matter格式错误' })
          return null
        }
        
        const { frontMatter, promptContent } = result
        
        // 验证必要字段
        if (!frontMatter.name) {
          console.warn(`⚠️  文件 ${file} 缺少name字段，使用文件名作为名称`)
          frontMatter.name = path.basename(file, '.md')
        }
        
        // 确保有必要的默认字段
        if (!frontMatter.status) frontMatter.status = 'draft'
        if (!frontMatter.created) frontMatter.created = new Date().toISOString().split('T')[0]
        
        return {
          ...frontMatter,
          category,
          fileName: file.replace('.md', ''),
          content: promptContent
        }
        
      } catch (error) {
        console.error(`❌ 读取文件 ${filePath} 失败:`, error)
        parseErrors.push({ file: filePath, reason: error.message })
        return null
      }
    }).filter(Boolean)
    
    allPrompts.push(...categoryPrompts)
    
    // 生成分类页面
    const categoryPage = `# ${category}

| 提示词名称 | 描述 | 状态 | 评分 | 最后更新 |
|-----------|------|------|------|----------|
${categoryPrompts.map(prompt => 
  `| [${prompt.name}](${prompt.fileName}.html) | ${prompt.description || '-'} | ${prompt.status} | ${prompt.test_score || '-'} | ${prompt.created} |`
).join('\n')}
`
    fs.writeFileSync(path.join(outputDir, `${category}.md`), categoryPage)
    
    // 为每个提示词生成详情页
    categoryPrompts.forEach(prompt => {
      const detailPage = `# ${prompt.name}

**分类:** ${prompt.category}  
**状态:** ${prompt.status}  
**评分:** ${prompt.test_score || '未测试'}  
**创建日期:** ${prompt.created}  
**目标模型:** ${prompt.target_llm || '通用'}

## 提示词内容

\\\`\\\`\\\`
${prompt.content.trim()}
\\\`\\\`\\\`

## 元数据

\\\`\\\`\\\`yaml
${Object.entries(prompt)
  .filter(([key]) => !['content', 'fileName'].includes(key))
  .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
  .join('\n')}
\\\`\\\`\\\`

---

[返回分类列表](../${category}.md) | [返回首页](../../)
`
      fs.writeFileSync(path.join(outputDir, `${prompt.fileName}.md`), detailPage)
    })
  })
  
  // 生成总览页面
  const overviewPage = `# 全部提示词

## 统计信息

- **总提示词数:** ${allPrompts.length}
- **已测试:** ${allPrompts.filter(p => p.status === 'tested').length}
- **平均评分:** ${(allPrompts.filter(p => p.test_score).reduce((sum, p) => sum + p.test_score, 0) / allPrompts.filter(p => p.test_score).length || 0).toFixed(1)}

## 按分类浏览

${categories.map(cat => `- [${cat}](${cat}.md) (${allPrompts.filter(p => p.category === cat).length}个)`).join('\n')}

## 最新提示词

${allPrompts
  .sort((a, b) => new Date(b.created) - new Date(a.created))
  .slice(0, 10)
  .map(prompt => 
  `- [${prompt.name}](${prompt.category}/${prompt.fileName}.md) - ${prompt.test_score ? `⭐ ${prompt.test_score}` : '待测试'}`
).join('\n')}

## 高分推荐

${allPrompts
  .filter(p => p.test_score && p.test_score >= 4.0)
  .sort((a, b) => b.test_score - a.test_score)
  .slice(0, 5)
  .map(prompt => 
  `- [${prompt.name}](${prompt.category}/${prompt.fileName}.md) - ⭐ ${prompt.test_score}`
).join('\n')}
`
  fs.writeFileSync(path.join(outputDir, 'index.md'), overviewPage)
  
  // 输出解析报告
  if (parseErrors.length > 0) {
    console.log('\n❌ 解析错误报告:')
    parseErrors.forEach(error => {
      console.log(`  - ${error.file}: ${error.reason}`)
    })
  }
  
  console.log(`\n✅ 生成完成！成功处理 ${allPrompts.length} 个提示词，${parseErrors.length} 个错误`)
  console.log(`📁 输出目录: ${outputDir}`)
}

generatePromptPages()