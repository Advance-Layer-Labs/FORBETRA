import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './markdown';

describe('renderMarkdown', () => {
	it('renders bold, bullets and underscore italics from a weekly insight', () => {
		const html = renderMarkdown(
			'**What you showed:** steady effort\n- one\n- two\n\n_Next week:_ pick one conversation'
		);
		expect(html).toContain('<strong>What you showed:</strong>');
		expect(html).toContain('<li class="ul-item">one</li>');
		expect(html).toContain('<em>Next week:</em> pick one conversation');
		expect(html).not.toMatch(/\*\*|(^|\s)_/);
	});

	it('leaves snake_case words alone', () => {
		expect(renderMarkdown('see effort_score and performance_score')).toContain(
			'effort_score and performance_score'
		);
	});

	it('escapes HTML in the source text', () => {
		expect(renderMarkdown('<script>alert(1)</script>')).not.toContain('<script>');
	});
});
