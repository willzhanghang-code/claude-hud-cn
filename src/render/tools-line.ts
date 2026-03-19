import type { RenderContext } from '../types.js';
import { yellow, green, cyan, dim } from './colors.js';

const TOOL_CN_NAMES: Record<string, string> = {
  Bash: '命令行',
  Read: '读取',
  Write: '写入',
  Edit: '编辑',
  Grep: '搜索',
  Glob: '查找',
  Agent: '子任务',
  AskUserQuestion: '询问',
  WebFetch: '网页',
  WebSearch: '搜索',
  NotebookEdit: '笔记本',
  TodoWrite: '任务',
  TaskCreate: '创建任务',
  TaskUpdate: '更新任务',
};

function toolDisplayName(name: string): string {
  const cn = TOOL_CN_NAMES[name];
  return cn ? `${name}(${cn})` : name;
}

export function renderToolsLine(ctx: RenderContext): string | null {
  const { tools } = ctx.transcript;

  if (tools.length === 0) {
    return null;
  }

  const parts: string[] = [];

  const runningTools = tools.filter((t) => t.status === 'running');
  const completedTools = tools.filter((t) => t.status === 'completed' || t.status === 'error');

  for (const tool of runningTools.slice(-2)) {
    const target = tool.target ? truncatePath(tool.target) : '';
    parts.push(`${yellow('◐')} ${cyan(toolDisplayName(tool.name))}${target ? dim(`: ${target}`) : ''}`);
  }

  const toolCounts = new Map<string, number>();
  for (const tool of completedTools) {
    const count = toolCounts.get(tool.name) ?? 0;
    toolCounts.set(tool.name, count + 1);
  }

  const sortedTools = Array.from(toolCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  for (const [name, count] of sortedTools) {
    parts.push(`${green('✓')} ${toolDisplayName(name)} ${dim(`×${count}`)}`);
  }

  if (parts.length === 0) {
    return null;
  }

  return parts.join(' | ');
}

function truncatePath(path: string, maxLen: number = 20): string {
  // Normalize Windows backslashes to forward slashes for consistent display
  const normalizedPath = path.replace(/\\/g, '/');

  if (normalizedPath.length <= maxLen) return normalizedPath;

  // Split by forward slash (already normalized)
  const parts = normalizedPath.split('/');
  const filename = parts.pop() || normalizedPath;

  if (filename.length >= maxLen) {
    return filename.slice(0, maxLen - 3) + '...';
  }

  return '.../' + filename;
}
