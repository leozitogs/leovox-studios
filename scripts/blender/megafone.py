# Megafone da cena final (Contato e Footer), modelado por script.
#
# Uso, na raiz do projeto:
#   blender -b --factory-startup -P scripts/blender/megafone.py -- public/models/megafone.glb
#
# Unidade: 1 = 100 px da arte de referencia (735 x 413). O eixo da corneta
# aponta pra -Y no Blender, que vira +Z no glTF (pra quem olha); pra cima e
# +Z no Blender, +Y no glTF. `t` e a profundidade a partir da boca.
#
# A cor nao sai daqui: o nome do material diz ao shader (src/canvas) o que
# fazer: papel (creme com sombra em halftone), miolo (o interior da corneta),
# tinta (preto chapado), creme (placa sem sombra), emblema e sticker-<nome>.

import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

SAIDA = sys.argv[sys.argv.index("--") + 1]
SEGMENTOS = 72

bpy.ops.wm.read_factory_settings(use_empty=True)
raiz = bpy.data.objects.new("megafone", None)
bpy.context.scene.collection.objects.link(raiz)


def material(nome):
    return bpy.data.materials.get(nome) or bpy.data.materials.new(nome)


def objeto(nome, bm, mat, liso=True):
    malha = bpy.data.meshes.new(nome)
    bm.to_mesh(malha)
    bm.free()
    malha.materials.append(material(mat))
    for face in malha.polygons:
        face.use_smooth = liso
    obj = bpy.data.objects.new(nome, malha)
    obj.parent = raiz
    bpy.context.scene.collection.objects.link(obj)
    return obj


def ponto(t, r, ang):
    """Profundidade, raio e angulo viram ponto (angulo 0 = direita, 90 = cima)."""
    return Vector((r * math.cos(ang), t, r * math.sin(ang)))


def torno(nome, perfil, mat, para_dentro=False, segmentos=SEGMENTOS, liso=True):
    """Superficie de revolucao em torno do eixo da corneta."""
    bm = bmesh.new()
    aneis = [
        [bm.verts.new(ponto(t, r, 2 * math.pi * i / segmentos)) for i in range(segmentos)]
        for t, r in perfil
    ]
    for a, b in zip(aneis, aneis[1:]):
        for i in range(segmentos):
            j = (i + 1) % segmentos
            quad = (a[i], a[j], b[j], b[i])
            bm.faces.new(quad if para_dentro else tuple(reversed(quad)))
    return objeto(nome, bm, mat, liso)


def suave(chaves, passos=7):
    """Catmull-Rom sobre as chaves do perfil: a curva da corneta sem quinas."""
    pts = [Vector(p) for p in chaves]
    pts = [pts[0] * 2 - pts[1], *pts, pts[-1] * 2 - pts[-2]]
    saida = []
    for p0, p1, p2, p3 in zip(pts, pts[1:], pts[2:], pts[3:]):
        for k in range(passos):
            s = k / passos
            saida.append(
                0.5
                * (
                    2 * p1
                    + (p2 - p0) * s
                    + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s**2
                    + (3 * p1 - p0 - 3 * p2 + p3) * s**3
                )
            )
    saida.append(pts[-2])
    return [(p.x, p.y) for p in saida]


def disco(nome, t, r, mat, uv=False, segmentos=SEGMENTOS, ini=0.0, fim=2 * math.pi, r0=0.0):
    """Disco, anel ou fatia virados pra boca."""
    bm = bmesh.new()
    camada = bm.loops.layers.uv.new("UVMap") if uv else None
    cheio = fim - ini >= 2 * math.pi - 1e-6
    n = segmentos if cheio else max(4, int(segmentos * (fim - ini) / (2 * math.pi)))
    for i in range(n):
        a0 = ini + (fim - ini) * i / n
        a1 = ini + (fim - ini) * (i + 1) / n
        cantos = [(r, a0), (r, a1)]
        cantos += [(r0, a1), (r0, a0)] if r0 > 0 else [(0, 0)]
        face = bm.faces.new([bm.verts.new(ponto(t, raio, a)) for raio, a in cantos])
        if camada:
            for laco in face.loops:
                laco[camada].uv = (0.5 + laco.vert.co.x / (2 * r), 0.5 + laco.vert.co.z / (2 * r))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    return objeto(nome, bm, mat, liso=False)


