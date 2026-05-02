"""
Generate ERD for PMB Ready-Mix System with large, readable fonts.
"""

from PIL import Image, ImageDraw, ImageFont
import math

# ─── Color palette ────────────────────────────────────────────────────────────
BG_COLOR        = (245, 248, 255)   # very light blue background
TABLE_HEADER_BG = (91, 155, 213)    # blue header
TABLE_HEADER_FG = (255, 255, 255)   # white text on header
TABLE_ROW_BG    = (222, 235, 247)   # light blue row
TABLE_ROW_ALT   = (210, 226, 242)   # slightly darker alternating row
TABLE_BORDER    = (68, 114, 196)    # border colour
PK_COLOR        = (255, 50,  50)    # red PK label
FK_COLOR        = (30,  130, 30)    # green FK label
REL_LINE_COLOR  = (80,  80,  100)   # relation lines
TEXT_COLOR      = (30,  30,  50)    # regular text

# ─── Font sizes ───────────────────────────────────────────────────────────────
HEADER_FONT_SIZE = 52
ROW_FONT_SIZE    = 40
LABEL_FONT_SIZE  = 36
REL_FONT_SIZE    = 30

# ─── Layout constants ─────────────────────────────────────────────────────────
COL_PADDING  = 22    # horizontal padding inside cells
ROW_HEIGHT   = 66    # height of each field row
HEADER_H     = 82    # height of table header
TABLE_MARGIN = 25    # min gap between tables
CANVAS_PAD   = 60    # canvas border padding
COL1_W       = 190   # datatype column width
COL2_W       = 380   # field name column width
COL3_W       = 90    # PK/FK badge width

# Total table width
TABLE_W = COL1_W + COL2_W + COL3_W

# ─── Schema definition ────────────────────────────────────────────────────────
# Each table: { 'name': str, 'fields': [(type, name, badge)] }
# badge: 'PK', 'FK', or ''

