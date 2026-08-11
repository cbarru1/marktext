import { describe, expect, it } from 'vitest';
import { MarkdownToState } from '../../state/markdownToState';
import ExportMarkdown from '../../state/stateToMarkdown';

describe('current Markdown correctness review - fenced code fidelity (delete this directory when fixed)', () => {
    it('does not corrupt a tilde-fenced block whose info string contains backticks', () => {
        const input = '~~~js title=`example`\nconst value = 1\n~~~\n';
        const parser = new MarkdownToState();
        const exporter = new ExportMarkdown({ listIndentation: 1 });
        const originalState = parser.generate(input);

        const savedMarkdown = exporter.generate(originalState);
        const reopenedState = parser.generate(savedMarkdown);

        expect(reopenedState).toEqual(originalState);
        expect(reopenedState).toHaveLength(1);
        expect(reopenedState[0].name).toBe('code-block');
    });
});
