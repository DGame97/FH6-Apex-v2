/**
 * Workspace and text statistics pure utility functions
 */

export interface DocumentStats {
  words: number;
  characters: number;
  charactersWithoutSpaces: number;
  readingTimeMinutes: number;
}

export type CanvasBackground = 'plain' | 'dots' | 'grid' | 'ruled';
export type ThemeMode = 'light' | 'dark' | 'sepia';

export function calculateTextStats(text: string): DocumentStats {
  if (!text) {
    return {
      words: 0,
      characters: 0,
      charactersWithoutSpaces: 0,
      readingTimeMinutes: 0,
    };
  }

  const trimmed = text.trim();
  const words = trimmed.length === 0 ? 0 : trimmed.split(/\s+/).filter(Boolean).length;
  const characters = text.length;
  const charactersWithoutSpaces = text.replace(/\s/g, '').length;
  // Standard average reading speed: 200 words per minute
  const readingTimeMinutes = words === 0 ? 0 : Math.ceil(words / 200);

  return {
    words,
    characters,
    charactersWithoutSpaces,
    readingTimeMinutes,
  };
}

export function sanitizeFilename(title: string, defaultName = 'blank-canvas'): string {
  if (!title || !title.trim()) {
    return defaultName;
  }
  const cleaned = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);

  return cleaned || defaultName;
}

export function getTemplateContent(templateId: 'blank' | 'todo' | 'scratchpad' | 'ideas'): { title: string; content: string } {
  switch (templateId) {
    case 'todo':
      return {
        title: 'Daily Checklist',
        content: `[ ] Priority task 1\n[ ] Priority task 2\n[ ] Follow-up item\n[ ] Notes & thoughts`,
      };
    case 'scratchpad':
      return {
        title: 'Quick Scratchpad',
        content: `# Scratchpad\n\n- Quick note:\n- Thought of the moment:\n- Key takeaway:`,
      };
    case 'ideas':
      return {
        title: 'Idea Brainstorm',
        content: `Concept:\nObjective:\nKey Audience:\nNext Steps:`,
      };
    case 'blank':
    default:
      return {
        title: 'Untitled Canvas',
        content: '',
      };
  }
}