TABLES = {
    "pelanggan": {
        "fields": [
            ("varchar",    "no_hp",            "PK"),
            ("varchar",    "nama",             ""),
            ("varchar",    "nama_perusahaan",  ""),
            ("varchar",    "email",            ""),
            ("varchar",    "no_hp_alternatif", ""),
            ("text",       "catatan",          ""),
            ("timestamp",  "dibuat_pada",      ""),
            ("timestamp",  "diperbarui_pada",  ""),
        ]
    },
    "parameter_sistem": {
        "fields": [
            ("varchar",  "kunci",      "PK"),
            ("varchar",  "deskripsi",  ""),
            ("varchar",  "nilai",      ""),
            ("varchar",  "keterangan", ""),
        ]
    },
    "midu_beton": {
        "fields": [
            ("varchar",   "kode",             "PK"),
            ("decimal",   "harga_per_m3",     ""),
            ("varchar",   "deskripsi",        ""),
            ("decimal",   "resep_semen_kg",   ""),
            ("decimal",   "resep_pasir_kg",   ""),
            ("decimal",   "resep_split_kg",   ""),
            ("decimal",   "resep_obat_liter", ""),
            ("decimal",   "resep_air_liter",  ""),
            ("boolean",   "aktif",            ""),
            ("timestamp", "diperbarui_pada",  ""),
        ]
    },
    "log_harga_mutu": {
        "fields": [
            ("int",       "id",          "PK"),
            ("varchar",   "kode_mutu",   "FK"),
            ("decimal",   "harga_lama",  ""),
            ("decimal",   "harga_baru",  ""),
            ("varchar",   "diubah_oleh", "FK"),
            ("timestamp", "dibuat_pada", ""),
        ]
    },
    "lokasi_proyek": {
        "fields": [
            ("int",       "id",              "PK"),
            ("varchar",   "no_hp_pelanggan", "FK"),
            ("varchar",   "nama_lokasi",     ""),
            ("text",      "alamat",          ""),
            ("decimal",   "latitude",        ""),
            ("decimal",   "longitude",       ""),
            ("decimal",   "jarak_km",        ""),
            ("timestamp", "dibuat_pada",     ""),
        ]
    },
    "pengguna": {
        "fields": [
            ("varchar",   "id",          "PK"),
            ("varchar",   "nama_lengkap",""),
            ("varchar",   "password_hash",""),
            ("text",      "alamat_lengkap",""),
            ("enum",      "peran",       ""),
            ("varchar",   "no_hp",       ""),
            ("boolean",   "aktif",       ""),
            ("timestamp", "login_terakhir",""),
            ("timestamp", "dibuat_pada", ""),
        ]
    },
    "pesanan": {
        "fields": [
            ("varchar",   "id",                "PK"),
            ("varchar",   "no_hp_pelanggan",   "FK"),
            ("varchar",   "kode_mutu",         "FK"),
            ("int",       "lokasi_id",         "FK"),
            ("decimal",   "harga_snapshot_per_m3",""),
            ("decimal",   "volume_m3",         ""),
            ("boolean",   "perlu_survei",      ""),
            ("datetime",  "jadwal_survei",     ""),
            ("boolean",   "perlu_uj_lab",      ""),
            ("boolean",   "perlu_uj_slump",    ""),
            ("boolean",   "perlu_pompa",       ""),
            ("decimal",   "tambahan_biaya_liter",""),
            ("decimal",   "dp_jumlah",         ""),
            ("date",      "tanggal_pelunasan",  ""),
            ("enum",      "status",            ""),
            ("varchar",   "dibuat_oleh",       "FK"),
            ("timestamp", "dibuat_pada",       ""),
            ("timestamp", "diperbarui_pada",   ""),
        ]
    },
    "log_aktivitas": {
        "fields": [
            ("int",       "id",          "PK"),
            ("varchar",   "pengguna",    "FK"),
            ("varchar",   "aksi",        ""),
            ("text",      "detail",      ""),
            ("varchar",   "ip_address",  ""),
            ("timestamp", "dibuat_pada", ""),
        ]
    },
    "log_status_pesanan": {
        "fields": [
            ("int",       "id",          "PK"),
            ("varchar",   "pesanan_id",  "FK"),
            ("varchar",   "status_dari", ""),
            ("varchar",   "status_ke",   ""),
            ("text",      "keterangan",  ""),
            ("timestamp", "dibuat_pada", ""),
        ]
    },
    "pembayaran": {
        "fields": [
            ("int",       "id",                "PK"),
            ("varchar",   "pesanan_id",        "FK"),
            ("enum",      "jenis",             ""),
            ("decimal",   "jumlah",            ""),
            ("decimal",   "file_bukti",        ""),
            ("enum",      "status",            ""),
            ("varchar",   "nomor_invoice",     ""),
            ("varchar",   "file_invoice",      ""),
            ("varchar",   "diverifikasi_oleh", "FK"),
            ("datetime",  "diverifikasi_pada", ""),
            ("text",      "catatan_verifikasi",""),
            ("timestamp", "dibuat_pada",       ""),
        ]
    },
    "kendaraan": {
        "fields": [
            ("varchar",   "no_polisi",       "PK"),
            ("enum",      "jenis",           ""),
            ("varchar",   "merek",           ""),
            ("varchar",   "nama_pengemudi",  ""),
            ("varchar",   "no_hp_pengemudi", ""),
            ("enum",      "status",          ""),
            ("timestamp", "dibuat_pada",     ""),
            ("timestamp", "diperbarui_pada", ""),
        ]
    },
    "pengajuan_stok": {
        "fields": [
            ("varchar",   "nomor_pengajuan", "PK"),
            ("varchar",   "diajukan_oleh",   "FK"),
            ("enum",      "status",          ""),
            ("decimal",   "diskon_total",    ""),
            ("timestamp", "dibuat_pada",     ""),
            ("timestamp", "diperbarui_pada", ""),
        ]
    },
    "bahan_baku": {
        "fields": [
            ("varchar",   "nama",        "PK"),
            ("varchar",   "satuan",      ""),
            ("decimal",   "stok_saat_ini",""),
            ("decimal",   "stok_minimum",""),
        ]
    },
    "produksi": {
        "fields": [
            ("varchar",   "pesanan_id",         "PK"),
            ("decimal",   "semen_terpakai_kg",  ""),
            ("decimal",   "pasir_terpakai_kg",  ""),
            ("decimal",   "split_terpakai_kg",  ""),
            ("decimal",   "obat_terpakai_liter",""),
            ("decimal",   "air_terpakai_liter", ""),
            ("decimal",   "volume_m3",          ""),
            ("decimal",   "file_uj_lab",        ""),
            ("varchar",   "file_uj_slump",      ""),
            ("varchar",   "uj_lab_oleh",        "FK"),
            ("varchar",   "uj_slump_oleh",      "FK"),
            ("datetime",  "dikerjakan_oleh",    "FK"),
            ("datetime",  "dibuat_pada",        ""),
            ("datetime",  "selesai_pada",       ""),
            ("timestamp", "dibuat_pada_ts",     ""),
        ]
    },
    "pengiriman": {
        "fields": [
            ("varchar",   "id",               "PK"),
            ("varchar",   "nomor_surat_alan", ""),
            ("varchar",   "pesanan_id",       "FK"),
            ("varchar",   "no_polisi_alan",   ""),
            ("varchar",   "pic_lapangan",     "FK"),
            ("varchar",   "no_polisi_pompa",  "FK"),
            ("varchar",   "field_uj_slump",   ""),
            ("decimal",   "foto_uj_slump",    ""),
            ("datetime",  "uj_slump_pada",    ""),
            ("datetime",  "tiba_pada",        ""),
            ("timestamp", "dibuat_pada",      ""),
        ]
    },
    "item_pengajuan_stok": {
        "fields": [
            ("varchar",   "nomor_pengajuan",  "FK"),
            ("varchar",   "nama_bahan",       "FK"),
            ("enum",      "jenis_mutasi",     ""),
            ("text",      "alasan",           ""),
            ("decimal",   "qty_diajukan",     ""),
            ("decimal",   "qty_disetujui",    ""),
        ]
    },
    "mutasi_stok": {
        "fields": [
            ("int",       "id",              "PK"),
            ("varchar",   "nama_bahan",      "FK"),
            ("enum",      "jenis_mutasi",    ""),
            ("decimal",   "jumlah",          ""),
            ("varchar",   "referensi_id",    ""),
            ("varchar",   "referensi_tipe",  ""),
            ("varchar",   "dibuat_oleh",     "FK"),
            ("timestamp", "dibuat_pada",     ""),
        ]
    },
    "penerimaan_stok": {
        "fields": [
            ("int",       "id",               "PK"),
            ("varchar",   "pengajuan_id",     "FK"),
            ("varchar",   "nama_bahan",       "FK"),
            ("decimal",   "qty_diterima",     ""),
            ("decimal",   "total_biaya",      ""),
            ("decimal",   "harga_per_satuan", ""),
            ("text",      "catatan",          ""),
            ("varchar",   "diterima_oleh",    "FK"),
            ("varchar",   "dibuat_oleh",      "FK"),
            ("timestamp", "dibuat_pada",      ""),
            ("timestamp", "diperbarui_pada",  ""),
        ]
    },
    "detail_kendaran_kirim": {
        "fields": [
            ("varchar",   "nomor_surat_alan", ""),
            ("varchar",   "no_polisi",        "PK"),
            ("decimal",   "volume_muatan_m3", ""),
            ("enum",      "status",           ""),
            ("datetime",  "berangkat_pada",   ""),
            ("datetime",  "tiba_pada",        ""),
            ("datetime",  "file_surat_jalan", ""),
            ("decimal",   "biaya_tunggu_pada",""),
            ("timestamp", "dibuat_pada",      ""),
        ]
    },
    "penerimaan_kirim": {
        "fields": [
            ("int",       "id",              "PK"),
            ("varchar",   "pembayaran_id",   "FK"),
            ("decimal",   "qty_diterima",    ""),
            ("date",      "tanggal_terima",  ""),
            ("text",      "catatan",         ""),
            ("varchar",   "diterima_oleh",   "FK"),
            ("timestamp", "dibuat_pada",     ""),
            ("timestamp", "diperbarui_pada", ""),
        ]
    },
}

