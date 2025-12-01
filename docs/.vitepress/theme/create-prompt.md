# 创建新提示词

<form id="promptForm" class="prompt-form">
  <!-- 表单内容保持不变 -->
</form>

<script>
// 修改提交函数，直接创建 GitHub Issue
async function submitPrompt(data) {
  showStatus('提交中...', 'info');
  
  try {
    // 直接跳转到 GitHub Issue 创建页面
    const issueTitle = `[新提示词] ${data.name}`;
    const issueBody = generateIssueBody(data);
    
    const githubUrl = `https://gitee.com/YMeng-self/PromptCraft/issues/new?title=${encodeURIComponent(issueTitle)}&body=${encodeURIComponent(issueBody)}&labels=prompt-submission`;
    
    // 在新窗口打开
    window.open(githubUrl, '_blank');
    showStatus('已跳转到 GitHub Issue 页面，请填写完整信息并提交。', 'success');
    
  } catch (error) {
    showStatus('提交失败: ' + error.message, 'error');
  }
}

function generateIssueBody(data) {
  return `
## 提示词信息

**名称:** ${data.name}
**分类:** ${data.category}
**描述:** ${data.description}
**目标模型:** ${data.target_llm || '通用'}
**评分建议:** ${data.test_score || '未评分'}
**标签:** ${data.tags || '无'}
**备注:** ${data.notes || '无'}

## 提示词内容

\\\`\\\`\\\`
${data.content}
\\\`\\\`\\\`

## 审核要求
- [ ] 内容符合规范
- [ ] 描述清晰准确
- [ ] 分类正确
- [ ] 无敏感信息

---
*由 PromptCraft 系统自动生成*
  `.trim();
}
</script>