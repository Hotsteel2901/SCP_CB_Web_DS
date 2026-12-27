const test = require('node:test');
const assert = require('node:assert/strict');
global.THREE = require('../lib/three.min.js');
global.window = {};
require('../js/util.js');

test('batching preserves shared templates, positions, UVs and transformed normals', () => {
  const box = new THREE.BoxGeometry();
  const sphere = new THREE.SphereGeometry(2, 8, 6).toNonIndexed();
  const matrix = new THREE.Matrix4().makeRotationY(0.7)
    .scale(new THREE.Vector3(2, 1, 3)).setPosition(4, -2, 1);
  const original = box.clone();
  const reference = [box.toNonIndexed().applyMatrix4(matrix), sphere.clone().applyMatrix4(matrix), box.toNonIndexed()];
  const result = window.SCP.mergeGeos([{geo:box,matrix},{geo:sphere,matrix},{geo:box}]);
  for (const key of ['normal','position','uv']) {
    assert.deepEqual(box.attributes[key].array, original.attributes[key].array);
    assert.deepEqual([...result.attributes[key].array], reference.flatMap(g => [...g.attributes[key].array]));
  }
});