# ─── Relation definitions (for lines only) ────────────────────────────────────
# Each tuple: (from_table, to_table, label)
RELATIONS = [
    ("pelanggan",           "lokasi_proyek",        "memiliki"),
    ("pelanggan",           "pesanan",              "membuat pesanan"),
    ("midu_beton",          "log_harga_mutu",       "riwayat harga"),
    ("midu_beton",          "pesanan",              "digunakan di"),
    ("lokasi_proyek",       "pesanan",              "lokasi"),
    ("pengguna",            "pesanan",              "mencatat"),
    ("pengguna",            "log_aktivitas",        "melakukan"),
    ("pengguna",            "pembayaran",           "verifikasi"),
    ("pengguna",            "produksi",             "dikerjakan"),
    ("pengguna",            "pengajuan_stok",       "mengajukan"),
    ("pengguna",            "mutasi_stok",          "mencatat"),
    ("pengguna",            "penerimaan_stok",      "menerima"),
    ("pesanan",             "log_status_pesanan",   "riwayat status"),
    ("pesanan",             "pembayaran",           "dibayar"),
    ("pesanan",             "produksi",             "diproduksi 1:1"),
    ("pesanan",             "pengiriman",           "dikirim 1:1"),
    ("produksi",            "pengiriman",           "detail truck"),
    ("pengiriman",          "detail_kendaran_kirim","detail truk"),
    ("kendaraan",           "pengiriman",           "menggunakan"),
    ("kendaraan",           "detail_kendaran_kirim","dipakai"),
    ("pengajuan_stok",      "item_pengajuan_stok",  "berisi"),
    ("pengajuan_stok",      "penerimaan_stok",      "diterima"),
    ("bahan_baku",          "item_pengajuan_stok",  "item"),
    ("bahan_baku",          "mutasi_stok",          "mutasi"),
    ("bahan_baku",          "penerimaan_stok",      "menerima"),
    ("pembayaran",          "penerimaan_kirim",     "disbursement"),
]

