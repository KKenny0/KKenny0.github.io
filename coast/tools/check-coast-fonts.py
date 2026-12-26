from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
COAST = ROOT / "experiments/coast"
FONTS = ROOT / "assets/fonts"
MANUSCRIPT = FONTS / "JinKai-Regular.woff2"
PIXEL = FONTS / "fusion-pixel-12px-sc.woff2"


def public_characters():
    sources = [ROOT / name for name in ("books.js", "albums.js", "fitness.js", "specimens.js")]
    sources.extend(path for path in COAST.iterdir() if path.suffix in {".html", ".css", ".js"})
    characters = set()
    for path in sources:
        characters.update(path.read_text(encoding="utf-8"))
    return {ord(char) for char in characters if char.isprintable()}


def coverage(path):
    with TTFont(path) as font:
        return set(font.getBestCmap())


def verify(path, required):
    codes = coverage(path)
    missing = required - codes
    if missing:
        raise SystemExit(f"{path.name} 缺字 {''.join(map(chr, sorted(missing)))}")
    print(f"{path.name} 覆盖 {len(codes)} 个码位，已检查 {len(required)} 个字符")


def rebuild_pixel(source, required):
    with TTFont(source, recalcTimestamp=False) as font:
        if "fusion" not in font["name"].getDebugName(1).lower():
            raise SystemExit("需要 Fusion Pixel 原始字体")
        options = subset.Options()
        options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
        builder = subset.Subsetter(options=options)
        builder.populate(unicodes=required | set(range(32, 127)))
        builder.subset(font)
        for record in font["name"].names:
            if record.nameID in (1, 3, 4, 6):
                name = "KennyCoastPixel" if record.nameID == 6 else "Kenny Coast Pixel"
                record.string = name.encode(record.getEncoding())
        font.flavor = "woff2"
        with TemporaryDirectory(dir=FONTS) as folder:
            candidate = Path(folder) / PIXEL.name
            font.save(candidate)
            verify(candidate, required)
            candidate.replace(PIXEL)


def rebuild(source, required):
    with TTFont(source, recalcTimestamp=False) as font:
        if font["name"].getDebugName(6) != "TsangerJinKai02-W04":
            raise SystemExit("需要今楷 02 W04 完整字体")
        wanted = coverage(MANUSCRIPT) | required
        builder = subset.Subsetter()
        builder.populate(unicodes=wanted)
        builder.subset(font)
        font.flavor = "woff2"
        with TemporaryDirectory(dir=FONTS) as folder:
            candidate = Path(folder) / MANUSCRIPT.name
            font.save(candidate)
            verify(candidate, wanted)
            candidate.replace(MANUSCRIPT)


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--regular", type=Path, help="从本地今楷 02 W04 重建工作室字体子集")
    parser.add_argument("--pixel", type=Path, help="从本地 Fusion Pixel 重建像素字体子集")
    args = parser.parse_args()
    characters = public_characters()
    # 日景、日暮、展开和勾选符号由系统界面字体绘制。
    text = characters - set(map(ord, "▸☀☾✓−"))
    if args.pixel:
        rebuild_pixel(args.pixel, text)
    verify(PIXEL, text)
    if args.regular:
        rebuild(args.regular, text)
    verify(MANUSCRIPT, text)
