import type { CommitFrequencyData, TreemapNode } from '../../../../plus/treemap/protocol.js';

const backslashRegex = /\\/g;

/**
 * Computes a forward-slash, repo-relative path for `nodePath` against `rootPath`.
 *
 * Handles roots that already end in a separator (containerized roots like `/`) and
 * guards against sibling-prefix collisions (e.g. `/repo-bak` vs `/repo`) by requiring a
 * separator after the root prefix before stripping.
 */
export function computeRelativePath(nodePath: string, rootPath: string | undefined): string {
	if (rootPath == null || rootPath.length === 0) return nodePath.replace(backslashRegex, '/');

	let rel = nodePath;
	if (rel === rootPath) {
		rel = '';
	} else {
		const rootEndsSep = rootPath.endsWith('/') || rootPath.endsWith('\\');
		if (rootEndsSep) {
			if (rel.startsWith(rootPath)) {
				rel = rel.slice(rootPath.length);
			}
		} else if (rel.startsWith(`${rootPath}/`) || rel.startsWith(`${rootPath}\\`)) {
			rel = rel.slice(rootPath.length + 1);
		}
	}
	return rel.replace(backslashRegex, '/');
}

/**
 * Converts an absolute or pre-resolved path to a forward-slash, repo-relative path matching the
 * chart's `TreemapNode.path` convention. Returns `undefined` when the path is not inside
 * `repoPath` — e.g. edits outside the active repo shouldn't paint on this tree.
 */
export function toRepoRelativePath(repoPath: string, filePath: string): string | undefined {
	const norm = filePath.replace(backslashRegex, '/');
	const rootNorm = repoPath.replace(backslashRegex, '/');
	if (norm === rootNorm) return '';
	if (norm.startsWith(`${rootNorm}/`)) return norm.slice(rootNorm.length + 1);
	return undefined;
}

/**
 * Counts files (leaves) at and below `node`. Walks the tree once — cheap enough for toolbar
 * rendering, no caching needed.
 */
export function countFiles(node: TreemapNode): number {
	if (node.type === 'file') return 1;

	const children = node.children;
	if (children == null || children.length === 0) return 0;

	let count = 0;
	for (const child of children) {
		count += countFiles(child);
	}
	return count;
}

/**
 * Resolves the unique-commit count for a scope (root, folder, or file) using the host-aggregated
 * `folderFrequencies` + `frequencies`. The root scope uses `totalCommits`; folder scopes look up
 * by their repo-relative path; file scopes fall back to `frequencies` (per-file counts).
 * Returns 0 when no key matches.
 */
export function lookupCommitCount(scope: TreemapNode, freq: CommitFrequencyData, root: TreemapNode): number {
	if (scope === root) return freq.totalCommits;

	const rel = computeRelativePath(scope.path, root.path);
	const map = scope.type === 'file' ? freq.frequencies : freq.folderFrequencies;
	return map[rel] ?? 0;
}
