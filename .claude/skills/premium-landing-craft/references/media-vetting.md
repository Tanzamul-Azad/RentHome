# Media vetting

## Photo criteria (all must pass)

1. **Place-true:** it could be the city, the class of building and the people we serve. No luxury lofts, Western attics or staged hotel rooms.
2. **Light and colour:** it sits in the palette. Soft daylight, golden hour or dusk haze; no neon, no heavy HDR.
3. **Composition:** a clear subject with room for text or a crop at 4:5, 4:3 and 16:9.
4. **Quality:** sharp at 2× the displayed size; no watermark or visible logos.
5. **Honest caption:** the caption describes what is in the picture, never a verified place we have not checked.

Listing photos: real only, never AI-generated or AI-altered. Brand illustration may be AI-made; say when generation credits are spent.

## Process

1. Search Unsplash or Pexels with local terms: "Dhaka rooftop", "Dhaka apartment", "student room Bangladesh", "rickshaw street".
2. Put 8–16 candidate ids into `scripts/contact_sheet.py` and open the HTML it writes. Compare them side by side.
3. Pick per role: hero / city, room interiors, street life, sky. Record the ids in the shared media map (`RAH.img` / `RAH.vid`).
4. Hotlink for prototypes: `https://images.unsplash.com/<id>?w=<px>&q=80&auto=format&fit=crop`. Use direct `videos.pexels.com/video-files/...` mp4s with a 1280 px version for phones.
5. Verify video: `video.readyState === 4` from localhost. Pass a poster image as well.
6. Credit them in the footer ("Photos: Unsplash · Video: Pexels").
7. Before launch, replace them with our own shoot (DESIGN_DIRECTION §4.6).
