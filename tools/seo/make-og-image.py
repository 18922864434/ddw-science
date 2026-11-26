#!/usr/bin/env python3
"""生成 DDW Science 默认 Open Graph 分享图。

输出: assets/img/og-default.png (1200x630, PNG, <= 200 KB)
依赖: Python 3.13 + Pillow 13, 中文字体 C:/Windows/Fonts/msyhbd.ttc

脚本不读取时间/随机数, 重复运行得到的 PNG 字节完全一致, 便于入库复现。
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "assets" / "img" / "og-default.png"

WIDTH, HEIGHT = 1200, 630

# 品牌色, 取自 assets/css/ddw-main.css
NAVY_DARK = (0x0A, 0x3A, 0x6B)  # --ddw-primary-dark #0a3a6b
NAVY = (0x0E, 0x4D, 0x8C)  # --ddw-primary #0e4d8c
GOLD = (0xC9, 0xA2, 0x27)  # --ddw-gold #c9a227
GREEN = (0x1F, 0x8A, 0x70)  # --ddw-accent #1f8a70
PALE = (0xC7, 0xD4, 0xE2)  # 浅蓝灰 #c7d4e2
FOOT = (0x96, 0xAA, 0xBE)  # 稍暗的蓝灰, 用于右下角域名

FONT_PATH = Path("C:/Windows/Fonts/msyhbd.ttc")
LEFT = 92


def font(size: int) -> ImageFont.FreeTypeFont:
    """加载微软雅黑 Bold (TTC 第一号字体)。"""
    return ImageFont.truetype(str(FONT_PATH), size=size, index=0)


def gradient_background() -> Image.Image:
    """自上而下的深蓝渐变; 逐行填充, 色阶平滑且 PNG 压缩率高。"""
    image = Image.new("RGB", (WIDTH, HEIGHT), NAVY_DARK)
    draw = ImageDraw.Draw(image)
    for y in range(HEIGHT):
        t = y / (HEIGHT - 1)
        color = tuple(round(a + (b - a) * t) for a, b in zip(NAVY_DARK, NAVY))
        draw.line([(0, y), (WIDTH, y)], fill=color)
    return image


def add_glow(image: Image.Image) -> Image.Image:
    """右上角极淡的金色光晕, 只做氛围, 不抢文字。"""
    size = 560
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    pixels = glow.load()
    center = (size - 1) / 2
    radius = center
    for y in range(size):
        for x in range(size):
            dx = (x - center) / radius
            dy = (y - center) / radius
            d = dx * dx + dy * dy
            if d < 1.0:
                alpha = round(20 * (1.0 - d) ** 2)
                if alpha:
                    pixels[x, y] = (*GOLD, alpha)

    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    canvas.alpha_composite(glow, (780, -110))
    return Image.alpha_composite(image.convert("RGBA"), canvas).convert("RGB")


def draw_content(image: Image.Image) -> None:
    draw = ImageDraw.Draw(image)

    # 金色 kicker
    draw.text((LEFT, 100), "低氘水研究 · 科学研究信息平台",
              font=font(30), fill=GOLD, anchor="lt")

    # 白色主标题
    draw.text((LEFT, 166), "DDW Science",
              font=font(100), fill=(0xFF, 0xFF, 0xFF), anchor="lt")

    # 浅蓝灰副标题
    draw.text((LEFT, 292), "低氘水（DDW）研究",
              font=font(52), fill=PALE, anchor="lt")

    # 绿色分隔线: 宽 120px, 高 4px
    draw.rectangle([LEFT, 380, LEFT + 120, 384], fill=GREEN)

    # 浅蓝灰数据行 (全角空格作为分隔符)
    draw.text((LEFT, 414), "113 项出版物　·　36 年研究历程　·　46 篇论文解读",
              font=font(30), fill=PALE, anchor="lt")

    # 右下角域名
    draw.text((WIDTH - LEFT, 566), "ddw-science.com",
              font=font(24), fill=FOOT, anchor="rt")


def main() -> None:
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    image = add_glow(gradient_background())
    draw_content(image)

    # optimize=True 去除冗余调色/滤波开销, 保证体积
    image.save(OUTPUT, format="PNG", optimize=True)

    # 回读自检: 尺寸 / 格式 / 体积
    with Image.open(OUTPUT) as check:
        check.verify()
    with Image.open(OUTPUT) as check:
        size = check.size
        fmt = check.format
    bytes_ = OUTPUT.stat().st_size
    print(f"{OUTPUT}: {size[0]}x{size[1]} {fmt} {bytes_} bytes")
    assert size == (WIDTH, HEIGHT), f"尺寸错误: {size}"
    assert fmt == "PNG", f"格式错误: {fmt}"
    assert bytes_ <= 200 * 1024, f"体积超标: {bytes_} > {200 * 1024}"


if __name__ == "__main__":
    main()
