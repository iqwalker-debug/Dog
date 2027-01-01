# python3 bark.py trees.glb... : faces of each tree mesh whose three corners share one u (the bark is then drawn as level bands)
import sys, json, struct, numpy as np
for f in sys.argv[1:]:
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); d = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: 'f4', 5123: 'u2', 5125: 'u4', 5121: 'u1', 5122: 'i2', 5120: 'i1'}[a['componentType']]; w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride') or w * np.dtype(t).itemsize
        return np.stack([np.frombuffer(d, t, w, o + k * s) for k in range(a['count'])])
    print(f)
    for m in j['meshes']:
        for p in m['primitives']:
            if 'TEXCOORD_0' not in p['attributes']: continue
            u = acc(p['attributes']['TEXCOORD_0'])[:, 0].astype(float); i = acc(p['indices']).reshape(-1, 3); q = u[i]
            print(' ', m['name'], j['materials'][p['material']]['name'] if 'material' in p else '', len(i), 'faces, level:', int((np.ptp(q, 1) < 1e-6).sum()))
