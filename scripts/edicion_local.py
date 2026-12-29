"""Prepara el histórico ya publicado para la vista local. No publica ni ejecuta el recolector."""
from pathlib import Path
from tempfile import TemporaryDirectory

from worker.pages import DOMAIN, FILES, live_cut

DEST = Path(__file__).resolve().parents[1] / '.cache' / 'edicion-local'


def prepare(directory=DEST):
    directory.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=directory) as stage:
        source = Path(stage)
        # live_cut verifica el recibo antes y después, el esquema, el hash y el CSV.
        # Un corte inválido o incompleto deja intacta la copia local anterior.
        receipt, snapshot = live_cut(source, DOMAIN)
        for name in FILES:
            (source / name).replace(directory / name)
    return receipt, snapshot['batches'][-1]['day']


if __name__ == '__main__':
    receipt, day = prepare()
    print(f"Última toma del río {day} · Revisión {receipt['checkedAt']} · Commit {receipt['commit']}")
    print(f"ALERTA_DATA={DEST}")
