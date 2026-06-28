import * as assert from 'assert';
import type { CommitFrequencyData, TreemapNode } from '../../../../../plus/treemap/protocol.js';
import { computeRelativePath, countFiles, lookupCommitCount, toRepoRelativePath } from '../treemapNode.js';

function file(path: string): TreemapNode {
	return { name: path.split('/').pop() ?? path, path: path, size: 10, type: 'file' };
}

function folder(path: string, children?: TreemapNode[]): TreemapNode {
	return { name: path.split('/').pop() ?? path, path: path, size: 0, type: 'folder', children: children };
}

suite('treemapNode utils', () => {
	suite('computeRelativePath', () => {
		test('returns normalized path when rootPath is undefined', () => {
			assert.strictEqual(computeRelativePath('/repo/src/foo.ts', undefined), '/repo/src/foo.ts');
		});

		test('returns normalized path when rootPath is empty', () => {
			assert.strictEqual(computeRelativePath('src\\foo.ts', ''), 'src/foo.ts');
		});

		test('returns empty string when nodePath equals rootPath', () => {
			assert.strictEqual(computeRelativePath('/repo', '/repo'), '');
		});

		test('strips root prefix with forward-slash separator', () => {
			assert.strictEqual(computeRelativePath('/repo/src/foo.ts', '/repo'), 'src/foo.ts');
		});

		test('strips root prefix with backslash separator and normalizes', () => {
			assert.strictEqual(computeRelativePath('C:\\repo\\src\\foo.ts', 'C:\\repo'), 'src/foo.ts');
		});

		test('handles containerized root ending with forward slash', () => {
			assert.strictEqual(computeRelativePath('/src/foo.ts', '/'), 'src/foo.ts');
		});

		test('handles containerized root ending with backslash', () => {
			assert.strictEqual(computeRelativePath('C:\\src\\foo.ts', 'C:\\'), 'src/foo.ts');
		});

		test('does NOT strip sibling prefix collision', () => {
			assert.strictEqual(computeRelativePath('/repo-bak/x.ts', '/repo'), '/repo-bak/x.ts');
		});

		test('returns normalized path when not under root', () => {
			assert.strictEqual(computeRelativePath('/other/x.ts', '/repo'), '/other/x.ts');
		});
	});

	suite('toRepoRelativePath', () => {
		test('returns empty string when filePath equals repoPath', () => {
			assert.strictEqual(toRepoRelativePath('/repo', '/repo'), '');
		});

		test('returns relative path for child file', () => {
			assert.strictEqual(toRepoRelativePath('/repo', '/repo/src/x.ts'), 'src/x.ts');
		});

		test('normalizes backslashes in filePath', () => {
			assert.strictEqual(toRepoRelativePath('/repo', '/repo\\src\\x.ts'), 'src/x.ts');
		});

		test('returns undefined for file outside repo', () => {
			assert.strictEqual(toRepoRelativePath('/repo', '/other/x.ts'), undefined);
		});

		test('returns undefined for sibling prefix collision', () => {
			assert.strictEqual(toRepoRelativePath('/repo', '/repo-bak/x.ts'), undefined);
		});
	});

	suite('countFiles', () => {
		test('returns 1 for a single file node', () => {
			assert.strictEqual(countFiles(file('x.ts')), 1);
		});

		test('returns 0 for an empty folder', () => {
			assert.strictEqual(countFiles(folder('src', [])), 0);
		});

		test('returns 0 for a folder with no children property', () => {
			assert.strictEqual(countFiles({ name: 'src', path: 'src', size: 0, type: 'folder' }), 0);
		});

		test('counts files in a nested tree', () => {
			const tree = folder('root', [file('a.ts'), folder('sub', [file('b.ts'), file('c.ts')])]);
			assert.strictEqual(countFiles(tree), 3);
		});

		test('counts deeply nested files', () => {
			const tree = folder('root', [folder('a', [folder('b', [folder('c', [file('deep.ts')])])])]);
			assert.strictEqual(countFiles(tree), 1);
		});
	});

	suite('lookupCommitCount', () => {
		const freq: CommitFrequencyData = {
			frequencies: { 'src/x.ts': 5, 'src/y.ts': 3 },
			folderFrequencies: { src: 7, '': 10 },
			maxFrequency: 5,
			totalCommits: 10,
		};

		test('returns totalCommits when scope is the root', () => {
			const root = folder('/repo', []);
			assert.strictEqual(lookupCommitCount(root, freq, root), 10);
		});

		test('returns per-file frequency for file scope', () => {
			const root = folder('/repo', []);
			const f = file('/repo/src/x.ts');
			assert.strictEqual(lookupCommitCount(f, freq, root), 5);
		});

		test('returns per-folder frequency for folder scope', () => {
			const root = folder('/repo', []);
			const sub = folder('/repo/src', []);
			assert.strictEqual(lookupCommitCount(sub, freq, root), 7);
		});

		test('returns 0 for missing key', () => {
			const root = folder('/repo', []);
			const f = file('/repo/unknown.ts');
			assert.strictEqual(lookupCommitCount(f, freq, root), 0);
		});
	});
});
