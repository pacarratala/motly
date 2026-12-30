"""Génère les icônes de l'application. Usage : python outils/icones.py (nécessite Pillow et la police Georgia)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

DOSSIER = Path(__file__).resolve().parent.parent / "icones"
PAPIER, ENCRE, ROUGE = "#ffffff", "#161514", "#c8171e"


def icone(taille, arrondi, echelle):
    """Une page blanche, une lettre et l'onglet rouge sur la tranche."""
    t = taille * 4  # suréchantillonnage pour des bords nets
    img = Image.new("RGBA", (t, t), PAPIER)
    d = ImageDraw.Draw(img)
    largeur = 0.13 if arrondi else 0.19  # la version masquée est rognée en cercle par Android
    police = ImageFont.truetype("georgia.ttf", int(t * echelle))
    g, h, dr, b = d.textbbox((0, 0), "m", font=police)
    # Centrée en hauteur, et entre le bord gauche et l'onglet en largeur.
    marge = 0 if arrondi else 0.09
    centre = t * (marge + 1 - largeur) / 2
    d.text((centre - (g + dr) / 2, t * 0.5 - (h + b) / 2), "m", font=police, fill=ENCRE)
    d.rounded_rectangle((t * (1 - largeur), t * 0.36, t * 1.1, t * 0.64), radius=t * 0.025, fill=ROUGE)
    masque = Image.new("L", (t, t), 0)
    ImageDraw.Draw(masque).rounded_rectangle((0, 0, t - 1, t - 1), radius=t * arrondi, fill=255)
    img.putalpha(masque)
    return img.resize((taille, taille), Image.LANCZOS)


icone(192, 0.22, 0.7).save(DOSSIER / "icone-192.png")
icone(512, 0.22, 0.7).save(DOSSIER / "icone-512.png")
icone(512, 0, 0.54).save(DOSSIER / "icone-masque-512.png")
