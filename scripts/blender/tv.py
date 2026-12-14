# TV de tubo do retrato do fundador (cena Sobre), modelada por script.
#
# Uso, na raiz do projeto:
#   blender -b --factory-startup -P scripts/blender/tv.py -- public/models/tv.glb
#
# Unidade: a frente da TV tem 4 de largura; o canvas escala pela largura da
# ancora no DOM. Quem olha esta em -Y no Blender (+Z no glTF); pra cima e +Z
# no Blender, +Y no glTF. A origem e o meio do bloco da frente.
#
# A cor nao sai daqui: o nome do material diz ao shader (src/canvas/Tv.tsx)
# o que fazer: papel (creme com sombra em halftone), tinta (preto chapado),
# tela (a foto do fundador, no shader src/canvas/telaMaterial.ts), marca,
# grade (o alto-falante) e sticker-<nome>.

import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

SAIDA = sys.argv[sys.argv.index("--") + 1]

bpy.ops.wm.read_factory_settings(use_empty=True)
raiz = bpy.data.objects.new("tv", None)
bpy.context.scene.collection.objects.link(raiz)

# ---------- medidas ----------
LARG, ALT = 4.0, 3.3  # a frente
FRENTE, FUNDO = -0.5, 0.9  # o bloco da frente, em Y
CHANFRO = 0.2  # o raio das quinas do casco: sticker nenhum passa dele
TELA_Z = 0.3  # o meio da tela
MOLDURA = (3.34, 2.4, 0.34)  # largura, altura e raio do canto da moldura preta
TELA = (3.08, 2.24)  # a tela; os cantos redondos saem do shader (telaMaterial.ts)


def material(nome):
    return bpy.data.materials.get(nome) or bpy.data.materials.new(nome)


def objeto(nome, bm, mat, liso=False):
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