# ─── Approximate layout positions (column, row) ───────────────────────────────
# We'll compute pixel positions from a grid.
GRID = {
    "parameter_sistem":       (0,   0),
    "midu_beton":             (0,   4),
    "log_harga_mutu":         (0,   10),
    "bahan_baku":             (0,   14),
    "mutasi_stok":            (0,   18),
    "pelanggan":              (3,   0),
    "lokasi_proyek":          (3,   5),
    "pesanan":                (3,   10),
    "log_status_pesanan":     (3,   17),
    "pembayaran":             (3,   21),
    "pengguna":               (6,   0),
    "log_aktivitas":          (6,   5),
    "produksi":               (6,   9),
    "pengiriman":             (6,   16),
    "detail_kendaran_kirim":  (6,   22),
    "kendaraan":              (9,   3),
    "pengajuan_stok":         (9,   8),
    "item_pengajuan_stok":    (9,   14),
    "penerimaan_stok":        (9,   19),
    "penerimaan_kirim":       (9,   25),
}

GRID_CELL_W = TABLE_W + TABLE_MARGIN + 30
GRID_CELL_H = ROW_HEIGHT + 4


def table_height(table_name):
    return HEADER_H + len(TABLES[table_name]["fields"]) * ROW_HEIGHT + 4


def table_pixel_pos(name):
    col, row = GRID[name]
    x = CANVAS_PAD + col * GRID_CELL_W
    y = CANVAS_PAD + row * GRID_CELL_H
    return x, y


