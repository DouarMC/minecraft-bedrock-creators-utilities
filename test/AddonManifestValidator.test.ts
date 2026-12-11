import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
    isPackageJsonWithDependencies,
    isScriptApiBehaviorPackManifest
} from '../src/services/projects/AddonManifestValidator';

describe('AddonManifestValidator', () => {
    it('accepts a behavior manifest with modules and supported dependencies', () => {
        const manifest: unknown = {
            modules: [{ type: 'data' }, { type: 'script' }],
            dependencies: [
                { uuid: 'resource-pack-id', version: [1, 0, 0] },
                { module_name: '@minecraft/server', version: '1.0.0' }
            ]
        };

        assert.equal(isScriptApiBehaviorPackManifest(manifest), true);
    });

    it('accepts manifests without optional modules or dependencies', () => {
        assert.equal(isScriptApiBehaviorPackManifest({}), true);
    });

    it('rejects malformed module and dependency collections', () => {
        assert.equal(isScriptApiBehaviorPackManifest({ modules: {} }), false);
        assert.equal(isScriptApiBehaviorPackManifest({ modules: [{ type: 1 }] }), false);
        assert.equal(isScriptApiBehaviorPackManifest({ dependencies: [{ module_name: 'x', version: 1 }] }), false);
        assert.equal(isScriptApiBehaviorPackManifest({ dependencies: [{ uuid: 'x', version: [1, -1, 0] }] }), false);
    });

    it('accepts only package dependency objects with string versions', () => {
        assert.equal(isPackageJsonWithDependencies({ dependencies: { '@minecraft/server': '^1.0.0' } }), true);
        assert.equal(isPackageJsonWithDependencies({ dependencies: { '@minecraft/server': 1 } }), false);
        assert.equal(isPackageJsonWithDependencies({ dependencies: { '@minecraft/server': '' } }), false);
        assert.equal(isPackageJsonWithDependencies({ dependencies: [] }), false);
    });
});
