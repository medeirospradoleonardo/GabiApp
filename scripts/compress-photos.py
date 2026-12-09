"""Gera cópias leves das fotos para subir na galeria do Drive.

Uso: python scripts/compress-photos.py <pasta_origem> [<pasta_origem> ...] --out <pasta_destino>

- Redimensiona para no máximo 2560 px no lado maior, JPEG qualidade 85.
- Aplica a rotação do EXIF e mantém os metadados (data da foto).
- Não altera os originais. Pula fotos que já existem no destino.
"""
import argparse
import os
import sys
from concurrent.futures import ProcessPoolExecutor

from PIL import Image, ImageOps

MAX_SIDE = 2560
QUALITY = 85
EXTS = {'.jpg', '.jpeg', '.png', '.heic', '.webp'}


def compress(job):
    src, dst = job
    if os.path.exists(dst):
        return src, 0, 'pulada'
    try:
        with Image.open(src) as im:
            exif = im.getexif()
            im = ImageOps.exif_transpose(im).convert('RGB')
            im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
            exif[0x0112] = 1  # orientação já aplicada
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            tmp = dst + '.part'
            im.save(tmp, 'JPEG', quality=QUALITY, optimize=True, exif=exif.tobytes())
            os.replace(tmp, dst)
        st = os.stat(src)
        os.utime(dst, (st.st_atime, st.st_mtime))
        return src, os.path.getsize(dst), 'ok'
    except Exception as e:  # noqa: BLE001
        return src, 0, f'erro: {e}'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('sources', nargs='+')
    ap.add_argument('--out', required=True)
    args = ap.parse_args()

    jobs = []
    for source in args.sources:
        source = os.path.abspath(source)
        base = os.path.basename(source.rstrip('\\/'))
        for root, _, files in os.walk(source):
            for name in files:
                if os.path.splitext(name)[1].lower() not in EXTS:
                    continue
                rel = os.path.relpath(os.path.join(root, name), source)
                dst = os.path.join(args.out, base, os.path.splitext(rel)[0] + '.jpg')
                jobs.append((os.path.join(root, name), dst))

    total, done, errors = 0, 0, []
    with ProcessPoolExecutor() as pool:
        for src, size, status in pool.map(compress, jobs, chunksize=4):
            done += 1
            total += size
            if status.startswith('erro'):
                errors.append(f'{src}: {status}')
            if done % 50 == 0 or done == len(jobs):
                print(f'{done}/{len(jobs)} fotos, {total / 1e9:.2f} GB gerados', flush=True)

    for e in errors:
        print(e, file=sys.stderr)
    print(f'Pronto: {len(jobs) - len(errors)} fotos em {args.out}' + (f', {len(errors)} erros' if errors else ''))


if __name__ == '__main__':
    main()