def caixa(nome, centro, tamanho, mat, chanfro=0.08, segmentos=3):
    """Caixa com as quinas arredondadas."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * tamanho[0], v.co.y * tamanho[1], v.co.z * tamanho[2]))
    if chanfro:
        bmesh.ops.bevel(
            bm, geom=bm.edges[:], offset=chanfro, segments=segmentos, profile=0.5, affect="EDGES"
        )
    bm.transform(Matrix.Translation(centro))
    bm.normal_update()
    return objeto(nome, bm, mat)


def tronco(nome, y0, y1, frente, fundo, mat, chanfro=0.1):
    """O casco do tubo: afina da frente (y0) pro fundo (y1)."""
    bm = bmesh.new()
    aneis = []
    for y, (w, h, dz) in ((y0, frente), (y1, fundo)):
        aneis.append(
            [
                bm.verts.new((sx * w / 2, y, dz + sz * h / 2))
                for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))
            ]
        )
    a, b = aneis
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(tuple(reversed(b)))
    bm.faces.new(tuple(a))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=chanfro, segments=3, profile=0.5, affect="EDGES")
    bm.normal_update()
    return objeto(nome, bm, mat)


def contorno_redondo(w, h, r, passos=8):
    """Os pontos de um retangulo de cantos redondos, no plano XZ."""
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
                       (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(passos + 1):
            a = math.radians(a0 + 90 * k / passos)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def placa(nome, cx, cz, w, h, r, y, esp, mat):
    """Placa de cantos redondos virada pra quem olha, de y-esp ate y."""
    bm = bmesh.new()
    pts = contorno_redondo(w, h, r)
    frente = [bm.verts.new((cx + x, y - esp, cz + z)) for x, z in pts]
    tras = [bm.verts.new((cx + x, y, cz + z)) for x, z in pts]
    bm.faces.new(tuple(reversed(frente)))
    bm.faces.new(tuple(tras))
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((frente[i], frente[j], tras[j], tras[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.normal_update()
    return objeto(nome, bm, mat)


def cilindro(nome, centro, eixo, r, comprimento, mat, segmentos=24):
    centro, eixo = Vector(centro), Vector(eixo).normalized()
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, segments=segmentos, radius1=r, radius2=r, depth=comprimento
    )
    bm.transform(Matrix.Translation(centro) @ eixo.to_track_quat("Z", "Y").to_matrix().to_4x4())
    return objeto(nome, bm, mat)


def esfera(nome, centro, r, mat, metade=False):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=r)
    if metade:
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context="VERTS")
    bm.transform(Matrix.Translation(centro))
    return objeto(nome, bm, mat, liso=True)


def decalque(nome, centro, direita, cima, larg, alt, mat, giro=0.0):
    """Quadrado com UV colado numa face plana: direita x cima aponta pra fora."""
    centro, direita, cima = Vector(centro), Vector(direita), Vector(cima)
    g = math.radians(giro)
    direita, cima = (
        direita * math.cos(g) + cima * math.sin(g),
        cima * math.cos(g) - direita * math.sin(g),
    )
    bm = bmesh.new()
    camada = bm.loops.layers.uv.new("UVMap")
    cantos = [(0, 0), (1, 0), (1, 1), (0, 1)]
    vs = [bm.verts.new(centro + direita * (u - 0.5) * larg + cima * (v - 0.5) * alt) for u, v in cantos]
    face = bm.faces.new(vs)
    for laco, uv in zip(face.loops, cantos):
        laco[camada].uv = uv
    bm.normal_update()
    return objeto(nome, bm, mat)


# ---------- o corpo ----------
caixa("casco", (0, (FRENTE + FUNDO) / 2, 0), (LARG, FUNDO - FRENTE, ALT), "papel", chanfro=CHANFRO)
tronco("tubo", FUNDO - 0.05, 2.5, (3.5, 2.9, 0.05), (2.2, 1.8, 0.15), "papel", chanfro=0.18)
for x in (-1.3, 1.3):
    caixa(f"pe{'+' if x > 0 else '-'}", (x, 0.2, -ALT / 2 - 0.06), (0.62, 0.62, 0.16), "tinta", 0.04)

# ---------- a tela ----------
placa("moldura", 0, TELA_Z, *MOLDURA, y=FRENTE + 0.001, esp=0.03, mat="tinta")
# o vidro abaulado: uma grade que estufa no meio, com UV na textura
bm = bmesh.new()
camada = bm.loops.layers.uv.new("UVMap")
N, M = 16, 12
grade = {}
for i in range(N + 1):
    for j in range(M + 1):
        u, v = i / N, j / M
        estufa = 0.07 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2)
        co = (TELA[0] * (u - 0.5), FRENTE - 0.035 - estufa, TELA_Z + TELA[1] * (v - 0.5))
        grade[i, j] = (bm.verts.new(co), (u, v))
for i in range(N):
    for j in range(M):
        cantos = [grade[i, j], grade[i + 1, j], grade[i + 1, j + 1], grade[i, j + 1]]
        face = bm.faces.new([c[0] for c in cantos])
        for laco, (_, uv) in zip(face.loops, cantos):
            laco[camada].uv = uv
bm.normal_update()
objeto("tela", bm, "tela", liso=True)

# ---------- o painel de baixo ----------
FACE = FRENTE - 0.004
decalque("grade-", (-1.32, FACE, -1.27), (1, 0, 0), (0, 0, 1), 1.12, 0.56, "grade")
decalque("grade+", (1.32, FACE, -1.27), (1, 0, 0), (0, 0, 1), 1.12, 0.56, "grade")
decalque("marca", (0, FACE, -1.1), (1, 0, 0), (0, 0, 1), 0.84, 0.42, "marca")
for x in (-0.36, -0.16):
    cilindro(f"botao{x}", (x, FRENTE - 0.02, -1.43), (0, -1, 0), 0.07, 0.06, "tinta")
for x in (0.12, 0.42):
    placa(f"chave{x}", x, -1.43, 0.24, 0.09, 0.045, FRENTE, 0.05, "tinta")

# ---------- os stickers ----------
# Cada sticker cola inteiro na parte plana da sua face, longe das quinas
# arredondadas: o que passasse da quina ficaria solto no ar e o contorno
# comeria a ponta. A conta abaixo confere isso antes de exportar.
# nome, face, centro na face (a, b), tamanho, giro (graus, na face)
#   frente: a = x, b = z    lados: a = y (fundo pra trás), b = z
#   tampo:  a = x, b = y
DESCOLA = 0.02  # o sticker fica um fio acima da face
STICKERS = [
    ("rec", "frente", (-1.3, 1.1), 0.68, -8),
    ("no-ar", "frente", (1.3, 1.1), 0.7, 7),
    ("sem-corte", "frente", (-1.36, -1.02), 0.64, -6),
    ("play", "frente", (1.42, -1.1), 0.56, 0),
    ("lvx", "+x", (0.2, 0.55), 0.8, 6),
    ("recife", "+x", (0.2, -0.68), 0.76, -8),
    ("claquete", "-x", (0.2, 0.45), 0.8, -5),
    ("estouro", "-x", (0.2, -0.75), 0.7, 12),
    ("sonhos", "tampo", (-0.55, 0.2), 0.9, -4),
]
# os limites planos de cada face, já sem as quinas
PLANO = {
    "frente": ((-LARG / 2 + CHANFRO, LARG / 2 - CHANFRO), (-ALT / 2 + CHANFRO, ALT / 2 - CHANFRO)),
    "+x": ((FRENTE + CHANFRO, FUNDO - CHANFRO), (-ALT / 2 + CHANFRO, ALT / 2 - CHANFRO)),
    "-x": ((FRENTE + CHANFRO, FUNDO - CHANFRO), (-ALT / 2 + CHANFRO, ALT / 2 - CHANFRO)),
    "tampo": ((-LARG / 2 + CHANFRO, LARG / 2 - CHANFRO), (FRENTE + CHANFRO, FUNDO - CHANFRO)),
}
F = FRENTE - 0.03 - DESCOLA  # a frente da moldura preta
for nome, face, (a, b), tamanho, giro in STICKERS:
    # a arte ocupa uns 80% do quadrado (o resto é margem transparente)
    meio = tamanho * 0.8 / 2 * (abs(math.cos(math.radians(giro))) + abs(math.sin(math.radians(giro))))
    (a0, a1), (b0, b1) = PLANO[face]
    assert a0 <= a - meio and a + meio <= a1 and b0 <= b - meio and b + meio <= b1, (nome, a, b, meio)
    if face == "frente":
        centro, direita, cima = (a, F, b), (1, 0, 0), (0, 0, 1)
    elif face == "+x":
        centro, direita, cima = (LARG / 2 + DESCOLA, a, b), (0, 1, 0), (0, 0, 1)
    elif face == "-x":
        centro, direita, cima = (-LARG / 2 - DESCOLA, a, b), (0, -1, 0), (0, 0, 1)
    else:
        centro, direita, cima = (a, b, ALT / 2 + DESCOLA), (1, 0, 0), (0, 1, 0)
    decalque(f"sticker-{nome}", centro, direita, cima, tamanho, tamanho, f"sticker-{nome}", giro)

bpy.ops.export_scene.gltf(
    filepath=SAIDA,
    export_format="GLB",
    export_apply=True,
    export_animations=False,
    export_yup=True,
)
tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons)
print("TV ok, triangulos:", tris)
