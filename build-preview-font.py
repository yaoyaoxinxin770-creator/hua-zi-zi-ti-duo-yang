"""Build an OFL Chinese preview font with sixteen combining decoration glyphs.

Usage: python build-preview-font.py source.otf fonts/flower-preview.woff2
Requires fonttools and brotli. The source is Noto Sans CJK SC Regular (OFL).
"""
import sys
import math
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools import subset


def polygon(pen, points):
    pen.moveTo(points[0])
    for point in points[1:]:
        pen.lineTo(point)
    pen.closePath()


def rectangle(pen, x, y, width, height):
    polygon(pen, [(x, y), (x + width, y), (x + width, y + height), (x, y + height)])


def ring(pen, x, y, radius, thickness):
    for r, direction in [(radius, 1), (radius - thickness, -1)]:
        polygon(pen, [(x + r * math.cos(direction * i * math.tau / 48),
                       y + r * math.sin(direction * i * math.tau / 48)) for i in range(48)])


def build(source, target):
    font = TTFont(source)
    # Remove unencoded regional alternates to stay below the 65,535 glyph limit.
    options = subset.Options()
    options.layout_features = []
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=font.getBestCmap().keys())
    subsetter.subset(font)
    top = font['CFF '].cff.topDictIndex[0]
    glyph_order = font.getGlyphOrder()
    used_names = set(glyph_order)
    available_names = iter(f'cid{value:05d}' for value in range(1, 65535)
                           if f'cid{value:05d}' not in used_names)
    for codepoint in [0x0332, 0x0333, 0x0336, 0x0330, 0x034E, 0x0323,
                      0x0334, 0x0335, 0x0337, 0x0338, 0x20D2, 0x20D8,
                      0x20E5, 0x20E6, 0x20EA, 0x20EB]:
        name = next(available_names) if hasattr(top, 'ROS') else f'flower{codepoint:04X}'
        pen = T2CharStringPen(0, None)
        if codepoint == 0x0332:
            rectangle(pen, -950, -135, 900, 35)
        elif codepoint == 0x0333:
            rectangle(pen, -950, -140, 900, 25)
            rectangle(pen, -950, -200, 900, 25)
        elif codepoint == 0x0336:
            rectangle(pen, -1000, 365, 1000, 32)
        elif codepoint == 0x0330:
            polygon(pen, [(-900,-165),(-700,-110),(-500,-165),(-300,-110),(-100,-165),
                          (-100,-130),(-300,-75),(-500,-130),(-700,-75),(-900,-130)])
        elif codepoint == 0x034E:
            rectangle(pen, -515, -210, 30, 130)
            polygon(pen, [(-590,-150),(-500,-235),(-410,-150),(-435,-125),
                          (-500,-190),(-565,-125)])
        elif codepoint == 0x0323:
            polygon(pen, [(-535,-145),(-525,-120),(-500,-110),(-475,-120),
                          (-465,-145),(-475,-170),(-500,-180),(-525,-170)])
        elif codepoint == 0x20D8:
            ring(pen, -500, 360, 155, 38)
        elif codepoint in (0x0337, 0x0338, 0x20EB):
            lo, hi = (230, 535) if codepoint == 0x0337 else (30, 745)
            width = 140 if codepoint == 0x0337 else 325
            offsets = [-65, 65] if codepoint == 0x20EB else [0]
            for offset in offsets:
                polygon(pen, [(-500-width+offset,lo),(-470-width+offset,lo),
                              (-500+width+offset,hi),(-530+width+offset,hi)])
        elif codepoint == 0x20E5:
            polygon(pen, [(-650,535),(-620,535),(-350,230),(-380,230)])
        elif codepoint in (0x20D2, 0x20E6):
            for x in ([-590, -450] if codepoint == 0x20E6 else [-515]):
                rectangle(pen, x, 35, 30, 695)
        elif codepoint == 0x0335:
            rectangle(pen, -690, 365, 380, 32)
        elif codepoint == 0x0334:
            polygon(pen, [(-730,355),(-615,400),(-500,355),(-385,400),(-270,355),
                          (-270,390),(-385,435),(-500,390),(-615,435),(-730,390)])
        elif codepoint == 0x20EA:
            rectangle(pen, -870, 365, 720, 32)
            polygon(pen, [(-850,380),(-700,495),(-700,455),(-795,380),
                          (-700,305),(-700,265)])
        private = top.FDArray[0].Private if hasattr(top, 'FDArray') else top.Private
        charstring = pen.getCharString(private=private, globalSubrs=font['CFF '].cff.GlobalSubrs)
        top.CharStrings.charStrings[name] = len(top.CharStrings.charStringsIndex)
        top.CharStrings.charStringsIndex.append(charstring)
        if hasattr(top, 'FDSelect'):
            top.FDSelect.gidArray.append(0)
        glyph_order.append(name)
        font['hmtx'].metrics[name] = (0, -1000)
        if 'vmtx' in font:
            font['vmtx'].metrics[name] = (1000, 0)
        for cmap in font['cmap'].tables:
            if cmap.isUnicode() and hasattr(cmap, 'cmap'):
                cmap.cmap[codepoint] = name
    top.charset = glyph_order
    font.setGlyphOrder(glyph_order)
    font['maxp'].numGlyphs = len(glyph_order)
    for record in font['name'].names:
        replacements = {1:'Flower Text Preview',2:'Regular',3:'Flower Text Preview Regular 1.0',
                        4:'Flower Text Preview Regular',6:'FlowerTextPreview-Regular',
                        16:'Flower Text Preview',17:'Regular'}
        if record.nameID in replacements:
            record.string = replacements[record.nameID].encode(record.getEncoding())
    top.FamilyName = 'Flower Text Preview'
    top.FullName = 'Flower Text Preview Regular'
    font['CFF '].cff.fontNames = ['FlowerTextPreview-Regular']
    font.flavor = 'woff2'
    Path(target).parent.mkdir(parents=True, exist_ok=True)
    font.save(target)


if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2])
