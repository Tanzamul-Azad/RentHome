# Image prompts for the landing prototype

> Prompts for generating landing-page brand art with ChatGPT (or a similar image model). They feed the hi-fi hero prototype. See DESIGN_DIRECTION §4.6 for where each image is used, and the AI-image rule there.
> Save results to `prototype/assets/` with the file names below. Keep PNG at full resolution.

## Rules for every prompt

- **No text in the image** except where noted. Image models garble Bangla, so all Bangla text is added in code on top.
- **One light direction for all images:** soft morning sun from the **upper left**. Only the dusk image differs.
- **Ordinary Dhaka, not luxury.** No villas, no pools, no glass towers.
- **Keep it consistent:** generate image 1 first, then **upload image 1** for prompts 2 and 3 so the building stays the same.
- Generate 3–4 variations of each and pick the best. Reject any with warped grills, melted windows or extra floors that don't line up.

---

## 1. Hero building, day, cut-out → `hero-building-day.png`

```
Photorealistic architectural photograph of an ordinary residential apartment building in Dhaka, Bangladesh. Six storeys, off-white and cream painted plaster with slight weathering, rows of small balconies with black or dark grey metal window grills, a few split AC outdoor units, a blue plastic water tank and a small stair room on the roof, a dark metal ground-floor gate with a small hand-painted red "TO-LET" sign hanging on it. Shot from a low angle at street level, slight upward perspective, three-quarter view from the left. Soft warm morning sunlight from the upper left, gentle shadows. The building is isolated on a fully transparent background, no ground, no street, no sky, no people, no other buildings. Clean edges, high detail, natural colours, 3:4 portrait, 2048 px tall. Style: editorial architecture photography, calm and honest, not luxury.
```

If transparency fails, ask for a **plain pure white background** instead, and we remove it in code or with a background remover.

## 2. Same building as a pencil drawing → `hero-building-sketch.png`

Upload image 1, then:

```
Convert this exact building into a hand-drawn architectural pencil and fine-liner sketch on white paper. Keep the identical composition, angle, proportions, number of floors, balconies, grills, roof water tank and the gate, so it lines up perfectly when placed over the original photo. Thin graphite lines, light construction lines and a little cross-hatching in shadows, no colour except a faint red on the TO-LET sign. Transparent or pure white background, same size as the input.
```

Used for the "from poster to proof" reveal: the sketch wipes into the photo on scroll. **The two must line up**, so check by overlaying them at 50% opacity.

## 3. Same building at dusk → `hero-building-dusk.png`

Upload image 1, then:

```
Same building, same angle and composition, but at blue hour just after sunset. Deep navy sky tone reflected on the plaster, several windows glowing warm yellow from inside, a soft street-light glow on the gate. Isolated on a transparent background, same size as the input. Photorealistic, cinematic but natural, not luxury.
```

Used in the midnight-navy owner section, on background `#0F1F34`.

## 4. Sky plate → `sky-plate.png`

```
A soft, calm early-morning sky over Dhaka, no buildings, no birds, no sun disc. Smooth gradient from light cornflower blue (#BFD8F3) at the top to a pale, almost white haze (#EEF4FB) at the bottom, with very faint thin high clouds. Minimal, airy, slightly grainy like film. 16:9, 2560 px wide.
```

## 5. Mess room for the annotated-photo demo → `room-mess-demo.png`

```
Photorealistic interior of a tidy shared student mess room in Dhaka: two single beds with simple cotton sheets, a steel almirah, a small study table with books, a ceiling fan, a window with metal grills and morning light coming in from the left, a wall-mounted IPS-backed light switch board, a gas line pipe visible in a doorway to a small kitchen. Clean but real, modest, lived-in, no luxury, no people, no text. Eye-level wide shot, 4:3, 2048 px wide.
```

**Demo only.** At launch this section uses a real photo of a real listing, because the callouts claim real facts (gas, IPS, water).

## 6. Student on a rooftop → `student-rooftop.png`

```
Photorealistic lifestyle photo of a Bangladeshi university student in their early twenties, casual clothes, a backpack on one shoulder, standing on a typical Dhaka residential rooftop with a water tank and laundry lines behind, looking at a smartphone with a relaxed, relieved expression. Dhaka rooftops softly out of focus in the background. Morning light from the upper left. Natural, candid, not posed like stock. Leave clear empty space on the right third for floating UI cards. 3:2, 2048 px wide, no text.
```

**Prototype only.** At launch: a real, paid, consenting person from our own shoot.

## 7. QR To-Let board, product shot → `qr-board-studio.png`

Echoes the jacket reference (product on a silver pedestal against midnight navy).

```
Studio product photograph of a sturdy rectangular rental sign board made of matte off-white composite, about 40 by 30 cm, with a deep maroon (#6B1428) top band and an empty white area where a QR code will go. It stands upright on a round brushed-silver pedestal. Background is a seamless deep midnight navy (#0F1F34) with a soft radial glow behind the board, a single soft key light from the upper left, subtle reflection on the pedestal. Leave the board completely blank, no text, no QR code. Minimal, premium, clean. 4:5, 2048 px tall.
```

We overlay the real QR code and Bangla text in code, so the board must stay blank.

---

## Optional extras

- **Lane at street level** (section transitions): narrow Dhaka residential lane in morning light, rickshaw parked, power lines, no readable signs. 21:9.
- **To-Let wall texture**: close-up of an old plastered wall with faint marks of torn paper posters, no readable text. Used as a subtle texture in the "problem" chapter.
