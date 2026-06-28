import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { encodeHtmlWeak } from '@gitlens/utils/string.js';

export function handleUnsafeOverlayContent(content?: string) {
	if (content?.includes('\n')) {
		return unsafeHTML(encodeHtmlWeak(content).replace(/\n\n/g, '<hr>').replace(/\n/g, '<br>'));
	}

	return content;
}
