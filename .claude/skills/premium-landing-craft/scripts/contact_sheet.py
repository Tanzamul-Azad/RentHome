"""Write an HTML contact sheet to compare Unsplash photo candidates side by side.

Usage:
    python contact_sheet.py out.html photo-1722607760671-0b3555fe53eb photo-1794862545413-be2796a20a86 ...
    python contact_sheet.py out.html --file ids.txt      # one id per line, optional "id  note"

Open the HTML in a browser (or the in-app browser) and screenshot it at scale 0.5.
"""
import html
import sys


def main(argv):
    if len(argv) < 3:
        print(__doc__)
        return 1
    out, rest = argv[1], argv[2:]
    items = []
    if rest[0] == "--file":
        with open(rest[1], encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#"):
                    pid, _, note = line.partition(" ")
                    items.append((pid, note.strip()))
    else:
        items = [(pid, "") for pid in rest]

    cells = "\n".join(
        f'<figure><img src="https://images.unsplash.com/{html.escape(pid)}?w=640&q=70&auto=format&fit=crop" '
        f'loading="lazy" alt=""><figcaption><b>{i + 1}</b> {html.escape(pid)}<br>{html.escape(note)}</figcaption></figure>'
        for i, (pid, note) in enumerate(items)
    )
    page = f"""<!DOCTYPE html><meta charset="utf-8"><title>Contact sheet</title>
<style>body{{margin:24px;font:13px system-ui;background:#f4f4f2;color:#123}}
main{{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}}
figure{{margin:0;background:#fff;border-radius:10px;overflow:hidden}}img{{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}}
figcaption{{padding:8px 10px;word-break:break-all}}</style><main>{cells}</main>"""
    with open(out, "w", encoding="utf-8") as f:
        f.write(page)
    print(f"Wrote {out} with {len(items)} photos")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
