# Rigged detective (optional)

Put Mixamo files here and list them in `manifest.json`. If the manifest is empty, the game uses the built-in detective.

1. Sign in at mixamo.com and pick a character.
2. Download the character with the "Idle" animation: Format FBX Binary, Skin "With Skin". Save it as `detective.fbx`.
3. Download "Walking" with "In Place" ticked, Skin "Without Skin". Save it as `walk.fbx`.
4. Optional: download "Kneeling Idle" or "Crouch Idle", Skin "Without Skin". Save it as `kneel.fbx`.

```json
{
  "heroes": {
    "*": { "model": "detective.fbx", "walk": "walk.fbx", "kneel": "kneel.fbx", "height": 1.7 }
  }
}
```

Use a detective id (`kavya`, `arjun`, `iqbal`) in place of `*` to give one detective their own model. `height` is in metres. GLB files also work. Add `"face": 0` or `"face": 3.1416` if the character faces the wrong way.
