"""Minimal glTF 2.0 binary writer and reader for skinned figures. Only needs numpy."""
import json, struct
import numpy as np

SIZES = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
TYPES = {5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}


def reduce_keys(v, tol):
    """Indices of the 30 fps frames that linear interpolation needs to stay within tol."""
    keep = {0, len(v) - 1}
    todo = [(0, len(v) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2:
            continue
        u = np.linspace(0, 1, b - a + 1)[1:-1, None]
        err = np.abs(v[a + 1:b] - (v[a] * (1 - u) + v[b] * u)).max(1)
        i = int(err.argmax())
        if err[i] > tol:
            k = a + 1 + i
            keep.add(k)
            todo += [(a, k), (k, b)]
    return sorted(keep)


def write(path, name, bones, meshes, jpg, anims, fps=30, tol_r=.0022, tol_t=.0008):
    """bones: [(name, parent index, world rest position)], all with identity rest rotation.
    anims: [dict(name, T, R, stride)] with T (frames, bones, 3) and R (frames, bones, 4, xyzw), both local."""
    blob = bytearray(); views = []; acc = []; keys = bytearray(); late = []

    def view(b, target=None):
        while len(blob) % 4:
            blob.append(0)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b), **({'target': target} if target else {})})
        blob.extend(b)
        return len(views) - 1

    def add(a, kind, norm=False, target=None, bounds=False):
        a = np.ascontiguousarray(a)
        ct = next(k for k, t in TYPES.items() if t == a.dtype)
        d = {'bufferView': view(a.tobytes(), target), 'componentType': ct, 'count': len(a), 'type': kind}
        if norm:
            d['normalized'] = True
        if bounds:
            f = a.reshape(len(a), -1)
            d['min'] = [float(x) for x in f.min(0)]; d['max'] = [float(x) for x in f.max(0)]
        acc.append(d)
        return len(acc) - 1

    def add_key(a, kind, bounds=False):
        """Animation data goes in one shared buffer view."""
        short = kind == 'VEC4'  # rotations as normalized shorts
        a = np.round(a * 32767).astype(np.int16) if short else np.ascontiguousarray(a, np.float32)
        d = {'bufferView': -1, 'byteOffset': len(keys), 'componentType': 5122 if short else 5126, 'count': len(a), 'type': kind, **({'normalized': True} if short else {})}; keys.extend(a.tobytes())
        if bounds:
            d['min'] = [float(a.min())]; d['max'] = [float(a.max())]
        acc.append(d); late.append(d)
        return len(acc) - 1

    nb = len(bones)
    rest = np.array([b[2] for b in bones], np.float32)
    par = [b[1] for b in bones]
    local = np.array([rest[i] - (rest[p] if p >= 0 else 0) for i, p in enumerate(par)], np.float32)
    nodes = []
    for i, (n, p, _) in enumerate(bones):
        d = {'name': n, 'translation': [round(float(x), 6) for x in local[i]]}
        kids = [j for j in range(nb) if par[j] == i]
        if kids:
            d['children'] = kids
        nodes.append(d)
    ibm = np.tile(np.eye(4, dtype=np.float32), (nb, 1, 1))
    ibm[:, 3, :3] = -rest  # column-major
    ibm_acc = add(ibm.reshape(nb, 16), 'MAT4')
    gm = []
    for m in meshes:
        gm.append({'name': m['name'], 'primitives': [{'attributes': {
            'POSITION': add(m['pos'].astype(np.float32), 'VEC3', target=34962, bounds=True),
            'NORMAL': add(m['nrm'].astype(np.float32), 'VEC3', target=34962),
            'TEXCOORD_0': add(np.clip(m['uv'] * 65535 + .5, 0, 65535).astype(np.uint16), 'VEC2', True, 34962),
            'COLOR_0': add(np.clip(m['col'] * 255 + .5, 0, 255).astype(np.uint8), 'VEC4', True, 34962),
            'JOINTS_0': add(m['joints'].astype(np.uint8), 'VEC4', target=34962),
            'WEIGHTS_0': add(m['weights'].astype(np.uint8), 'VEC4', True, 34962)},
            'indices': add(m['idx'].astype(np.uint16).ravel(), 'SCALAR', target=34963), 'material': 0}]})
        nodes.append({'name': m['name'], 'mesh': len(gm) - 1, 'skin': 0})
    ga = []
    for a in anims:
        T, R = a['T'].astype(np.float32), a['R'].astype(np.float32).copy()
        for f in range(1, len(R)):  # keep neighbours in the same hemisphere
            R[f][(R[f] * R[f - 1]).sum(1) < 0] *= -1
        n = len(T); ch = []; sm = []; tracks = []

        def track(bone, path_, v, tol, kind):
            k = reduce_keys(v, tol)
            if len(k) == 2 and np.abs(v[0] - v[-1]).max() <= tol:
                still = local[bone] if path_ == 'translation' else np.array([0, 0, 0, 1])
                if min(np.abs(v[0] - still).max(), np.abs(v[0] + still).max() if path_ == 'rotation' else 9) < tol:
                    return
            tracks.append([set(k), [(bone, path_, v, kind)]])
        for b in range(nb):
            track(b, 'rotation', R[:, b], tol_r * (.12 if a.get('stride') else 1), 'VEC4')  # feet must not slide
            track(b, 'translation', T[:, b], tol_t * (.3 if a.get('stride') else 1), 'VEC3')
        groups = []
        for k, tr in sorted(tracks, key=lambda x: -len(x[0])):  # share the instants when a few more keys cost less than another accessor
            size = lambda t: sum(8 if x[3] == 'VEC4' else 12 for x in t)
            cost = [(len(k | g[0]) - len(g[0])) * (size(g[1]) + 4) + (len(k | g[0]) - len(k)) * size(tr) for g in groups]
            j = int(np.argmin(cost)) if cost else -1
            if cost and cost[j] < 105 + 4 * len(k):
                groups[j][0] |= k; groups[j][1] += tr
            else:
                groups.append([set(k), list(tr)])
        for ks, tr in groups:
            k = sorted(ks); at = add_key(np.array(k, np.float32) / fps, 'SCALAR', True)
            for bone, path_, v, kind in tr:
                sm.append({'input': at, 'output': add_key(v[k], kind)}); ch.append({'sampler': len(sm) - 1, 'target': {'node': bone, 'path': path_}})
        g = {'name': a['name'], 'channels': ch, 'samplers': sm}
        if a.get('stride'):
            g['extras'] = {'stride': round(a['stride'], 4)}
        ga.append(g)
    if keys:
        i = view(bytes(keys))
        for d in late:
            d['bufferView'] = i
    img = view(jpg)
    roots = [i for i in range(nb) if par[i] < 0] + list(range(nb, len(nodes)))
    doc = {'asset': {'version': '2.0', 'generator': 'caudillos figuras'}, 'scene': 0, 'scenes': [{'name': name, 'nodes': roots}],
           'nodes': nodes, 'meshes': gm, 'skins': [{'name': name, 'joints': list(range(nb)), 'inverseBindMatrices': ibm_acc, 'skeleton': 0}],
           'materials': [{'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .85}}],
           'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
           'images': [{'mimeType': 'image/jpeg', 'bufferView': img}],
           'animations': ga, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
    if not ga:
        del doc['animations']
    j = json.dumps(doc, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    blob += b'\0' * (-len(blob) % 4)
    doc_len = 12 + 8 + len(j) + 8 + len(blob)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, doc_len) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + blob)
    return doc_len


def read(path):
    """Returns (json, accessor reader, bytes of buffer view)."""
    b = open(path, 'rb').read()
    magic, ver, total = struct.unpack('<III', b[:12])
    assert magic == 0x46546C67 and ver == 2 and total == len(b), 'not a GLB'
    n = struct.unpack('<I', b[12:16])[0]
    doc = json.loads(b[20:20 + n]); data = b[28 + n:]

    def raw(i):
        v = doc['bufferViews'][i]; o = v.get('byteOffset', 0)
        return data[o:o + v['byteLength']]

    def get(i):
        a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]; t = TYPES[a['componentType']]; w = SIZES[a['type']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride')
        if st and st != w * t().nbytes:
            r = np.stack([np.frombuffer(data, t, w, o + k * st) for k in range(a['count'])])
        else:
            r = np.frombuffer(data, t, a['count'] * w, o).reshape(a['count'], w)
        if a.get('normalized'):
            r = r.astype(np.float32) / np.iinfo(t).max
        return r[:, 0] if w == 1 else r
    return doc, get, raw


# ---------------------------------------------------------------- playback, as a renderer would do it
def qmat(q):
    x, y, z, w = np.moveaxis(q, -1, 0)
    return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
                     2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(q.shape[:-1] + (3, 3))


class Figure:
    def __init__(self, path):
        self.doc, self.get, self.raw = read(path)
        d = self.doc; sk = d['skins'][0]; self.joints = sk['joints']; self.ibm = self.get(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
        self.names = [d['nodes'][j]['name'] for j in self.joints]
        self.parent = {c: i for i, n in enumerate(d['nodes']) for c in n.get('children', [])}
        self.meshes = []
        for m in d['meshes']:
            p = m['primitives'][0]; a = {k: self.get(v) for k, v in p['attributes'].items()}
            a['idx'] = self.get(p['indices']).astype(np.int32).reshape(-1, 3); a['name'] = m['name']; self.meshes.append(a)
        self.clips = {}
        for a in d.get('animations', []):
            tr = [(c['target']['node'], c['target']['path'], self.get(a['samplers'][c['sampler']]['input']), self.get(a['samplers'][c['sampler']]['output'])) for c in a['channels']]
            self.clips[a['name']] = dict(tracks=tr, length=max(float(t[2][-1]) for t in tr), stride=a.get('extras', {}).get('stride'))

    def pose(self, clip, t):
        """World matrices of the joints at time t."""
        n = self.doc['nodes']; T = {}; R = {}
        for node, path, k, v in (self.clips[clip]['tracks'] if clip else []):
            i = int(np.clip(np.searchsorted(k, t, 'right') - 1, 0, len(k) - 2)); u = np.clip((t - k[i]) / (k[i + 1] - k[i]), 0, 1); x = v[i] * (1 - u) + v[i + 1] * u
            if path == 'rotation':
                R[node] = x / np.linalg.norm(x)
            else:
                T[node] = x
        W = {}

        def world(i):
            if i not in W:
                M = np.eye(4); M[:3, 3] = T.get(i, n[i].get('translation', (0, 0, 0))); M[:3, :3] = qmat(np.asarray(R.get(i, n[i].get('rotation', (0, 0, 0, 1))), float))
                W[i] = world(self.parent[i]) @ M if i in self.parent else M
            return W[i]
        return np.stack([world(j) for j in self.joints])

    def skin(self, mesh, W):
        m = self.meshes[mesh]; P = W @ self.ibm
        M = (P[m['JOINTS_0']] * m['WEIGHTS_0'][..., None, None]).sum(1); M /= m['WEIGHTS_0'].sum(1)[:, None, None]
        v = np.einsum('nij,nj->ni', M[:, :3, :3], m['POSITION']) + M[:, :3, 3]; nn = np.einsum('nij,nj->ni', M[:, :3, :3], m['NORMAL'])
        return v, nn / np.linalg.norm(nn, axis=1, keepdims=True)