def table_center(name):
    x, y = table_pixel_pos(name)
    h = table_height(name)
    return x + TABLE_W // 2, y + h // 2


def table_rect(name):
    x, y = table_pixel_pos(name)
    h = table_height(name)
    return x, y, x + TABLE_W, y + h


def canvas_size():
    max_x = max_y = 0
    for name in TABLES:
        x, y, x2, y2 = table_rect(name)
        max_x = max(max_x, x2)
        max_y = max(max_y, y2)
    return max_x + CANVAS_PAD, max_y + CANVAS_PAD


def load_font(size, bold=False):
    """Try to load a nice font; fall back to default."""
    candidates = [
        "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/calibri.ttf",
    ]
    bold_candidates = [
        "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/calibrib.ttf",
    ]
    picks = bold_candidates if bold else candidates
    for path in picks:
        try:
            return ImageFont.truetype(path, size)
        except Exception:
            pass
    return ImageFont.load_default()


def draw_table(draw, name, font_header, font_row, font_badge):
    x, y = table_pixel_pos(name)
    fields = TABLES[name]["fields"]
    h = table_height(name)

    # Shadow
    shadow_offset = 5
    draw.rectangle(
        [x + shadow_offset, y + shadow_offset,
         x + TABLE_W + shadow_offset, y + h + shadow_offset],
        fill=(180, 190, 210)
    )

    # Header
    draw.rectangle([x, y, x + TABLE_W, y + HEADER_H], fill=TABLE_HEADER_BG)
    draw.text(
        (x + TABLE_W // 2, y + HEADER_H // 2),
        name,
        font=font_header,
        fill=TABLE_HEADER_FG,
        anchor="mm"
    )

    # Field rows
    for i, (dtype, fname, badge) in enumerate(fields):
        ry = y + HEADER_H + i * ROW_HEIGHT
        row_bg = TABLE_ROW_BG if i % 2 == 0 else TABLE_ROW_ALT

        # Row background
        draw.rectangle([x, ry, x + TABLE_W, ry + ROW_HEIGHT], fill=row_bg)

        # Type column
        draw.text(
            (x + COL_PADDING, ry + ROW_HEIGHT // 2),
            dtype,
            font=font_row,
            fill=(100, 100, 130),
            anchor="lm"
        )

        # Field name
        draw.text(
            (x + COL1_W + COL_PADDING, ry + ROW_HEIGHT // 2),
            fname,
            font=font_row,
            fill=TEXT_COLOR,
            anchor="lm"
        )

        # Badge (PK/FK)
        if badge == "PK":
            badge_color = PK_COLOR
        elif badge == "FK":
            badge_color = FK_COLOR
        else:
            badge_color = None

        if badge_color:
            bx = x + COL1_W + COL2_W + COL_PADDING
            draw.text(
                (bx, ry + ROW_HEIGHT // 2),
                badge,
                font=font_badge,
                fill=badge_color,
                anchor="lm"
            )

        # Row divider
        draw.line([x, ry + ROW_HEIGHT, x + TABLE_W, ry + ROW_HEIGHT],
                  fill=(180, 200, 220), width=1)

    # Outer border
    draw.rectangle([x, y, x + TABLE_W, y + h], outline=TABLE_BORDER, width=3)

    # Divider under header
    draw.line([x, y + HEADER_H, x + TABLE_W, y + HEADER_H],
              fill=TABLE_BORDER, width=2)

    # Col separators
    draw.line([x + COL1_W, y + HEADER_H, x + COL1_W, y + h],
              fill=TABLE_BORDER, width=1)
    draw.line([x + COL1_W + COL2_W, y + HEADER_H, x + COL1_W + COL2_W, y + h],
              fill=TABLE_BORDER, width=1)


def edge_point(name, other_name):
    """Pick attachment point on the border of 'name' closest to 'other_name'."""
    ax, ay, ax2, ay2 = table_rect(name)
    bx, by, bx2, by2 = table_rect(other_name)
    acx, acy = (ax + ax2) / 2, (ay + ay2) / 2
    bcx, bcy = (bx + bx2) / 2, (by + by2) / 2

    dx = bcx - acx
    dy = bcy - acy

    if abs(dx) >= abs(dy):
        # connect left / right side
        if dx > 0:
            return ax2, acy  # right edge
        else:
            return ax, acy   # left edge
    else:
        if dy > 0:
            return acx, ay2  # bottom edge
        else:
            return acx, ay   # top edge


def draw_relation(draw, from_name, to_name, label, font_rel):
    p1 = edge_point(from_name, to_name)
    p2 = edge_point(to_name, from_name)

    # Draw line
    draw.line([p1, p2], fill=REL_LINE_COLOR, width=2)

    # Arrow head at p2
    dx = p2[0] - p1[0]
    dy = p2[1] - p1[1]
    length = math.hypot(dx, dy)
    if length == 0:
        return
    ux, uy = dx / length, dy / length
    perp_x, perp_y = -uy, ux
    arrow_len = 18
    arrow_w = 9
    tip = p2
    base1 = (tip[0] - ux * arrow_len + perp_x * arrow_w,
              tip[1] - uy * arrow_len + perp_y * arrow_w)
    base2 = (tip[0] - ux * arrow_len - perp_x * arrow_w,
              tip[1] - uy * arrow_len - perp_y * arrow_w)
    draw.polygon([tip, base1, base2], fill=REL_LINE_COLOR)

    # Label at midpoint
    mx = (p1[0] + p2[0]) / 2
    my = (p1[1] + p2[1]) / 2
    # White background for label
    bbox = draw.textbbox((mx, my), label, font=font_rel, anchor="mm")
    pad = 4
    draw.rectangle(
        [bbox[0] - pad, bbox[1] - pad, bbox[2] + pad, bbox[3] + pad],
        fill=(255, 255, 255, 200)
    )
    draw.text((mx, my), label, font=font_rel, fill=(60, 60, 90), anchor="mm")


def main():
    # Load fonts
    font_header = load_font(HEADER_FONT_SIZE, bold=True)
    font_row    = load_font(ROW_FONT_SIZE)
    font_badge  = load_font(LABEL_FONT_SIZE, bold=True)
    font_rel    = load_font(REL_FONT_SIZE)

    # Canvas
    w, h = canvas_size()
    img = Image.new("RGB", (w, h), BG_COLOR)
    draw = ImageDraw.Draw(img)

    # Draw a subtle grid background
    for gx in range(0, w, 40):
        draw.line([(gx, 0), (gx, h)], fill=(230, 236, 245), width=1)
    for gy in range(0, h, 40):
        draw.line([(0, gy), (w, gy)], fill=(230, 236, 245), width=1)

    # Draw relations first (behind tables)
    for from_t, to_t, lbl in RELATIONS:
        if from_t in TABLES and to_t in TABLES:
            draw_relation(draw, from_t, to_t, lbl, font_rel)

    # Draw tables
    for name in TABLES:
        draw_table(draw, name, font_header, font_row, font_badge)

    # Title
    title_font = load_font(72, bold=True)
    draw.text(
        (w // 2, 46),
        "ERD – PMB Ready-Mix (3NF)",
        font=title_font,
        fill=(30, 60, 120),
        anchor="mm"
    )

    # Save
    out_path = r"d:\ZAKI-TA\DOKUMEN TA\Ready-mix - Copy\backend\ERD_PMB_ReadyMix_3NF.png"
    img.save(out_path, "PNG", dpi=(150, 150))
    print(f"[OK] ERD saved to: {out_path}")
    print(f"     Canvas size: {w} x {h} px")


if __name__ == "__main__":
    main()