def caixa(nome, centro, tamanho, mat, rot=(0, 0, 0), chanfro=0.06, afina=1.0):
    """Caixa chanfrada; `afina` encolhe a ponta de baixo."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = afina if v.co.z < 0 else 1
        v.co = Vector((v.co.x * tamanho[0] * k, v.co.y * tamanho[1] * k, v.co.z * tamanho[2]))
    if chanfro:
        bmesh.ops.bevel(
            bm, geom=bm.edges[:], offset=chanfro, segments=2, profile=0.6, affect="EDGES"
        )
    giro = Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y")
    giro = giro @ Matrix.Rotation(rot[0], 4, "X")
    bm.transform(Matrix.Translation(centro) @ giro)
    bm.normal_update()
    return objeto(nome, bm, mat, liso=False)


def tubo(nome, de, ate, r0, r1, mat, segmentos=10):
    """Tronco de cone entre dois pontos, com tampas."""
    de, ate = Vector(de), Vector(ate)
    eixo = ate - de
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, segments=segmentos, radius1=r0, radius2=r1, depth=eixo.length
    )
    bm.transform(
        Matrix.Translation((de + ate) / 2) @ eixo.to_track_quat("Z", "Y").to_matrix().to_4x4()
    )
    return objeto(nome, bm, mat)


# ---------- A corneta ----------

MIOLO = suave([(0.02, 1.47), (0.14, 1.40), (0.32, 1.24), (0.5, 1.0), (0.66, 0.72)])
CAMPANA = suave([(0.61, 1.08), (0.74, 0.95), (0.95, 0.79), (1.3, 0.56), (1.62, 0.42), (1.9, 0.375)])


def raio_campana(t):
    for (t0, r0), (t1, r1) in zip(CAMPANA, CAMPANA[1:]):
        if t0 <= t <= t1:
            return r0 + (r1 - r0) * (t - t0) / (t1 - t0)
    return CAMPANA[-1][1]


torno("miolo", MIOLO, "miolo", para_dentro=True)
# a borda: um anel gordo de tinta, a linha mais grossa do desenho
torno(
    "borda",
    [(0.04, 1.45), (-0.05, 1.49), (-0.06, 1.57), (0.02, 1.61), (0.09, 1.61), (0.14, 1.5)],
    "tinta",
)
torno("faixa", [(0.12, 1.56), (0.34, 1.42), (0.57, 1.16)], "papel")
torno("friso", [(0.55, 1.17), (0.56, 1.20), (0.63, 1.12), (0.64, 1.04)], "tinta")
torno("campana", CAMPANA, "papel")

# ---------- O motor, no fundo do miolo ----------

disco("poco", 0.655, 0.745, "tinta")
# a luz que entra no poco em fatia, como na arte
disco("fatia", 0.645, 0.735, "creme", ini=math.radians(-62), fim=math.radians(8), r0=0.02)
torno("cubo", [(0.64, 0.40), (0.50, 0.345), (0.44, 0.335)], "tinta")
disco("cubo-face", 0.44, 0.335, "tinta")
disco("emblema", 0.43, 0.285, "emblema", uv=True)

# ---------- O pescoco e a carcaca ----------

torno("gola-1", [(1.87, 0.375), (1.87, 0.42), (1.93, 0.42), (1.93, 0.38)], "tinta")
torno("gola-papel", [(1.92, 0.40), (2.04, 0.41)], "papel")
torno("gola-2", [(2.03, 0.40), (2.03, 0.50), (2.15, 0.53), (2.15, 0.40)], "tinta")
torno("gola-creme", [(2.14, 0.475), (2.18, 0.48)], "creme")
torno(
    "carcaca",
    [(2.17, 0.40), (2.17, 0.60), (2.32, 0.74), (3.2, 0.74), (3.5, 0.58), (3.5, 0.0)],
    "tinta",
    segmentos=8,
    liso=False,
)
caixa("carcaca-topo", (0.1, 2.75, 0.74), (0.7, 0.8, 0.26), "tinta", chanfro=0.08)

# ---------- O punho e o antebraco ----------
# O braco sobe por tras da faixa preta e segura o megafone por baixo.
# `alfa` e o lado do braco em graus: 0 olha pra boca, 90 pra direita.
# Quem ve a cena esta em torno de 54.

BRACO_T = 2.62
OLHAR = 54


def centro_braco(z):
    """O braco desce inclinado: na arte ele e mais em pe que a corneta."""
    return 0.10 + 0.20 * (-z - 0.6)


def raio_braco(z):
    return 0.50 + 0.05 * max(0.0, -z - 1.0)


def no_braco(z, alfa, folga=0.0):
    r = raio_braco(z) + folga
    return Vector((centro_braco(z) + r * math.sin(alfa), BRACO_T - r * math.cos(alfa), z))


caixa("punho", (0.1, BRACO_T, -0.82), (0.86, 0.92, 0.62), "tinta", chanfro=0.14)
for i, z in enumerate((-0.62, -0.80, -0.98)):
    caixa(f"dedo-{i}", (0.06, BRACO_T - 0.44, z), (0.74, 0.22, 0.17), "tinta", chanfro=0.06)
tubo(
    "antebraco",
    (centro_braco(-1.0), BRACO_T, -1.0),
    (centro_braco(-6.2), BRACO_T, -6.2),
    0.5,
    0.76,
    "tinta",
    24,
)


def chapa(nome, linhas, alfa, mat="creme", folga=0.02, colunas=5):
    """Recorte curvado sobre o braco. linhas = (z, esquerda, direita)."""
    bm = bmesh.new()
    base = math.radians(alfa)
    aneis = []
    for z, esq, dire in linhas:
        arcos = [(esq + (dire - esq) * k / colunas) / raio_braco(z) for k in range(colunas + 1)]
        aneis.append([bm.verts.new(no_braco(z, base + arco, folga)) for arco in arcos])
    for a, b in zip(aneis, aneis[1:]):
        for k in range(colunas):
            bm.faces.new((b[k], b[k + 1], a[k + 1], a[k]))
    bm.normal_update()
    return objeto(nome, bm, mat, liso=False)


# as talas de papel na beira esquerda, com o encaixe em U da arte
BEIRA = OLHAR - 62
chapa("tala-dente-a", [(-1.02, -0.13, -0.05), (-1.16, -0.13, -0.05)], BEIRA)
chapa("tala-dente-b", [(-0.98, 0.05, 0.15), (-1.16, 0.05, 0.14)], BEIRA)
chapa("tala-1", [(-1.15, -0.13, 0.14), (-1.4, -0.12, 0.13), (-1.66, -0.12, 0.12)], BEIRA)
chapa("tala-2", [(-1.76, -0.12, 0.12), (-2.3, -0.12, 0.13), (-2.9, -0.12, 0.14)], BEIRA)
# o brilho em raio nas costas da mao e o punho da luva
chapa("brilho-a", [(-0.60, 0.02, 0.15), (-0.80, -0.03, 0.10)], OLHAR - 8, folga=0.16)
chapa(
    "brilho-b",
    [(-0.80, -0.11, 0.10), (-0.86, -0.10, 0.07), (-1.12, -0.12, -0.10)],
    OLHAR - 8,
    folga=0.16,
)
chapa("luva", [(-1.22, -0.16, 0.24), (-1.42, -0.20, 0.22)], OLHAR - 4)

# a costura pontilhada que desce pelo braco
bm = bmesh.new()
for i in range(96):
    z = -0.95 - i * 0.052
    for fila in (0, 1):
        alfa = math.radians(OLHAR + 22) + fila * 0.062 / raio_braco(z)
        c = no_braco(z - fila * 0.026, alfa, 0.017)
        lado = Vector((math.cos(alfa), math.sin(alfa), 0))
        bolinha = []
        for k in range(8):
            a = 2 * math.pi * k / 8
            bolinha.append(
                bm.verts.new(c + lado * 0.014 * math.cos(a) + Vector((0, 0, 0.014 * math.sin(a))))
            )
        bm.faces.new(bolinha)
objeto("costura", bm, "creme", liso=False)

# ---------- Os stickers ----------
# Retalhos que seguem a curva da campana. Os dois primeiros caem onde a
# arte tem adesivos; os outros dao a volta e aparecem quando a mao gira.


# A pose de descanso (a mesma de src/canvas/Megafone.tsx), pra colar a arte
# de pe e de frente pra quem olha, apesar da curva da corneta.
EIXO = Vector((-0.667, 0.468, 0.58)).normalized()
CIMA = Vector((0.3, 0.95, 0))
CIMA = (CIMA - EIXO * CIMA.dot(EIXO)).normalized()
LADO = CIMA.cross(EIXO)


def na_pose(i):
    """Eixo i da tela (0 direita, 1 cima, 2 quem olha) no espaco do Blender."""
    return Vector((LADO[i], -EIXO[i], CIMA[i]))


def sticker(nome, t, graus, tamanho, proporcao=1.0, giro=0.0, malha=14):
    """proporcao = largura / altura da arte; giro em graus, na tela."""
    bm = bmesh.new()
    camada = bm.loops.layers.uv.new("UVMap")
    phi = math.radians(graus)
    r_c = raio_campana(t)
    queda = (raio_campana(t + 0.05) - raio_campana(t - 0.05)) / 0.1
    radial = Vector((math.cos(phi), 0, math.sin(phi)))
    ao_longo = (Vector((0, 1, 0)) + radial * queda).normalized()
    em_volta = Vector((-math.sin(phi), 0, math.cos(phi)))
    normal = (radial - Vector((0, 1, 0)) * queda).normalized()
    # Virado pra quem olha, a arte fica de pe na tela e cresce um pouco no
    # sentido em que a curva a achata. Nos escondidos, segue a corneta.
    olhar = na_pose(2)
    frente = normal.dot(olhar)
    if frente > 0.15:
        direita = (na_pose(0) - normal * na_pose(0).dot(normal)).normalized()
        cima = normal.cross(direita)
        achata = (olhar - normal * frente).normalized()
        ganho = frente**-0.55
    else:
        direita, cima, achata, ganho = -ao_longo, em_volta, ao_longo, 1.0
        if direita.cross(cima).dot(normal) < 0:
            cima = -cima
    g = math.radians(giro)
    direita, cima = (
        direita * math.cos(g) + cima * math.sin(g),
        cima * math.cos(g) - direita * math.sin(g),
    )
    larg, alt = (tamanho * min(1, proporcao), tamanho / max(1, proporcao))
    grade = {}
    for i in range(malha + 1):
        for j in range(malha + 1):
            u, v = i / malha, j / malha
            passo = direita * (u - 0.5) * larg + cima * (v - 0.5) * alt
            passo += achata * passo.dot(achata) * (ganho - 1)
            tt = t + passo.dot(ao_longo) * ao_longo.y
            tt = min(max(tt, CAMPANA[0][0]), CAMPANA[-1][0])
            volta = phi + passo.dot(em_volta) / r_c
            grade[i, j] = (bm.verts.new(ponto(tt, raio_campana(tt) + 0.014, volta)), (u, v))
    for i in range(malha):
        for j in range(malha):
            cantos = [grade[i, j], grade[i + 1, j], grade[i + 1, j + 1], grade[i, j + 1]]
            face = bm.faces.new([c[0] for c in cantos])
            for laco, (_, uv) in zip(face.loops, cantos):
                laco[camada].uv = uv
    bm.normal_update()
    bm.faces.ensure_lookup_table()
    if bm.faces[len(bm.faces) // 2].normal.dot(normal) < 0:
        print("AVISO sticker do avesso:", nome)
    print(f"sticker {nome}: frente {frente:.2f}")
    return objeto(f"sticker-{nome}", bm, f"sticker-{nome}")


STICKERS = [
    # nome, t, graus, tamanho, proporcao, giro
    ("estouro", 1.18, 14, 0.46, 1.1, 12),
    ("fogo", 1.52, -34, 0.46, 0.79, 0),
    ("paz", 0.92, 102, 0.56, 0.78, 0),
    ("urso", 0.95, 148, 0.62, 0.83, 0),
    ("hang", 0.95, 194, 0.56, 1.34, 0),
    ("fita", 0.95, 236, 0.58, 1.13, 0),
    ("exclamacao", 0.95, 274, 0.48, 0.7, 0),
]
for nome, *medidas in STICKERS:
    sticker(nome, *medidas)

# o adesivo redondo do antebraco
bm = bmesh.new()
camada = bm.loops.layers.uv.new("UVMap")
N = 10
grade = {}
for i in range(N + 1):
    for j in range(N + 1):
        u, v = i / N, j / N
        z = -1.80 + (v - 0.5) * 0.6
        alfa = math.radians(OLHAR - 4) + (u - 0.5) * 0.6 / raio_braco(z)
        grade[i, j] = (bm.verts.new(no_braco(z, alfa, 0.02)), (u, v))
for i in range(N):
    for j in range(N):
        cantos = [grade[i, j], grade[i + 1, j], grade[i + 1, j + 1], grade[i, j + 1]]
        face = bm.faces.new([c[0] for c in cantos])
        for laco, (_, uv) in zip(face.loops, cantos):
            laco[camada].uv = uv
objeto("sticker-globo", bm, "sticker-globo")

bpy.ops.export_scene.gltf(
    filepath=SAIDA,
    export_format="GLB",
    export_apply=True,
    export_animations=False,
    export_yup=True,
)
tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons)
print("MEGAFONE ok, triangulos:", tris)
