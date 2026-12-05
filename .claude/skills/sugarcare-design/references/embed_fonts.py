#!/usr/bin/env python3
"""Embed TrueType fonts into a .docx so it renders identically on any machine.

Word's embedded fonts are 'obfuscated': the first 32 bytes of the TTF are XORed
with the 16 bytes of the embedding GUID, applied twice in reverse byte order.
"""
import os, re, shutil, subprocess, sys, uuid, zipfile

def obfuscate(data: bytes, guid: str) -> bytes:
    g = guid.replace('-', '')
    key = bytes(int(g[i:i+2], 16) for i in range(0, 32, 2))[::-1]
    head = bytearray(data[:32])
    for i in range(32):
        head[i] ^= key[i % 16]
    return bytes(head) + data[32:]

def embed(docx_in, docx_out, family, faces, workdir='fontwork'):
    """faces: dict of {'regular'|'bold'|'italic'|'boldItalic': path-to-ttf}"""
    shutil.rmtree(workdir, ignore_errors=True)
    os.makedirs(workdir)
    with zipfile.ZipFile(docx_in) as z:
        z.extractall(workdir)

    fonts_rels, font_table_entries, overrides = [], [], []
    rid_n = 1
    for kind, path in faces.items():
        guid = str(uuid.uuid4()).upper()
        name = f'font{rid_n}.odttf'
        with open(path, 'rb') as f:
            data = f.read()
        with open(os.path.join(workdir, 'word', name), 'wb') as f:
            f.write(obfuscate(data, guid))
        rid = f'rIdFont{rid_n}'
        fonts_rels.append(
            f'<Relationship Id="{rid}" '
            'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" '
            f'Target="{name}"/>')
        font_table_entries.append(
            f'<w:embed{kind[0].upper()}{kind[1:]} r:id="{rid}" w:fontKey="{{{guid}}}"/>')
        overrides.append(name)
        rid_n += 1

    # word/fontTable.xml
    ft = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:fonts xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        f'<w:font w:name="{family}">'
        '<w:charset w:val="00"/><w:family w:val="swiss"/><w:pitch w:val="variable"/>'
        + ''.join(font_table_entries) +
        '</w:font></w:fonts>')
    with open(os.path.join(workdir, 'word', 'fontTable.xml'), 'w', encoding='utf-8') as f:
        f.write(ft)

    # word/_rels/fontTable.xml.rels
    os.makedirs(os.path.join(workdir, 'word', '_rels'), exist_ok=True)
    with open(os.path.join(workdir, 'word', '_rels', 'fontTable.xml.rels'), 'w', encoding='utf-8') as f:
        f.write('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                + ''.join(fonts_rels) + '</Relationships>')

    # link fontTable from document.xml.rels
    drels_path = os.path.join(workdir, 'word', '_rels', 'document.xml.rels')
    drels = open(drels_path, encoding='utf-8').read()
    if 'fontTable.xml' not in drels:
        drels = drels.replace('</Relationships>',
            '<Relationship Id="rIdFontTable" '
            'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" '
            'Target="fontTable.xml"/></Relationships>')
        open(drels_path, 'w', encoding='utf-8').write(drels)

    # [Content_Types].xml
    ct_path = os.path.join(workdir, '[Content_Types].xml')
    ct = open(ct_path, encoding='utf-8').read()
    add = ''
    if 'Extension="odttf"' not in ct:
        add += ('<Default Extension="odttf" '
                'ContentType="application/vnd.openxmlformats-officedocument.obfuscatedFont"/>')
    if 'fontTable.xml' not in ct:
        add += ('<Override PartName="/word/fontTable.xml" ContentType="application/vnd.'
                'openxmlformats-officedocument.wordprocessingml.fontTable+xml"/>')
    if add:
        ct = ct.replace('</Types>', add + '</Types>')
        open(ct_path, 'w', encoding='utf-8').write(ct)

    # word/settings.xml — turn embedding on
    st_path = os.path.join(workdir, 'word', 'settings.xml')
    st = open(st_path, encoding='utf-8').read()
    if 'embedTrueTypeFonts' not in st:
        ins = '<w:embedTrueTypeFonts/><w:saveSubsetFonts w:val="false"/>'
        # CT_Settings is a strict sequence: embedTrueTypeFonts sits after
        # displayBackgroundShape and before defaultTabStop / compat.
        for anchor in ('<w:displayBackgroundShape/>', '<w:displayBackgroundShape />'):
            if anchor in st:
                st = st.replace(anchor, anchor + ins, 1); break
        else:
            for anchor in ('<w:defaultTabStop', '<w:compat', '<w:themeFontLang'):
                i = st.find(anchor)
                if i != -1:
                    st = st[:i] + ins + st[i:]; break
            else:
                st = re.sub(r'(<w:settings[^>]*>)', r'\1' + ins, st, count=1)
        open(st_path, 'w', encoding='utf-8').write(st)

    if os.path.exists(docx_out):
        os.remove(docx_out)
    zf = zipfile.ZipFile(docx_out, 'w', zipfile.ZIP_DEFLATED)
    for root, _, files in os.walk(workdir):
        for fn in files:
            full = os.path.join(root, fn)
            zf.write(full, os.path.relpath(full, workdir))
    zf.close()
    print('embedded', list(faces), '->', docx_out)

if __name__ == '__main__':
    base = '/home/claude/pjs/PlusJakartaSans-master/fonts/ttf'
    embed(sys.argv[1], sys.argv[2], 'Plus Jakarta Sans', {
        'regular':    f'{base}/PlusJakartaSans-Regular.ttf',
        'bold':       f'{base}/PlusJakartaSans-Bold.ttf',
        'italic':     f'{base}/PlusJakartaSans-Italic.ttf',
        'boldItalic': f'{base}/PlusJakartaSans-BoldItalic.ttf',
    })
