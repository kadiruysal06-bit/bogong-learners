# Little Learners picture library
- `sets.py`: the 26 picture groups (198 pictures), the key of each picture and the GPT prompts.
- `cut.py <group number> <image>`: cuts a sheet from GPT into `library/<group>/<key>.webp`, updates `library/manifest.json`, writes `_check.png` to look at.
- `page.py`: makes the prompt page for Kadir's phone.
Pictures are collected here first and go into index.html all together, after Kadir says so. Keys: `pic_` words, `let_` letters, `feel_` feelings,
`ic_` menu icons, `ui_` buttons, `n_` counting, `girl_` the main character, `pip/bus/fish1-4` book scenes, `bg_` backgrounds.
